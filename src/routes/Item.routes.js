
const express = require("express");
const router = express.Router();

const {
    createItem,
    getAllItems,
    getItemById,
    updateItem,
    deleteItem
} = require("../controllers/Item.controller");

const { protect } = require("../middleware/auth.middleware");
const upload = require("../middleware/upload");

// Create item
router.post("/", protect, upload.single("image"), createItem);

// Get all items
router.get("/", getAllItems);

// Get item by ID
router.get("/:id", getItemById);

// Update item
router.patch("/:id", protect, upload.single("image"), updateItem);

// Delete item
router.delete("/:id", protect, deleteItem);

module.exports = router;
