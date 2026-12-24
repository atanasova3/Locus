// Error with an HTTP status
function httpError(message, statusCode = 400, extra = {}) {
  const error = new Error(message);
  error.statusCode = statusCode;
  Object.assign(error, extra);
  return error;
}

function statusOf(error) {
  const status = Number(error?.statusCode || error?.status);
  return status >= 400 && status < 600 ? status : 500;
}

// Unexpected errors stay vague
function sendError(res, error, { label, message = "Something went wrong" } = {}) {
  const status = statusOf(error);
  console.error(label || "ERROR:", error?.message || error);
  const body = { error: message };
  if (status < 500 || error?.statusCode || error?.status || error?.expose) {
    body.detail = error.message;
  }
  if (error?.code) body.code = error.code;
  return res.status(status).json(body);
}

module.exports = { httpError, statusOf, sendError };
