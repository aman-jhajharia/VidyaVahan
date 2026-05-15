/**
 * ============================================================
 * VidyaVahan — API Response Formatter
 * ============================================================
 * Standardized response format across ALL endpoints.
 * Ensures consistent structure for frontend consumption.
 * 
 * Success: { success: true, message, data, meta }
 * Error:   { success: false, message, errors }
 */

class ApiResponse {
  /**
   * Send a success response
   */
  static success(res, { statusCode = 200, message = 'Success', data = null, meta = null }) {
    const response = {
      success: true,
      message,
      data,
    };
    if (meta) response.meta = meta;
    return res.status(statusCode).json(response);
  }

  /**
   * Send an error response
   */
  static error(res, { statusCode = 500, message = 'Internal Server Error', errors = null }) {
    const response = {
      success: false,
      message,
    };
    if (errors) response.errors = errors;
    return res.status(statusCode).json(response);
  }

  /**
   * Send a paginated response
   */
  static paginated(res, { data, page, limit, total, message = 'Success' }) {
    return res.status(200).json({
      success: true,
      message,
      data,
      meta: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }
}

module.exports = ApiResponse;
