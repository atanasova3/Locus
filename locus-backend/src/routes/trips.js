const router = require("express").Router();
const { generate, chat } = require("../controllers/tripController");

router.post("/generate", generate);
router.post("/chat", chat);

module.exports = router;
