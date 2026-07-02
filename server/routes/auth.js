const express = require('express'); // import Express router utilities
const bcrypt = require('bcryptjs'); // import bcrypt for password hashing
const jwt = require('jsonwebtoken'); // import JWT library for token creation
const db = require('../db'); // import database helper

const router = express.Router(); // create router instance
const jwtSecret = process.env.JWT_SECRET || 'change_this_secret'; // JWT secret from env

router.post('/register', async (req, res) => { // registration endpoint
  const { name, email, password } = req.body; // read form values from request body
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' }); // validate request
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10); // hash password securely
    const result = await db.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
      [name, email, hashedPassword]
    ); // insert user into DB and return created row

    const user = result.rows[0]; // store created user data
    const token = jwt.sign({ userId: user.id }, jwtSecret, { expiresIn: '2h' }); // generate JWT token

    res.status(201).json({ user, token }); // send created user and token
  } catch (error) {
    console.error('Register error', error); // log registration error
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Email already exists.' }); // duplicate email error
    }
    res.status(500).json({ error: 'Unable to register user.' }); // generic failure backstop
  }
});

router.post('/login', async (req, res) => { // login endpoint
  const { email, password } = req.body; // read login payload
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' }); // require credentials
  }

  try {
    const result = await db.query('SELECT id, name, email, password FROM users WHERE email = $1', [email]); // fetch user by email
    const user = result.rows[0]; // get first result row
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' }); // user not found
    }

    const isValid = await bcrypt.compare(password, user.password); // compare password hash
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials.' }); // wrong password
    }

    const token = jwt.sign({ userId: user.id }, jwtSecret, { expiresIn: '2h' }); // sign JWT token
    res.json({ user: { id: user.id, name: user.name, email: user.email }, token }); // return safe user and token
  } catch (error) {
    console.error('Login error', error); // log login error
    res.status(500).json({ error: 'Unable to log in.' }); // generic failure response
  }
});

module.exports = router; // export the router for use by the server
