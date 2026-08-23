const express = require('express');
const router = express.Router();
const {
  getOrCreateConversation,
  getUserConversations,
  getMessages,
  sendMessage,
  getUnreadCount
} = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

// All chat routes are protected
router.use(protect);

// @route   POST /api/chat/conversations
router.post('/conversations', getOrCreateConversation);

// @route   GET /api/chat/conversations
router.get('/conversations', getUserConversations);

// @route   GET /api/chat/unread-count
router.get('/unread-count', getUnreadCount);

// @route   GET /api/chat/conversations/:conversationId/messages
router.get('/conversations/:conversationId/messages', getMessages);

// @route   POST /api/chat/conversations/:conversationId/messages
router.post('/conversations/:conversationId/messages', sendMessage);

module.exports = router;
