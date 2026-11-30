const express = require("express");
const router = express.Router();

const {
    sendMessage,
    getMessages
} = require("../controllers/message.controller");

const { protect } = require("../middleware/auth.middleware");

// Send a message for a claim
router.post("/:id", protect, sendMessage);

// Get messages for a claim
router.get("/:id", protect, getMessages);

module.exports = router;