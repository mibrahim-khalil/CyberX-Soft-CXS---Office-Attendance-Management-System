import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'cyberx_secret_jwt_token_key_2026';

export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token || token === 'null' || token === 'undefined') {
    return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
  }

  try {
    const cleanToken = token.replace(/^"(.*)"$/, '$1');
    const decoded = jwt.verify(cleanToken, JWT_SECRET);
    const userId = decoded.id || decoded._id;

    req.user = await User.findById(userId).select('-password -passwordHash');
    if (!req.user || req.user.isActive === false) {
      return res.status(401).json({ success: false, message: 'User account deactivated or not found' });
    }
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Not authorized, token invalid or expired' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }
    const userRole = String(req.user.role || '').toLowerCase();
    const allowed = roles.map((r) => String(r).toLowerCase());

    if (!allowed.includes(userRole)) {
      return res.status(403).json({ success: false, message: `Role ${req.user.role} is not authorized` });
    }
    next();
  };
};

export default { protect, authorize };