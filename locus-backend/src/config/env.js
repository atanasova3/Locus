const path = require("path");
const dotenv = require("dotenv");

// .env.local wins over .env
dotenv.config({ path: path.resolve(__dirname, "../../.env.local"), quiet: true });
dotenv.config({ path: path.resolve(__dirname, "../../.env"), quiet: true });
