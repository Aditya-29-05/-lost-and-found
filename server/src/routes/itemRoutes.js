const express = require('express');
const router = express.Router();
const {
  createItem,
  getItems,
  getItemById,
  updateItem,
  deleteItem,
  uploadImagesOnly
} = require('../controllers/itemController');
const { protect } = require('../middleware/authMiddleware');
const { handleUpload } = require('../middleware/uploadMiddleware');

// Dedicated image upload route: POST /api/items/upload
router.post('/upload', protect, handleUpload('images', 5), uploadImagesOnly);

// /api/items
router.route('/')
  .post(protect, handleUpload('images', 5), createItem)
  .get(getItems);

// /api/items/:id
router.route('/:id')
  .get(getItemById)
  .put(protect, handleUpload('images', 5), updateItem)
  .delete(protect, deleteItem);

module.exports = router;
