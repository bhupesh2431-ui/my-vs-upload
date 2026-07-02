import Link from 'next/link'; // import Next.js link component
import { useEffect, useState } from 'react'; // import React hooks

export default function Home() { // define homepage component
  const [stats, setStats] = useState(null); // state for dashboard metrics
  const [error, setError] = useState(null); // state for fetch error

  useEffect(() => { // effect runs once after component loads
    let isMounted = true; // flag to avoid state updates after unmount
    const fetchData = async () => { // async function to load dashboard data
      try {
        const response = await fetch('/api/dashboard'); // call backend dashboard API
        if (!response.ok) throw new Error('Failed to fetch dashboard data.'); // handle non-200 responses
        const data = await response.json(); // parse JSON payload
        if (isMounted) setStats(data); // update state if still mounted
      } catch (err) {
        if (isMounted) setError(err.message); // save error if still mounted
      }
    };

    fetchData(); // load data immediately
    const interval = setInterval(fetchData, 5000); // refresh every 5 seconds

    return () => {
      isMounted = false; // prevent future state changes on unmounted component
      clearInterval(interval); // clear polling timer
    };
  }, []); // empty dependency array means this effect runs only once

  return (
    <main className="page-shell"> {/* root layout wrapper */}
      <section className="hero"> {/* hero section header */}
        <div>
          <p className="eyebrow">Real-time Operations</p> {/* small headline */}
          <h1>Mobile Dashboard</h1> {/* main page title */}
          <p className="subtitle">Live metrics, performance trends, and system health from your Express API.</p> {/* subtitle text */}
        </div>
      </section>

      <section className="dashboard-grid"> {/* grid container for metric cards */}
        <article className="metric-card full-width" style={{ textAlign: 'center' }}> {/* card with navigation button */}
          <p style={{ margin: 0, color: '#94a3b8' }}>Manage user profiles</p> {/* callout text */}
          <Link href="/users" className="nav-button">Open user list</Link> {/* link to users page */}
        </article>

        {error ? ( // show error state if fetch failed
          <div className="error-card">Unable to load data: {error}</div>
        ) : !stats ? ( // show loading state while waiting for data
          <div className="loading-card">Loading live metrics...</div>
        ) : ( // render metrics once available
          stats.items ? ( // if API returns items list, render user cards
            stats.items.map((item) => (
              <article key={item.id} className="metric-card"> {/* user card item */}
                <h2>{item.name}</h2> {/* user name */}
                <p>{item.email}</p> {/* user email */}
                <span>Joined {new Date(item.created_at).toLocaleDateString()}</span> {/* join date */}
              </article>
            ))
          ) : ( // else render dashboard metrics summary
            <>
              <article className="metric-card"> {/* active users card */}
                <h2>Active Users</h2>
                <p>{stats.activeUsers}</p>
                <span>Connected in the last minute</span>
              </article>
              <article className="metric-card"> {/* transactions card */}
                <h2>Transactions</h2>
                <p>{stats.transactions}</p>
                <span>Processed in the last hour</span>
              </article>
              <article className="metric-card"> {/* response time card */}
                <h2>Response Time</h2>
                <p>{stats.avgResponseTime} ms</p>
                <span>Average API latency</span>
              </article>
              <article className="metric-card full-width"> {/* server status card */}
                <h2>Server Status</h2>
                <p>{stats.serverStatus}</p>
                <span>Health status from backend checks</span>
              </article>
            </>
          )
        )}
      </section>
    </main>
  );
}
