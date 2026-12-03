const router = require("express").Router();
const { generate, chat, chatStream } = require("../controllers/tripController");

router.post("/generate", generate);
router.post("/chat", chat);
router.post("/chat/stream", chatStream);

module.exports = router;
