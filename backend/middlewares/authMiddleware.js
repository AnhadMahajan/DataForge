import { jwtSecret, isRetiredDemoUser } from '../config/security.js';
/**
 * DataForge — Authentication Middleware
 * Architecture: MVC Middleware Layer
 */

import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * Protect routes - verifies JWT Bearer token and attaches user to req.user
 */
export async function protect(req, res, next) {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const secret = jwtSecret();
      const decoded = jwt.verify(token, secret);

      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user || isRetiredDemoUser(req.user)) {
        res.status(401);
        throw new Error('Not authorized, user not found');
      }

      return next();
    } catch (error) {
      res.status(401);
      return next(error);
    }
  }

  if (!token) {
    res.status(401);
    return next(new Error('Not authorized, no token provided'));
  }
}

export default { protect };
