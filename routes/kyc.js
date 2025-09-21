const express = require('express');
const router = express.Router();
const { drivingLicenceVerification } = require('../utils/drivingLicenceVerification');
const { aadharVerification, digilockerOtpVerification, panVerification } = require('../utils/kyc');

// router.post('/drivingLicence', drivingLicenceVerification);

const User = require('../models/user');
const { updateKycCompletionStatus } = require('../utils/kycUtils');

router.post('/drivingLicence', async (req, res) => {
  try {
    const { dlnumber, dob, userId } = req.body;

    if (!dlnumber || !dob || !userId) {
      return res.status(400).json({ message: "DL number, DOB, and userId are required" });
    }

    // Call utility function
    const result = await drivingLicenceVerification(dlnumber, dob);

    // Save result to DB
    await User.findByIdAndUpdate(userId, {
      "kyc.drivingLicence": { verified: true, data: result }
    });

    await updateKycCompletionStatus(userId);

    res.status(200).json({ message: "Driving Licence Verified Successfully", response: result });

  } catch (error) {
    res.status(400).json({
      message: "DL verification failed",
      error: error.message
    });
  }
});

router.post('/aadhar', aadharVerification);
router.post('/aadhar/otp', digilockerOtpVerification);
router.post('/pan', panVerification);

module.exports = router;