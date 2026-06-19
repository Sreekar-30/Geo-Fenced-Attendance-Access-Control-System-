const authMiddleware = (req, res, next) => {
  // For now just allow all requests
  next();
};

module.exports = authMiddleware;