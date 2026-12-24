const router = require("express").Router();
const { register, verify, resend, login } = require("../controllers/authController");
const { limits } = require("../middleware/rateLimit");

router.post("/register", limits.register, register);
router.post("/register/verify", limits.verify, verify);
router.post("/register/resend", limits.register, resend);
router.post("/login", limits.login, login);

module.exports = router;
