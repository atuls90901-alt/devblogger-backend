const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config(); // Load .env variables locally

const ConnectDB = require("./config/db");
const useroutrs = require("./routes/useroutrs");
const postroutes = require("./routes/postroutes");
const adminroutes = require("./routes/adminroutes");

const app = express();

// ✅ Connect to MongoDB
ConnectDB();

app.use(cors());
app.use(express.json());

// ✅ Serve uploads folder
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ✅ Routes
app.use("/", useroutrs);
app.use("/", postroutes);
app.use("/", adminroutes);

// ✅ Port for local and Render deployment
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
