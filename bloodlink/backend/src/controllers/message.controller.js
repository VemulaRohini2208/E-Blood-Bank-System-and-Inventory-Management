const Message = require('../models/Message.model');
const User = require('../models/User.model');

// @desc   Get conversation between two users
// @route  GET /api/messages/:userId
exports.getConversation = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { relatedId } = req.query;

    const query = {
      $or: [
        { sender: req.user._id, receiver: userId },
        { sender: userId, receiver: req.user._id }
      ]
    };

    if (relatedId) {
      query.relatedId = relatedId;
    }

    const messages = await Message.find(query)
      .populate('sender', 'name role profilePicture')
      .populate('receiver', 'name role profilePicture')
      .sort({ createdAt: 1 });

    // Mark messages as read
    await Message.updateMany(
      { sender: userId, receiver: req.user._id, isRead: false },
      { isRead: true }
    );

    res.json({ success: true, data: messages });
  } catch (err) {
    next(err);
  }
};

// @desc   Get all recent conversations for current user
// @route  GET /api/messages/conversations
exports.getConversations = async (req, res, next) => {
  try {
    // This is a bit complex: find unique users the current user has chatted with
    const messages = await Message.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }]
    })
      .sort({ createdAt: -1 })
      .populate('sender', 'name role profilePicture')
      .populate('receiver', 'name role profilePicture');

    const conversations = [];
    const userIds = new Set();

    for (const msg of messages) {
      if (!msg.sender || !msg.receiver) continue;

      const isMeSender = msg.sender._id.toString() === req.user._id.toString();
      const otherUser = isMeSender ? msg.receiver : msg.sender;

      if (!otherUser) continue;

      if (!userIds.has(otherUser._id.toString())) {
        userIds.add(otherUser._id.toString());
        conversations.push({
          user: otherUser,
          lastMessage: msg,
          unreadCount: 0
        });
      }
    }

    // Add unread counts
    for (const conv of conversations) {
      conv.unreadCount = await Message.countDocuments({
        sender: conv.user._id,
        receiver: req.user._id,
        isRead: false
      });
    }

    res.json({ success: true, data: conversations });
  } catch (err) {
    next(err);
  }
};

// @desc   Search users to start a new conversation
// @route  GET /api/messages/search-users
exports.searchUsers = async (req, res, next) => {
  try {
    const { query } = req.query;
    if (!query || query.length < 2) {
      return res.json({ success: true, data: [] });
    }

    const users = await User.find({
      _id: { $ne: req.user._id },
      isActive: true,
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { hospitalName: { $regex: query, $options: 'i' } }
      ]
    })
    .select('name role hospitalName profilePicture')
    .limit(10);

    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
};
