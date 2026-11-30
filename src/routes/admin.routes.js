const express = require("express");
const router = express.Router();

const { protect, authorizeRoles } = require("../middleware/auth.middleware");

const {
    getAdminStats,
    getPendingFoundItems,
    approveFoundItem,
    rejectFoundItem
} = require("../controllers/admin.controller");

// Protect all admin routes
router.use(protect);
router.use(authorizeRoles("admin"));

// Dashboard statistics
router.get("/stats", getAdminStats);

// Admin dashboard test
router.get("/dashboard", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to the Admin Dashboard",
        admin: req.user
    });
});

// Pending Found items
router.get("/pending-found", getPendingFoundItems);

// Approve
router.patch("/approve/:id", approveFoundItem);

// Reject
router.patch("/reject/:id", rejectFoundItem);

module.exports = router;