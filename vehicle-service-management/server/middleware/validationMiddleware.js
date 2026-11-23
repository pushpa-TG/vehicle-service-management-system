/**
 * Request validation helper and global error handler
 */
function validateFields(requiredFields) {
  return (req, res, next) => {
    const missing = [];
    for (const field of requiredFields) {
      const val = req.body[field];
      if (val === undefined || val === null || String(val).trim() === '') {
        missing.push(field);
      }
    }
    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`
      });
    }
    next();
  };
}

function errorHandler(err, req, res, next) {
  console.error('[API Error]:', err);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
}

module.exports = {
  validateFields,
  errorHandler
};
