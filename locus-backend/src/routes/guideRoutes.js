const router = require("express").Router();
const { narrate } = require("../controllers/guideController");
const { requireUser } = require("../middleware/requireUser");
const { limits } = require("../middleware/rateLimit");

router.post("/narrate", requireUser(), limits.guide, narrate);

module.exports = router;
