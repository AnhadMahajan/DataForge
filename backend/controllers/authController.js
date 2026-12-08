import { isRetiredDemoUser, validateNewPassword } from '../config/security.js';
/**
 * DataForge — Authentication Controller
 * Architecture: MVC Controller Layer
 */

import AuditLog from '../models/AuditLog.js';
import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';

function formatUserProfile(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    preferences: user.preferences || {},
    createdAt: user.createdAt,
  };
}

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export async function registerUser(req, res, next) {
  try {
    const { name, email, password, preferences } = req.body;

    // Validate required fields
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      res.status(400);
      throw new Error('Please provide name, email, and password');
    }

    if (isRetiredDemoUser({ email })) {
      res.status(400);
      throw new Error('This legacy demo identity is retired. Use your own email address.');
    }

    // Check if user already exists
    validateNewPassword(password);
    const userExists = await User.findOne({ email: email.toLowerCase().trim() });
    if (userExists) {
      res.status(400);
      throw new Error('User already exists with this email address');
    }

    // Create user in MongoDB (pre-save hook hashes password)
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      preferences: preferences || {},
    });

    const token = generateToken(user._id);

    await AuditLog.record({
      req,
      user: user._id,
      action: 'USER_REGISTER',
      resourceId: String(user._id),
      details: { email: user.email },
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: formatUserProfile(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
export async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;

    // Validate email and password inputs
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      res.status(400);
      throw new Error('Please provide both email and password');
    }

    // Find user by lowercase email
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    // Verify credentials with bcrypt matchPassword method
    if (user && !isRetiredDemoUser(user) && (await user.matchPassword(password))) {
      const token = generateToken(user._id, user.sessionVersion);

      await AuditLog.record({
        req,
        user: user._id,
        action: 'USER_LOGIN',
        resourceId: String(user._id),
        details: { email: user.email },
      });

      res.status(200).json({
        success: true,
        message: 'Login successful',
        token,
        user: formatUserProfile(user),
      });
    } else {
      res.status(401);
      throw new Error('Invalid email or password');
    }
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private (Protected)
 */
export async function getMe(req, res, next) {
  try {
    if (!req.user) {
      res.status(401);
      throw new Error('Not authorized, user profile not available');
    }

    res.status(200).json({
      success: true,
      user: formatUserProfile(req.user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Update password for authenticated user
 * @route   PUT /api/auth/password
 * @access  Private (Protected)
 */
export async function updatePassword(req, res, next) {
  try {
    const { currentPassword, oldPassword, newPassword, password } = req.body;
    const oldPass = currentPassword || oldPassword;
    const newPass = newPassword || password;

    if (typeof oldPass !== 'string' || !oldPass || !newPass) {
      res.status(400);
      throw new Error('Please provide both current password and new password');
    }

    validateNewPassword(newPass);

    // Get user from database with password field
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Validate current password
    const isMatch = await user.matchPassword(oldPass);
    if (!isMatch) {
      res.status(400);
      throw new Error('Current password is incorrect');
    }

    // Set new password (pre-save middleware handles hashing)
    user.password = newPass;
    user.sessionVersion = (user.sessionVersion ?? 0) + 1;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
      token: generateToken(user._id, user.sessionVersion),
    });
  } catch (error) {
    next(error);
  }
}



