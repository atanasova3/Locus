const router = require("express").Router();
const { speak, status, transcribe } = require("../controllers/voiceController");

router.get("/status", status);
router.post("/speak", speak);
router.post("/transcribe", transcribe);

module.exports = router;
