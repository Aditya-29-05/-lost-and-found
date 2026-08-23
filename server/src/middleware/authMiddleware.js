const jwt = require('jsonwebtoken');

/**
 * Middleware to protect routes by verifying JWT in Authorization header
 */
const protect = (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Extract token from "Bearer <token>"
      token = req.headers.authorization.split(' ')[1];

      if (!token) {
        return res.status(401).json({
          success: false,
          message: 'Not authorized, no token provided'
        });
      }

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Attach user id and role from token payload to request object
      // Use both _id and id for compatibility with all controllers
      req.user = {
        _id: decoded.id,
        id: decoded.id,
        role: decoded.role
      };

      return next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Not authorized, token has expired'
        });
      }

      return res.status(401).json({
        success: false,
        message: 'Not authorized, invalid token'
      });
    }
  }

  return res.status(401).json({
    success: false,
    message: 'Not authorized, no token provided'
  });
};

module.exports = { protect };
