const mongoose = require('mongoose');

// ─── Sub-schema: Location History entry ──────────────────────────────────────
const locationHistorySchema = new mongoose.Schema({
    latitude:   { type: Number, required: true },
    longitude:  { type: Number, required: true },
    address:    { type: String, default: '' },
    recordedAt: { type: Date, default: Date.now },
}, { _id: false });

// ─── Main User Schema ─────────────────────────────────────────────────────────
const userSchema = new mongoose.Schema({
    userName:     { type: String, required: false },
    baseUsername: { type: String, required: false },

    email: {
        type:     String,
        required: false,
        unique:   true,
        sparse:   true,   // only enforce unique when email is present
    },

    password:     { type: String, required: false },
    googleId:     { type: String, required: false },
    mobileNumber: { type: String },
    pin:          { type: String, required: false },
    gstin:        { type: String },

    // ── KYC ──────────────────────────────────────────────────────────────────
    kyc: {
        aadhar:         { verified: { type: Boolean, default: false }, data: { type: Object, default: {} } },
        pan:            { verified: { type: Boolean, default: false }, data: { type: Object, default: {} } },
        drivingLicence: { verified: { type: Boolean, default: false }, data: { type: Object, default: {} } },
    },
    kycVerified:    { type: Boolean, default: false },
    kycMethod:      { type: String,  default: '' },
    kycDocumentUrl: { type: String },
    kycStatus: {
        type:    String,
        enum:    ['PENDING', 'VERIFIED', 'REJECTED'],
        default: 'PENDING',
    },

    // ── Single personal vehicle (set once at sign-up, never replaced) ─────────
    // null = not yet provided. Populated during the sign-up flow only.
    personalVehicle: {
        vehicleNumber: { type: String, uppercase: true, trim: true },
        vehicleType:   { type: String },   // e.g. "Car", "Bike", "Truck"
        fuelType:      { type: String },   // e.g. "Petrol", "Diesel", "Electric"
        registeredAt:  { type: Date },

        // Coordinates captured once at sign-up — never overwritten
        registrationLocation: {
            latitude:   { type: Number },
            longitude:  { type: Number },
            address:    { type: String, default: '' },
            capturedAt: { type: Date },
        },
    },

    // ── Live / current location ───────────────────────────────────────────────
    // Overwritten every 12 hours by the mobile client.
    currentLocation: {
        latitude:  { type: Number },
        longitude: { type: Number },
        address:   { type: String, default: '' },
        updatedAt: { type: Date },
    },

    // ── Rolling location history (max 60 entries ≈ 30 days × 2/day) ──────────
    locationHistory: {
        type:    [locationHistorySchema],
        default: [],
    },

    // ── When the app should next push a location ping ─────────────────────────
    nextLocationUpdateDue: { type: Date },

}, { timestamps: true });


// ─── Virtual: has the user completed vehicle registration? ────────────────────
userSchema.virtual('hasVehicle').get(function () {
    return !!(this.personalVehicle && this.personalVehicle.vehicleNumber);
});


// ─── Instance method: push a location snapshot ───────────────────────────────
userSchema.methods.recordLocation = async function (latitude, longitude, address = '') {
    const now = new Date();

    this.currentLocation = { latitude, longitude, address, updatedAt: now };

    this.locationHistory.push({ latitude, longitude, address, recordedAt: now });
    if (this.locationHistory.length > 60) {
        this.locationHistory = this.locationHistory.slice(-60);
    }

    // Schedule next update in 12 hours
    this.nextLocationUpdateDue = new Date(now.getTime() + 12 * 60 * 60 * 1000);

    await this.save();
    return this;
};


// ─── Static method: register the vehicle during sign-up ──────────────────────
// Enforces: one vehicle per user, set once at sign-up, never overwritten.
userSchema.statics.registerVehicleAtSignUp = async function (
    userId,
    { vehicleNumber, vehicleType, fuelType, latitude, longitude, address = '' }
) {
    const user = await this.findById(userId);
    if (!user) throw new Error('User not found');

    // Hard block — vehicle is set once at sign-up only
    if (user.personalVehicle && user.personalVehicle.vehicleNumber) {
        throw new Error('VEHICLE_ALREADY_REGISTERED');
    }

    const vn  = vehicleNumber.replace(/\s/g, '').toUpperCase();
    const now = new Date();

    user.personalVehicle = {
        vehicleNumber: vn,
        vehicleType,
        fuelType,
        registeredAt: now,
        registrationLocation: { latitude, longitude, address, capturedAt: now },
    };

    // Seed currentLocation from the sign-up coordinates (also saves the doc)
    await user.recordLocation(latitude, longitude, address);

    return user;
};


const User = mongoose.model('User', userSchema);
module.exports = User;

// const mongoose = require('mongoose');

// const userSchema = new mongoose.Schema({
//   userName: {
//     type: String,
//     required: false,
//   },
//   baseUsername: {
//     type: String,
//     required: false,
//   },
//   email: {
//   type: String,
//   required: false,      // optional for OTP users
//   unique: true,         // no duplicate emails
//   sparse: true          // only enforce unique if email exists
// },
//   password: {
//     type: String,
//     required: false,
//   },
//   googleId: {
//     type: String,
//     required: false,
//   },
//   mobileNumber: {
//     type: String,
//   },
//   pin: { type: String, required: false },
//   gstin: { type: String },
//   kyc: {
//     aadhar: {
//       verified: { type: Boolean, default: false },
//       data: { type: Object, default: {} }
//     },
//     pan: {
//       verified: { type: Boolean, default: false },
//       data: { type: Object, default: {} }
//     },
//     drivingLicence: {
//       verified: { type: Boolean, default: false },
//       data: { type: Object, default: {} }
//     }
//   },
//   kycVerified: { type: Boolean, default: false },     // full KYC status
//   // kycStatus: { type: String, default: 'PENDING' },    // PENDING | VERIFIED | REJECTED
//   kycMethod: { type: String, default: '' },

//   kycDocumentUrl: { type: String },
//   kycStatus: {
//     type: String,
//     enum: ['PENDING', 'VERIFIED', 'REJECTED'],
//     default: 'PENDING'
// }}, { timestamps: true });


// const User = mongoose.model('User', userSchema);
// module.exports = User;
