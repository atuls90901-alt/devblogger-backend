const express = require("express");
const { register, login } = require("../controller/blogcontoller");
const verifyToken = require("../middleware/auth");
const multer = require("multer");
const path = require("path");
const User = require("../model/usermodel");

const router = express.Router();

// Multer setup for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only images are allowed"));
    }
  },
});

// Register & Login
router.post("/register", upload.single("photo"), register);
router.post("/login", login);

// Get user profile
router.get("/api/user", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({
      ...user.toObject(),
      photo: user.photo ? `${req.protocol}://${req.get("host")}${user.photo}` : null
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Update user profile
router.patch("/api/user", verifyToken, upload.single("photo"), async (req, res) => {
  try {
    const { name, email } = req.body;
    const updateData = { name, email };

    if (req.file) {
      updateData.photo = `/uploads/${req.file.filename.replace(/\\/g, "/")}`;
    }

    const existingUser = await User.findOne({ email });
    if (existingUser && existingUser._id.toString() !== req.user.id) {
      return res.status(400).json({ message: "Email already in use" });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({
      message: "Profile updated successfully",
      user: {
        ...user.toObject(),
        photo: user.photo ? `${req.protocol}://${req.get("host")}${user.photo}` : null
      }
    });
  } catch (err) {
    if (err.message === "Only images are allowed") {
      return res.status(400).json({ message: err.message });
    }
    if (err.code === 11000) {
      return res.status(400).json({ message: "Email already in use" });
    }
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
