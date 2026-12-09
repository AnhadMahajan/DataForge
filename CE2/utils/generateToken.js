import { jwtSecret } from '../config/security.js';
/**
 * DataForge — JWT Token Generator Utility
 * Architecture: Security & Auth Layer (Assigned to: Person 2 / Auth & Security)
 */

import jwt from 'jsonwebtoken';

/**
 * Generate JSON Web Token for authenticated user
 * @param {string|Object} id - User ObjectId or identifier
 * @returns {string} Signed JWT Token
 */
export const generateToken = (id, version = 0) => {
  return jwt.sign(
    { id, version },
    jwtSecret(),
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

export default generateToken;
