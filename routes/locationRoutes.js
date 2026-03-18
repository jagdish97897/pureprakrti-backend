/**
 * routes/locationRoutes.js
 *
 * Mount in app.js:
 *   const locationRoutes = require('./routes/locationRoutes');
 *   app.use('/api', locationRoutes);
 */

const express = require('express');
const router  = express.Router();

const {
    registerVehicleAtSignUp,
    getVehicleStatus,
    updateUserLocation,
    getLocationHistory,
} = require('../services/locationService');

// ── Sign-up: register vehicle once (POST) / check status (GET) ───────────────
router.post('/auth/signup-vehicle',        registerVehicleAtSignUp);
router.get ('/auth/signup-vehicle/:userId', getVehicleStatus);

// ── Location updates (every 12 hours from mobile) ────────────────────────────
router.patch('/location/update',              updateUserLocation);
router.get  ('/location/history/:userId',     getLocationHistory);

module.exports = router;