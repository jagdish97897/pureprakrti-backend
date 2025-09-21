const axios = require('axios');

const getDistance = async (sourcePincode, destinationPincode) => {
    try {
        const response = await axios.get(
            `https://maps.googleapis.com/maps/api/distancematrix/json`,
            {
                params: {
                    origins: sourcePincode,
                    destinations: destinationPincode,
                    key: process.env.GOOGLE_GEOCODING_API_KEY
                }
            }
        );

        if (!response) {
            throw new Error('Invalid pincode');
        }

        const source = response?.data?.origin_addresses;
        const destination = response?.data?.destination_addresses;

        if (!source?.[0].length) { throw new Error('Source not found'); }

        if (!destination?.[0].length) { throw new Error('Destination not found'); }


        // Extract distance information
        const distanceInfo = response?.data?.rows[0]?.elements[0];
        const distance = distanceInfo?.distance?.text;
        // console.log(distance);
        return { distanceString: distance, source: source?.[0], destination: destination?.[0] };
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}

module.exports = { getDistance };