const Item = require("../models/Item");
const mongoose = require("mongoose");

// ==========================================
// 0. GET ADMIN DASHBOARD STATISTICS
// ==========================================

const getAdminStats = async (req, res) =>    {
    try {
        const [
            pendingApprovals,
            totalMissing,
            totalFound,
            recoveredItems
        ] = await Promise.all([
            Item.countDocuments({
                type: "found",
                approvalStatus: "pending"
            }),

            Item.countDocuments({
                type: "missing"
            }),

            Item.countDocuments({
                type: "found",
                approvalStatus: "approved"
            }),

            Item.countDocuments({
                status: "recovered"
            })
        ]);

        res.status(200).json({
            success: true,
            stats: {
                pendingApprovals,
                totalMissing,
                totalFound,
                recoveredItems
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};


// ==========================================
// 1. GET PENDING FOUND ITEMS
// ==========================================

const getPendingFoundItems = async (req, res) => {
    try {
        const items = await Item.find({
            type: "found",
            approvalStatus: "pending"
        })
            .populate("reportedBy", "fullName PRN email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: items.length,
            items
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};


// ==========================================
// 2. APPROVE FOUND ITEM
// ==========================================

const approveFoundItem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        const item = await Item.findById(id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        if (item.type !== "found") {
            return res.status(400).json({
                success: false,
                message: "Only Found items can be approved"
            });
        }

        if (item.approvalStatus !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This item is not pending approval"
            });
        }

        item.approvalStatus = "approved";

        await item.save();

        res.status(200).json({
            success: true,
            message: "Found item approved successfully",
            item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};


// ==========================================
// 3. REJECT FOUND ITEM
// ==========================================

const rejectFoundItem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        const item = await Item.findById(id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        if (item.type !== "found") {
            return res.status(400).json({
                success: false,
                message: "Only Found items can be rejected"
            });
        }

        if (item.approvalStatus !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This item is not pending approval"
            });
        }

        item.approvalStatus = "rejected";

        await item.save();

        res.status(200).json({
            success: true,
            message: "Found item rejected",
            item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getAdminStats,
    getPendingFoundItems,
    approveFoundItem,
    rejectFoundItem
};