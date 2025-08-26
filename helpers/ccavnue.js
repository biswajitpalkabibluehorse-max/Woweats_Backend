var models = require('../models');
var ccavutil = require("../helpers/ccavutil");
var logger = require("../helpers/logEvents");
let ccMerchantId = process.env.ccMerchantId;
let ccAccessCode = process.env.ccAccessCode;
let ccWorkingKey = process.env.ccWorkingKey;
let ccRedirectUrl = process.env.ccRedirectUrl;
let ccAndroidMerchantId = process.env.ccAndroidMerchantId;
let ccAndroidAccessCode = process.env.ccAndroidAccessCode;
let ccAndroidWorkingKey = process.env.ccAndroidWorkingKey;
let ccIosMerchantId = process.env.ccIosMerchantId;
let ccIosAccessCode = process.env.ccIosAccessCode;
let ccIosWorkingKey = process.env.ccIosWorkingKey;
const ccReturnUrl = process.env.ccReturnUrl;
const ccReturnUrlWalate = process.env.ccReturnUrlWalate;

const axios = require('axios');
const querystring = require('querystring');

async function ccavnueSendDetails(orderId, platform) {
    console.log(orderId);
    var fropaymentdetails = {};
    await models.orders.findOne({
        where: {
            id: orderId
        },

    }).then(async function (orders) {
        if (orders) {
            if (orders.paymentStatus != 'Done') {
                if (platform.toLowerCase() == 'android') {
                    ccMerchantId = ccAndroidMerchantId
                    ccAccessCode = ccAndroidAccessCode
                    ccWorkingKey = ccAndroidWorkingKey
                } else if (platform.toLowerCase() == 'ios') {
                    ccMerchantId = ccIosMerchantId
                    ccAccessCode = ccIosAccessCode
                    ccWorkingKey = ccIosWorkingKey
                }
                const data = [
                    { key: 'merchant_id', value: ccMerchantId },
                    { key: 'order_id', value: orders.orderNo },
                    { key: 'currency', value: 'INR' },
                    { key: 'amount', value: orders.grandTotal },
                    {
                        key: 'redirect_url',
                        value: ccReturnUrl
                    },
                    {
                        key: 'cancel_url',
                        value: ccReturnUrl
                    },
                    { key: 'language', value: 'EN' },
                    { key: 'billing_name', value: orders.customerName },
                    { key: 'billing_address', value: orders.shippingAddress },
                    { key: 'billing_city', value: orders.shippingCity },
                    { key: 'billing_state', value: orders.shippingState },
                    { key: 'billing_zip', value: orders.shippingPin },
                    { key: 'billing_country', value: 'India' },
                    { key: 'billing_tel', value: orders.customerMobile },
                    { key: 'billing_email', value: orders.customerEmail },
                    { key: 'delivery_name', value: orders.customerName },
                    { key: 'delivery_address', value: orders.shippingAddress },
                    { key: 'delivery_city', value: orders.shippingCity },
                    { key: 'delivery_state', value: orders.shippingState },
                    { key: 'delivery_zip', value: orders.shippingPin },
                    { key: 'delivery_country', value: 'India' },
                    { key: 'delivery_tel', value: orders.customerMobile },
                    { key: 'merchant_param1', value: orders.id },
                    { key: 'merchant_param2', value: '' },
                    { key: 'merchant_param3', value: '' },
                    { key: 'merchant_param4', value: '' },
                    { key: 'merchant_param5', value: '' },
                    { key: 'promo_code', value: '' },
                    { key: 'customer_identifier', value: orders.customerId }
                ];

                const dataString = data
                    .map(item => item.key + '=' + item.value)
                    .join('&');
                encRequest = ccavutil.encrypt(dataString, ccWorkingKey);
                console.log(encRequest);
                logger.Logger.ccavnueRequest(dataString);
                await models.paymentTransaction.create({
                    orderId: orders.orderNo,
                    encRequest: encRequest,
                    amount: Math.abs(orders.grandTotal)
                })

                fropaymentdetails = {
                    action: ccRedirectUrl + '?command=initiateTransaction&encRequest=' + encRequest + '&access_code=' + ccAccessCode,
                    encRequest: encRequest,
                    accessCode: ccAccessCode,
                    orderId: orderId,
                    orderNo: orders.orderNo,
                    paymentStatus: orders.paymentStatus,
                    status: 1

                };
            } else {
                fropaymentdetails = {
                    orderId: orderId,
                    orderNo: orders.orderNo,
                    paymentStatus: orders.paymentStatus,
                    status: 2
                };
            }

        } else {
            fropaymentdetails = {
                orderId: orderId,
                message: 'Order Not Found',
                status: 3
            };
        }
        return fropaymentdetails;

    });
    return fropaymentdetails;
}


async function statusApi(referenceNo, orderNo, platform) {
    if (platform.toLowerCase() == 'android') {
        ccMerchantId = ccAndroidMerchantId
        ccAccessCode = ccAndroidAccessCode
        ccWorkingKey = ccAndroidWorkingKey
    } else if (platform.toLowerCase() == 'ios') {
        ccMerchantId = ccIosMerchantId
        ccAccessCode = ccIosAccessCode
        ccWorkingKey = ccIosWorkingKey
    }
    try {
        const params = { order_no: orderNo, reference_no: referenceNo };
        const encReq = ccavutil.encrypt(JSON.stringify(params), ccWorkingKey);
        logger.Logger.ccavnueRequest('Request For Status ' + JSON.stringify(params));
        const final_data = querystring.stringify({
            enc_request: encReq,
            access_code: ccAccessCode,
            command: "orderStatusTracker",
            request_type: "JSON",
            response_type: "JSON",
        });
        const ccavenue_res = await axios.post(
            `https://api.ccavenue.com/apis/servlet/DoWebTrans`,
            final_data,
            {
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            }
        );
        const info = querystring.parse(ccavenue_res.data);
        console.log("INFo : ", info);
        const payment_status = ccavutil.decrypt(info.enc_response, ccWorkingKey);
        logger.Logger.ccavnueResponce('Responce For Status After decrypt ' + payment_status);
        console.log('PS : ', payment_status);
        const responceObj = JSON.parse(payment_status);
        const status = responceObj.Order_Status_Result.status;
        return status;
    } catch (error) {
        console.log(error);
        return error;
    }
}

async function ccavnueSendWallateDetails(type, id, platform) {
    console.log(id);
    var fropaymentdetails = {};
    var orderId = ''
    if (type == 'Wallet') {
        var paymentDetails = await models.wallets.findOne({
            where: {
                id: id
            }
        });
        orderId = paymentDetails ? `10${paymentDetails.id}` : '';
    } else if (type == 'Subscription') {
        var paymentDetails = await models.subscription.findOne({
            where: {
                id: id
            }
        });
        orderId = paymentDetails ? `11${paymentDetails.id}` : '';
    };

    if (paymentDetails) {
        if (paymentDetails.status != 'Yes') {
            if (platform.toLowerCase() == 'android') {
                ccMerchantId = ccAndroidMerchantId
                ccAccessCode = ccAndroidAccessCode
                ccWorkingKey = ccAndroidWorkingKey
            } else if (platform.toLowerCase() == 'ios') {
                ccMerchantId = ccIosMerchantId
                ccAccessCode = ccIosAccessCode
                ccWorkingKey = ccIosWorkingKey
            }
            const data = [
                { key: 'merchant_id', value: ccMerchantId },
                { key: 'order_id', value: Number(orderId) },
                { key: 'currency', value: 'INR' },
                { key: 'amount', value: paymentDetails.amount },
                {
                    key: 'redirect_url',
                    value: ccReturnUrlWalate
                },
                {
                    key: 'cancel_url',
                    value: ccReturnUrlWalate
                },
                { key: 'language', value: 'EN' },
                { key: 'merchant_param1', value: id },
                { key: 'customer_identifier', value: paymentDetails.customerId }
            ];

            const dataString = data
                .map(item => item.key + '=' + item.value)
                .join('&');
            encRequest = ccavutil.encrypt(dataString, ccWorkingKey);

            fropaymentdetails = {
                action: ccRedirectUrl + '?command=initiateTransaction&encRequest=' + encRequest + '&access_code=' + ccAccessCode,
                encRequest: encRequest,
                accessCode: ccAccessCode,
                walletId: id,
                orderNo: id,
                paymentStatus: paymentDetails.status,
                status: 1
            };
        } else {
            fropaymentdetails = {
                walletId: id,
                orderNo: id,
                paymentStatus: paymentDetails.status,
                status: 2
            };
        }

    } else {
        fropaymentdetails = {
            walletId: id,
            message: 'Order Not Found',
            status: 3
        };
    }
    return fropaymentdetails;
}




module.exports = {
    ccavnueSendDetails: ccavnueSendDetails,
    statusApi: statusApi,
    ccavnueSendWallateDetails: ccavnueSendWallateDetails
};
