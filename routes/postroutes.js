const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const {
  createPost,
  getMyPosts,
  updatePost
} = require("../controller/postcontroller");
const Post = require("../model/postmodel");
const verifyToken = require("../middleware/auth");

const postrouter = express.Router();

// Multer setup for image upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const upload = multer({ storage });

// Helper: build full URLs for images
const buildFullUrl = (req, fileName) => {
  if (!fileName) return null;
  const fullUrl = `${req.protocol}://${req.get("host")}`;
  return `${fullUrl}/uploads/${fileName.replace(/^\/uploads\//, "")}`;
};

// Format post data with full URLs
const mapPostWithFullUrls = (req, post) => {
  const postObj = post.toObject();

  if (postObj.image) postObj.image = buildFullUrl(req, postObj.image);
  if (postObj.author?.photo) postObj.author.photo = buildFullUrl(req, postObj.author.photo);

  if (postObj.comments) {
    postObj.comments = postObj.comments.map((c) => {
      if (c.user?.photo) c.user.photo = buildFullUrl(req, c.user.photo);
      return c;
    });
  }

  return postObj;
};

// Create post
postrouter.post("/create", upload.single("image"), createPost);

// Get all posts
postrouter.get("/all", async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("author", "name email photo")
      .populate("comments.user", "name email photo")
      .sort({ createdAt: -1 });

    res.json(posts.map((p) => mapPostWithFullUrls(req, p)));
  } catch (err) {
    res.status(500).json({ message: "Error fetching posts", error: err.message });
  }
});

// Get my posts
postrouter.get("/my", getMyPosts);

// Update post
postrouter.put("/update/:id", upload.single("image"), updatePost);

// Delete post
postrouter.delete("/delete/:id", verifyToken, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await post.deleteOne();
    res.json({ message: "Post deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting post", error: err.message });
  }
});

// Get single post

postrouter.get("/blog/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid blog ID" });
    }

    const post = await Post.findById(req.params.id)
      .populate("author", "name email photo")
      .populate("comments.user", "name email photo");

    if (!post) return res.status(404).json({ message: "Post not found" });

    // ✅ Ensure full URLs for author photo, post image, and comment profile pics
    res.json(mapPostWithFullUrls(req, post));
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Like / unlike post
postrouter.post("/like/:id", verifyToken, async (req, res) => {
  const userId = req.user.id;

  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "Invalid blog ID" });
  }

  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const alreadyLiked = post.likes.includes(userId);
    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== userId);
    } else {
      post.likes.push(userId);
    }

    await post.save();
    res.json({ liked: !alreadyLiked, totalLikes: post.likes.length });
  } catch (err) {
    res.status(500).json({ message: "Error liking post", error: err.message });
  }
});

// Add comment
postrouter.post("/comment/:id", verifyToken, async (req, res) => {
  const userId = req.user.id;
  const { text } = req.body;

  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "Invalid blog ID" });
  }

  if (!text) {
    return res.status(400).json({ message: "Comment text is required" });
  }

  try {
    const post = await Post.findById(req.params.id)
      .populate("author", "name email photo")
      .populate("comments.user", "name email photo");

    if (!post) return res.status(404).json({ message: "Post not found" });

    post.comments.push({ user: userId, text });
    await post.save();

    const updatedPost = await Post.findById(req.params.id)
      .populate("author", "name email photo")
      .populate("comments.user", "name email photo");

    res.json({ message: "Comment added", comments: mapPostWithFullUrls(req, updatedPost).comments });
  } catch (err) {
    res.status(500).json({ message: "Error adding comment", error: err.message });
  }
});

module.exports = postrouter;
