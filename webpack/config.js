const path = require("path");

module.exports = {
  port: process.env.PORT ? parseInt(process.env.PORT, 10) : 3200,
  publicPath: "/assets/",
  srcPath: path.join(__dirname, "../src")
};
