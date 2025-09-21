// const mongoose = require('mongoose');

// const otpSchema = new mongoose.Schema(
//     {
//         mobileNumber: {
//             type: String,
//             required: true,
//             unique: true,
//             index: true,
//         },
//         otp: { type: Number, required: true },
//         otpExpiration: {
//             type: Date,
//             default: Date.now,
//             get: (otpExpiration) => otpExpiration.getTime(),
//         }
//     }, 
//     { timestamps: true }
// );

// module.exports = mongoose.model('Otp', otpSchema);

const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema(
  {
    mobileNumber: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    otp: { type: String, required: true }, // changed to String because OTP is often sent as string
    otpExpiration: { type: Number, required: true } // store as timestamp (ms since epoch)
  },
  { timestamps: true }
);

module.exports = mongoose.model('Otp', otpSchema);
