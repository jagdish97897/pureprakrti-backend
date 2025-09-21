const express = require('express');
const router = express.Router();
const upload = require('../controllers/upload');
const User = require('../models/user');

// Upload KYC document
router.post('/document', upload.single('kycDocument'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!req.file) {
      return res.status(400).json({ message: "File upload failed or invalid file type" });
    }

    const filePath = req.file.path;

    await User.findByIdAndUpdate(userId, {
      kycDocumentUrl: filePath,
      kycStatus: 'PENDING'
    });

    res.status(200).json({ message: 'KYC document uploaded successfully', filePath });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get KYC status
router.get('/status/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.status(200).json({
      kycStatus: user.kycStatus,
      kycDocumentUrl: user.kycDocumentUrl
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
