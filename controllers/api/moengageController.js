const models = require("../../models/index");
var Sequelize = require("sequelize");
const log = require("../../helpers/logErrorData");
const moengageNotification = require('../../helpers/moengageNotification');

const generateMoengageToken = async (req, res) => {
    try {
        const { userId, token, platform } = req.body;
        if (userId && userId != '' && token && token != '') {
            let customerDetails = await models.customers.findOne({ attributes: ['id', 'pushWebToken', 'pushAndroidToken', 'pushIosToken'], where: { id: userId } });
            if (customerDetails) {
                if (platform == 'Web') {
                    await models.customers.update({
                        pushWebToken: token
                    }, { where: { id: userId } });
                    return res.status(200).send({ success: true, message: 'Update token successfully', errorNode: { errorCode: 0, errorMsg: "No Error" } });
                } else if (platform == 'Android') {
                    await models.customers.update({
                        pushAndroidToken: token
                    }, { where: { id: userId } });
                    return res.status(200).send({ success: true, message: 'Update token successfully', errorNode: { errorCode: 0, errorMsg: "No Error" } });
                } else if (platform == 'Ios') {
                    await models.customers.update({
                        pushIosToken: token
                    }, { where: { id: userId } });
                    return res.status(200).send({ success: true, message: 'Update token successfully', errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }
            } else {
                return res.status(200).send({ success: false, message: 'Customer dose not exist', errorNode: { errorCode: 1, errorMsg: "Customer dose not exist" } });
            }
        } else {
            res.status(200).send({ data: { success: false, message: 'All fields are required' } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/addCustomerToken');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const sendPush = async (req, res) => {

    const { appId, campaignName, apiSecret, payload, targetAudience, targetUserAttributes } = req.body;

    try {
        const result = await moengageNotification.sendMoengagePush(appId, campaignName, apiSecret, payload, targetAudience, targetUserAttributes);
        res.status(200).json({
            message: "Push notification sent successfully!",
            result: result
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    generateMoengageToken,
    sendPush
};