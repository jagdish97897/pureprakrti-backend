// const axios = require('axios');
// const { getUlipToken } = require("./ulipApiAccess.js");
// const User = require('../models/user');

// async function drivingLicenceVerification(req, res) {
//   try {
//     const { dlnumber, dob, userId } = req.body;
//     const ulipToken = getUlipToken();

//     if ([dlnumber, dob, userId].some((field) => !field || field.trim() === "")) {
//       return res.status(400).json({ message: "All fields are required" });
//     }

//     const options = {
//       method: 'POST',
//       url: 'https://www.ulipstaging.dpiit.gov.in/ulip/v1.0.0/SARATHI/01',
//       headers: {
//         'Content-Type': 'application/json',
//         'Authorization': `Bearer ${ulipToken}`,
//       },
//       data: { dlnumber, dob }
//     };

//     const apiResponse = await axios.request(options);
//     const response = apiResponse?.data?.response?.[0]?.response;

//     // ✅ ULIP might return internal errors inside response
//     if (response?.error && response.error !== 'false') {
//       return res.status(400).json({
//         message: 'Driving Licence Verification Failed',
//         error: response.error_description || response.message || response.error
//       });
//     }


//     const dlDetails = response?.dldetobj?.[0];
//     if (!dlDetails || dlDetails.errorcd === -1 || dlDetails.erormsg) {
//       return res.status(400).json({
//         message: 'Driving Licence Verification Failed',
//         error: dlDetails?.erormsg || "Details not found"
//       });
//     }

//     // Optional: update DB if needed
//     await User.findByIdAndUpdate(userId, {
//       "kyc.drivingLicence": { verified: true, data: response }
//     });

//     return res.status(200).json({ message: 'DL Verified Successfully', response });

//   } catch (error) {
//     console.error("Error in DL verification:", error);
//     return res.status(400).json({ message: error.message || "Driving licence verification failed" });
//   }
// };

// module.exports = { drivingLicenceVerification };

import axios from "axios";
import { ApiError } from "./ApiError.js";
// const { getUlipToken } = require("./ulipApiAccess.js");
import { getUlipToken } from './ulipApiAccess.js';

async function drivingLicenceVerification(dlnumber, dob) {

    try {
      if (dlnumber === 'mock') {
      return {
        dlnumber: 'DL-123456789012',
        dob,
        name: 'Mock DL User',
        verified: true
      };
    }
      const ulipToken = getUlipToken();
        if (
            [dlnumber, dob].some((field) => field?.trim() === "")
        ) {
            throw new ApiError(400, "All fields are required")
        }

        const options = {
            method: 'POST',
            url: 'https://www.ulipstaging.dpiit.gov.in/ulip/v1.0.0/SARATHI/01',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${ulipToken}`,
            },
            data: { dlnumber, dob }
        };

        const apiResponse = await axios.request(options);
        const response = apiResponse?.data?.response?.[0]?.response;

        if (apiResponse.data.error === 'true') {
            throw new ApiError(400, ('DL Verification Failed'));
        }

        return response;
    } catch (error) {
        throw new ApiError(400, error.message);
    }
};

export { drivingLicenceVerification };
