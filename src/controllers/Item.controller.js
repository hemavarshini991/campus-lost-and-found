
const Item = require("../models/Item");
const mongoose = require("mongoose");

// ==========================================
// 1. CREATE A REPORT
// ==========================================

const createItem = async (req, res) => {
    try {
        const {
            title,
            description,
            type,
            category,
            location,
            date
        } = req.body;

        if (!["missing", "found"].includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item type"
            });
        }

        const image = req.file ? "/uploads/" + req.file.filename : null;

        const existingItem = await Item.findOne({
            title,
            description,
            type,
            category,
            location,
            date: new Date(date),
            image,
            reportedBy: req.user.id,
            status: "active"
        });

        if (existingItem) {
            return res.status(409).json({
                success: false,
                message: "You have already reported this item."
            });
        }

        const newItem = await Item.create({
            title,
            description,
            type,
            category,
            location,
            image,
            date,
            reportedBy: req.user.id,

            // Found reports require Admin approval
            approvalStatus: type === "found" ? "pending" : "approved"
        });

        res.status(201).json({
            success: true,
            message: type === "found"
                ? "Found item submitted for Admin approval"
                : "Item reported successfully",
            item: newItem
        });

    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};


// ==========================================
// 2. GET ALL ITEMS
// ==========================================

const getAllItems = async (req, res) => {
    try {
        const { type } = req.query;

        // Display only unresolved and approved reports
        const filter = {
            status: { $in: ["active", "under_progress"] },
            $or: [
                { type: "missing" },
                {
                    type: "found",
                    approvalStatus: "approved"
                }
            ]
        };

        if (type) {
            if (!["missing", "found"].includes(type)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid item type"
                });
            }

            filter.type = type;
        }

        const items = await Item.find(filter)
            .populate("reportedBy", "fullName PRN")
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
// 3. GET ITEM BY ID
// ==========================================

const getItemById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        const item = await Item.findById(id)
            .populate("reportedBy", "fullName PRN");

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        // Prevent public access to pending/rejected Found reports
        if (
            item.type === "found" &&
            item.approvalStatus !== "approved"
        ) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        res.status(200).json({
            success: true,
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
// 4. UPDATE ITEM
// ==========================================

const updateItem = async (req, res) => {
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

        if (item.reportedBy.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this item"
            });
        }

        const allowedFields = [
            "title",
            "description",
            "type",
            "category",
            "location",
            "date"
        ];

        let hasChanges = false;

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                item[field] = req.body[field];
                hasChanges = true;
            }
        }

        if (req.file) {
            item.image = "/uploads/" + req.file.filename;
            hasChanges = true;
        }

        if (!hasChanges) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            });
        }

        // Found reports require approval again after edits
        if (item.type === "found") {
            item.approvalStatus = "pending";
        } else {
            item.approvalStatus = "approved";
        }

        await item.save();

        res.status(200).json({
            success: true,
            message: item.type === "found"
                ? "Item updated and submitted for Admin approval"
                : "Item updated successfully",
            item
        });

    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};


// ==========================================
// 5. DELETE ITEM
// ==========================================

const deleteItem = async (req, res) => {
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

        if (item.reportedBy.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this item"
            });
        }

        await Item.findByIdAndDelete(id);

        res.status(200).json({
            success: true,
            message: "Item deleted successfully"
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
    createItem,
    getAllItems,
    getItemById,
    updateItem,
    deleteItem
};
