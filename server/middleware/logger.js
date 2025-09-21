function requestLogger(req, _res, next) {
  const ct = req.headers['content-type'] || '-';
  const len = req.headers['content-length'] || 0;
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ct=${ct} len=${len}`);
  next();
}

module.exports = { requestLogger };
