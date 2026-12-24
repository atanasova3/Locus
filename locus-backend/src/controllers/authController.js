const {
  startRegistration,
  resendRegistrationCode,
  verifyRegistration,
  loginUser,
} = require("../services/authService");
const { sendError } = require("../utils/httpError");

const text = (value) => (typeof value === "string" ? value : "");

exports.register = async (req, res) => {
  const { username, email, password } = req.body || {};
  if (!text(username).trim() || !text(email).trim() || !text(password)) {
    return res.status(400).json({ error: "Please fill in all fields." });
  }

  try {
    res.json(await startRegistration({ username: username.trim().slice(0, 60), email, password }));
  } catch (error) {
    sendError(res, error, { label: "REGISTER ERROR:", message: error.message });
  }
};

exports.verify = async (req, res) => {
  const { registrationId, code } = req.body || {};
  if (!text(registrationId) || !text(code)) {
    return res.status(400).json({ error: "Missing registration id or code" });
  }

  try {
    res.json(await verifyRegistration({ registrationId, code }));
  } catch (error) {
    sendError(res, error, { label: "VERIFY ERROR:", message: error.message });
  }
};

exports.resend = async (req, res) => {
  const { registrationId } = req.body || {};
  if (!text(registrationId)) return res.status(400).json({ error: "Missing registration id" });

  try {
    res.json(await resendRegistrationCode({ registrationId }));
  } catch (error) {
    sendError(res, error, { label: "RESEND ERROR:", message: error.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!text(email) || !text(password))
    return res.status(400).json({ error: "Missing email or password" });

  try {
    res.json(await loginUser({ email, password }));
  } catch (error) {
    sendError(res, error, { label: "LOGIN ERROR:", message: error.message });
  }
};
