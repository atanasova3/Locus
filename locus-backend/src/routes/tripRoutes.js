const router = require("express").Router();
const { generate, chat, chatStream } = require("../controllers/tripController");
const savedTrips = require("../controllers/savedTripsController");
const { requireUser } = require("../middleware/requireUser");
const { limits } = require("../middleware/rateLimit");

router.use(requireUser());

router.post("/generate", limits.generate, generate);
router.post("/chat", limits.chat, chat);
router.post("/chat/stream", limits.chat, chatStream);
router.get("/saved", limits.sync, savedTrips.list);
router.put("/saved", limits.sync, savedTrips.sync);

module.exports = router;
