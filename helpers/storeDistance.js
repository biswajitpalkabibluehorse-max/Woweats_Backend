var models = require('../models');
const axios = require('axios');
const key = process.env.distanceApiKey;
const moment = require('moment');
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });

async function checkStoreDistance(storeId, destinationsLat, destinationsLng) {
    let storeDetails = await models.stores.findOne({
        where: { id: storeId },
        include: [{
            model: models.client,
            attributes: ['foodPreparationTime']
        }]
    });
    if (storeDetails) {
        const cacheKey = `checkStoreDistance_${storeId}_${destinationsLat}_${destinationsLng}`;
        const cachedData = cache.get(cacheKey);
        if (cachedData) {
            console.log("Serving from cache");
            return res.status(200).send(cachedData);
        }
        let openStore = true;
        if (storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
            let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
            if (checkStoreTime && checkStoreTime == true) {
                openStore = true;
            } else {
                openStore = false;
            }
        }
        let storeLat = storeDetails.latitude;
        let storeLng = storeDetails.longitude;
        let response = await axios.get(`https://maps.googleapis.com/maps/api/distancematrix/json?units=imperial&origins=${storeLat},${storeLng}&destinations=${destinationsLat}%2C${destinationsLng}&key=${key}`);
        if (response.data) {
            let foodPreparationTime = (storeDetails && storeDetails.client.foodPreparationTime != '' && storeDetails.client.foodPreparationTime != null) ? storeDetails.client.foodPreparationTime : 20;
            if (response.data.rows[0].elements[0].distance && response.data.rows[0].elements[0].duration) {
                let distance = response.data.rows[0].elements[0].distance.value;
                if (distance > 0) {
                    let deliveryTime = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery time per km in min" } });
                    let deliveryTimePerKm = (deliveryTime && deliveryTime.value != '' && deliveryTime.value != null) ? deliveryTime.value : 10;
                    let netDistance = Number(distance) / 1000;
                    let duration = Math.floor((Number(netDistance.toFixed(2)) * Number(deliveryTimePerKm)) + foodPreparationTime);
                    let data = {
                        "distance": Number(netDistance.toFixed(2)),
                        "duration": `${duration} mins`,
                        "openStore": openStore,
                        "details": storeDetails
                    }
                    return (data);
                } else {
                    let data = {
                        "distance": null,
                        "duration": `${foodPreparationTime} mins`,
                        "openStore": openStore,
                        "details": JSON.parse(JSON.stringify(storeDetails))
                    }
                    cache.set(cacheKey, data);
                    return (data);
                }
            } else {
                let data = {
                    "distance": null,
                    "duration": `${foodPreparationTime} mins`,
                    "openStore": openStore,
                    "details": storeDetails
                }
                return (data);
            }
        }
    }

};

async function isStoreOpen(openHour, closeHour) {
    const startHour = openHour;   // Start hour in 24-hour format (11 AM)
    const endHour = closeHour;      // End hour in 24-hour format (1 AM next day)

    const currentHour = moment(Date.now()).format('HH:MM:SS');

    if (startHour < endHour) {
        // Case where end time is on the same calendar day
        if (currentHour >= startHour && currentHour < endHour) {
            return true;
        } else {
            return false;
        }
    } else {
        // Case where end time spans past midnight
        if (currentHour >= startHour || currentHour < endHour) {
            return true;
        } else {
            return false;
        }
    }
};

async function getPinCodeFromLatLng(lat, lng, pin) {
    var apiKey = 'AIzaSyBDWZVj0gP_cun5xZUsPX4Xlj - s4twiCGQ'
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`;

    try {
        const response = await axios.get(url);
        const results = response.data.results;

        if (results.length > 0) {
            const components = results[0].address_components;
            const postalCodeObj = components.find(c => c.types.includes('postal_code'));
            return postalCodeObj ? postalCodeObj.long_name : pin;
        } else {
            return pin;
        }
    } catch (error) {
        console.error('Error:', error.message);
        return null;
    }
};

module.exports = {
    checkStoreDistance: checkStoreDistance,
    getPinCodeFromLatLng: getPinCodeFromLatLng
};
