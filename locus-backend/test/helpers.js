const path = require("path");

// Replace a module before anything requires it
function stubModule(relativePath, exports) {
  const file = require.resolve(path.join(__dirname, "..", relativePath));
  require.cache[file] = { id: file, filename: file, loaded: true, exports };
}

module.exports = { stubModule };
