const jwt = require("jsonwebtoken");
const Post = require("../model/postmodel");

// Helper to build full URL
const buildFullUrl = (req, fileName) => {
  if (!fileName) return null;
  const fullUrl = `${req.protocol}://${req.get("host")}`;
  return `${fullUrl}/uploads/${fileName.replace(/^\/uploads\//, "")}`;
};

// Map a post with full URLs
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

// Create Post
exports.createPost = async (req, res) => {
  try {
    const { title, content } = req.body;

    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "No token provided" });

    let decoded;
    try {
      decoded = jwt.verify(token, "abcd");
    } catch (err) {
      return res.status(403).json({ message: "Invalid token", error: err.message });
    }

    if (!title || !content) {
      return res.status(400).json({ message: "Title and content are required" });
    }

    const newPost = new Post({
      title,
      content,
      image: req.file ? req.file.filename : null, // ✅ only store filename
      author: decoded.id,
    });

    await newPost.save();
    res.status(201).json(mapPostWithFullUrls(req, newPost));
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// Get All Posts
exports.getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("author", "name email photo")
      .populate("comments.user", "name email photo")
      .sort({ createdAt: -1 });

    res.json(posts.map((p) => mapPostWithFullUrls(req, p)));
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// Get My Posts
exports.getMyPosts = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "No token provided" });

    let decoded;
    try {
      decoded = jwt.verify(token, "abcd");
    } catch (err) {
      return res.status(403).json({ message: "Invalid token", error: err.message });
    }

    const posts = await Post.find({ author: decoded.id })
      .populate("author", "name email photo");

    res.json(posts.map((p) => mapPostWithFullUrls(req, p)));
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// Update Post
exports.updatePost = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "No token provided" });

    let decoded;
    try {
      decoded = jwt.verify(token, "abcd");
    } catch (err) {
      return res.status(403).json({ message: "Invalid token", error: err.message });
    }

    const { title, content } = req.body;
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.author.toString() !== decoded.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    post.title = title || post.title;
    post.content = content || post.content;
    if (req.file) post.image = req.file.filename; // ✅ store only filename

    await post.save();
    res.json({ message: "Post updated successfully", post: mapPostWithFullUrls(req, post) });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
