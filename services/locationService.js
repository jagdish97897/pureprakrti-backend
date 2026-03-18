/**
 * locationService.js
 *
 * Rules enforced here:
 *  - Vehicle is registered ONCE during sign-up via POST /api/auth/signup-vehicle
 *  - Any attempt to re-register returns 409
 *  - Location is updated every 12 hours via PATCH /api/location/update
 */

const User     = require('../models/user');
const cron     = require('node-cron');
const mongoose = require('mongoose');

// ─────────────────────────────────────────────────────────────────────────────
// CRON – every 30 min, flags users whose 12-hour window has expired.
// The mobile app then sends a fresh PATCH /api/location/update on next launch.
// ─────────────────────────────────────────────────────────────────────────────
cron.schedule('*/30 * * * *', async () => {
    try {
        const overdueUsers = await User.find({
            nextLocationUpdateDue:        { $lte: new Date() },
            'personalVehicle.vehicleNumber': { $exists: true },
        }).select('_id mobileNumber nextLocationUpdateDue');

        if (overdueUsers.length) {
            console.log(`[LocationCron] ${overdueUsers.length} user(s) due for location update`);
            // TODO: push silent FCM/APNs notification to each overdueUser
        }
    } catch (err) {
        console.error('[LocationCron] Error:', err.message);
    }
});


// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/signup-vehicle
// Called once at the end of the sign-up flow.
// Returns 409 if the user already has a vehicle registered.
// ─────────────────────────────────────────────────────────────────────────────
const registerVehicleAtSignUp = async (req, res) => {
    try {
        const { userId, vehicleNumber, vehicleType, fuelType, latitude, longitude, address } = req.body;

        // ── Validate userId ──────────────────────────────────────────────────
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ error: 'Invalid user ID.' });
        }

        // ── Validate vehicle number ──────────────────────────────────────────
        if (!vehicleNumber || !/^[a-zA-Z0-9]+$/.test(vehicleNumber.replace(/\s/g, ''))) {
            return res.status(400).json({ error: 'Invalid vehicle number. Only alphanumeric characters are allowed.' });
        }

        // ── Validate coordinates ─────────────────────────────────────────────
        if (latitude === undefined || longitude === undefined) {
            return res.status(400).json({ error: 'latitude and longitude are required.' });
        }

        const lat = parseFloat(latitude);
        const lng = parseFloat(longitude);

        if (isNaN(lat) || lat < -90  || lat > 90)  return res.status(400).json({ error: 'latitude must be between -90 and 90.'   });
        if (isNaN(lng) || lng < -180 || lng > 180) return res.status(400).json({ error: 'longitude must be between -180 and 180.' });

        // ── Register (throws VEHICLE_ALREADY_REGISTERED if duplicate) ────────
        const user = await User.registerVehicleAtSignUp(userId, {
            vehicleNumber,
            vehicleType,
            fuelType,
            latitude: lat,
            longitude: lng,
            address: address || '',
        });

        return res.status(201).json({
            success: true,
            message: 'Vehicle registered successfully.',
            vehicle: user.personalVehicle,
            nextLocationUpdateDue: user.nextLocationUpdateDue,
        });

    } catch (err) {
        if (err.message === 'VEHICLE_ALREADY_REGISTERED') {
            return res.status(409).json({
                error: 'A vehicle is already registered for this account. Only one vehicle is allowed per user.',
            });
        }
        if (err.message === 'User not found') {
            return res.status(404).json({ error: 'User not found.' });
        }
        console.error('[registerVehicleAtSignUp]', err.message);
        return res.status(500).json({ error: 'Internal server error.' });
    }
};


// ─────────────────────────────────────────────────────────────────────────────
// GET /api/auth/signup-vehicle/:userId
// Check whether the user has already registered a vehicle.
// Useful for the frontend to decide whether to show the vehicle step.
// ─────────────────────────────────────────────────────────────────────────────
const getVehicleStatus = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ error: 'Invalid user ID.' });
        }

        const user = await User.findById(userId).select('personalVehicle');
        if (!user) return res.status(404).json({ error: 'User not found.' });

        const registered = !!(user.personalVehicle && user.personalVehicle.vehicleNumber);

        return res.status(200).json({
            success: true,
            vehicleRegistered: registered,
            vehicle: registered ? user.personalVehicle : null,
        });

    } catch (err) {
        console.error('[getVehicleStatus]', err.message);
        return res.status(500).json({ error: 'Internal server error.' });
    }
};


// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/location/update
// Mobile app calls this every 12 hours (triggered when nextLocationUpdateDue passes).
// ─────────────────────────────────────────────────────────────────────────────
const updateUserLocation = async (req, res) => {
    try {
        const { userId, latitude, longitude, address } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ error: 'Invalid user ID.' });
        }

        const lat = parseFloat(latitude);
        const lng = parseFloat(longitude);

        if (isNaN(lat) || lat < -90  || lat > 90)  return res.status(400).json({ error: 'Invalid latitude.'  });
        if (isNaN(lng) || lng < -180 || lng > 180) return res.status(400).json({ error: 'Invalid longitude.' });

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ error: 'User not found.' });

        // Only update location for users who have registered a vehicle
        if (!user.personalVehicle || !user.personalVehicle.vehicleNumber) {
            return res.status(403).json({ error: 'No vehicle registered. Please complete sign-up first.' });
        }

        await user.recordLocation(lat, lng, address || '');

        return res.status(200).json({
            success: true,
            message: 'Location updated successfully.',
            currentLocation:       user.currentLocation,
            nextLocationUpdateDue: user.nextLocationUpdateDue,
        });

    } catch (err) {
        console.error('[updateUserLocation]', err.message);
        return res.status(500).json({ error: 'Internal server error.' });
    }
};


// ─────────────────────────────────────────────────────────────────────────────
// GET /api/location/history/:userId
// Paginated location history — newest first.
// ─────────────────────────────────────────────────────────────────────────────
const getLocationHistory = async (req, res) => {
    try {
        const { userId } = req.params;
        const { page = 1, limit = 20 } = req.query;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ error: 'Invalid user ID.' });
        }

        const user = await User.findById(userId).select('locationHistory currentLocation nextLocationUpdateDue');
        if (!user) return res.status(404).json({ error: 'User not found.' });

        const history   = [...user.locationHistory].reverse();
        const total     = history.length;
        const start     = (Number(page) - 1) * Number(limit);
        const paginated = history.slice(start, start + Number(limit));

        return res.status(200).json({
            success: true,
            currentLocation:       user.currentLocation,
            nextLocationUpdateDue: user.nextLocationUpdateDue,
            pagination: { total, page: Number(page), limit: Number(limit) },
            locationHistory: paginated,
        });

    } catch (err) {
        console.error('[getLocationHistory]', err.message);
        return res.status(500).json({ error: 'Internal server error.' });
    }
};


module.exports = {
    registerVehicleAtSignUp,
    getVehicleStatus,
    updateUserLocation,
    getLocationHistory,
};