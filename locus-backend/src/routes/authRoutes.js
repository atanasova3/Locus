const express = require("express");

const {
  register,
  verify,
  resend,
  login,
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", register);
router.post("/register/verify", verify);
router.post("/register/resend", resend);
router.post("/login", login);

module.exports = router;
