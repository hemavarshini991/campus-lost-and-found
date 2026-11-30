const Claim = require("../models/claim");
const Item = require("../models/Item");
const Notification = require("../models/notification");
const mongoose = require("mongoose");

// ==========================================
// CREATE CLAIM
// ==========================================
const createClaim = async (req, res) => {
    try {
        const { itemId, message } = req.body;

        if (!mongoose.Types.ObjectId.isValid(itemId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter a claim message"
            });
        }

        const item = await Item.findById(itemId);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        // Safely extract the item owner's ID
        const itemOwnerId = item.reportedBy?._id
            ? item.reportedBy._id.toString()
            : item.reportedBy?.toString();

        // Safely extract the logged-in user's ID
        const loggedInUserId = req.user?._id
            ? req.user._id.toString()
            : req.user?.id?.toString();

        if (!itemOwnerId || !loggedInUserId) {
            return res.status(400).json({
                success: false,
                message: "Unable to verify item ownership"
            });
        }

        // Prevent claiming your own item
        if (itemOwnerId === loggedInUserId) {
            return res.status(403).json({
                success: false,
                message: "You cannot claim your own item"
            });
        }

        // Allow claims while active OR under progress
        if (!["active", "under_progress"].includes(item.status)) {
            return res.status(400).json({
                success: false,
                message: "This item is no longer available for claiming"
            });
        }

        // Prevent duplicate active claims by the same user
        const existingClaim = await Claim.findOne({
            item: itemId,
            requestedBy: loggedInUserId,
            status: { $in: ["pending", "approved"] }
        });

        if (existingClaim) {
            return res.status(409).json({
                success: false,
                message: "You already have an active claim for this item"
            });
        }

        const newClaim = await Claim.create({
            item: itemId,
            requestedBy: loggedInUserId,
            itemOwner: itemOwnerId,
            message: message.trim()
        });

        await Notification.create({
            recipient: itemOwnerId,
            sender: loggedInUserId,
            type: "claim_request",
            title: "New Claim Request",
            message: "Someone has requested to claim your reported item.",
            relatedItem: item._id,
            relatedClaim: newClaim._id
        });

        return res.status(201).json({
            success: true,
            message: "Claim request submitted successfully",
            claim: newClaim
        });

    } catch (error) {
        console.error("Create claim error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};


// ==========================================
// GET CLAIMS RECEIVED
// ==========================================
const getReceivedClaims = async (req, res) => {
    try {
        const claims = await Claim.find({
            itemOwner: req.user.id
        })
        .populate("requestedBy", "fullName PRN")
        .populate(
            "item",
            "title description location type status handoverMethod receptionSubmitted"
        )
        .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: claims.length,
            claims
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
// APPROVE CLAIM
// ==========================================
const approveClaim = async (req, res) => {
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

        if (claim.itemOwner.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to approve this claim"
            });
        }

        if (claim.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This claim has already been processed"
            });
        }

        const item = await Item.findById(claim.item);

        if (!item || !["active", "under_progress"].includes(item.status)) {
            return res.status(400).json({
                success: false,
                message: "This item is no longer available"
            });
        }

        // Approve this claimant independently.
        // Other pending and approved claims are NOT affected.
        claim.status = "approved";
        await claim.save();

        // Item remains under progress while one or more claims are approved.
        item.status = "under_progress";
        await item.save();

        res.status(200).json({
            success: true,
            message: "Claim approved successfully",
            claim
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
// REJECT CLAIM
// ==========================================
const rejectClaim = async (req, res) => {
    try {
        const { id } = req.params;
        const { responseMessage } = req.body || {};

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

        if (claim.itemOwner.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to reject this claim"
            });
        }

        // Permit rejecting an individual pending OR approved claim.
        if (!["pending", "approved"].includes(claim.status)) {
            return res.status(400).json({
                success: false,
                message: "This claim has already been rejected"
            });
        }

        const item = await Item.findById(claim.item);

        if (!item || item.status === "recovered" || item.status === "closed") {
            return res.status(400).json({
                success: false,
                message: "This case is already closed"
            });
        }

        // Reject the individual claim.
        claim.status = "rejected";

        // Rejection explanation is optional.
        claim.responseMessage = responseMessage
            ? responseMessage.trim()
            : "";

        // Reset this claim's resolution confirmations.
        claim.ownerConfirmedResolution = false;
        claim.claimantConfirmedResolution = false;
        claim.resolutionMethod = null;
        claim.resolutionConfirmedAt = null;

        await claim.save();

        // If another approved claim exists, keep the item in progress.
        const remainingApproved = await Claim.findOne({
            item: claim.item,
            status: "approved"
        });

        item.status = remainingApproved ? "under_progress" : "active";
        await item.save();

        return res.status(200).json({
            success: true,
            message: "Claim rejected successfully",
            claim
        });

    } catch (error) {
        console.error("Reject claim error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};

// ==========================================
// ITEM OWNER SHARES CONTACT
// ==========================================
const shareContact = async (req, res) => {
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

        if (claim.itemOwner.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to share contact details"
            });
        }

        if (claim.status !== "approved") {
            return res.status(400).json({
                success: false,
                message: "Approve the claim before sharing contact details"
            });
        }

        claim.finderContactShared = true;
        await claim.save();

        res.status(200).json({
            success: true,
            message: "Contact sharing permission granted"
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
// CLAIMANT SHARES CONTACT
// ==========================================
const shareMyContact = async (req, res) => {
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

        if (claim.requestedBy.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to share contact details"
            });
        }

        if (claim.status !== "approved") {
            return res.status(400).json({
                success: false,
                message: "The claim must be approved first"
            });
        }

        claim.claimantContactShared = true;
        await claim.save();

        res.status(200).json({
            success: true,
            message: "Your contact sharing permission has been granted"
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
// GET SHARED CONTACT
// ==========================================
const getSharedContact = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid claim ID"
            });
        }

        const claim = await Claim.findById(id)
            .populate("requestedBy", "fullName phone email")
            .populate("itemOwner", "fullName phone email");

        if (!claim) {
            return res.status(404).json({
                success: false,
                message: "Claim not found"
            });
        }

        const userId = req.user.id;

        const isFinder = claim.itemOwner._id.toString() === userId;
        const isClaimant = claim.requestedBy._id.toString() === userId;

        if (!isFinder && !isClaimant) {
            return res.status(403).json({
                success: false,
                message: "You are not part of this claim"
            });
        }

        if (claim.status !== "approved") {
            return res.status(400).json({
                success: false,
                message: "Claim must be approved first"
            });
        }

        if (!claim.finderContactShared || !claim.claimantContactShared) {
            return res.status(403).json({
                success: false,
                message: "Both students must agree to share contact details"
            });
        }

        const contact = isFinder
            ? claim.requestedBy
            : claim.itemOwner;

        res.status(200).json({
            success: true,
            message: "Contact details retrieved successfully",
            contact: {
                fullName: contact.fullName,
                phone: contact.phone,
                email: contact.email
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
// GET MY CLAIMS
// ==========================================
const getMyClaims = async (req, res) => {
    try {
        const claims = await Claim.find({
            requestedBy: req.user.id
        })
        .populate(
            "item",
            "title description location type status handoverMethod receptionSubmitted"
        )
        .populate("itemOwner", "fullName")
        .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: claims.length,
            claims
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
// MUTUAL RESOLUTION CONFIRMATION
// ==========================================
const confirmClaimResolution = async (req, res) => {
    try {
        const { id } = req.params;
        const { resolutionMethod } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid claim ID"
            });
        }

        if (!["direct", "reception"].includes(resolutionMethod)) {
            return res.status(400).json({
                success: false,
                message: "Select a valid resolution method"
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
                message: "Only approved claims can be resolved"
            });
        }

        const isOwner = claim.itemOwner.toString() === req.user.id;
        const isClaimant = claim.requestedBy.toString() === req.user.id;

        if (!isOwner && !isClaimant) {
            return res.status(403).json({
                success: false,
                message: "You are not part of this claim"
            });
        }

        const item = await Item.findById(claim.item);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        if (item.status === "recovered" || item.status === "closed") {
            return res.status(400).json({
                success: false,
                message: "This item has already been resolved"
            });
        }

        if (item.status !== "under_progress") {
            return res.status(400).json({
                success: false,
                message: "This item is not under progress"
            });
        }

        // Both participants must agree on the same method.
        if (
            claim.resolutionMethod &&
            claim.resolutionMethod !== resolutionMethod
        ) {
            return res.status(409).json({
                success: false,
                message: "Both participants must select the same resolution method"
            });
        }

        claim.resolutionMethod = resolutionMethod;

        if (isOwner) {
            claim.ownerConfirmedResolution = true;
        }

        if (isClaimant) {
            claim.claimantConfirmedResolution = true;
        }

        // Only finalize when BOTH have confirmed.
        if (
            claim.ownerConfirmedResolution &&
            claim.claimantConfirmedResolution
        ) {
            claim.resolutionConfirmedAt = new Date();

            item.status = "recovered";
            item.resolutionMethod = resolutionMethod;
            item.recoveredAt = new Date();

            if (resolutionMethod === "reception") {
                item.collectedAt = new Date();
            }

            await item.save();

            // Other active claims remain independently recorded,
            // but they cannot resolve an already recovered item.
        }

        await claim.save();

        res.status(200).json({
            success: true,
            message:
                claim.ownerConfirmedResolution &&
                claim.claimantConfirmedResolution
                    ? "Both participants confirmed. Case resolved."
                    : "Your confirmation has been saved. Waiting for the other participant.",
            claim,
            itemStatus: item.status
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
    createClaim,
    getReceivedClaims,
    approveClaim,
    rejectClaim,
    shareContact,
    getMyClaims,
    getSharedContact,
    shareMyContact,
    confirmClaimResolution
};