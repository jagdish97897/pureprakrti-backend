const express = require('express');
const authController = require('../controllers/auth');
const router = express.Router();

router.post('/signup', authController.register);
router.post('/login', authController.login);
router.post('/forgotPin', authController.forgotPin);

const User = require('../models/user');

// GET /api/auth/user/:id
router.get('/user/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;