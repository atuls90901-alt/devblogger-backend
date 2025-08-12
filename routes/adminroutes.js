const express = require("express");
const { getAllUsers, blockUser, deleteUser, deleteAnyPost } = require("../controller/admincontroller");

const adminrouter = express.Router();

adminrouter.get("/users", getAllUsers);
adminrouter.put("/block/:id", blockUser);
adminrouter.delete("/user/:id", deleteUser);
adminrouter.delete("/post/:id", deleteAnyPost);

module.exports = adminrouter;
