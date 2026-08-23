const express = require('express');
const router = express.Router();
const { registerUser, loginUser, googleAuth, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// @route   POST /api/auth/register
router.post('/register', registerUser);

// @route   POST /api/auth/login
router.post('/login', loginUser);

// @route   POST /api/auth/google
router.post('/google', googleAuth);

// @route   GET /api/auth/me
router.get('/me', protect, getMe);

module.exports = router;
