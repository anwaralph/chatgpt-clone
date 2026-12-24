const express = require("express");
const router = express.Router();

const {
    getConversations,
    postConversation
} = require("../controllers/chatController");

// GET: Fetch conversation history
router.get("/conversations", getConversations);

// POST: Send question and generate AI answer
router.post("/conversations", postConversation);

module.exports = router;