var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
const log = require("../../helpers/logErrorData");


/**
* Description:  Privacy Policy List
* @param req
* @param res user details with jwt token
* Developer: Biswajit Pal Kabi
**/


const privacyPolicyList = async (req, res, next) => {
    try {
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                let privacyPolicyList = await models.cms.findAll({ attributes: ['id', 'title', 'description'], where: { status: 'Active', slug: 'privacy-policy' } })
                if (privacyPolicyList.length > 0) {
                    return res.status(200).send({
                        success: true,
                        details: privacyPolicyList,
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                } else {
                    return res.status(200).send({
                        success: true,
                        details: [],
                        message: "NO privacy policy found",
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "NO privacy policy found"
                        }
                    });
                }
            }
        });
    } catch (error) {
        console.error('Error in privacyPolicyList:', error);
        await log.errorInformationLog(error, 'cmsController/privacyPolicyList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const termsAndConditionList = async (req, res, next) => {
    try {
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                return res.status(401).json("Invalid Token");
            } else {
                let termsAndConditionList = await models.cms.findAll({ attributes: ['id', 'title', 'description'], where: { status: 'Active', slug: 'termsconditions' } })
                if (termsAndConditionList.length > 0) {
                    return res.status(200).send({
                        success: true,
                        details: termsAndConditionList,
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                } else {
                    return res.status(200).send({
                        success: true,
                        details: [],
                        message: "NO terms and condition found",
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "NO terms and condition found"
                        }
                    });
                }
            }
        });
    } catch (error) {
        console.error('Error in termsAndConditionList:', error);
        await log.errorInformationLog(error, 'cmsController/termsAndConditionList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const disclaimerList = async (req, res, next) => {
    try {
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                return res.status(401).json("Invalid Token");
            } else {
                let disclaimerList = await models.cms.findAll({ attributes: ['id', 'title', 'description'], where: { status: 'Active', slug: 'disclaimer' } })
                if (disclaimerList.length > 0) {
                    return res.status(200).send({
                        success: true,
                        details: disclaimerList,
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                } else {
                    return res.status(200).send({
                        success: true,
                        details: [],
                        message: "NO disclaimer found",
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "NO disclaimer found"
                        }
                    });
                }
            }
        });
    } catch (error) {
        console.error('Error in disclaimerList:', error);
        await log.errorInformationLog(error, 'cmsController/disclaimerList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const cancelationPolicyList = async (req, res, next) => {
    try {
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                return res.status(401).json("Invalid Token");
            } else {
                let cancelationPolicyList = await models.cms.findAll({ attributes: ['id', 'title', 'description'], where: { status: 'Active', title: 'Cancellation Policy' } })
                if (cancelationPolicyList.length > 0) {
                    return res.status(200).send({
                        success: true,
                        details: cancelationPolicyList,
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                } else {
                    return res.status(200).send({
                        success: true,
                        details: [],
                        message: "NO cancellation policy found",
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "NO cancellation policy found"
                        }
                    });
                }
            }
        });
    } catch (error) {
        console.error('Error in cancelationPolicyList:', error);
        await log.errorInformationLog(error, 'cmsController/cancelationPolicyList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const faqList = async (req, res, next) => {
    try {
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                return res.status(401).json("Invalid Token");
            } else {
                let faqList = await models.faq.findAll({ attributes: ['id', 'question', 'answer'], where: { status: 'Active' }, order: [['id', 'ASC']] })
                if (faqList.length > 0) {
                    return res.status(200).send({
                        success: true,
                        details: faqList,
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                } else {
                    return res.status(200).send({
                        success: true,
                        details: [],
                        message: "NO FAQ found",
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "NO FAQ found"
                        }
                    });
                }
            }
        });
    } catch (error) {
        console.error('Error in faqList:', error);
        await log.errorInformationLog(error, 'cmsController/faqList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const cmsDetails = async (req, res, next) => {
    try {
        let token = req.headers["token"];
        const slug = req.body.slug;
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                return res.status(401).json("Invalid Token");
            } else {
                let cmsDetails = await models.cms.findAll({ attributes: ['id', 'title', 'slug', 'description'], where: { status: 'Active', slug: slug }, order: [['id', 'ASC']] })
                if (cmsDetails.length > 0) {
                    return res.status(200).send({
                        success: true,
                        details: cmsDetails,
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                } else {
                    return res.status(200).send({
                        success: true,
                        details: [],
                        message: "No content found for the specified slug",
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No content found for the specified slug"
                        }
                    });
                }
            }
        });
    } catch (error) {
        console.error('Error in cmsDetails:', error);
        await log.errorInformationLog(error, 'cmsController/cmsDetails');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const deliveryTermsAndConditionList = async (req, res, next) => {
    try {
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                return res.status(401).json("Invalid Token");
            } else {
                let deliveryTermsAndConditionList = await models.cms.findAll({ attributes: ['id', 'title', 'description'], where: { status: 'Active', slug: 'delivery-termsconditions' } })
                if (deliveryTermsAndConditionList.length > 0) {
                    return res.status(200).send({
                        success: true,
                        details: deliveryTermsAndConditionList,
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                } else {
                    return res.status(200).send({
                        success: true,
                        details: [],
                        message: "NO delivery terms and conditions found",
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "NO delivery terms and conditions found"
                        }
                    });
                }
            }
        });
    } catch (error) {
        console.error('Error in cancelationPolicyList:', error);
        await log.errorInformationLog(error, 'cmsController/deliveryTermsAndConditionList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

module.exports = {
    privacyPolicyList,
    termsAndConditionList,
    disclaimerList,
    cancelationPolicyList,
    faqList,
    cmsDetails,
    deliveryTermsAndConditionList
};