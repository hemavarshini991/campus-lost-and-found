const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema(
    {
        item: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Item",
            required: true
        },

        requestedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        itemOwner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        message: {
            type: String,
            required: true,
            trim: true
        },

        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        },

        responseMessage: {
            type: String,
            default: ""
        },

        finderContactShared: {
            type: Boolean,
            default: false
        },

        claimantContactShared: {
            type: Boolean,
            default: false
        },

        // Mutual resolution fields for THIS claim
        ownerConfirmedResolution: {
            type: Boolean,
            default: false
        },

        claimantConfirmedResolution: {
            type: Boolean,
            default: false
        },

        resolutionMethod: {
            type: String,
            enum: ["direct", "reception", null],
            default: null
        },

        resolutionConfirmedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

const Claim = mongoose.model("Claim", claimSchema);

module.exports = Claim;