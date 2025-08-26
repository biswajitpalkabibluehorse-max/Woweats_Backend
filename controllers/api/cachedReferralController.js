var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
const log = require("../../helpers/logErrorData");
var imageHelper = require("../../helpers/uploadImage");
const NodeCache = require('node-cache');
const { body } = require('express-validator/check');
const cache = new NodeCache({ stdTTL: 600 });

/**
* Description:  IOS Refarrel Create
* @param req
* @param res IOS Refarrel Create
* Developer: Kumaresh Sasmal
**/

const create = async (req, res) => {
    try {
        var resp = {};
        var existKey = 0;
        if (req.body.key != "" && req.body.key != null && req.body.refId != "" && req.body.refId != null && req.body.platform != "" && req.body.platform != null) {
            existKey = await models.cachedReferral.count({ where: { key: req.body.key } });
            req.body.createdAt = Date.now();
            if (existKey > 0) {
                await models.cachedReferral.update(req.body, { where: { key: req.body.key } });
                resp = await models.cachedReferral.findOne({ where: { key: req.body.key } });
            } else {
                req.body.isUsed = false;
                resp = await models.cachedReferral.create(req.body);
            }
            if (resp && resp.id > 0) {
                return res.status(200).send({ data: { success: true, details: resp, message: `Referral ${existKey > 0 ? "updated" : "created"} successfully` }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
            } else {
                return res.status(200).send({ success: false, details: {}, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: "Internal server error" } });
            }
        } else {
            return res.status(500).send({ success: false, details: [], errorNode: { errorCode: 1, errorMsg: "All fields required" } });
        }
    } catch (error) {
        return res.status(500).send({ success: false, details: [], errorNode: { errorCode: 1, errorMsg: "Internal server error" } });
    }
};


const fetch = async (req, res) => {
    try {
        var resp = {};
        if (req.body.key != "" && req.body.key != null && req.body.platform != "" && req.body.platform != null) {
            resp = await models.cachedReferral.findOne({ where: { key: req.body.key, platform: req.body.platform } });
            if (resp && resp.id > 0) {
                return res.status(200).send({ data: { success: true, details: resp, message: "Referral successfully fetch" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
            } else {
                return res.status(200).send({ success: false, details: {}, errorNode: { errorCode: 1, errorMsg: "Not found" } });
            }
        } else {
            return res.status(200).send({ success: false, details: {}, errorNode: { errorCode: 1, errorMsg: "Not found" } });
        }
    } catch (error) {
        return res.status(500).send({ success: false, details: {}, errorNode: { errorCode: 1, errorMsg: "Internal server error" } });
    }
};

module.exports = {
    create,
    fetch
};