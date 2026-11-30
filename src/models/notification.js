
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        type: {
            type: String,
            required: true,
            enum: [
                "claim_request",
                "claim_approved",
                "claim_rejected",
                "contact_shared",
                "new_message",
                "item_recovered",
                "found_approved",
                "found_rejected",
                "general"
            ]
        },

        title: {
            type: String,
            required: true
        },

        message: {
            type: String,
            required: true
        },

        relatedItem: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Item",
            default: null
        },

        relatedClaim: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Claim",
            default: null
        },

        isRead: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Notification", notificationSchema);
