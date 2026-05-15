/**
 * ============================================================
 * VidyaVahan — Auth Controller
 * ============================================================
 * Handles user registration, login, and profile.
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');

/**
 * Generate JWT token
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, district, block } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return ApiResponse.error(res, {
      statusCode: 400,
      message: 'User with this email already exists',
    });
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role: role || 'block_officer',
    district: district || '',
    block: block || '',
  });

  // Generate token
  const token = generateToken(user._id);

  return ApiResponse.success(res, {
    statusCode: 201,
    message: 'User registered successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        district: user.district,
        block: user.block,
      },
      token,
    },
  });
});

/**
 * @route   POST /api/auth/login
 * @desc    Login user and return token
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return ApiResponse.error(res, {
      statusCode: 400,
      message: 'Please provide email and password',
    });
  }

  // Find user and include password field
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    return ApiResponse.error(res, {
      statusCode: 401,
      message: 'Invalid credentials',
    });
  }

  // Compare passwords
  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    return ApiResponse.error(res, {
      statusCode: 401,
      message: 'Invalid credentials',
    });
  }

  // Generate token
  const token = generateToken(user._id);

  return ApiResponse.success(res, {
    message: 'Login successful',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        district: user.district,
        block: user.block,
      },
      token,
    },
  });
});

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
  return ApiResponse.success(res, {
    message: 'User profile retrieved',
    data: { user: req.user },
  });
});

module.exports = { register, login, getMe };
