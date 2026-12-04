const router = require("express").Router();
const { narrate } = require("../controllers/guideController");

router.post("/narrate", narrate);

module.exports = router;
