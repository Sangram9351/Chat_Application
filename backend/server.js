const express = require('express');
const http = require('http');
const cors = require('cors');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const User = require('./models/User');
const Chat = require('./models/Chat');
const Message = require('./models/Message');

dotenv.config();

const app = express();
const server = http.createServer(app);

// CORS configuration
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  },
  pingTimeout: 60000
});

// Connect to database
connectDB();

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/group', require('./routes/group'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Socket.IO Authentication Middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.query.token;
    
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    
    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }

    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Authentication error: Invalid token'));
  }
});

// Store active user connections
const activeUsers = new Map();

io.on('connection', async (socket) => {
  console.log(`User connected: ${socket.user.username} (${socket.id})`);

  // Add user to active connections
  activeUsers.set(socket.user._id.toString(), socket.id);

  // Update user status to online
  await User.findByIdAndUpdate(socket.user._id, { 
    status: 'online',
    lastSeen: new Date()
  });

  // Broadcast user online status
  io.emit('user:status', {
    userId: socket.user._id,
    status: 'online'
  });

  // Join all user's chat rooms
  const userChats = await Chat.find({
    'participants.user': socket.user._id
  });
  
  userChats.forEach(chat => {
    socket.join(chat._id.toString());
  });

  // Send active users list to new connection
  socket.emit('users:active', Array.from(activeUsers.keys()));

  // ========== MESSAGE EVENTS ==========

  // Send message
  socket.on('message:send', async (data) => {
    try {
      const { chatId, content, type = 'text' } = data;

      // Verify user is participant
      const chat = await Chat.findById(chatId);
      if (!chat) return;

      const isParticipant = chat.participants.some(
        p => p.user.toString() === socket.user._id.toString()
      );
      if (!isParticipant) return;

      // Create and save message
      const message = await Message.create({
        content,
        type,
        sender: socket.user._id,
        chat: chatId
      });

      // Update chat last message
      chat.lastMessage = message._id;
      await chat.save();

      // Populate sender info
      const populatedMessage = await Message.findById(message._id)
        .populate('sender', 'username avatar');

      // Emit to all participants in the chat room
      io.to(chatId).emit('message:receive', populatedMessage);

      // Send notification to offline users
      const offlineParticipants = chat.participants.filter(
        p => p.user.toString() !== socket.user._id.toString() && 
             !activeUsers.has(p.user.toString())
      );

      offlineParticipants.forEach(async (participant) => {
        // In production, you'd send push notifications here
        console.log(`Notification for offline user: ${participant.user}`);
      });

    } catch (error) {
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Edit message
  socket.on('message:edit', async (data) => {
    try {
      const { messageId, content } = data;

      const message = await Message.findById(messageId);
      
      if (!message || message.sender.toString() !== socket.user._id.toString()) {
        return;
      }

      message.edited.originalContent = message.content;
      message.edited.isEdited = true;
      message.edited.editedAt = new Date();
      message.content = content;
      await message.save();

      const populatedMessage = await Message.findById(messageId)
        .populate('sender', 'username avatar');

      io.to(message.chat.toString()).emit('message:edited', populatedMessage);
    } catch (error) {
      socket.emit('error', { message: 'Failed to edit message' });
    }
  });

  // Delete message
  socket.on('message:delete', async (data) => {
    try {
      const { messageId } = data;

      const message = await Message.findById(messageId);
      
      if (!message || message.sender.toString() !== socket.user._id.toString()) {
        return;
      }

      message.deleted.isDeleted = true;
      message.deleted.deletedAt = new Date();
      message.content = 'This message was deleted';
      await message.save();

      io.to(message.chat.toString()).emit('message:deleted', {
        messageId,
        chatId: message.chat
      });
    } catch (error) {
      socket.emit('error', { message: 'Failed to delete message' });
    }
  });

  // Mark messages as read
  socket.on('message:read', async (data) => {
    try {
      const { chatId } = data;

      await Chat.findByIdAndUpdate(chatId, {
        'participants.$[elem].lastRead': new Date()
      }, {
        arrayFilters: [{ 'elem.user': socket.user._id }]
      });

      // Update read receipts for messages
      await Message.updateMany(
        { 
          chat: chatId, 
          sender: { $ne: socket.user._id },
          'readBy.user': { $ne: socket.user._id }
        },
        {
          $push: {
            readBy: { user: socket.user._id, readAt: new Date() }
          }
        }
      );

      socket.to(chatId).emit('message:read:update', {
        chatId,
        userId: socket.user._id
      });
    } catch (error) {
      socket.emit('error', { message: 'Failed to mark as read' });
    }
  });

  // ========== TYPING EVENTS ==========

  socket.on('typing:start', (data) => {
    const { chatId } = data;
    socket.to(chatId).emit('typing:update', {
      chatId,
      user: { _id: socket.user._id, username: socket.user.username },
      isTyping: true
    });
  });

  socket.on('typing:stop', (data) => {
    const { chatId } = data;
    socket.to(chatId).emit('typing:update', {
      chatId,
      user: { _id: socket.user._id, username: socket.user.username },
      isTyping: false
    });
  });

  // ========== CHAT ROOM EVENTS ==========

  // Join a chat room
  socket.on('chat:join', (data) => {
    const { chatId } = data;
    socket.join(chatId);
    console.log(`${socket.user.username} joined chat: ${chatId}`);
  });

  // Leave a chat room
  socket.on('chat:leave', (data) => {
    const { chatId } = data;
    socket.leave(chatId);
    console.log(`${socket.user.username} left chat: ${chatId}`);
  });

  // ========== GROUP EVENTS ==========

  // Group created - notify all participants
  socket.on('group:created', async (data) => {
    const { groupId, participantIds } = data;
    
    // Join the creator to the group
    socket.join(groupId);

    // Notify other participants
    participantIds.forEach(userId => {
      const userSocket = activeUsers.get(userId.toString());
      if (userSocket) {
        io.to(userSocket).emit('group:notification', {
          type: 'added_to_group',
          groupId,
          addedBy: socket.user.username
        });
        // Also make them join the room
        io.to(userSocket).emit('chat:join', { chatId: groupId });
      }
    });
  });

  // ========== DISCONNECTION ==========

  socket.on('disconnect', async () => {
    console.log(`User disconnected: ${socket.user.username}`);
    
    activeUsers.delete(socket.user._id.toString());

    // Update user status
    await User.findByIdAndUpdate(socket.user._id, { 
      status: 'offline',
      lastSeen: new Date()
    });

    // Broadcast offline status
    io.emit('user:status', {
      userId: socket.user._id,
      status: 'offline',
      lastSeen: new Date()
    });
  });

  // Handle errors
  socket.on('error', (error) => {
    console.error(`Socket error for ${socket.user.username}:`, error);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Socket.IO ready for connections`);
});

module.exports = { app, server, io };
