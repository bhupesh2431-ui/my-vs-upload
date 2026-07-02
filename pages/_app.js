import '../styles/globals.css'; // load global stylesheet

export default function App({ Component, pageProps }) { // custom app entry point
  return <Component {...pageProps} />; // render the active page component
}
