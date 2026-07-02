/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true, // enable React strict mode checks during development
  async rewrites() { // define rewrites to proxy API requests to backend server
    return [
      {
        source: '/api/:path*', // frontend path pattern for API routes
        destination: 'http://localhost:4100/api/:path*' // backend endpoint forwarding
      }
    ];
  }
};

module.exports = nextConfig; // export the Next.js configuration
