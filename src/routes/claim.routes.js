const express = require("express");

const router = express.Router();

const {
    createClaim,
    getReceivedClaims,
    approveClaim,
    rejectClaim,
    shareContact,
    shareMyContact,
    getSharedContact,
    getMyClaims,
    confirmClaimResolution
} = require("../controllers/claim.controller");

const { protect } = require("../middleware/auth.middleware");

router.post("/", protect, createClaim);

router.get("/received", protect, getReceivedClaims);

router.get("/my-claims", protect, getMyClaims);

router.patch("/:id/approve", protect, approveClaim);

router.patch("/:id/reject", protect, rejectClaim);

router.patch("/:id/share-contact", protect, shareContact);

router.patch("/:id/share-my-contact", protect, shareMyContact);

router.get("/:id/contact", protect, getSharedContact);

// Mutual resolution for a specific claim
router.patch("/:id/confirm-resolution", protect, confirmClaimResolution);

module.exports = router;