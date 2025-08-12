const jwt = require("jsonwebtoken");
const User = require("../model/usermodel");
const Post = require("../model/postmodel");

// Helper to verify admin
const verifyAdmin = (req) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) throw new Error("No token provided");

  const decoded = jwt.verify(token, "abcd"); // ✅ Match login controller
  if (decoded.role !== "admin") throw new Error("Access denied");
  return decoded;
};

// Get All Users
exports.getAllUsers = async (req, res) => {
  try {
    verifyAdmin(req);
    const users = await User.find().select("-password");
    res.json(users);
  } catch (err) {
    res.status(403).json({ message: err.message });
  }
};

// Block/Unblock User
exports.blockUser = async (req, res) => {
  try {
    const decoded = verifyAdmin(req);

    // ✅ Prevent admin from blocking themselves
    if (req.params.id === decoded.id) {
      return res.status(400).json({ message: "You cannot block yourself" });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.isBlocked = !user.isBlocked;
    await user.save();
    res.json({ message: `User ${user.isBlocked ? "blocked" : "unblocked"} successfully` });
  } catch (err) {
    res.status(403).json({ message: err.message });
  }
};

// Delete User and Posts
exports.deleteUser = async (req, res) => {
  try {
    const decoded = verifyAdmin(req);

    // ✅ Prevent admin from deleting themselves
    if (req.params.id === decoded.id) {
      return res.status(400).json({ message: "You cannot delete your own account" });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    await Post.deleteMany({ author: req.params.id });
    res.json({ message: "User and their posts deleted successfully" });
  } catch (err) {
    res.status(403).json({ message: err.message });
  }
};

// Delete Any Post
exports.deleteAnyPost = async (req, res) => {
  try {
    verifyAdmin(req);
    const post = await Post.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    res.json({ message: "Post deleted successfully by admin" });
  } catch (err) {
    res.status(403).json({ message: err.message });
  }
};
