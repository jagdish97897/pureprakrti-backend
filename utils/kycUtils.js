const User = require('../models/user');

async function updateKycCompletionStatus(userId) {
  const user = await User.findById(userId);
  if (!user) return;

  const aadharVerified = user.kyc?.aadhar?.verified;
  const panVerified = user.kyc?.pan?.verified;
  const dlVerified = user.kyc?.drivingLicence?.verified;

  // Define your policy here: any one verification = KYC complete
  const isKycComplete = aadharVerified || panVerified || dlVerified;

  if (isKycComplete) {
    user.kycVerified = true;
    user.kycStatus = 'VERIFIED';

    // Track how KYC was completed
    if (user.kycMethod === 'DOCUMENT') {
      user.kycMethod = 'BOTH';
    } else {
      user.kycMethod = 'API';
    }

    await user.save();
  }
}

module.exports = {
  updateKycCompletionStatus
};
