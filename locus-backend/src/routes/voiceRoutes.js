const express = require("express");
const { speak, status, transcribe } = require("../controllers/voiceController");
const { requireUser } = require("../middleware/requireUser");
const { limits } = require("../middleware/rateLimit");

const router = express.Router();

router.get("/status", status);
router.post("/speak", requireUser(), limits.speak, speak);
router.post("/transcribe", requireUser(), limits.transcribe, transcribe);

module.exports = router;
