const axios = require('axios');
const { getUlipToken } = require("./ulipApiAccess.js");

const User = require('../models/user');
const { updateKycCompletionStatus } = require('../utils/kycUtils');

// async function aadharVerification(req, res) {
//   try {
//     console.log("Received aadharVerification request body:", req.body);

//     const ulipToken = await getUlipToken();
//     const { uid, name, dob, gender, mobile, userId } = req.body;

//     if ([uid, name, dob, gender, mobile].some(field => !field || field.trim() === "")) {
//       return res.status(400).json({ message: "All fields are required" });
//     }

//     const options = {
//       method: 'POST',
//       url: 'https://www.ulipstaging.dpiit.gov.in/ulip/v1.0.0/DIGILOCKER/01',
//       headers: {
//         'Content-Type': 'application/json',
//         'Authorization': `Bearer ${ulipToken}`,
//       },
//       data: { uid, name, dob, gender, mobile, consent: "Y" }
//     };

//     const apiResponse = await axios.request(options);

//     // ✅ Proper error handling
//     if (apiResponse.data.error && apiResponse.data.error !== 'false') {
//       return res.status(400).json({
//         message: 'Aadhar Verification Failed',
//         error: apiResponse.data.error_description || apiResponse.data.message || apiResponse.data.error
//       });
//     }

//     const response = apiResponse?.data?.response?.[0]?.response;

// // ✅ Check inside the actual response
// if (response?.error && response.error !== 'false') {
//   return res.status(400).json({
//     message: 'Aadhar Verification Failed',
//     error: response.error_description || response.message || response.error
//   });
// }

// if (!response || Object.keys(response).length === 0) {
//   return res.status(400).json({ message: 'Invalid response from Aadhar verification API' });
// }

//     await User.findByIdAndUpdate(userId, {
//       "kyc.aadhar": { verified: true, data: response }
//     });

//     await updateKycCompletionStatus(userId);

//     return res.status(200).json({ response, message: 'Aadhar Verified Successfully' });

//   } catch (error) {
//     console.error("Error in aadharVerification:", error);
//     return res.status(400).json({ message: error.message || "Aadhar verification failed" });
//   }
// }



async function aadharVerification(req, res) {
  try {
    console.log("🟢 Received Aadhar request:", req.body);
    const { uid, name, dob, gender, mobile, userId } = req.body;
    console.log("Received aadharVerification request body:", req.body);

    // Validate inputs
    if ([uid, name, dob, gender, mobile].some(f => !f || f.trim() === '')) {
      return res.status(400).json({ message: "All fields are required" });
    }

    console.log("🧪 Checking for mock UID...");
if (uid.trim().toLowerCase() === 'mock') {
  console.log("✅ MOCK flow triggered for Aadhar");

  const mockResponse = { uid, name, dob, gender, mobile, verified: true };

  await User.findByIdAndUpdate(userId, {
    "kyc.aadhar": { verified: true, data: mockResponse }
  });
  await updateKycCompletionStatus(userId);

  return res.status(200).json({ message: "Aadhar Verified (mock)", response: mockResponse });
}

    // ✅ Mocked shortcut (use only in development)
    if (uid === 'mock') {
      const mockResponse = { uid, name, dob, gender, mobile, verified: true };
      await User.findByIdAndUpdate(userId, {
        "kyc.aadhar": { verified: true, data: mockResponse }
      });
      await updateKycCompletionStatus(userId);
      return res.status(200).json({ message: "Aadhar Verified (mock)", response: mockResponse });
    }

    const ulipToken = await getUlipToken();

    const options = {
      method: 'POST',
      url: 'https://www.ulipstaging.dpiit.gov.in/ulip/v1.0.0/DIGILOCKER/01',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ulipToken}`
      },
      timeout: 10000, // ⏱️ 10s timeout
      data: {
        uid,
        name,
        dob,
        gender,
        mobile,
        consent: "Y"
      }
    };

    const apiResponse = await axios.request(options);

    const response = apiResponse?.data?.response?.[0]?.response;

    if (!response || response?.error === 'true') {
      return res.status(400).json({
        message: 'Aadhar Verification Failed',
        error: response?.message || "Invalid response from ULIP"
      });
    }

    await User.findByIdAndUpdate(userId, {
      "kyc.aadhar": { verified: true, data: response }
    });

    await updateKycCompletionStatus(userId);

    return res.status(200).json({ message: "Aadhar Verified Successfully", response });

  } catch (error) {
    console.error("Aadhar API error:", error?.response?.data || error.message || error);
    return res.status(400).json({
      message: "Aadhar Verification Failed",
      error: error?.response?.data || error.message || "Unknown error"
    });
  }
}


// For new users only. User do not have digilocker account will recieve otp on moible number
async function digilockerOtpVerification(req, res) {

    try {
        const ulipToken = await getUlipToken();
        const { mobile, otp, code_challenge, code_verifier } = req.body;

        if (
            [mobile, otp, code_challenge, code_verifier].some((field) => field?.trim() === "")
        ) {
            throw new Error(400, "All fields are required")
        }

        const options = {
            method: 'POST',
            url: 'https://www.ulipstaging.dpiit.gov.in/ulip/v1.0.0/DIGILOCKER/02',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${ulipToken}`,
            },
            data: { mobile, otp, code_challenge, code_verifier }
        }

        const apiResponse = await axios.request(options);
        const response = apiResponse?.data?.response?.[0]?.response;

        if (apiResponse.data.error === 'true' || !response) {
            throw new Error(400, ('DL Verification Failed'));
        }

        return res.status(200).json(response);
    }
    catch (error) {
        // console.log('Error', error);
        return res.status(400).json(error.message);
    }
};

async function digilockerToken(code, code_verifier) {
    try {
        const ulipToken = await getUlipToken();

        if (
            [code, code_verifier].some((field) => field?.trim() === "")
        ) {
            throw new Error(400, "All fields are required")
        }

        const options = {
            method: 'POST',
            url: 'https://www.ulipstaging.dpiit.gov.in/ulip/v1.0.0/DIGILOCKER/03',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${ulipToken}`,
            },
            data: { code, code_verifier }
        }

        const apiResponse = await axios.request(options);
        const token = apiResponse?.data?.response?.[0]?.response.access_token;

        return token;
    }
    catch (error) {
        // console.log('Error', error);
        // return res.status(400).json(error.message);
    }
};


// async function panVerification(req, res) {
//   try {
//     const { panno, PANFullName, code, code_verifier, userId } = req.body;

//     if ([panno, PANFullName, code, code_verifier, userId].some(f => !f || f.trim() === '')) {
//       return res.status(400).json({ message: "All fields are required" });
//     }

//     // Get access token internally
//     const token = await digilockerToken(code, code_verifier);

//     if (!token) {
//       return res.status(400).json({ message: "Failed to get access token" });
//     }

//     const ulipToken = getUlipToken();

//     const options = {
//       method: 'POST',
//       url: 'https://www.ulipstaging.dpiit.gov.in/ulip/v1.0.0/DIGILOCKER/04',
//       headers: {
//         'Content-Type': 'application/json',
//         'Authorization': `Bearer ${ulipToken}`,
//       },
//       data: { panno, PANFullName, token, consent: "Y" }
//     };

//     const apiResponse = await axios.request(options);

//     if (apiResponse.data.error === 'true') {
//       return res.status(400).json({ message: "PAN Verification Failed", error: apiResponse.data.message });
//     }

//     const response = apiResponse?.data?.response?.[0]?.response;

//     await User.findByIdAndUpdate(userId, {
//       "kyc.pan": { verified: true, data: response }
//     });

//     await updateKycCompletionStatus(userId);

//     return res.status(200).json({ message: "PAN Verified Successfully", response });

//   } catch (error) {
//     console.error("Error in PAN verification:", error);
//     return res.status(400).json({ message: error.message || "PAN verification failed" });
//   }
// }

async function panVerification(req, res) {
  try {
    const { panno, PANFullName, code, code_verifier, userId } = req.body;

    if (
  !panno?.trim() ||
  !PANFullName?.trim() ||
  !code?.trim() ||
  !code_verifier?.trim() ||
  !userId
) {
  return res.status(400).json({ message: "All fields are required" });
}

    // ✅ MOCK PAN logic — only for development/testing
    if (panno === 'mock') {
      const mockResponse = {
        panno: 'ABCDE1234F',
        name: PANFullName,
        dob: '19900101',
        verified: true
      };

      await User.findByIdAndUpdate(userId, {
        "kyc.pan": { verified: true, data: mockResponse }
      });

      await updateKycCompletionStatus(userId);

      return res.status(200).json({
        message: "PAN Verified (mock)",
        response: mockResponse
      });
    }

    // 🔐 REAL PAN verification flow
    const token = await digilockerToken(code, code_verifier);
    if (!token) {
      return res.status(400).json({ message: "Failed to get access token" });
    }

    const ulipToken = await getUlipToken(); // 🔧 you were missing the `await` here

    const options = {
      method: 'POST',
      url: 'https://www.ulipstaging.dpiit.gov.in/ulip/v1.0.0/DIGILOCKER/04',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ulipToken}`,
      },
      data: { panno, PANFullName, token, consent: "Y" }
    };

    const apiResponse = await axios.request(options);

    if (apiResponse.data.error === 'true') {
      return res.status(400).json({ message: "PAN Verification Failed", error: apiResponse.data.message });
    }

    const response = apiResponse?.data?.response?.[0]?.response;

    await User.findByIdAndUpdate(userId, {
      "kyc.pan": { verified: true, data: response }
    });

    await updateKycCompletionStatus(userId);

    return res.status(200).json({ message: "PAN Verified Successfully", response });

  } catch (error) {
    console.error("Error in PAN verification:", error);
    return res.status(400).json({ message: error.message || "PAN verification failed" });
  }
}


module.exports = { aadharVerification, digilockerOtpVerification, panVerification };
