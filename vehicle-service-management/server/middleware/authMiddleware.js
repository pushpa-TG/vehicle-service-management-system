const jwt = require('jsonwebtoken');
const { getPool } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'vsm_super_secret_jwt_key_2026_mca_mini_project';

/**
 * Verify JWT token and attach user + customer_id (if customer) to req.user
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const db = await getPool();
    const [users] = await db.execute(
      'SELECT id, name, email, phone, role, status FROM users WHERE id = ?',
      [decoded.id]
    );

    if (!users || users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.'
      });
    }

    const user = users[0];
    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated.'
      });
    }

    let customerId = null;
    if (user.role === 'customer') {
      const [custRows] = await db.execute(
        'SELECT id FROM customers WHERE user_id = ? OR email = ?',
        [user.id, user.email]
      );
      if (custRows && custRows.length > 0) {
        customerId = custRows[0].id;
      }
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      customer_id: customerId
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.'
    });
  }
}

/**
 * Role-based authorization middleware
 */
function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}`
      });
    }
    next();
  };
}

module.exports = {
  protect,
  authorizeRoles,
  JWT_SECRET
};
