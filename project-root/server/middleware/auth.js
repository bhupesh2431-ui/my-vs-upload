const jwt = require('jsonwebtoken'); // import JWT verification library
const jwtSecret = process.env.JWT_SECRET || 'change_this_secret'; // JWT secret from environment

function verifyToken(req, res, next) { // middleware to verify auth token
  const authHeader = req.headers.authorization; // read authorization header
  const token = authHeader && authHeader.split(' ')[1]; // extract bearer token

  if (!token) {
    return res.status(401).json({ error: 'Authorization token is missing.' }); // deny missing token
  }

  jwt.verify(token, jwtSecret, (err, payload) => { // verify JWT signature
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token.' }); // deny invalid token
    }
    req.user = payload; // attach payload to request
    next(); // proceed to next middleware or route handler
  });
}

module.exports = verifyToken; // export middleware function
