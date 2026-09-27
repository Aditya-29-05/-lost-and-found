const Notification = require('../models/Notification');

/**
 * Helper to create a notification in DB and emit via socket
 * @param {Object} io - Socket.io instance (optional)
 * @param {Object} data - { recipient, sender, type, title, message, link }
 */
const createNotification = async (io, data) => {
  try {
    const notification = await Notification.create({
      recipient: data.recipient,
      sender: data.sender || null,
      type: data.type,
      title: data.title,
      message: data.message,
      link: data.link || '',
      read: false
    });

    if (io && data.recipient) {
      io.to(`user_${data.recipient.toString()}`).emit('new_notification', notification);
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};

module.exports = {
  createNotification
};
