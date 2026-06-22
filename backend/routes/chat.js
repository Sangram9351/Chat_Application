const express = require('express');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/chat
// @desc    Create or access a private chat
router.post('/', protect, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    // Check if chat already exists between these two users
    let chat = await Chat.findOne({
      isGroup: false,
      'participants.user': { $all: [req.user._id, userId] }
    }).populate('participants.user', 'username avatar status lastSeen')
      .populate('lastMessage');

    if (chat) {
      return res.json(chat);
    }

    // Create new chat
    chat = await Chat.create({
      isGroup: false,
      participants: [
        { user: req.user._id, role: 'member' },
        { user: userId, role: 'member' }
      ]
    });

    chat = await Chat.findById(chat._id)
      .populate('participants.user', 'username avatar status lastSeen')
      .populate('lastMessage');

    res.status(201).json(chat);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/chat
// @desc    Get all chats for current user
router.get('/', protect, async (req, res) => {
  try {
    const chats = await Chat.find({
      'participants.user': req.user._id
    })
      .populate('participants.user', 'username avatar status lastSeen')
      .populate('lastMessage')
      .populate('admins', 'username avatar')
      .sort({ updatedAt: -1 });

    res.json(chats);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/chat/:chatId
// @desc    Get a specific chat
router.get('/:chatId', protect, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.chatId)
      .populate('participants.user', 'username avatar status lastSeen')
      .populate('lastMessage')
      .populate('admins', 'username avatar');

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if user is a participant
    const isParticipant = chat.participants.some(
      p => p.user._id.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to access this chat' });
    }

    res.json(chat);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/chat/:chatId/messages
// @desc    Get messages for a chat (with pagination)
router.get('/:chatId/messages', protect, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    
    const chat = await Chat.findById(req.params.chatId);
    
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if user is a participant
    const isParticipant = chat.participants.some(
      p => p.user.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to access this chat' });
    }

    const messages = await Message.find({ chat: req.params.chatId })
      .populate('sender', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Message.countDocuments({ chat: req.params.chatId });

    res.json({
      messages: messages.reverse(),
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalMessages: count
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/chat/:chatId/messages
// @desc    Send a message (REST fallback, prefer socket)
router.post('/:chatId/messages', protect, async (req, res) => {
  try {
    const { content, type = 'text' } = req.body;

    const chat = await Chat.findById(req.params.chatId);
    
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if user is a participant
    const isParticipant = chat.participants.some(
      p => p.user.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to send messages in this chat' });
    }

    const message = await Message.create({
      content,
      type,
      sender: req.user._id,
      chat: req.params.chatId
    });

    // Update chat's last message
    chat.lastMessage = message._id;
    await chat.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username avatar');

    res.status(201).json(populatedMessage);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/chat/:chatId/read
// @desc    Mark messages as read
router.put('/:chatId/read', protect, async (req, res) => {
  try {
    await Chat.findByIdAndUpdate(req.params.chatId, {
      'participants.$[elem].lastRead': new Date()
    }, {
      arrayFilters: [{ 'elem.user': req.user._id }]
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/chat/:chatId/leave
// @desc    Leave a group chat
router.put('/:chatId/leave', protect, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.chatId);
    
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (!chat.isGroup) {
      return res.status(400).json({ message: 'Cannot leave a private chat' });
    }

    chat.participants = chat.participants.filter(
      p => p.user.toString() !== req.user._id.toString()
    );
    chat.admins = chat.admins.filter(
      a => a.toString() !== req.user._id.toString()
    );

    await chat.save();

    res.json({ message: 'Successfully left the group' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
