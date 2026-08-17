const express = require('express');
const router = express.Router();
const {
  createClaim,
  getMyClaims,
  getItemClaims,
  approveClaim,
  rejectClaim,
  getClaimById
} = require('../controllers/claimController');
const { protect } = require('../middleware/authMiddleware');

// All claim routes are protected by JWT
router.post('/', protect, createClaim);
router.get('/my-claims', protect, getMyClaims);
router.get('/item/:itemId', protect, getItemClaims);
router.get('/:id', protect, getClaimById);
router.put('/:id/approve', protect, approveClaim);
router.put('/:id/reject', protect, rejectClaim);

module.exports = router;
