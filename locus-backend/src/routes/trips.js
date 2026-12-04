const router = require("express").Router();
const { generate, chat, chatStream } = require("../controllers/tripController");
const savedTrips = require("../controllers/savedTripsController");

router.post("/generate", generate);
router.post("/chat", chat);
router.post("/chat/stream", chatStream);
// The signed-in account's trips, shared by all of its devices.
router.get("/saved", savedTrips.list);
router.put("/saved", savedTrips.sync);

module.exports = router;
