const mongoose = require('mongoose');
const Claim = require('../models/Claim');
const Item = require('../models/Item');
const { createNotification } = require('../utils/notificationHelper');

/**
 * Helper to check valid ObjectId
 */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * @desc    Submit a claim for a FOUND item
 * @route   POST /api/claims
 * @access  Private
 */
const createClaim = async (req, res) => {
  try {
    const { itemId, message } = req.body;

    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: 'Item ID is required'
      });
    }

    if (!isValidObjectId(itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format'
      });
    }

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Claim message is required'
      });
    }

    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Claim message must be at least 10 characters long'
      });
    }

    if (trimmedMessage.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Claim message cannot exceed 500 characters'
      });
    }

    // Find the target item
    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    // Rule: Only FOUND items can be claimed
    if (item.type !== 'FOUND') {
      return res.status(400).json({
        success: false,
        message: 'Only FOUND items can be claimed'
      });
    }

    // Rule: Item must be ACTIVE
    if (item.status !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        message: 'This item is no longer available for claims'
      });
    }

    // Rule: Claimant cannot claim their own item
    if (item.user.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot claim your own item'
      });
    }

    // Rule: Prevent duplicate pending claim from the same user on the same item
    const existingPendingClaim = await Claim.findOne({
      item: item._id,
      claimant: req.user.id,
      status: 'PENDING'
    });

    if (existingPendingClaim) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted a claim for this item'
      });
    }

    // Create claim
    const claim = await Claim.create({
      item: item._id,
      claimant: req.user.id,
      owner: item.user,
      message: trimmedMessage,
      status: 'PENDING'
    });

    const populatedClaim = await Claim.findById(claim._id)
      .populate('item', 'title type status category location images')
      .populate('claimant', 'name email phone profileImage')
      .populate('owner', 'name email phone profileImage');

    // Notify item owner
    const io = req.app.get('io');
    createNotification(io, {
      recipient: item.user,
      sender: req.user.id,
      type: 'NEW_CLAIM',
      title: 'New Claim Received',
      message: `${req.user.name || 'Someone'} submitted a claim for "${item.title}".`,
      link: `/items/${item._id}/claims`
    });

    return res.status(201).json({
      success: true,
      message: 'Claim submitted successfully',
      data: populatedClaim
    });
  } catch (error) {
    console.error('Create claim error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error submitting claim'
    });
  }
};

/**
 * @desc    Get all claims submitted by the current authenticated user
 * @route   GET /api/claims/my-claims
 * @access  Private
 */
const getMyClaims = async (req, res) => {
  try {
    const { page, limit } = req.query;

    let pageNum = parseInt(page, 10);
    if (isNaN(pageNum) || pageNum < 1) pageNum = 1;

    let limitNum = parseInt(limit, 10);
    if (isNaN(limitNum) || limitNum < 1) limitNum = 10;
    else if (limitNum > 100) limitNum = 100;

    const skip = (pageNum - 1) * limitNum;
    const query = { claimant: req.user.id };

    const [total, claims] = await Promise.all([
      Claim.countDocuments(query),
      Claim.find(query)
        .populate('item', 'title type status category location images')
        .populate('owner', 'name email phone profileImage')
        .populate('claimant', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
    ]);

    const totalPages = Math.ceil(total / limitNum) || 0;

    return res.status(200).json({
      success: true,
      message: 'User claims fetched successfully',
      count: claims.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalItems: total,
        totalPages: totalPages
      },
      data: claims
    });
  } catch (error) {
    console.error('Get my claims error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching your claims'
    });
  }
};

/**
 * @desc    Get all claims submitted for a specific item (owner or admin only)
 * @route   GET /api/claims/item/:itemId
 * @access  Private
 */
const getItemClaims = async (req, res) => {
  try {
    const { itemId } = req.params;

    if (!isValidObjectId(itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format'
      });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    // Check authorization: must be owner or ADMIN
    if (item.user.toString() !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view claims for this item'
      });
    }

    const claims = await Claim.find({ item: item._id })
      .populate('claimant', 'name email phone profileImage')
      .populate('owner', 'name email')
      .populate('item', 'title type status category location images')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: 'Item claims fetched successfully',
      count: claims.length,
      item: {
        _id: item._id,
        title: item.title,
        type: item.type,
        status: item.status,
        category: item.category,
        location: item.location,
        images: item.images
      },
      data: claims
    });
  } catch (error) {
    console.error('Get item claims error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching item claims'
    });
  }
};

/**
 * @desc    Approve a claim (owner or admin only)
 * @route   PUT /api/claims/:id/approve
 * @access  Private
 */
const approveClaim = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid claim ID format'
      });
    }

    const claim = await Claim.findById(id);
    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found'
      });
    }

    // Check authorization: must be owner of item or ADMIN
    if (claim.owner.toString() !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to approve this claim'
      });
    }

    if (claim.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Claim is already ${claim.status.toLowerCase()}`
      });
    }

    const item = await Item.findById(claim.item);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Associated item not found'
      });
    }

    if (item.type !== 'FOUND') {
      return res.status(400).json({
        success: false,
        message: 'Only FOUND items can have claims approved'
      });
    }

    if (item.status !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        message: `Item is already ${item.status.toLowerCase()}`
      });
    }

    // 1. Approve this claim
    claim.status = 'APPROVED';
    await claim.save();

    // 2. Mark item as CLAIMED
    item.status = 'CLAIMED';
    await item.save();

    // 3. Automatically reject all other pending claims for this item
    await Claim.updateMany(
      {
        item: item._id,
        _id: { $ne: claim._id },
        status: 'PENDING'
      },
      {
        $set: { status: 'REJECTED' }
      }
    );

    const populatedClaim = await Claim.findById(claim._id)
      .populate('item', 'title type status category location images')
      .populate('claimant', 'name email phone profileImage')
      .populate('owner', 'name email phone profileImage');

    // Notify claimant that their claim was approved
    const io = req.app.get('io');
    createNotification(io, {
      recipient: claim.claimant,
      sender: req.user.id,
      type: 'CLAIM_ACCEPTED',
      title: 'Claim Approved!',
      message: `Your claim for "${item.title}" was approved by the founder.`,
      link: `/items/${item._id}`
    });

    return res.status(200).json({
      success: true,
      message: 'Claim approved successfully',
      data: populatedClaim
    });
  } catch (error) {
    console.error('Approve claim error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error approving claim'
    });
  }
};

/**
 * @desc    Reject a claim (owner or admin only)
 * @route   PUT /api/claims/:id/reject
 * @access  Private
 */
const rejectClaim = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid claim ID format'
      });
    }

    const claim = await Claim.findById(id);
    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found'
      });
    }

    // Check authorization: must be owner of item or ADMIN
    if (claim.owner.toString() !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reject this claim'
      });
    }

    if (claim.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Claim is already ${claim.status.toLowerCase()}`
      });
    }

    claim.status = 'REJECTED';
    await claim.save();

    const populatedClaim = await Claim.findById(claim._id)
      .populate('item', 'title type status category location images')
      .populate('claimant', 'name email phone profileImage')
      .populate('owner', 'name email phone profileImage');

    // Notify claimant that their claim was rejected
    const io = req.app.get('io');
    const itemTitle = populatedClaim.item ? populatedClaim.item.title : 'the item';
    createNotification(io, {
      recipient: claim.claimant,
      sender: req.user.id,
      type: 'CLAIM_REJECTED',
      title: 'Claim Update',
      message: `Your claim for "${itemTitle}" was not approved.`,
      link: `/dashboard`
    });

    return res.status(200).json({
      success: true,
      message: 'Claim rejected successfully',
      data: populatedClaim
    });
  } catch (error) {
    console.error('Reject claim error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error rejecting claim'
    });
  }
};

/**
 * @desc    Get claim by ID (claimant, owner, or admin only)
 * @route   GET /api/claims/:id
 * @access  Private
 */
const getClaimById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid claim ID format'
      });
    }

    const claim = await Claim.findById(id)
      .populate('item', 'title type status category location images')
      .populate('claimant', 'name email phone profileImage')
      .populate('owner', 'name email phone profileImage');

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found'
      });
    }

    const isClaimant = claim.claimant._id.toString() === req.user.id;
    const isOwner = claim.owner._id.toString() === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isClaimant && !isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this claim'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Claim fetched successfully',
      data: claim
    });
  } catch (error) {
    console.error('Get claim by ID error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching claim'
    });
  }
};

module.exports = {
  createClaim,
  getMyClaims,
  getItemClaims,
  approveClaim,
  rejectClaim,
  getClaimById
};
