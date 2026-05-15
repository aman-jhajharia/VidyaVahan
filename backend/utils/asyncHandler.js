/**
 * ============================================================
 * VidyaVahan — Async Handler Utility
 * ============================================================
 * Wraps async route handlers to catch errors automatically.
 * Eliminates repetitive try/catch blocks in every controller.
 * 
 * USAGE:
 *   router.get('/route', asyncHandler(async (req, res) => { ... }));
 * 
 * Any thrown error is automatically forwarded to Express error middleware.
 */

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
