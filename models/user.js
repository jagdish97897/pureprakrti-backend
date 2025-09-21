const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  userName: {
    type: String,
    required: false,
  },
  baseUsername: {
    type: String,
    required: false,
  },
  email: {
  type: String,
  required: false,      // optional for OTP users
  unique: true,         // no duplicate emails
  sparse: true          // only enforce unique if email exists
},
  password: {
    type: String,
    required: false,
  },
  googleId: {
    type: String,
    required: false,
  },
  mobileNumber: {
    type: String,
  },
  pin: { type: String, required: false },
  gstin: { type: String },
  kyc: {
    aadhar: {
      verified: { type: Boolean, default: false },
      data: { type: Object, default: {} }
    },
    pan: {
      verified: { type: Boolean, default: false },
      data: { type: Object, default: {} }
    },
    drivingLicence: {
      verified: { type: Boolean, default: false },
      data: { type: Object, default: {} }
    }
  },
  kycVerified: { type: Boolean, default: false },     // full KYC status
  // kycStatus: { type: String, default: 'PENDING' },    // PENDING | VERIFIED | REJECTED
  kycMethod: { type: String, default: '' },

  kycDocumentUrl: { type: String },
  kycStatus: {
    type: String,
    enum: ['PENDING', 'VERIFIED', 'REJECTED'],
    default: 'PENDING'
}}, { timestamps: true });


const User = mongoose.model('User', userSchema);
module.exports = User;
