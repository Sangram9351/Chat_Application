const express = require('express');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/group
// @desc    Create a new group chat
router.post('/', protect, async (req, res) => {
  try {
    const { name, description, participantIds } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Group name is required' });
    }

    // Always include the creator in participants
    const allParticipants = [
      { user: req.user._id, role: 'admin' },
      ...participantIds.map(id => ({ user: id, role: 'member' }))
    ];

    const group = await Chat.create({
      name,
      description: description || '',
      isGroup: true,
      participants: allParticipants,
      admins: [req.user._id]
    });

    // Create system message for group creation
    await Message.create({
      content: `${req.user.username} created the group "${name}"`,
      type: 'system',
      sender: req.user._id,
      chat: group._id
    });

    const populatedGroup = await Chat.findById(group._id)
      .populate('participants.user', 'username avatar status')
      .populate('admins', 'username avatar');

    res.status(201).json(populatedGroup);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/group/:groupId
// @desc    Update group details
router.put('/:groupId', protect, async (req, res) => {
  try {
    const { name, description, avatar } = req.body;
    
    const group = await Chat.findById(req.params.groupId);
    
    if (!group || !group.isGroup) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is admin
    const isAdmin = group.admins.some(
      a => a.toString() === req.user._id.toString()
    );

    if (!isAdmin) {
      return res.status(403).json({ message: 'Only admins can update group settings' });
    }

    if (name) group.name = name;
    if (description !== undefined) group.description = description;
    if (avatar !== undefined) group.avatar = avatar;

    await group.save();

    const updatedGroup = await Chat.findById(group._id)
      .populate('participants.user', 'username avatar status')
      .populate('admins', 'username avatar');

    res.json(updatedGroup);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/group/:groupId/add-members
// @desc    Add members to a group
router.post('/:groupId/add-members', protect, async (req, res) => {
  try {
    const { userIds } = req.body;
    
    const group = await Chat.findById(req.params.groupId);
    
    if (!group || !group.isGroup) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is admin
    const isAdmin = group.admins.some(
      a => a.toString() === req.user._id.toString()
    );

    if (!isAdmin) {
      return res.status(403).json({ message: 'Only admins can add members' });
    }

    // Filter out users who are already participants
    const existingUserIds = group.participants.map(p => p.user.toString());
    const newUserIds = userIds.filter(id => !existingUserIds.includes(id));

    newUserIds.forEach(userId => {
      group.participants.push({ user: userId, role: 'member' });
    });

    await group.save();

    // Create system message
    await Message.create({
      content: `${req.user.username} added ${newUserIds.length} new member(s)`,
      type: 'system',
      sender: req.user._id,
      chat: group._id
    });

    const updatedGroup = await Chat.findById(group._id)
      .populate('participants.user', 'username avatar status')
      .populate('admins', 'username avatar');

    res.json(updatedGroup);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/group/:groupId/remove-member
// @desc    Remove a member from group
router.post('/:groupId/remove-member', protect, async (req, res) => {
  try {
    const { userId } = req.body;
    
    const group = await Chat.findById(req.params.groupId);
    
    if (!group || !group.isGroup) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is admin
    const isAdmin = group.admins.some(
      a => a.toString() === req.user._id.toString()
    );

    if (!isAdmin) {
      return res.status(403).json({ message: 'Only admins can remove members' });
    }

    group.participants = group.participants.filter(
      p => p.user.toString() !== userId
    );
    group.admins = group.admins.filter(
      a => a.toString() !== userId
    );

    await group.save();

    res.json({ message: 'Member removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/group/:groupId
// @desc    Delete/disband a group
router.delete('/:groupId', protect, async (req, res) => {
  try {
    const group = await Chat.findById(req.params.groupId);
    
    if (!group || !group.isGroup) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Only creator (first admin) can delete
    const isCreator = group.admins[0]?.toString() === req.user._id.toString();

    if (!isCreator) {
      return res.status(403).json({ message: 'Only group creator can delete the group' });
    }

    // Delete all messages in the group
    await Message.deleteMany({ chat: group._id });
    
    // Delete the group
    await Chat.findByIdAndDelete(group._id);

    res.json({ message: 'Group deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
