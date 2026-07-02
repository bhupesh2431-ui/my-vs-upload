import { useEffect, useState } from 'react'; // import React hooks
import { useRouter } from 'next/router'; // import Next router hook
import Link from 'next/link'; // import Next.js link component

export default function LoginPage() { // define login page component
  const router = useRouter(); // router instance for navigation
  const [email, setEmail] = useState(''); // email input state
  const [password, setPassword] = useState(''); // password input state
  const [error, setError] = useState(null); // error message state
  const [loading, setLoading] = useState(false); // loading spinner state

  useEffect(() => { // redirect if already authenticated
    if (typeof window !== 'undefined' && window.localStorage.getItem('dashboardToken')) {
      router.replace('/users'); // go to users page if token exists
    }
  }, [router]); // run once on mount

  const handleSubmit = async (event) => { // login form submit handler
    event.preventDefault(); // prevent default form page reload
    setError(null); // clear existing error
    setLoading(true); // show loading state

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST', // use POST for login action
        headers: { 'Content-Type': 'application/json' }, // JSON payload type
        body: JSON.stringify({ email, password }) // send email and password
      });

      const json = await response.json(); // parse response body
      if (!response.ok) {
        throw new Error(json.error || 'Login failed.'); // raise if login failed
      }

      if (!json.token) {
        throw new Error('Login succeeded but no token was returned.'); // validate token exists
      }

      window.localStorage.setItem('dashboardToken', json.token); // store JWT
      await router.push('/users'); // navigate to users page
      if (typeof window !== 'undefined' && window.location.pathname !== '/users') {
        window.location.href = '/users'; // fallback hard redirect if router push fails
      }
    } catch (err) {
      setError(err.message); // display error message
    } finally {
      setLoading(false); // hide loading state
    }
  };

  return (
    <main className="page-shell"> {/* main auth page wrapper */}
      <section className="hero"> {/* hero header */}
        <div>
          <p className="eyebrow">Sign In</p> {/* small header text */}
          <h1>Access User Management</h1> {/* page title */}
          <p className="subtitle">Use your credentials to view and manage protected user profiles.</p> {/* subtitle */}
        </div>
      </section>

      <section className="dashboard-grid"> {/* container for auth card */}
        <div className="metric-card full-width"> {/* card wrapper */}
          <form onSubmit={handleSubmit} className="auth-form"> {/* login form */}
            <label> {/* email field label */}
              Email
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required /> {/* email input */}
            </label>
            <label> {/* password field label */}
              Password
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required /> {/* password input */}
            </label>
            <button type="submit" className="nav-button" disabled={loading}> {/* submit button */}
              {loading ? 'Signing in…' : 'Sign in'} {/* button text toggles */}
            </button>
            {error && <div className="error-card" style={{ marginTop: '16px' }}>{error}</div>} {/* error message */}
          </form>
          <p style={{ marginTop: '18px', color: '#94a3b8' }}> {/* footer text */}
            New here? <Link href="/register" className="auth-link">Create an account</Link> {/* link to register page */}
          </p>
        </div>
      </section>
    </main>
  );
}
