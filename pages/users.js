import Link from 'next/link'; // import Next link component
import { useEffect, useMemo, useState } from 'react'; // import React hooks
import { useRouter } from 'next/router'; // import router hook

const DEFAULT_LIMIT = 10; // default page size for pagination

export default function UsersPage() { // define users page component
  const router = useRouter(); // router instance for navigation
  const [users, setUsers] = useState([]); // loaded user list
  const [page, setPage] = useState(1); // current page number
  const [limit, setLimit] = useState(DEFAULT_LIMIT); // pagination limit
  const [search, setSearch] = useState(''); // search query
  const [loading, setLoading] = useState(true); // loading state
  const [error, setError] = useState(null); // error message state
  const [count, setCount] = useState(0); // total results count
  const [selectedUser, setSelectedUser] = useState(null); // selected user for editing
  const [editName, setEditName] = useState(''); // edit name field
  const [editEmail, setEditEmail] = useState(''); // edit email field
  const [saving, setSaving] = useState(false); // saving state
  const [deletingId, setDeletingId] = useState(null); // id being deleted

  const queryString = useMemo(() => { // compute query string for API requests
    const params = new URLSearchParams(); // query params helper
    params.set('page', page); // add page
    params.set('limit', limit); // add limit
    if (search.trim()) params.set('search', search.trim()); // add search if present
    return params.toString(); // serialize params
  }, [page, limit, search]);

  const token = typeof window !== 'undefined' ? window.localStorage.getItem('dashboardToken') : null; // auth token from localStorage

  useEffect(() => { // redirect to login if not authenticated
    if (typeof window !== 'undefined' && !window.localStorage.getItem('dashboardToken')) {
      router.replace('/login'); // redirect unauthenticated users
    }
  }, [router]);

  const fetchUsers = async () => { // function to load users from API
    setLoading(true); // show loader
    setError(null); // clear error
    try {
      const response = await fetch(`/api/users?${queryString}`, {
        headers: {
          Authorization: `Bearer ${token}` // attach JWT token
        }
      });

      if (response.status === 401 || response.status === 403) {
        router.replace('/login'); // redirect if unauthorized
        return;
      }

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({})); // parse error details
        throw new Error(errorBody.error || 'Unable to load user profiles.'); // throw readable error
      }

      const data = await response.json(); // parse response JSON
      setUsers(data.items || []); // set user list
      setCount(data.count || 0); // set total count
    } catch (err) {
      setError(err.message); // show error message
    } finally {
      setLoading(false); // hide loader
    }
  };

  useEffect(() => { // fetch users whenever query or token changes
    if (!token) return; // do nothing without auth
    fetchUsers(); // load users
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString, token]);

  const selectUser = (user) => { // select a user for editing
    setSelectedUser(user); // set selected user
    setEditName(user.name); // load name into edit field
    setEditEmail(user.email); // load email into edit field
  };

  const clearSelection = () => { // reset editor state
    setSelectedUser(null); // clear selected user
    setEditName(''); // clear name field
    setEditEmail(''); // clear email field
  };

  const saveUser = async () => { // save edited user changes
    if (!selectedUser) return; // exit if no user selected
    setSaving(true); // show saving state
    setError(null); // clear errors
    try {
      const response = await fetch(`/api/users/${selectedUser.id}`, {
        method: 'PUT', // HTTP PUT to update user
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` // auth header
        },
        body: JSON.stringify({ name: editName, email: editEmail }) // updated data
      });

      if (response.status === 401 || response.status === 403) {
        router.replace('/login'); // redirect if token invalid
        return;
      }

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({})); // parse response error
        throw new Error(errorBody.error || 'Unable to update user.'); // show error
      }

      await fetchUsers(); // reload user list
      clearSelection(); // clear edit form
    } catch (err) {
      setError(err.message); // display error
    } finally {
      setSaving(false); // hide saving indicator
    }
  };

  const deleteUser = async (id) => { // delete user action
    const confirmed = window.confirm('Delete this user? This action cannot be undone.'); // confirm deletion
    if (!confirmed) return; // abort if canceled
    setDeletingId(id); // mark deleting id
    setError(null); // clear error

    try {
      const response = await fetch(`/api/users/${id}`, {
        method: 'DELETE', // HTTP DELETE
        headers: {
          Authorization: `Bearer ${token}` // auth header
        }
      });

      if (response.status === 401 || response.status === 403) {
        router.replace('/login'); // redirect if unauthorized
        return;
      }

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({})); // parse error response
        throw new Error(errorBody.error || 'Unable to delete user.'); // throw error
      }

      if (users.length === 1 && page > 1) {
        setPage(page - 1); // go back one page if last item was deleted
      } else {
        fetchUsers(); // otherwise refresh current page
      }
    } catch (err) {
      setError(err.message); // set error state
    } finally {
      setDeletingId(null); // clear deleting state
    }
  };

  const totalPages = Math.max(Math.ceil(count / limit), 1); // compute total pages
  const hasPrevious = page > 1; // whether previous page exists
  const hasNext = page < totalPages; // whether next page exists

  useEffect(() => { // keep current page within range
    if (page > totalPages) {
      setPage(totalPages); // adjust page if beyond last page
    }
  }, [page, totalPages]);

  return (
    <main className="page-shell"> {/* main page wrapper */}
      <section className="hero"> {/* header hero */}
        <div>
          <p className="eyebrow">User Profiles</p> {/* eyebrow label */}
          <h1>Manage User Accounts</h1> {/* page title */}
          <p className="subtitle">Edit, delete, or search user profiles securely with JWT authentication.</p> {/* subtitle */}
        </div>
      </section>

      <section className="dashboard-grid" style={{ padding: '0', gap: '12px' }}> {/* grid layout wrapper */}
        <div className="metric-card full-width" style={{ display: 'grid', gap: '18px' }}> {/* control card */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}> {/* controls row */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}> {/* search and page size section */}
              <label> {/* search label */}
                Search:
                <input
                  value={search} // controlled search value
                  onChange={(event) => setSearch(event.target.value)} // update search value
                  placeholder="Find by name or email" // placeholder text
                  style={{ marginLeft: '8px', padding: '10px 12px', borderRadius: '12px', border: '1px solid rgba(148,163,184,.2)', background: '#0f1726', color: '#f8fafc' }} // input styling
                />
              </label>
              <label> {/* page size label */}
                Page size:
                <select value={limit} onChange={(event) => setLimit(Number(event.target.value))} style={{ marginLeft: '8px', padding: '10px 12px', borderRadius: '12px', border: '1px solid rgba(148,163,184,.2)', background: '#0f1726', color: '#f8fafc' }}> {/* select styling */}
                  {[5, 10, 20, 50].map((value) => (
                    <option key={value} value={value}>{value}</option> // render page size options
                  ))}
                </select>
              </label>
            </div>
            <Link href="/register" className="nav-button">Create new user</Link> {/* link to create new user */}
          </div>

          {loading ? ( // loading state
            <div className="loading-card">Loading profiles…</div>
          ) : error ? ( // error state
            <div className="error-card">{error}</div>
          ) : ( // table and pagination state
            <>
              <div style={{ overflowX: 'auto' }}> {/* responsive table wrapper */}
                <table style={{ width: '100%', borderCollapse: 'collapse' }}> {/* user table */}
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Joined</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id} style={{ borderBottom: '1px solid rgba(148,163,184,.08)' }}> {/* row for each user */}
                        <td style={{ padding: '14px 12px' }}>{user.name}</td> {/* name cell */}
                        <td style={{ padding: '14px 12px' }}>{user.email}</td> {/* email cell */}
                        <td style={{ padding: '14px 12px' }}>{new Date(user.created_at).toLocaleDateString()}</td> {/* join date cell */}
                        <td style={{ padding: '14px 12px', textAlign: 'right' }}> {/* actions cell */}
                          <button type="button" onClick={() => selectUser(user)} style={{ marginRight: '10px', padding: '8px 12px', borderRadius: '12px', background: '#1d2939', color: '#f8fafc', border: '1px solid rgba(148,163,184,.18)' }}> {/* edit button */}
                            Edit
                          </button>
                          <button type="button" onClick={() => deleteUser(user.id)} disabled={deletingId === user.id} style={{ padding: '8px 12px', borderRadius: '12px', background: '#831843', color: '#f8fafc', border: '1px solid rgba(248,113,113,.35)' }}> {/* delete button */}
                            {deletingId === user.id ? 'Deleting…' : 'Delete'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && ( // no users found row
                      <tr>
                        <td colSpan="4" style={{ padding: '18px 12px', color: '#94a3b8' }}>No matching users found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}> {/* pagination controls */}
                <button onClick={() => setPage((prev) => Math.max(prev - 1, 1))} disabled={!hasPrevious} style={{ padding: '11px 18px', borderRadius: '14px', background: '#0f1726', border: '1px solid rgba(148,163,184,.18)', color: '#f8fafc', cursor: hasPrevious ? 'pointer' : 'not-allowed' }}> {/* previous page button */}
                  Previous
                </button>
                <span>{`Page ${page} of ${totalPages}`}</span> {/* pagination label */}
                <button onClick={() => setPage((prev) => prev + 1)} disabled={!hasNext} style={{ padding: '11px 18px', borderRadius: '14px', background: '#0f1726', border: '1px solid rgba(148,163,184,.18)', color: '#f8fafc', cursor: hasNext ? 'pointer' : 'not-allowed' }}> {/* next page button */}
                  Next
                </button>
              </div>
            </>
          )}
        </div>

        {selectedUser && ( // edit panel shown when a user is selected
          <div className="metric-card full-width" style={{ display: 'grid', gap: '16px' }}>
            <h2>Edit profile</h2> {/* edit title */}
            <label> {/* name edit label */}
              Name
              <input value={editName} onChange={(e) => setEditName(e.target.value)} style={{ width: '100%', padding: '12px 14px', borderRadius: '14px', border: '1px solid rgba(148,163,184,.2)', background: '#0f1726', color: '#f8fafc' }} /> {/* name edit input */}
            </label>
            <label> {/* email edit label */}
              Email
              <input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} style={{ width: '100%', padding: '12px 14px', borderRadius: '14px', border: '1px solid rgba(148,163,184,.2)', background: '#0f1726', color: '#f8fafc' }} /> {/* email edit input */}
            </label>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}> {/* action button row */}
              <button type="button" onClick={saveUser} disabled={saving} className="nav-button"> {/* save button */}
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button type="button" onClick={clearSelection} style={{ padding: '12px 18px', borderRadius: '14px', background: '#0f1726', border: '1px solid rgba(148,163,184,.18)', color: '#f8fafc' }}> {/* cancel button */}
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
