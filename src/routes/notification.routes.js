const express = require("express");
const router = express.Router();

const {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead
} = require("../controllers/notification.controller");

const { protect } = require("../middleware/auth.middleware");

// Get all notifications
router.get("/", protect, getNotifications);

// Mark all notifications as read
router.patch("/read-all", protect, markAllNotificationsRead);

// Mark a specific notification as read
router.patch("/:id/read", protect, markNotificationRead);

module.exports = router;