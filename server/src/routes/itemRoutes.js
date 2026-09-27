const express = require('express');
const router = express.Router();
const {
  createItem,
  getItems,
  getItemById,
  updateItem,
  deleteItem,
  uploadImagesOnly,
  getMyItems,
  resolveItem
} = require('../controllers/itemController');
const { protect } = require('../middleware/authMiddleware');
const { handleUpload } = require('../middleware/uploadMiddleware');

// Dedicated image upload route: POST /api/items/upload
router.post('/upload', protect, handleUpload('images', 5), uploadImagesOnly);

// Authenticated user's items route: GET /api/items/my-items (MUST precede /:id)
router.get('/my-items', protect, getMyItems);

// Resolve item route
router.put('/:id/resolve', protect, resolveItem);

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

