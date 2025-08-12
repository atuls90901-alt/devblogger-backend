const mongoose = require("mongoose");

const ConnectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URL, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    mongoose.connection.on("connected", () => {
      console.log("✅ MongoDB connected");
    });

  } catch (err) {
    console.error("❌ Error in DB connection:", err.message);
    process.exit(1); // Stop app if DB fails
  }
};

module.exports = ConnectDB;
