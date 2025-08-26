var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
const logger = require("../../helpers/logEvents");
const log = require("../../helpers/logErrorData");


const inventoryUpdate = async (req, res, next) => {
    try {
        logger.Logger.inventoryUpdate('Inventory Update ' + JSON.stringify(req.body));
        var token = req.headers['authorization'];
        if (!token) {
            return res.status(401).send({ "responseCode": 401, "responseMessage": "Token is required" });
        }
        token = token.slice(7);
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                return res.status(401).send({ "responseCode": 401, "responseMessage": "Invalid Token" });
            } else {
                const { location_ref_id, items, variants, add_ons, in_stock, next_available_at } = req.body;
                if (items) {
                    await itemInventoryUpdate(items, in_stock, location_ref_id, next_available_at);
                }
                if (variants) {
                    await itemInventoryUpdate(variants, in_stock, location_ref_id, next_available_at);
                }
                if (add_ons) {
                    await itemInventoryUpdate(add_ons, in_stock, location_ref_id, next_available_at);
                }
                return res.status(200).send({ "responseCode": 200, "responseMessage": "Inventory Status Successfully Updated" });
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'ubpInventoryController/inventoryUpdate'); // Logging the error
        console.log(error);
        return res.status(500).send({ "responseCode": 500, "responseMessage": "Something went wrong" });
    }
};

async function itemInventoryUpdate(items, in_stock, location_ref_id, next_available_at) {
    for (var j = 0; j < items.length; j++) {
        await models.products.update({
            inStock: in_stock
        }, { where: { storeRefId: location_ref_id, refId: items[j] } });
    }
};

module.exports = {
    inventoryUpdate
};