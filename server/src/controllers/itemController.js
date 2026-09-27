const mongoose = require('mongoose');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { uploadToCloudinary, deleteFromCloudinary } = require('../utils/cloudinaryHelper');

/**
 * Helper to check valid ObjectId
 */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * @desc    Upload standalone images to Cloudinary
 * @route   POST /api/items/upload
 * @access  Private
 */
const uploadImagesOnly = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No image files provided'
      });
    }

    const uploadPromises = req.files.map((file) =>
      uploadToCloudinary(file.buffer, file.originalname)
    );
    const uploadedUrls = await Promise.all(uploadPromises);

    return res.status(200).json({
      success: true,
      message: 'Images uploaded successfully',
      data: uploadedUrls
    });
  } catch (error) {
    console.error('Image upload error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error uploading images to Cloudinary'
    });
  }
};

/**
 * @desc    Create a new lost/found item (with optional image upload)
 * @route   POST /api/items
 * @access  Private
 */
const createItem = async (req, res) => {
  try {
    const { title, description, type, category, location, date, images } = req.body;

    // Validation
    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Title is required'
      });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Description is required'
      });
    }

    if (!type || !['LOST', 'FOUND'].includes(type.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: 'Type must be either LOST or FOUND'
      });
    }

    if (!category || !category.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Category is required'
      });
    }

    if (!location || !location.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Location is required'
      });
    }

    // Process image uploads if files are attached via multipart/form-data
    let finalImages = [];

    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map((file) =>
        uploadToCloudinary(file.buffer, file.originalname)
      );
      const uploadedUrls = await Promise.all(uploadPromises);
      finalImages = finalImages.concat(uploadedUrls);
    }

    // Also support images passed in body as array or JSON string
    if (images) {
      try {
        const parsedImages = typeof images === 'string' ? JSON.parse(images) : images;
        if (Array.isArray(parsedImages)) {
          finalImages = finalImages.concat(parsedImages);
        }
      } catch {
        if (typeof images === 'string' && images.trim()) {
          finalImages.push(images.trim());
        }
      }
    }

    // Create item tied strictly to req.user.id
    const item = await Item.create({
      title: title.trim(),
      description: description.trim(),
      type: type.toUpperCase(),
      category: category.trim(),
      location: location.trim(),
      date: date || Date.now(),
      images: finalImages,
      user: req.user.id
    });

    const populatedItem = await Item.findById(item._id).populate(
      'user',
      'name email profileImage phone'
    );

    return res.status(201).json({
      success: true,
      message: 'Item created successfully',
      data: populatedItem
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    console.error('Create item error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error creating item'
    });
  }
};

/**
 * @desc    Get all lost & found items with search, filtering, sorting, and pagination
 * @route   GET /api/items
 * @access  Public
 */
const getItems = async (req, res) => {
  try {
    const { search, type, category, status, location, sort, page, limit } = req.query;

    const query = {};

    // Validate type filter if supplied
    if (type !== undefined && type !== '') {
      const upperType = type.trim().toUpperCase();
      if (!['LOST', 'FOUND'].includes(upperType)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid type filter. Must be LOST or FOUND'
        });
      }
      query.type = upperType;
    }

    // Validate status filter if supplied
    if (status !== undefined && status !== '') {
      const upperStatus = status.trim().toUpperCase();
      if (!['ACTIVE', 'RESOLVED', 'CLAIMED'].includes(upperStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status filter. Must be ACTIVE, RESOLVED, or CLAIMED'
        });
      }
      query.status = upperStatus;
    }

    // Filter by category
    if (category && category.trim()) {
      query.category = { $regex: new RegExp(`^${category.trim()}$`, 'i') };
    }

    // Filter by location
    if (location && location.trim()) {
      query.location = { $regex: new RegExp(location.trim(), 'i') };
    }

    // Text search across title, description, location
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { location: searchRegex }
      ];
    }

    // Handle Pagination
    let pageNum = parseInt(page, 10);
    if (isNaN(pageNum) || pageNum < 1) {
      pageNum = 1;
    }

    let limitNum = parseInt(limit, 10);
    if (isNaN(limitNum) || limitNum < 1) {
      limitNum = 10;
    } else if (limitNum > 100) {
      limitNum = 100;
    }

    const skip = (pageNum - 1) * limitNum;

    // Sorting (default newest items first)
    let sortOptions = { createdAt: -1 };
    if (sort === 'oldest') {
      sortOptions = { createdAt: 1 };
    } else if (sort === 'newest') {
      sortOptions = { createdAt: -1 };
    }

    // Execute query and total count
    const [total, items] = await Promise.all([
      Item.countDocuments(query),
      Item.find(query)
        .populate('user', 'name email profileImage phone')
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
    ]);

    const totalPages = Math.ceil(total / limitNum) || 0;

    return res.status(200).json({
      success: true,
      message: 'Items fetched successfully',
      count: items.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalItems: total,
        totalPages: totalPages
      },
      data: items
    });
  } catch (error) {
    console.error('Get items error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching items'
    });
  }
};

/**
 * @desc    Get single item by ID
 * @route   GET /api/items/:id
 * @access  Public
 */
const getItemById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format'
      });
    }

    const item = await Item.findById(id).populate(
      'user',
      'name email profileImage phone'
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Item fetched successfully',
      data: item
    });
  } catch (error) {
    console.error('Get item error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching item'
    });
  }
};

/**
 * @desc    Update item by ID (with optional image upload / deletion)
 * @route   PUT /api/items/:id
 * @access  Private
 */
const updateItem = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format'
      });
    }

    let item = await Item.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    // Ownership or Admin Authorization check
    if (item.user.toString() !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this item'
      });
    }

    const {
      title,
      description,
      type,
      category,
      location,
      date,
      images,
      existingImages,
      status
    } = req.body;

    // Validate type if provided
    if (type && !['LOST', 'FOUND'].includes(type.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: 'Type must be either LOST or FOUND'
      });
    }

    // Validate status if provided
    if (status && !['ACTIVE', 'RESOLVED', 'CLAIMED'].includes(status.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: 'Status must be ACTIVE, RESOLVED, or CLAIMED'
      });
    }

    // Update allowed fields (prevent changing user owner)
    if (title !== undefined) item.title = title.trim();
    if (description !== undefined) item.description = description.trim();
    if (type !== undefined) item.type = type.toUpperCase();
    if (category !== undefined) item.category = category.trim();
    if (location !== undefined) item.location = location.trim();
    if (date !== undefined) item.date = date;
    if (status !== undefined) item.status = status.toUpperCase();

    // ── Handle Images ──────────────────────────────────────────────────────────
    // 1. Upload any newly provided files to Cloudinary
    let newUploadedUrls = [];
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map((file) =>
        uploadToCloudinary(file.buffer, file.originalname)
      );
      newUploadedUrls = await Promise.all(uploadPromises);
    }

    // 2. Handle existingImages (images retained from frontend)
    if (existingImages !== undefined) {
      let keptUrls = [];
      try {
        keptUrls = typeof existingImages === 'string'
          ? JSON.parse(existingImages)
          : (Array.isArray(existingImages) ? existingImages : []);
      } catch {
        keptUrls = typeof existingImages === 'string' ? [existingImages] : [];
      }

      // Identify removed images and delete from Cloudinary safely
      const removedImages = item.images.filter((imgUrl) => !keptUrls.includes(imgUrl));
      if (removedImages.length > 0) {
        await Promise.all(removedImages.map((imgUrl) => deleteFromCloudinary(imgUrl)));
      }

      item.images = [...keptUrls, ...newUploadedUrls];
    } else if (images !== undefined) {
      // If images is directly supplied (e.g. JSON API test)
      let parsedImages = images;
      try {
        if (typeof images === 'string') parsedImages = JSON.parse(images);
      } catch {}
      
      if (Array.isArray(parsedImages)) {
        item.images = [...parsedImages, ...newUploadedUrls];
      }
    } else if (newUploadedUrls.length > 0) {
      // If only new files were added without specifying existingImages
      item.images = [...item.images, ...newUploadedUrls];
    }

    const updatedItem = await item.save();

    const populatedItem = await Item.findById(updatedItem._id).populate(
      'user',
      'name email profileImage phone'
    );

    return res.status(200).json({
      success: true,
      message: 'Item updated successfully',
      data: populatedItem
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    console.error('Update item error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error updating item'
    });
  }
};

/**
 * @desc    Delete item by ID (and delete its Cloudinary images)
 * @route   DELETE /api/items/:id
 * @access  Private
 */
const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format'
      });
    }

    const item = await Item.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    // Ownership or Admin Authorization check
    if (item.user.toString() !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this item'
      });
    }

    // Delete associated images from Cloudinary
    if (item.images && item.images.length > 0) {
      await Promise.all(item.images.map((imgUrl) => deleteFromCloudinary(imgUrl)));
    }

    // Delete all associated claims for this item
    await Claim.deleteMany({ item: item._id });

    await item.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Item deleted successfully'
    });
  } catch (error) {
    console.error('Delete item error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error deleting item'
    });
  }
};

/**
 * @desc    Get current authenticated user's items with pagination and stats
 * @route   GET /api/items/my-items
 * @access  Private
 */
const getMyItems = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page, limit } = req.query;

    let pageNum = parseInt(page, 10);
    if (isNaN(pageNum) || pageNum < 1) pageNum = 1;

    let limitNum = parseInt(limit, 10);
    if (isNaN(limitNum) || limitNum < 1) limitNum = 6;
    else if (limitNum > 100) limitNum = 100;

    const skip = (pageNum - 1) * limitNum;

    // Run queries in parallel: total count, paginated items, and status/type stats
    const [
      total,
      items,
      totalLost,
      totalFound,
      totalActive,
      totalResolvedOrClaimed
    ] = await Promise.all([
      Item.countDocuments({ user: userId }),
      Item.find({ user: userId })
        .populate('user', 'name email profileImage phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Item.countDocuments({ user: userId, type: 'LOST' }),
      Item.countDocuments({ user: userId, type: 'FOUND' }),
      Item.countDocuments({ user: userId, status: 'ACTIVE' }),
      Item.countDocuments({ user: userId, status: { $in: ['RESOLVED', 'CLAIMED'] } })
    ]);

    const totalPages = Math.ceil(total / limitNum) || 0;

    return res.status(200).json({
      success: true,
      message: 'User items fetched successfully',
      count: items.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalItems: total,
        totalPages: totalPages
      },
      stats: {
        totalItems: total,
        totalLost,
        totalFound,
        totalActive,
        totalResolvedOrClaimed
      },
      data: items
    });
  } catch (error) {
    console.error('Get my items error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching user items'
    });
  }
};

/**
 * @desc    Mark item as RESOLVED (owner or admin only)
 * @route   PUT /api/items/:id/resolve
 * @access  Private
 */
const resolveItem = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format'
      });
    }

    const item = await Item.findById(id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    if (item.user.toString() !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to resolve this item'
      });
    }

    item.status = 'RESOLVED';
    await item.save();

    return res.status(200).json({
      success: true,
      message: 'Item marked as resolved successfully',
      data: item
    });
  } catch (error) {
    console.error('Resolve item error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error resolving item'
    });
  }
};

module.exports = {
  createItem,
  getItems,
  getItemById,
  updateItem,
  deleteItem,
  uploadImagesOnly,
  getMyItems,
  resolveItem
};

