const Message = require("../models/message");
const Claim = require("../models/claim");
const mongoose = require("mongoose");

// Send a message
const sendMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid claim ID"
            });
        }

        if (!content || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Message cannot be empty"
            });
        }

        if (content.trim().length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Message cannot exceed 2000 characters"
            });
        }

        const claim = await Claim.findById(id);

        if (!claim) {
            return res.status(404).json({
                success: false,
                message: "Claim not found"
            });
        }

        // Chat is allowed only for approved claims
        if (claim.status !== "approved") {
            return res.status(400).json({
                success: false,
                message: "Chat is available only for approved claims"
            });
        }

        const userId = req.user.id;

        const isOwner = claim.itemOwner.toString() === userId;
        const isClaimant = claim.requestedBy.toString() === userId;

        if (!isOwner && !isClaimant) {
            return res.status(403).json({
                success: false,
                message: "You are not part of this claim"
            });
        }

        const receiver = isOwner
            ? claim.requestedBy
            : claim.itemOwner;

        const newMessage = await Message.create({
            claim: claim._id,
            sender: userId,
            receiver,
            content: content.trim()
        });

        await newMessage.populate("sender", "fullName");

        res.status(201).json({
            success: true,
            message: "Message sent successfully",
            data: newMessage
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};


// Get messages for a claim
const getMessages = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid claim ID"
            });
        }

        const claim = await Claim.findById(id);

        if (!claim) {
            return res.status(404).json({
                success: false,
                message: "Claim not found"
            });
        }

        if (claim.status !== "approved") {
            return res.status(400).json({
                success: false,
                message: "Chat is available only for approved claims"
            });
        }

        const userId = req.user.id;

        const isOwner = claim.itemOwner.toString() === userId;
        const isClaimant = claim.requestedBy.toString() === userId;

        if (!isOwner && !isClaimant) {
            return res.status(403).json({
                success: false,
                message: "You are not part of this claim"
            });
        }

        const messages = await Message.find({
            claim: claim._id
        })
        .populate("sender", "fullName")
        .sort({ createdAt: 1 });

        // Mark messages sent by the other participant as read
        await Message.updateMany(
            {
                claim: claim._id,
                receiver: userId,
                isRead: false
            },
            {
                isRead: true
            }
        );

        res.status(200).json({
            success: true,
            count: messages.length,
            messages
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};


module.exports = {
    sendMessage,
    getMessages
};