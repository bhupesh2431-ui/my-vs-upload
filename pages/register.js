import { useState } from 'react'; // import React state hook
import { useRouter } from 'next/router'; // import Next router hook
import Link from 'next/link'; // import Next.js link component

export default function RegisterPage() { // define register page component
  const router = useRouter(); // router instance for redirects
  const [name, setName] = useState(''); // name input state
  const [email, setEmail] = useState(''); // email input state
  const [password, setPassword] = useState(''); // password input state
  const [error, setError] = useState(null); // error message state
  const [loading, setLoading] = useState(false); // loading state

  const handleSubmit = async (event) => { // submit handler for registration
    event.preventDefault(); // prevent form reload
    setError(null); // clear errors
    setLoading(true); // show loader

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST', // use POST for registration
        headers: { 'Content-Type': 'application/json' }, // send JSON payload
        body: JSON.stringify({ name, email, password }) // request body
      });

      const json = await response.json(); // parse response JSON
      if (!response.ok) {
        throw new Error(json.error || 'Registration failed.'); // throw if registration failed
      }

      if (!json.token) {
        throw new Error('Registration succeeded but authentication token is missing.'); // validate token
      }

      window.localStorage.setItem('dashboardToken', json.token); // save token locally
      await router.push('/users'); // navigate to users page
      if (typeof window !== 'undefined' && window.location.pathname !== '/users') {
        window.location.href = '/users'; // hard redirect fallback
      }
    } catch (err) {
      setError(err.message); // set error state
    } finally {
      setLoading(false); // hide loader
    }
  };

  return (
    <main className="page-shell"> {/* main container */}
      <section className="hero"> {/* hero content */}
        <div>
          <p className="eyebrow">Create Account</p> {/* heading label */}
          <h1>Register for the dashboard</h1> {/* page title */}
          <p className="subtitle">Set up your user profile and start managing the app securely.</p> {/* subtitle */}
        </div>
      </section>

      <section className="dashboard-grid"> {/* grid wrapper */}
        <div className="metric-card full-width"> {/* card wrapper */}
          <form onSubmit={handleSubmit} className="auth-form"> {/* registration form */}
            <label> {/* name label */}
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} type="text" required /> {/* name input */}
            </label>
            <label> {/* email label */}
              Email
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required /> {/* email input */}
            </label>
            <label> {/* password label */}
              Password
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required minLength="6" /> {/* password input */}
            </label>
            <button type="submit" className="nav-button" disabled={loading}> {/* submit button */}
              {loading ? 'Creating account…' : 'Register'} {/* button text */}
            </button>
            {error && <div className="error-card" style={{ marginTop: '16px' }}>{error}</div>} {/* show error */}
          </form>
          <p style={{ marginTop: '18px', color: '#94a3b8' }}> {/* footer text */}
            Already have an account? <Link href="/login" className="auth-link">Sign in</Link> {/* link to login */}
          </p>
        </div>
      </section>
    </main>
  );
}
