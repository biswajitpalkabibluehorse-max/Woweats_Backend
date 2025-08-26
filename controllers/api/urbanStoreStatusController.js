const { NUMBER } = require('sequelize');
var models = require('../../models');
const jwt = require("jsonwebtoken");
const logger = require("../../helpers/logEvents");
const SECRET = process.env.SECRET;


const storeStatus = async (req, res, next) => {
    var token = req.headers['authorization'];
    
    if (!token) {
        return res.status(401).send({ responseCode: 401, responseMessage: 'Token is required' });
    }
    logger.Logger.storeStatusUpdate('Store Status Update ' + JSON.stringify(req.body));
    token = token.slice(7);
    jwt.verify(token, SECRET, async (err, decoded) => {
        if (err) {
            return res.status(401).send({ responseCode: 401, responseMessage: 'Invalid Token' });
        } else {
            const { location_ref_id, ordering_enabled } = req.body;
            if (location_ref_id == '' && location_ref_id == null) {
                return res.status(400).send({ responseCode: 400, responseMessage: 'location_ref_id is a required field' });
            } else {
                if (ordering_enabled == true) {
                    var status = 'Yes';
                } else {
                    var status = 'No';
                }
                await models.stores.update({
                    status: status
                }, { where: { refId: location_ref_id } });
                return res.status(200).send({ responseCode: 200, responseMessage: 'Store Toggle Details Successfully Updated' });
            }
        }
    })
};

const storeDetails = async (req, res, next) => {
    const storeId = req.body.storeId || null;
    if (storeId && storeId != null && storeId != '') {
        try {
            const store = await models.stores.findOne({
                attributes: ['id', 'storeName', 'address', 'latitude', 'longitude'],
                where: { id: storeId }
            });

            if (store) {
                const StoreDetails = {
                    "id": store.id,
                    "storeName": store.storeName,
                    "address": store.address,
                    "latitude": parseFloat(store.latitude),
                    "longitude": parseFloat(store.longitude)
                };

                return res.status(200).send({
                    success: true,
                    StoreDetails,
                    errorNode: {
                        errorCode: 0,
                        errorMsg: "No Error"
                    }
                });
            } else {
                return res.status(200).send({
                    success: false,
                    details: null,
                    message: "No store found",
                    errorNode: {
                        errorCode: 1,
                        errorMsg: "No store found"
                    }
                });
            }
        } catch (error) {
            return res.status(500).send({
                success: false,
                message: "Something went wrong",
                errorNode: {
                    errorCode: 1,
                    errorMsg: error
                }
            });
        }
    } else {
        return res.status(400).send({
            success: false,
            message: 'Store id is required',
            errorNode: {
                errorCode: 1,
                errorMsg: 'Store id is required'
            }
        });
    }
}

module.exports = {
    storeStatus,
    storeDetails
};