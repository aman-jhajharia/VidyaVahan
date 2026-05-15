/**
 * ============================================================
 * VidyaVahan — JWT Authentication Middleware
 * ============================================================
 * 
 * Implements:
 * 1. Token extraction from Authorization header
 * 2. Token verification using jsonwebtoken
 * 3. User lookup and attachment to req.user
 * 4. Role-based access control via authorize()
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * PROTECT — Verify JWT and attach user to request
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Extract token from "Bearer <token>" header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return ApiResponse.error(res, {
      statusCode: 401,
      message: 'Not authorized. No token provided.',
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user to request (exclude password)
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return ApiResponse.error(res, {
        statusCode: 401,
        message: 'User not found. Token invalid.',
      });
    }

    next();
  } catch (error) {
    return ApiResponse.error(res, {
      statusCode: 401,
      message: 'Not authorized. Token failed.',
    });
  }
});

/**
 * AUTHORIZE — Role-based access control
 * Usage: authorize('admin', 'district_officer')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return ApiResponse.error(res, {
        statusCode: 403,
        message: `Role '${req.user.role}' is not authorized to access this resource.`,
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
