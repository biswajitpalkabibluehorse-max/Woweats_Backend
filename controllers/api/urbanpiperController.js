var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
const logger = require("../../helpers/logEvents");
var ubPiperMenuSync = require("../../helpers/ubPiperMenuSync");
const fs = require('fs');
const path = require('path');

const urbanpiperMenuUpload = async (req, res, next) => {
    const errormessage = [];
    const token = req.headers['authorization']?.trim();

    if (!token) {
        errormessage.push('Token is required');
        const response = { responseCode: 401, success: false, error_msgs: errormessage }
        logger.Logger.urbanpiperMenuSync('', 'Failed', JSON.stringify(response));
        return res.status(401).send(response);
    }

    try {
        const { location, bill_components, menu } = req.body;

        if (!location || !location.ref_id) {
            errormessage.push('Location data with ref_id is required');
            const response = { responseCode: 400, success: false, error_msgs: errormessage }
            logger.Logger.urbanpiperMenuSync('', 'Failed', JSON.stringify(response));
            return res.status(400).send(response);
        }

        if (!menu) {
            errormessage.push('Menu data is required');
            const response = { responseCode: 400, success: false, error_msgs: errormessage }
            logger.Logger.urbanpiperMenuSync(location.ref_id, 'Failed', JSON.stringify(response));
            return res.status(400).send(response);
        }

        const { min_delivery_time, min_pickup_time, ref_id } = location;

        await uploadJsonData(ref_id, req.body);

        const storedet = await models.stores.findOne({
            attributes: ['id', 'refId', 'clientId'],
            where: { refId: ref_id, status: 'Yes' }
        });

        if (!storedet) {
            errormessage.push('Store not found or inactive');
            const response = { responseCode: 404, success: false, error_msgs: errormessage }
            logger.Logger.urbanpiperMenuSync(ref_id, 'Failed', JSON.stringify(response));
            return res.status(404).send(response);
        }

        await models.stores.update({
            minDeliveryTime: min_delivery_time,
            minPickupTime: min_pickup_time
        }, { where: { id: storedet.id } });

        const response = await ubPiperMenuSync.menuSync(bill_components, menu, storedet);
        if (response.success = true) {
            const responseData = { responseCode: 200, success: true, error_msgs: {} }
            logger.Logger.urbanpiperMenuSync(storedet.refId, 'Success', JSON.stringify(responseData));
            return res.status(200).send(responseData);
        } else {
            const responseData = { responseCode: 400, success: false, error_msgs: response.message }
            logger.Logger.urbanpiperMenuSync(storedet.refId, 'Faild', JSON.stringify(responseData));
            return res.status(200).send(responseData);
        }
    } catch (error) {
        errormessage.push('Internal server error: ' + error.message);
        const response = { responseCode: 500, success: false, error_msgs: errormessage }
        logger.Logger.urbanpiperMenuSync('', 'Failed', JSON.stringify(response));
        return res.status(500).send(response);
    }
};

async function uploadJsonData(fileName, jsonData) {
    const dirPath = path.join(__dirname, '../../public/storeWiseMenu/'); // Ensure directory exists
    const filePath = path.join(dirPath, `${fileName}.json`);  // Full file path

    // Check if directory exists, create if not
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }

    // Create a writable stream for the file
    const writeStream = fs.createWriteStream(filePath, { encoding: 'utf-8' });

    // Write the JSON data to the file
    writeStream.write(JSON.stringify(jsonData, null, 2));
    writeStream.end();

    // Handle stream events
    writeStream.on('finish', () => {
        console.log(`File uploaded successfully at: ${filePath}`);
    });

    writeStream.on('error', (err) => {
        console.error('Error writing file using streams:', err);
        throw err;
    });

    // Return the success result
    return { success: true, filePath };
}

module.exports = {
    urbanpiperMenuUpload
};