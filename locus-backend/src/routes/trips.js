const router = require("express").Router();
const { generate } = require("../controllers/tripController");
router.post("/generate", generate);
module.exports = router;