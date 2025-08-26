var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
const log = require("../../helpers/logErrorData");

/**
* Description:  Brand List
* @param req
* @param res brand list with jwt token
* Developer:Souvik Roy
**/

const integrationStatusCheck = async (req, res) => {
    try {
        let token = req.headers["token"];
        const slug = req.body.slug;

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                return res.status(401).json("Invalid Token");
            } else {
                if (slug && slug != '' && slug != null) {
                    if (slug == 'payment-gateway') {
                        let slugArr = ['amazonpay-payment-gateway', 'qrpay-payment', 'easypay-payment-gateway', 'hdfc-payment-gateway'];
                        var amazonpay_payment_gateway = false;
                        var qrpay_payment = false;
                        var easypay_payment_gateway = false;
                        var hdfc_payment_gateway = false;
                        for (let i = 0; i < slugArr.length; i++) {
                            let integrationCheck = await models.integration.findOne({ where: { slug: slugArr[i] } });
                            if (integrationCheck && integrationCheck.slug == 'amazonpay-payment-gateway' && integrationCheck.status == 'Active') {
                                amazonpay_payment_gateway = true;
                            } else if (integrationCheck && integrationCheck.slug == 'qrpay-payment' && integrationCheck.status == 'Active') {
                                qrpay_payment = true;
                            } else if (integrationCheck && integrationCheck.slug == 'easypay-payment-gateway' && integrationCheck.status == 'Active') {
                                easypay_payment_gateway = true;
                            } else if (integrationCheck && integrationCheck.slug == 'hdfc-payment-gateway' && integrationCheck.status == 'Active') {
                                hdfc_payment_gateway = true;
                            }
                        }

                        let data = {
                            "amazonpay_payment_gateway": amazonpay_payment_gateway,
                            "qrpay_payment": qrpay_payment,
                            "easypay_payment_gateway": easypay_payment_gateway,
                            "hdfc_payment_gateway": hdfc_payment_gateway
                        };
                        return res.status(200).send({ success: true, status: data, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        let integrationCheck = await models.integration.findOne({ where: { slug: slug } });
                        if (integrationCheck && integrationCheck.status == 'Active') {
                            return res.status(200).send({ success: true, status: true, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else if (integrationCheck && integrationCheck.status == 'Inactive') {
                            return res.status(200).send({ success: true, status: false, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else {
                            return res.status(200).send({ success: false, status: "", message: "Integration not found", errorNode: { errorCode: 1, errorMsg: "Integration not found" } });
                        }
                    }
                } else {
                    return res.status(200).send({ success: false, details: [], message: "Slug is required", errorNode: { errorCode: 1, errorMsg: "Slug is required" } });
                }
            }
        });
    } catch (error) {
        console.error('Error in integrationStatusCheck:', error);
        await log.errorInformationLog(error, 'configController/integrationStatusCheck');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const getConfigValue = async (req, res) => {
    try {
        const configurationType = req.body.configurationType;

        if (configurationType && configurationType != '' && configurationType != null) {
            let discountValue = await models.configuration.findOne({ where: { configurationType: configurationType } });
            return res.status(200).send({ success: true, value: discountValue.value, deliveryDistance: 0.2, errorNode: { errorCode: 0, errorMsg: "No Error" } });

        } else {
            return res.status(200).send({ success: false, details: [], message: "Configuration Type is required", errorNode: { errorCode: 1, errorMsg: "Slug is required" } });
        }
    } catch (error) {
        console.error('Error in getConfigValue:', error);
        await log.errorInformationLog(error, 'configController/getConfigValue');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const getCurrentAppVerson = async (req, res) => {
    const platfrom = req.body.platfrom ? req.body.platfrom : 'android'; // Fixed typo: 'platfrom' to 'platfrom'
    try {
        let title = '';
        if (platfrom === 'android') {
            title = 'Current Android Version';
        } else if (platfrom === 'ios') {
            title = 'Current Ios Version';
        }

        const versionDetails = await models.version.findOne({ where: { title: title } });
        const splashImage = await models.splashScreen.findOne({ where: { status: 'Yes' } });

        return res.status(200).send({
            success: true,
            data: versionDetails,
            image: splashImage ? `${req.app.locals.adminbaseurl}splash/${splashImage.image}` : null,
            errorNode: { errorCode: 0, errorMsg: "No Error" },
        });
    } catch (error) {
        console.error('Error in getCurrentAppVersion:', error);
        await log.errorInformationLog(error, 'configController/getCurrentAppVersion');
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message },
        });
    }
};


module.exports = {
    integrationStatusCheck,
    getConfigValue,
    getCurrentAppVerson
};
