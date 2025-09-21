const express = require('express');
const router = express.Router();
const User = require('../models/user');

// List all users with pending KYC
router.get('/pending', async (req, res) => {
  try {
    const users = await User.find({ kycStatus: 'PENDING' }, 'email kycDocumentUrl');
    res.status(200).json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Approve KYC
router.post('/:userId/approve', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.kycStatus = 'VERIFIED';
    await user.save();

    res.status(200).json({ message: 'KYC approved' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Reject KYC
router.post('/:userId/reject', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.kycStatus = 'REJECTED';
    await user.save();

    res.status(200).json({ message: 'KYC rejected' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
