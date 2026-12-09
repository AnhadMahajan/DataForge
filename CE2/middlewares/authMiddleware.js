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
  const bearer = req.headers.authorization;
  if (!bearer?.startsWith('Bearer ')) {
    return next(Object.assign(new Error('Sign in to access this workspace'), { status: 401 }));
  }
  try {
    const decoded = jwt.verify(bearer.slice(7), jwtSecret(), { algorithms: ['HS256'] });
    const user = await User.findById(decoded.id).select('-password');
    if (!user || isRetiredDemoUser(user) || (decoded.version ?? 0) !== (user.sessionVersion ?? 0)) {
      return next(Object.assign(new Error('Session expired. Please sign in again.'), { status: 401 }));
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export default { protect };
