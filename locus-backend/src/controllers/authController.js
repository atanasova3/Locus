const {
  startRegistration,
  resendRegistrationCode,
  verifyRegistration,
  loginUser,
} = require("../services/authService");

function sendError(res, error, label) {
  console.error(label, error.message);
  return res.status(error.statusCode || 500).json({
    error: error.message || "Internal server error",
  });
}

async function register(req, res) {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const result = await startRegistration({ username, email, password });
    return res.status(200).json(result);
  } catch (error) {
    return sendError(res, error, "Error registering user:");
  }
}

async function verify(req, res) {
  const { registrationId, code } = req.body;

  if (!registrationId || !code) {
    return res.status(400).json({ error: "Missing registration id or code" });
  }

  try {
    return res.status(200).json(await verifyRegistration({ registrationId, code }));
  } catch (error) {
    return sendError(res, error, "Error verifying code:");
  }
}

async function resend(req, res) {
  if (!req.body.registrationId) {
    return res.status(400).json({ error: "Missing registration id" });
  }

  try {
    return res.status(200).json(await resendRegistrationCode({ registrationId: req.body.registrationId }));
  } catch (error) {
    return sendError(res, error, "Error resending code:");
  }
}

async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const result = await loginUser({
      email,
      password,
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error("Error logging in user:", error);

    return res.status(error.statusCode || 500).json({
      error: error.message || "Internal server error",
    });
  }
}

module.exports = {
  register,
  verify,
  resend,
  login,
};
