const express = require('express'); // import Express router helper
const db = require('../db'); // import database helper
const verifyToken = require('../middleware/auth'); // import JWT verification middleware

const router = express.Router(); // create router instance

router.get('/', verifyToken, async (req, res) => { // list users endpoint with pagination and search
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100); // pagination limit
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1); // current page number
  const offset = (page - 1) * limit; // calculate offset for SQL
  const searchTerm = req.query.search ? `%${req.query.search.toLowerCase()}%` : null; // case-insensitive search pattern

  try {
    const values = []; // parameter values for SQL query
    let whereClause = ''; // optional WHERE clause

    if (searchTerm) {
      values.push(searchTerm, searchTerm); // add search values for name and email
      whereClause = ' WHERE LOWER(name) LIKE $1 OR LOWER(email) LIKE $2'; // build WHERE clause
    }

    const countQuery = `SELECT COUNT(*) AS total FROM users${whereClause}`; // count matching rows
    const countResult = await db.query(countQuery, values); // execute count query
    const total = Number(countResult.rows[0]?.total || 0); // parse total count

    const itemsQuery = `SELECT id, name, email, created_at FROM users${whereClause} ORDER BY created_at DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`; // fetch page rows
    const itemsResult = await db.query(itemsQuery, [...values, limit, offset]); // execute page query with params

    res.json({
      page, // current page number
      limit, // page size
      count: total, // total rows matching search
      items: itemsResult.rows // returned user rows
    });
  } catch (error) {
    console.error('Fetch users error', error); // log retrieval failures
    res.status(500).json({ error: 'Unable to fetch users.' }); // send failure response
  }
});

router.get('/:id', verifyToken, async (req, res) => { // fetch single user by id
  const { id } = req.params; // read user id from URL param
  try {
    const result = await db.query('SELECT id, name, email, created_at FROM users WHERE id = $1', [id]); // query specific user
    const user = result.rows[0]; // get first matched user
    if (!user) return res.status(404).json({ error: 'User not found.' }); // not found response
    res.json(user); // send user record
  } catch (error) {
    console.error('Fetch user error', error); // log errors
    res.status(500).json({ error: 'Unable to fetch user.' }); // send error response
  }
});

router.put('/:id', verifyToken, async (req, res) => { // update a user record
  const { id } = req.params; // user id from URL
  const { name, email } = req.body; // updated values from request

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required.' }); // validate update payload
  }

  try {
    await db.query(
      'UPDATE users SET name = $1, email = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
      [name, email, id]
    ); // update user record
    const result = await db.query('SELECT id, name, email, created_at, updated_at FROM users WHERE id = $1', [id]); // fetch updated user
    const user = result.rows[0]; // get updated row
    if (!user) return res.status(404).json({ error: 'User not found.' }); // not found after update
    res.json(user); // send updated user
  } catch (error) {
    console.error('Update user error', error); // log update errors
    res.status(500).json({ error: 'Unable to update user.' }); // send error response
  }
});

router.delete('/:id', verifyToken, async (req, res) => { // delete a user record
  const { id } = req.params; // user id from URL
  try {
    const result = await db.query('DELETE FROM users WHERE id = $1', [id]); // delete user row
    if (result.rowCount === 0) return res.status(404).json({ error: 'User not found.' }); // if no row deleted, user absent
    res.json({ message: 'User deleted successfully.' }); // success response
  } catch (error) {
    console.error('Delete user error', error); // log deletion errors
    res.status(500).json({ error: 'Unable to delete user.' }); // send error response
  }
});

module.exports = router; // export router for server mounting
