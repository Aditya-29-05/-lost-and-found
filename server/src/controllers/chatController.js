const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Item = require('../models/Item');

/**
 * @desc    Get or create a conversation for a specific item
 * @route   POST /api/chat/conversations
 * @access  Private
 */
const getOrCreateConversation = async (req, res) => {
  try {
    const { itemId } = req.body;
    const currentUserId = req.user._id;

    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: 'Item ID is required'
      });
    }

    const item = await Item.findById(itemId).populate('user', 'name email profileImage');
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    const itemOwnerId = item.user._id || item.user;

    // Prevent user from starting a chat with themselves
    if (itemOwnerId.toString() === currentUserId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot initiate a conversation with yourself for your own item'
      });
    }

    // Check if conversation already exists for this item and participants
    let conversation = await Conversation.findOne({
      item: itemId,
      participants: { $all: [currentUserId, itemOwnerId] }
    })
      .populate('item', 'title images category location status type')
      .populate('participants', 'name email profileImage');

    if (!conversation) {
      conversation = await Conversation.create({
        item: itemId,
        participants: [currentUserId, itemOwnerId],
        lastMessage: {
          text: '',
          sender: currentUserId,
          createdAt: new Date()
        }
      });

      conversation = await Conversation.findById(conversation._id)
        .populate('item', 'title images category location status type')
        .populate('participants', 'name email profileImage');
    }

    return res.status(200).json({
      success: true,
      data: conversation
    });
  } catch (error) {
    console.error('getOrCreateConversation error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to start conversation'
    });
  }
};

/**
 * @desc    Get all conversations for the logged-in user
 * @route   GET /api/chat/conversations
 * @access  Private
 */
const getUserConversations = async (req, res) => {
  try {
    const currentUserId = req.user._id;

    const conversations = await Conversation.find({
      participants: currentUserId
    })
      .populate('item', 'title images category location status type')
      .populate('participants', 'name email profileImage')
      .populate('lastMessage.sender', 'name')
      .sort({ updatedAt: -1 });

    // Calculate unread count for each conversation
    const conversationsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversation: conv._id,
          recipient: currentUserId,
          read: false
        });

        const convObj = conv.toObject();
        convObj.unreadCount = unreadCount;
        return convObj;
      })
    );

    return res.status(200).json({
      success: true,
      data: conversationsWithUnread
    });
  } catch (error) {
    console.error('getUserConversations error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch conversations'
    });
  }
};

/**
 * @desc    Get message history for a conversation
 * @route   GET /api/chat/conversations/:conversationId/messages
 * @access  Private
 */
const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const currentUserId = req.user._id;

    const conversation = await Conversation.findById(conversationId)
      .populate('item', 'title images category location status type')
      .populate('participants', 'name email profileImage');

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    const isParticipant = conversation.participants.some(
      (p) => (p._id || p).toString() === currentUserId.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this conversation'
      });
    }

    // Mark messages sent to this user as read
    await Message.updateMany(
      {
        conversation: conversationId,
        recipient: currentUserId,
        read: false
      },
      {
        $set: { read: true }
      }
    );

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'name email profileImage')
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      data: {
        conversation,
        messages
      }
    });
  } catch (error) {
    console.error('getMessages error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch messages'
    });
  }
};

/**
 * @desc    Send a message in a conversation (REST fallback / standard endpoint)
 * @route   POST /api/chat/conversations/:conversationId/messages
 * @access  Private
 */
const sendMessage = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { text } = req.body;
    const currentUserId = req.user._id;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message text cannot be empty'
      });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    const isParticipant = conversation.participants.some(
      (p) => p.toString() === currentUserId.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to send messages in this conversation'
      });
    }

    // Find the recipient (the other participant)
    const recipientId = conversation.participants.find(
      (p) => p.toString() !== currentUserId.toString()
    );

    const message = await Message.create({
      conversation: conversationId,
      sender: currentUserId,
      recipient: recipientId,
      text: text.trim(),
      read: false
    });

    // Update conversation lastMessage
    conversation.lastMessage = {
      text: text.trim(),
      sender: currentUserId,
      createdAt: new Date()
    };
    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate(
      'sender',
      'name email profileImage'
    );

    // Emit real-time Socket.io events
    const io = req.app.get('io');
    if (io) {
      io.to(`conv_${conversationId}`).emit('receive_message', {
        conversationId,
        message: populatedMessage
      });

      if (recipientId) {
        io.to(`user_${recipientId}`).emit('new_message_notification', {
          conversationId,
          message: populatedMessage
        });
      }
    }

    return res.status(201).json({
      success: true,
      data: populatedMessage
    });
  } catch (error) {
    console.error('sendMessage error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send message'
    });
  }
};

/**
 * @desc    Get total unread messages count for current user
 * @route   GET /api/chat/unread-count
 * @access  Private
 */
const getUnreadCount = async (req, res) => {
  try {
    const currentUserId = req.user._id;

    const count = await Message.countDocuments({
      recipient: currentUserId,
      read: false
    });

    return res.status(200).json({
      success: true,
      data: { count }
    });
  } catch (error) {
    console.error('getUnreadCount error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to get unread count'
    });
  }
};

module.exports = {
  getOrCreateConversation,
  getUserConversations,
  getMessages,
  sendMessage,
  getUnreadCount
};
