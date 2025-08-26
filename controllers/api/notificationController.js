var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
const log = require("../../helpers/logErrorData");


/**
* Description:  Brand List
* @param req
* @param res brand list with jwt token
* Developer: Biswajit Pal
**/

const notificationList = async (req, res) => {
    try {
        let token = req.headers["token"];
        const customerId = req.body.customerId;

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (customerId && customerId != '' && customerId != null) {
                    let notificationList = await models.notification.findAll({ where: { customerId: customerId } });
                    if (notificationList && notificationList.length > 0) {
                        return res.status(200).send({ success: true, details: notificationList, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        return res.status(200).send({ success: false, details: [], message: "Notification not found", errorNode: { errorCode: 1, errorMsg: "Notification not found" } });
                    }
                } else {
                    return res.status(200).send({ success: false, details: [], message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "Company id is required" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'notificationController/notificationList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
}

const notificationCount = async (req, res) => {
    try {
        let token = req.headers["token"];
        const customerId = req.body.customerId;

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (customerId && customerId != '' && customerId != null) {
                    let totalNotificationCount = await models.notification.count({ where: { customerId: customerId } });
                    let readNotificationCount = await models.notification.count({ where: { customerId: customerId, status: 'Inactive' } });
                    let unReadNotificationCount = await models.notification.count({ where: { customerId: customerId, status: 'Active' } });
                    return res.status(200).send({ success: true, totalNotificationCount: totalNotificationCount, readNotificationCount: readNotificationCount, unReadNotificationCount: unReadNotificationCount, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                } else {
                    return res.status(200).send({ success: false, details: [], message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "Company id is required" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'notificationController/notificationCount');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
}

const activeInactiveNotification = async (req, res) => {
    try {
        let token = req.headers["token"];
        const customerId = req.body.customerId;
        const notificationId = req.body.notificationId;

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (customerId && customerId != '' && customerId != null) {
                    if (notificationId && notificationId != '') {
                        let notificationList = await models.notification.findOne({ where: { customerId: customerId, id: notificationId } });
                        if (notificationList) {
                            await models.notification.update({
                                status: 'Inactive'
                            }, { where: { id: notificationId, customerId: customerId } });
                            return res.status(200).send({ success: true, message: "Notification seen", errorNode: { errorCode: 0, errorMsg: "Notification seen" } });
                        } else {
                            return res.status(200).send({ success: false, message: "Notification not found", errorNode: { errorCode: 1, errorMsg: "Notification not found" } });
                        }
                    } else {
                        let notificationList = await models.notification.findAll({ where: { customerId: customerId } });
                        if (notificationList && notificationList.length > 0) {
                            await models.notification.update({
                                status: 'Inactive'
                            }, { where: { customerId: customerId } });
                            return res.status(200).send({ success: true, message: "All notification seen", errorNode: { errorCode: 0, errorMsg: "All notification seen" } });
                        } else {
                            return res.status(200).send({ success: false, message: "Notification not found", errorNode: { errorCode: 1, errorMsg: "Notification not found" } });
                        }
                    }
                } else {
                    return res.status(200).send({ success: false, details: [], message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "Company id is required" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'notificationController/activeInactiveNotification');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
}

module.exports = {
    notificationList,
    notificationCount,
    activeInactiveNotification
};