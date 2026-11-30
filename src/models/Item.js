
const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        type: {
            type: String,
            enum: ["missing", "found"],
            required: true
        },

        category: {
            type: String,
            required: true
        },

        location: {
            type: String,
            required: true
        },

        image: {
            type: String,
            default: null
        },

        date: {
            type: Date,
            required: true
        },

        // Admin approval for Found items
        approvalStatus: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "approved"
        },

        status: {
            type: String,
            enum: ["active", "under_progress", "recovered", "closed"],
            default: "active"
        },

        handoverMethod: {
            type: String,
            enum: ["direct", "reception"],
            default: null
        },

        recoveredAt: {
            type: Date,
            default: null
        },

        // Mutual resolution confirmation, tied to one approved claim
        resolutionMethod: {
            type: String,
            enum: ["direct", "reception"],
            default: null
        },

        resolutionClaim: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Claim",
            default: null
        },

        resolutionOwnerApproved: {
            type: Boolean,
            default: false
        },

        resolutionClaimantApproved: {
            type: Boolean,
            default: false
        },

        receptionSubmitted: {
            type: Boolean,
            default: false
        },

        collectedAt: {
            type: Date,
            default: null
        },

        reportedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

const Item = mongoose.model("Item", itemSchema);

module.exports = Item;
