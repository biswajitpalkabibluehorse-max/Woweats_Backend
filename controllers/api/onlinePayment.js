var models = require('../../models');
const ccavnue = require("../../helpers/ccavnue");
const crypto = require('crypto');
const axios = require('axios');
const socketResponse = require('../../app')
const whatsappSMS = require('../../helpers/whatsappSms');
const ubPiper = require("../../helpers/ubPiper");
const mloyal = require("../../helpers/mloyal");
const deliveryPartner = require("../../helpers/deliveryPartner");

const sendEmail = require("../../helpers/sendMail");
const moengageNotification = require('../../helpers/moengageNotification');

var cryptoJS = require('crypto-js');
var request = require('request');

let ccRedirectFront = process.env.ccRedirectFront;
let amazonPayUrl = process.env.amazonPayUrl;

let amazonPayLaterMerchantId = process.env.amazonPayLaterMerchantId;
let amazonPayLaterAccessKey = process.env.amazonPayLaterAccessKey;
let amazonPayLaterSecretKey = process.env.amazonPayLaterSecretKey;

let amazonPayBalanceMerchantId = process.env.amazonPayBalanceMerchantId;
let amazonPayBalanceAccessKey = process.env.amazonPayBalanceAccessKey;
let amazonPayBalanceSecretKey = process.env.amazonPayBalanceSecretKey;
const fs = require("fs");
const moment = require('moment');
const sendSMS = require('../../helpers/sendSms');
const cartataRemove = require("../../helpers/cartDataRemove");
const { chromium } = require('playwright');
const path = require('path');
const NodeCache = require('node-cache');
const cache = new NodeCache();

const paymentReturn = async (req, res) => {
    /* const customerId = req.body.customerId;
     const orderId = req.body.orderId;
     const paymentMode = req.body.paymentMode;
     const ccavEncResponse = req.body.ccavEncResponse;
 
 
     if (customerId && customerId != '' && orderId && orderId != '' && ccavEncResponse) {
 
         var ccavResponse = '',
             ccavPOST = '';
         ccavResponse = ccavutil.decrypt(ccavEncResponse, ccWorkingKey);
         var responceallparems = qs.parse(ccavResponse);
         return res.status(200).send({ data: { success: true, ccavResponse: ccavResponse, responceallparems: responceallparems, message: "Order Success" }, errorNode: { errorCode: 0, errorMsg: "" } });
     } else {
         return res.status(200).send({ data: { success: false, message: "CustomerId OrderId ccavEncResponse is required" }, errorNode: { errorCode: 1, errorMsg: "Customer is required" } });
     }*/
};

const ccavnuePaymentRetry = async (req, res) => {
    const orderId = req.body.orderId;
    const paymentMode = req.body.paymentMode;
    const platform = req.body.platform;
    if (orderId && orderId != '') {
        if (platform && platform != '') {
            await models.orders.update({
                platform: platform
            }, { where: { id: orderId } });
            var forPaymentDetails = await ccavnue.ccavnueSendDetails(orderId, platform);
            var message = 'Retry your payment';
            var status = true;
            if (forPaymentDetails.status == 3) {
                status = false;
                message = 'Order Not Found';
            } else if (forPaymentDetails.status == 2) {
                status = false;
                message = 'Payment already done';
            }
            return res.status(200).send({
                data: {
                    success: status,
                    forPaymentDetails: forPaymentDetails,
                    message: message
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        } else {
            return res.status(200).send({ data: { success: false, message: "Platform is required" }, errorNode: { errorCode: 1, errorMsg: "Order id is required" } });
        }
    } else {
        return res.status(200).send({ data: { success: false, message: "Order id is required" }, errorNode: { errorCode: 1, errorMsg: "Order id is required" } });
    }
};

const amazonPayTransection = async (req, res) => {
    const requestFor = req.body.requestFor;
    const paymentMode = req.body.paymentMode;
    const payAmount = req.body.payAmount;
    const accessToken = req.body.accessToken;
    const orderId = req.body.orderId ? req.body.orderId : null;

    if (accessToken) {
        if (requestFor && requestFor != undefined && requestFor != '' && requestFor == 'Checkbalance') {
            const currentDateTime = await getCurrentDateTimeFormatted();
            const signatureKey = await getSignatureKey(payAmount, 0, accessToken, currentDateTime, "GET", paymentMode);
            var formatedToken = encodeURIComponent(accessToken);
            if (paymentMode == 'amazonPayWallet') {
                var url = `https://${amazonPayUrl}/v1/payments/instruments?merchantId=${amazonPayBalanceMerchantId}&accessToken=${formatedToken}&instrumentTypes=AmazonPayBalance`;
                var options = {
                    'method': 'GET',
                    'url': url,
                    /* Adding API headers */
                    'headers': {
                        'x-amz-date': currentDateTime,
                        'x-amz-user-ip': '52.95.75.13',
                        'x-amz-user-agent': 'Postman',
                        'x-amz-client-id': amazonPayBalanceMerchantId,
                        'x-amz-expires': '900',
                        'x-amz-algorithm': 'AWS4-HMAC-SHA384',
                        'x-amz-source': 'Browser',
                        'Authorization': `AMZ ${amazonPayBalanceAccessKey}:${signatureKey}`
                    }
                };
            } else if (paymentMode == 'amazonPayLatter') {
                var url = `https://${amazonPayUrl}/v1/payments/instruments?merchantId=${amazonPayLaterMerchantId}&accessToken=${formatedToken}&instrumentTypes=AmazonPayLater&amount=${payAmount}`;
                var options = {
                    'method': 'GET',
                    'url': url,
                    /* Adding API headers */
                    'headers': {
                        'x-amz-date': currentDateTime,
                        'x-amz-user-ip': '52.95.75.13',
                        'x-amz-user-agent': 'Postman',
                        'x-amz-client-id': amazonPayLaterMerchantId,
                        'x-amz-expires': '900',
                        'x-amz-algorithm': 'AWS4-HMAC-SHA384',
                        'x-amz-source': 'Browser',
                        'Authorization': `AMZ ${amazonPayLaterAccessKey}:${signatureKey}`
                    }
                };
            }
            // /* Capture Response */
            request(options, async (error, balanceResponse) => {
                if (error) throw new Error(error);
                let data = await JSON.parse(balanceResponse.body);

                if (paymentMode == 'amazonPayWallet') {
                    if (data.amazonPayBalance && data.amazonPayBalance.totalBalance != '') {
                        return res.status(200).send({ success: true, balanceDetails: data.amazonPayBalance });

                    } else {
                        return res.status(200).send({ success: false, refreshToken: '', expiresIn: '', balanceDetails: {} });
                    }
                } else if (paymentMode == 'amazonPayLatter') {
                    if (data.amazonPayLater && data.amazonPayLater.availableCredit != '') {
                        return res.status(200).send({ success: true, balanceDetails: data.amazonPayLater });
                    } else {
                        return res.status(200).send({ success: false, balanceDetails: {} });
                    }
                }
            });
        } else if (requestFor && requestFor != undefined && requestFor != '' && requestFor == 'Charge') {
            await amazonPayCharge(accessToken, orderId, paymentMode, payAmount).then((chargeResponse) => {
                if (chargeResponse) {
                    return res.status(200).send({ success: true, details: chargeResponse });
                } else {
                }
            });
        }
    } else {
        return res.status(200).send({ success: false, refreshToken: '', expiresIn: '', message: "Access Token is require", balanceDetails: {} });
    }
};

const amazonPayWebTransection = async (req, res) => {
    const requestFor = req.body.requestFor;
    const paymentMode = req.body.paymentMode;
    const payAmount = req.body.payAmount;
    const accessToken = req.body.accessToken;
    const orderId = req.body.orderId ? req.body.orderId : null;
    const platform = req.body.platform ? req.body.platform : null;


    if (accessToken) {
        if (requestFor && requestFor != undefined && requestFor != '' && requestFor == 'Checkbalance') {
            const currentDateTime = await getCurrentDateTimeFormatted();
            const signatureKey = await getSignatureKey(payAmount, 0, accessToken, currentDateTime, "GET", paymentMode);
            var formatedToken = encodeURIComponent(accessToken);
            if (paymentMode == 'amazonPayWallet') {
                var url = `https://${amazonPayUrl}/v1/payments/instruments?merchantId=${amazonPayBalanceMerchantId}&accessToken=${formatedToken}&instrumentTypes=AmazonPayBalance`;
                var options = {
                    'method': 'GET',
                    'url': url,
                    /* Adding API headers */
                    'headers': {
                        'x-amz-date': currentDateTime,
                        'x-amz-user-ip': '52.95.75.13',
                        'x-amz-user-agent': 'Postman',
                        'x-amz-client-id': amazonPayBalanceMerchantId,
                        'x-amz-expires': '900',
                        'x-amz-algorithm': 'AWS4-HMAC-SHA384',
                        'x-amz-source': 'Browser',
                        'Authorization': `AMZ ${amazonPayBalanceAccessKey}:${signatureKey}`
                    }
                };
            } else if (paymentMode == 'amazonPayLatter') {
                var url = `https://${amazonPayUrl}/v1/payments/instruments?merchantId=${amazonPayLaterMerchantId}&accessToken=${formatedToken}&instrumentTypes=AmazonPayLater&amount=${payAmount}`;
                var options = {
                    'method': 'GET',
                    'url': url,
                    /* Adding API headers */
                    'headers': {
                        'x-amz-date': currentDateTime,
                        'x-amz-user-ip': '52.95.75.13',
                        'x-amz-user-agent': 'Postman',
                        'x-amz-client-id': amazonPayLaterMerchantId,
                        'x-amz-expires': '900',
                        'x-amz-algorithm': 'AWS4-HMAC-SHA384',
                        'x-amz-source': 'Browser',
                        'Authorization': `AMZ ${amazonPayLaterAccessKey}:${signatureKey}`
                    }
                };
            }
            // /* Capture Response */
            request(options, async (error, balanceResponse) => {
                if (error) throw new Error(error);
                let data = await JSON.parse(balanceResponse.body);
                if (paymentMode == 'amazonPayWallet') {
                    if (data.amazonPayBalance && data.amazonPayBalance.totalBalance != '') {
                        return res.status(200).send({ success: true, platform: platform, balanceDetails: data.amazonPayBalance });

                    } else {
                        return res.status(200).send({ success: false, platform: platform, balanceDetails: {} });
                    }
                } else if (paymentMode == 'amazonPayLatter') {
                    if (data.amazonPayLater && data.amazonPayLater.availableCredit != '') {
                        return res.status(200).send({ success: true, platform: platform, balanceDetails: data.amazonPayLater });
                    } else {
                        return res.status(200).send({ success: false, platform: platform, balanceDetails: {} });
                    }
                }
            });
        } else if (requestFor && requestFor != undefined && requestFor != '' && requestFor == 'Charge') {
            await amazonPayCharge(accessToken, orderId, paymentMode, payAmount).then((chargeResponse) => {
                if (chargeResponse) {
                    return res.status(200).send({ success: true, platform: platform, details: chargeResponse });
                } else {
                }
            });
        }
    } else {
        return res.status(200).send({ success: false, refreshToken: '', expiresIn: '', message: "Access Token is require", balanceDetails: {} });
    }
};

const addWalletMoney = async (req, res) => {
    const requestFor = req.body.requestFor;
    const paymentMode = req.body.paymentMode;
    const payAmount = req.body.payAmount;
    const accessToken = req.body.accessToken;
    const walletId = req.body.walletId ? req.body.walletId : null;

    if (accessToken) {
        if (requestFor && requestFor != undefined && requestFor != '' && requestFor == 'Checkbalance') {
            const currentDateTime = await getCurrentDateTimeFormatted();
            const signatureKey = await getSignatureKey(payAmount, 0, accessToken, currentDateTime, "GET", paymentMode);
            var formatedToken = encodeURIComponent(accessToken);
            if (paymentMode == 'amazonPayWallet') {
                var url = `https://${amazonPayUrl}/v1/payments/instruments?merchantId=${amazonPayBalanceMerchantId}&accessToken=${formatedToken}&instrumentTypes=AmazonPayBalance`;
                var options = {
                    'method': 'GET',
                    'url': url,
                    /* Adding API headers */
                    'headers': {
                        'x-amz-date': currentDateTime,
                        'x-amz-user-ip': '52.95.75.13',
                        'x-amz-user-agent': 'Postman',
                        'x-amz-client-id': amazonPayBalanceMerchantId,
                        'x-amz-expires': '900',
                        'x-amz-algorithm': 'AWS4-HMAC-SHA384',
                        'x-amz-source': 'Browser',
                        'Authorization': `AMZ ${amazonPayBalanceAccessKey}:${signatureKey}`
                    }
                };
            }
            // /* Capture Response */
            request(options, async (error, balanceResponse) => {
                if (error) throw new Error(error);
                let data = await JSON.parse(balanceResponse.body);
                if (paymentMode == 'amazonPayWallet') {
                    if (data.amazonPayBalance && data.amazonPayBalance.totalBalance != '') {
                        return res.status(200).send({ success: true, balanceDetails: data.amazonPayBalance });

                    } else {
                        return res.status(200).send({ success: false, refreshToken: '', expiresIn: '', balanceDetails: {} });
                    }
                } else if (paymentMode == 'amazonPayLatter') {
                    if (data.amazonPayLater && data.amazonPayLater.availableCredit != '') {
                        return res.status(200).send({ success: true, balanceDetails: data.amazonPayLater });
                    } else {
                        return res.status(200).send({ success: false, balanceDetails: {} });
                    }
                }
            });
        } else if (requestFor && requestFor != undefined && requestFor != '' && requestFor == 'Charge') {
            await amazonPayChargeForWallet(accessToken, walletId, paymentMode, payAmount).then((chargeResponse) => {
                if (chargeResponse) {
                    return res.status(200).send({ success: true, details: chargeResponse });
                } else {
                }
            });
        }
    } else {
        return res.status(200).send({ success: false, refreshToken: '', expiresIn: '', message: "Access Token is require", balanceDetails: {} });
    }
};

const subscriptionMoneyAdd = async (req, res) => {
    const requestFor = req.body.requestFor;
    const paymentMode = req.body.paymentMode;
    const payAmount = req.body.payAmount;
    const accessToken = req.body.accessToken;
    const subscriptionId = req.body.subscriptionId ? req.body.subscriptionId : null;

    if (accessToken) {
        if (requestFor && requestFor != undefined && requestFor != '' && requestFor == 'Checkbalance') {
            const currentDateTime = await getCurrentDateTimeFormatted();
            const signatureKey = await getSignatureKey(payAmount, 0, accessToken, currentDateTime, "GET", paymentMode);
            var formatedToken = encodeURIComponent(accessToken);
            if (paymentMode == 'amazonPayWallet') {
                var url = `https://${amazonPayUrl}/v1/payments/instruments?merchantId=${amazonPayBalanceMerchantId}&accessToken=${formatedToken}&instrumentTypes=AmazonPayBalance`;
                var options = {
                    'method': 'GET',
                    'url': url,
                    /* Adding API headers */
                    'headers': {
                        'x-amz-date': currentDateTime,
                        'x-amz-user-ip': '52.95.75.13',
                        'x-amz-user-agent': 'Postman',
                        'x-amz-client-id': amazonPayBalanceMerchantId,
                        'x-amz-expires': '900',
                        'x-amz-algorithm': 'AWS4-HMAC-SHA384',
                        'x-amz-source': 'Browser',
                        'Authorization': `AMZ ${amazonPayBalanceAccessKey}:${signatureKey}`
                    }
                };
            }
            // /* Capture Response */
            request(options, async (error, balanceResponse) => {
                if (error) throw new Error(error);
                let data = await JSON.parse(balanceResponse.body);

                if (paymentMode == 'amazonPayWallet') {
                    if (data.amazonPayBalance && data.amazonPayBalance.totalBalance != '') {
                        return res.status(200).send({ success: true, balanceDetails: data.amazonPayBalance });

                    } else {
                        return res.status(200).send({ success: false, refreshToken: '', expiresIn: '', balanceDetails: {} });
                    }
                } else if (paymentMode == 'amazonPayLatter') {
                    if (data.amazonPayLater && data.amazonPayLater.availableCredit != '') {
                        return res.status(200).send({ success: true, balanceDetails: data.amazonPayLater });
                    } else {
                        return res.status(200).send({ success: false, balanceDetails: {} });
                    }
                }
            });
        } else if (requestFor && requestFor != undefined && requestFor != '' && requestFor == 'Charge') {
            await amazonPayChargeForSubscription(accessToken, subscriptionId, paymentMode, payAmount).then((chargeResponse) => {
                if (chargeResponse) {
                    return res.status(200).send({ success: true, details: chargeResponse });
                } else {
                }
            });
        }
    } else {
        return res.status(200).send({ success: false, refreshToken: '', expiresIn: '', message: "Access Token is require", balanceDetails: {} });
    }
};

const amazonPayPaymentResponse = async (req, res) => {
    var request = require('request');
    /* Prepearing API request */
    var options = {
        'method': 'GET',
        'url': 'https://amazonpay.amazon.in/v1/payments/instruments?merchantId=A28RUURDCTQXU1 &accessToken=Atza|IgEBdsfsdfdsf&instrumentTypes=Sheet2!A2&amount=10.00',
        /* Adding API headers */
        'headers': {
            'x-amz-date': '20220311T135700Z',
            'x-amz-user-ip': '52.95.75.13',
            'x-amz-user-agent': 'Postman',
            'x-amz-client-id': amazonPayLaterMerchantId,
            'x-amz-expires': '900',
            'x-amz-algorithm': 'AWS4-HMAC-SHA384',
            'x-amz-source': 'Browser',
            'Authorization': 'AMZ+f57bbc68-fa6a-4c5e-a281-XXXXXXX:98htMuBl6MKdfJMlxVRTjvq0T3rMYaMnElO_ekbXMJqohP9jOHfHcfmPU0drNtua'
        }
    };

    /* Capture Response */
    request(options, function (error, response) {
        if (error)
            throw new Error(error);
        console.log(response.body);
    });
};

const amazonPayQrPaymentResponse = async (req, res) => {
    console.log("Amazonpay qr payment response");
    if (req.body) {
        let data = JSON.parse(req.body);
        if (data && data.Message) {
            var response = JSON.parse(data.Message);
            console.log(response);
            if (response && response.status && response.status.status == 'SUCCESS') {
                let integrationCheck = await models.integration.findOne({ where: { slug: 'push-order-to-urbanpiper' } });
                if (integrationCheck && integrationCheck.status == 'Active') {
                    await ubPiper.pushOrderData(responceallparems.merchant_param1, orderDetails.storeId);
                }
                let url = ccRedirectFront + '?status=' + 'Success' + '&orderNumber=' + response.sellerOrderId + '&orderId=' + response.sellerOrderId + '&amount=' + Math.abs(response.orderTotalAmount) + '&paymentType=AMAZONPAYQR&paymentFor=order'
                socketResponse.socketResponse({ orderId: response.sellerOrderId, success: true, paymmentAmount: Math.abs(response.orderTotalAmount), url: url });
            } else {
                let url = ccRedirectFront + '?status=' + 'Failure' + '&orderNumber=' + response.sellerOrderId + '&orderId=' + response.sellerOrderId + '&amount=' + Math.abs(response.orderTotalAmount) + '&paymentType=AMAZONPAYQR&paymentFor=order'
                socketResponse.socketResponse({ orderId: response.sellerOrderId, success: false, paymmentAmount: 0, url: url });
            }
        }
        return res.end();
    }
};

const amazonPayUpiPaymentResponse = async (req, res) => {
    console.log("Amazonpay UPI payment response");
    const orderId = req.body.orderId;
    try {
        var orderDetails = await models.orders.findOne({
            attributes: ["id", "storeId", "customerId", "orderNo", "platform", "grandTotal", "customerName", "customerMobile", "couponCode", "mloyalApplyPointId"],
            where: {
                id: orderId
            }
        });

        await genarateInvoice(orderId);
        let integrationCheck = await models.integration.findOne({ where: { slug: 'push-order-to-urbanpiper' } });
        if (integrationCheck && integrationCheck.status == 'Active') {
            await ubPiper.pushOrderData(orderId, orderDetails.storeId);
        }

        let templateId = '1707168691550055808';
        let message = `Wow! Eats: Your order is accepted! We're preparing your delicious meal. Sit tight!`
        let countryCode = '91'
        await sendSMS(countryCode, orderDetails.customerMobile, templateId, message);
        await whatsappSMS.storeAcceptTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);
        await cartataRemove.itemRemove(orderId);
        await models.orders.update({
            paymentStatus: 'Done',
        }, { where: { id: orderId } });
        await deliveryPartner.checkAvailablePartner(orderId);
        if (orderDetails.couponCode && orderDetails.couponCode != '' && orderDetails.couponCode != null) {
            const mloyalApply = await models.mloyalApply.findOne({ where: { storeId: orderDetails.storeId, customerId: orderDetails.customerId, coupon: orderDetails.couponCode, status: "Not Executed" } });
            if (mloyalApply) {
                await models.mloyalApply.update({
                    status: 'Executed',
                }, { where: { id: mloyalApply.id } });
            }
        };
        if (orderDetails.mloyalApplyPointId && orderDetails.mloyalApplyPointId != '' && orderDetails.mloyalApplyPointId != null) {
            const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { id: orderDetails.mloyalApplyPointId, status: "Not Executed" } });
            if (mloyalApplyPoints) {
                await models.mloyalApplyPoints.update({
                    status: 'Executed',
                }, { where: { id: mloyalApplyPoints.id } });
            }
        };
        return res.status(200).send({ success: true, message: "Order placed successfully ", errorNode: { errorCode: 0, errorMsg: "Order placed successfully " } });
    } catch (error) {
        console.log("error---" + JSON.stringify(error));
        return res.status(500).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
    }

};

const successOrderStatus = async (req, res) => {
    const orderId = req.body.orderId;
    const type = req.body.type;

    try {
        if (type == 'Order') {
            var orderDetails = await models.orders.findOne({
                where: {
                    id: orderId
                }
            });

            var productList = await models.orderItems.findOne({
                where: { orderId: orderDetails.id }
            })
            var customerDetails = await models.customers.findOne({
                attributes: ['id', 'fullName', 'email', 'mobile', 'useNewLoyality'],
                where: { id: orderDetails.customerId }
            });

            if (customerDetails.useNewLoyality == 'Yes') {
                await mloyal.insertBillingDataActionNew(orderDetails.id, orderDetails.storeId, customerDetails.fullName, customerDetails.email, customerDetails.mobile);
            }

            await genarateInvoice(orderId);
            let integrationCheck = await models.integration.findOne({ where: { slug: 'push-order-to-urbanpiper' } });
            if (integrationCheck && integrationCheck.status == 'Active') {
                await ubPiper.pushOrderData(orderId, orderDetails.storeId);
            }

            let templateId = '1707168691550055808';
            let message = `Wow! Eats: Your order is accepted! We're preparing your delicious meal. Sit tight!`
            let countryCode = '91'
            await sendSMS(countryCode, orderDetails.customerMobile, templateId, message);
            await whatsappSMS.storeAcceptTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);
            await cartataRemove.itemRemove(orderId);
            await models.orders.update({
                paymentStatus: 'Done',
                orderStatus: 'Placed',
                paymentDateTime: new Date()
            }, { where: { id: orderId } });
            await models.orderStatusHistory.create({
                orderStatus: 'Placed',
                orderId: orderId
            })
            cache.flushAll();
            let deliveryPartnerName = '';

            if (orderDetails.orderType == 'Delivery') {
                // var storeDetails = await models.stores.findOne({ attributes: ['id', 'storeName', 'storeCode', 'zone'], where: { id: orderDetails.storeId } });
                // let adloggsDeliveryZone = await models.configuration.findOne({ attributes: ["id", "storeZone"], where: { configurationType: "Adloggs Delivery Zone" } });
                // if (adloggsDeliveryZone && adloggsDeliveryZone.storeZone) {
                //     const zones = adloggsDeliveryZone.storeZone.split(',').map(zone => zone.trim());
                //     if (zones.includes(storeDetails.zone)) {
                //         await deliveryPartner.checkAdloggsDeliveryPartner(orderDetails.id);
                //         deliveryPartnerName = 'Adloggs';
                //     } else {
                //         await deliveryPartner.checkAvailablePartner(orderDetails.id);
                //         deliveryPartnerName = 'Pidge';
                //     }
                // } else {
                //     deliveryPartnerName = 'Pidge';
                //     await deliveryPartner.checkAvailablePartner(orderDetails.id);
                // }


                await deliveryPartner.checkAvailablePartner(orderDetails.id);
                deliveryPartnerName = 'Pidge';
                await models.orders.update({
                    deliveryPartnerName: deliveryPartnerName
                }, { where: { id: orderDetails.id } });

                // if (orderDetails.deliveryPartnerName == 'Adloggs') {
                //     await deliveryPartner.checkAdloggsDeliveryPartner(orderDetails.id);
                // } else
                //  if (orderDetails.deliveryPartnerName == 'Pidge') {
                //     await deliveryPartner.checkAvailablePartner(orderDetails.id);
                // }
            }
            let isCouponApplied = false;
            if (orderDetails.couponCode && orderDetails.couponCode != '' && orderDetails.couponCode != null) {
                const mloyalApply = await models.mloyalApply.findOne({ where: { storeId: orderDetails.storeId, customerId: orderDetails.customerId, coupon: orderDetails.couponCode, status: "Not Executed" } });
                if (mloyalApply) {
                    isCouponApplied = true;
                    const currentDate = new Date();
                    if (mloyalApply.validateFrom == 'brandVisitCoupon') {
                        await models.brandVisitCoupon.update({
                            status: 'Redeem',
                            redeemDate: currentDate
                        }, { where: { couponCode: mloyalApply.coupon, customerId: orderDetails.customerId } });
                    } else if (mloyalApply.validateFrom == 'staticCoupon') {
                        await models.couponCode.update({
                            status: 'Redeem',
                        }, { where: { couponCode: mloyalApply.coupon } });
                    }
                    await models.mloyalApply.update({
                        status: 'Executed',
                    }, { where: { id: mloyalApply.id } });
                }
            };
            if (orderDetails.mloyalApplyPointId && orderDetails.mloyalApplyPointId != '' && orderDetails.mloyalApplyPointId != null) {
                const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { id: orderDetails.mloyalApplyPointId, status: "In Progress" } });
                if (mloyalApplyPoints) {
                    if (customerDetails && customerDetails.useNewLoyality == 'Yes') {
                        const pointCheck = await mloyal.mloyalRedeemPointsNew(customerDetails.mobile, mloyalApplyPoints.points, mloyalApplyPoints.refBillNo, mloyalApplyPoints.storeCode, orderDetails.id, isCouponApplied);
                        if (pointCheck && pointCheck.status == true) {
                            await models.mloyalApplyPoints.update({
                                status: 'Executed',
                            }, { where: { id: mloyalApplyPoints.id } });
                        }
                    } else {
                        await models.mloyalApplyPoints.update({
                            status: 'Executed',
                        }, { where: { id: mloyalApplyPoints.id } });
                    }
                }
            };
            var storeDetails = await models.stores.findOne({
                attributes: ['id', 'storeName', 'storeCode', 'zone'],
                include: [
                    {
                        model: models.client,
                        attributes: ["id", "name"],
                    },
                ],
                where: { id: orderDetails.storeId }
            });
            var orderItemDetailsList = await models.orderItems.findAll({
                where: { orderId: orderDetails.id },
                include: [
                    {
                        model: models.orderAddons,
                        attributes: ["id", "addonsId", "productId", "price", "title", "vegOnly", "orderItemId", "rootProductId"]
                    },
                ]
            });
            let productArr = [];
            if (orderItemDetailsList.length > 0) {
                for (var a = 0; a < orderItemDetailsList.length; a++) {
                    productArr.push({
                        "name": orderItemDetailsList[a].name,
                        "price": orderItemDetailsList[a].price,
                    });

                    if (orderItemDetailsList[a].orderAdons.length > 0) {
                        for (var b = 0; b < orderItemDetailsList[a].orderAdons.length; b++) {
                            productArr.push({
                                "name": orderItemDetailsList[a].orderAdons.title,
                                "price": orderItemDetailsList[a].orderAdons.price
                            });
                        }
                    }
                }
            }
            const senderName = "Wow Eats App Order";
            const senderEmail = "appsupport@wowmomo.com";
            const recipients = "Pankaj@wowmomo.co.in,muralikrishnan.l@wowmomo.co.in";
            const subject = "Order Status";
            const textBody = "We have received an order via mobile app. Please check the order status.";
            // Read email content from a file
            const staticEmailContent = fs.readFileSync('public/emailContents/orders.html', 'utf8');

            // Replace placeholders in the email content
            const emailContentCustomerName = staticEmailContent.replace('{{customerName}}', orderDetails.customerName);
            const emailContentMobile = emailContentCustomerName.replace('{{customerMobile}}', orderDetails.customerMobile);
            const emailContentMailId = emailContentMobile.replace('{{customerEmail}}', orderDetails.customerEmail);
            const emailContentStoreName = storeDetails ? emailContentMailId.replace('{{storeName}}', storeDetails.storeName) : "";
            const emailContentStoreCode = storeDetails ? emailContentStoreName.replace('{{storeCode}}', storeDetails.storeCode) : "";
            const emailContentBrandName = storeDetails ? emailContentStoreCode.replace('{{brandName}}', storeDetails.client.name) : "";
            const emailContentOrderNo = emailContentBrandName.replace('{{orderNo}}', orderDetails.orderNo);
            const emailContentOrderType = emailContentOrderNo.replace('{{orderType}}', orderDetails.orderType);
            const emailContentOrderDateTime = emailContentOrderType.replace('{{orderDate}}', moment(orderDetails.createdAt).format("MMM Do YYYY"));
            const emailContentOrderAmount = emailContentOrderDateTime.replace('{{orderAmount}}', orderDetails.amountPaid);
            const emailContentPaymentStatus = emailContentOrderAmount.replace('{{orderPaymentStatus}}', 'Success');
            const emailContentAddress = emailContentPaymentStatus.replace('{{deliveryAddress}}', JSON.stringify(orderDetails.shippingAddress));
            const htmlBody = emailContentAddress.replace('{{orderItems}}', JSON.stringify(productArr));

            sendEmail(senderName, senderEmail, recipients, null, subject, textBody, htmlBody);

            const appId = "JM148M7Y50DZSRAUPHZ80YC6";
            const campaignName = "Order Confirmation" + orderDetails.orderNo;
            const apiSecret = "J246NK1TOBAC";

            const payload = {
                ANDROID: {
                    message: `Yay! Your order is confirmed. 🍽️ We're preparing it with love and will deliver soon!`,
                    title: "Order Confirmation"
                },
                IOS: {
                    message: `Yay! Your order is confirmed. 🍽️ We're preparing it with love and will deliver soon!`,
                    title: "Order Confirmation"
                },
                WEB: {
                    message: `Yay! Your order is confirmed. 🍽️ We're preparing it with love and will deliver soon!`,
                    title: "Order Confirmation",
                    iconURL: "https://your-icon-url.com/icon.png"
                }
            };

            const targetAudience = "User";
            const targetUserAttributes = {
                attribute: "USER_ATTRIBUTE_USER_MOBILE",
                comparisonParameter: "is",
                attributeValue: orderDetails.customerMobile
            };

            await moengageNotification.sendMoengagePush(appId, campaignName, apiSecret, payload, targetAudience, targetUserAttributes)
            const timestamp = Math.floor(new Date().getTime() / 1000.0);
            const action = 'Purchase';
            const attributes = {
                category: 'productList.id',
                category_id: 'productList.name',
                product_name: 'productList.name',
                product_id: 'productList.productId',
                product_price: productList.originalPrice,
                total_item_price: orderDetails.grandTotal,
                shipping_price: orderDetails.shippingAmount,
                total_payment: orderDetails.amountPaid,
                payment_type: 'orderDetails.paymentMethod',
                shipping_type: 'orderDetails.orderType',
                Brand: 'Wow! Eats'
            };
            const platform = 'Android';
            const appVersion = '1.2.3';
            const currentTime = timestamp;
            const userTimezoneOffset = 1800;
            await moengageNotification.sendEventData(orderDetails.customerId, action, attributes, platform, appVersion, currentTime, userTimezoneOffset)
            return res.status(200).send({ success: true, message: "Update status successfully", errorNode: { errorCode: 0, errorMsg: "Update status successfully" } });
        } else if (type == 'Subscription') {
            var orderDetails = await models.subscription.findOne({
                attributes: ["id", "platform", "customerId", "amount"],
                where: {
                    id: orderId
                }
            });
            await models.subscriptionPaymentDetails.create({
                subscriptionId: orderDetails.id,
                PaymentMethod: 'RAZORPAY',
                orderStatus: 'Success',
                paymentMode: orderDetails.platform,
                currency: 'INR',
                amount: Math.abs(orderDetails.amount)
            }).then(async function (value) {
                var currentDate = new Date();
                var expDate = moment(currentDate).add(365, 'days')
                await models.subscription.update({
                    status: 'Yes',
                    fromDate: new Date(),
                    toDate: expDate
                }, { where: { id: orderDetails.id } });
                await mloyal.insertPrimeBillingDataActionNew(orderDetails.id);
                return res.status(200).send({ success: true, message: "Update status successfully", errorNode: { errorCode: 0, errorMsg: "Update status successfully" } });
            });
        } else if (type == 'Wallet') {
            var orderDetails = await models.wallets.findOne({
                attributes: ["id", "platform", "customerId", "amount"],
                where: {
                    id: orderId
                }
            });
            var customerDetails = await models.customers.findOne({
                attributes: ["id", "mobile"],
                where: {
                    id: orderDetails.customerId
                }
            });
            let storeCode = 'Web_001';
            if (orderDetails.platform.toLowerCase() == 'android') {
                storeCode = 'Mob_001';
            }
            await models.paymentDetails.create({
                walletId: orderDetails.id,
                PaymentMethod: 'RAZORPAY',
                orderStatus: 'Success',
                paymentMode: orderDetails.platform,
                currency: 'INR',
                amount: Math.abs(orderDetails.amount)
            }).then(async function (value) {
                await models.wallets.update({
                    status: 'Yes',
                }, { where: { id: orderDetails.id } });

                let discountValue = await models.configuration.findOne({ where: { configurationType: 'Bonus percentage' } });
                var discounAamount = 10;

                if (discountValue && discountValue.value !== 0) {
                    discounAamount = Number(discountValue.value);
                }
                var totalTransectionAmount = (discounAamount / 100) * Number(orderDetails.amount);
                let totalAmount = Number(totalTransectionAmount) + Number(orderDetails.amount);
                const timestamp = Math.floor(new Date().getTime() / 1000.0);
                const action = 'Wallet_Recharge';
                const attributes = {
                    total_payment: totalAmount,
                    payment_status: 'Success',
                    payment_type: 'Wallet',
                    Brand: 'Wow! Eats'
                };
                const platform = 'Android';
                const appVersion = '1.2.3';
                const currentTime = timestamp;
                const userTimezoneOffset = 1800;
                await moengageNotification.sendEventData(customerDetails.id, action, attributes, platform, appVersion, currentTime, userTimezoneOffset)

                return res.status(200).send({ success: true, message: "Update status successfully", errorNode: { errorCode: 0, errorMsg: "Update status successfully" } });
            });

        }
    } catch (error) {
        console.log("error---" + JSON.stringify(error));
        return res.status(500).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
    }
};

const successOrderStatusNew = async (req, res) => {
    const orderId = req.body.orderId;
    const type = req.body.type;

    try {
        if (type == 'Order') {
            var orderDetails = await models.orders.findOne({
                where: {
                    id: orderId
                }
            });
            var customerDetails = await models.customers.findOne({
                attributes: ['id', 'fullName', 'email', 'mobile', 'useNewLoyality'],
                where: { id: orderDetails.customerId }
            });

            if (customerDetails.useNewLoyality == 'Yes') {
                await mloyal.insertBillingDataActionNew(orderDetails.id, orderDetails.storeId, customerDetails.fullName, customerDetails.email, customerDetails.mobile);
            }

            genarateInvoice(orderId);
            let integrationCheck = await models.integration.findOne({ where: { slug: 'push-order-to-urbanpiper' } });
            if (integrationCheck && integrationCheck.status == 'Active') {
                await ubPiper.pushOrderData(orderId, orderDetails.storeId);
            }

            let templateId = '1707168691550055808';
            let message = `Wow! Eats: Your order is accepted! We're preparing your delicious meal. Sit tight!`
            let countryCode = '91'
            sendSMS(countryCode, orderDetails.customerMobile, templateId, message);
            whatsappSMS.storeAcceptTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);
            await cartataRemove.itemRemove(orderId);
            await models.orders.update({
                paymentStatus: 'Done',
                orderStatus: 'Placed',
                paymentDateTime: new Date()
            }, { where: { id: orderId } });
            await models.orderStatusHistory.create({
                orderStatus: 'Placed',
                orderId: orderId
            })
            let deliveryPartnerName = '';

            if (orderDetails.orderType == 'Delivery') {
                await deliveryPartner.checkAvailablePartner(orderDetails.id);
                deliveryPartnerName = 'Pidge';
                await models.orders.update({
                    deliveryPartnerName: deliveryPartnerName
                }, { where: { id: orderDetails.id } });
            }
            let isCouponApplied = false;
            if (orderDetails.couponCode && orderDetails.couponCode != '' && orderDetails.couponCode != null) {
                const mloyalApply = await models.mloyalApply.findOne({ where: { storeId: orderDetails.storeId, customerId: orderDetails.customerId, coupon: orderDetails.couponCode, status: "Not Executed" } });
                if (mloyalApply) {
                    isCouponApplied = true;
                    const currentDate = new Date();
                    if (mloyalApply.validateFrom == 'brandVisitCoupon') {
                        await models.brandVisitCoupon.update({
                            status: 'Redeem',
                            redeemDate: currentDate
                        }, { where: { couponCode: mloyalApply.coupon, customerId: orderDetails.customerId } });
                    } else if (mloyalApply.validateFrom == 'staticCoupon') {
                        await models.couponCode.update({
                            status: 'Redeem',
                        }, { where: { couponCode: mloyalApply.coupon } });
                    }
                    await models.mloyalApply.update({
                        status: 'Executed',
                    }, { where: { id: mloyalApply.id } });
                }
            };
            if (orderDetails.mloyalApplyPointId && orderDetails.mloyalApplyPointId != '' && orderDetails.mloyalApplyPointId != null) {
                const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { id: orderDetails.mloyalApplyPointId, status: "In Progress" } });
                if (mloyalApplyPoints) {
                    if (customerDetails && customerDetails.useNewLoyality == 'Yes') {
                        const pointCheck = await mloyal.mloyalRedeemPointsNew(customerDetails.mobile, mloyalApplyPoints.points, mloyalApplyPoints.refBillNo, mloyalApplyPoints.storeCode, orderDetails.id, isCouponApplied);
                        if (pointCheck && pointCheck.status == true) {
                            await models.mloyalApplyPoints.update({
                                status: 'Executed',
                            }, { where: { id: mloyalApplyPoints.id } });
                        }
                    } else {
                        await models.mloyalApplyPoints.update({
                            status: 'Executed',
                        }, { where: { id: mloyalApplyPoints.id } });
                    }
                }
            };
            var storeDetails = await models.stores.findOne({
                attributes: ['id', 'storeName', 'storeCode', 'zone'],
                include: [
                    {
                        model: models.client,
                        attributes: ["id", "name"],
                    },
                ],
                where: { id: orderDetails.storeId }
            });
            var orderItemDetailsList = await models.orderItems.findAll({
                where: { orderId: orderDetails.id },
                include: [
                    {
                        model: models.orderAddons,
                        attributes: ["id", "addonsId", "productId", "price", "title", "vegOnly", "orderItemId", "rootProductId"]
                    },
                ]
            });
            let productArr = [];
            let singleProductPrice = 0;
            let singleProductName = '';
            let singleProductId = 0;


            if (orderItemDetailsList.length > 0) {
                singleProductPrice = orderItemDetailsList[0].price;
                singleProductName = orderItemDetailsList[0].name;
                singleProductId = orderItemDetailsList[0].productId;
                for (var a = 0; a < orderItemDetailsList.length; a++) {
                    productArr.push({
                        "name": orderItemDetailsList[a].name,
                        "price": orderItemDetailsList[a].price,
                    });

                    if (orderItemDetailsList[a].orderAdons.length > 0) {
                        for (var b = 0; b < orderItemDetailsList[a].orderAdons.length; b++) {
                            productArr.push({
                                "name": orderItemDetailsList[a].orderAdons.title,
                                "price": orderItemDetailsList[a].orderAdons.price
                            });
                        }
                    }
                }
            }
            const senderName = "Wow Eats App Order";
            const senderEmail = "appsupport@wowmomo.com";
            const recipients = "Pankaj@wowmomo.co.in,muralikrishnan.l@wowmomo.co.in";
            const subject = "Order Status";
            const textBody = "We have received an order via mobile app. Please check the order status.";
            // Read email content from a file
            const staticEmailContent = fs.readFileSync('public/emailContents/orders.html', 'utf8');

            // Replace placeholders in the email content
            const emailContentCustomerName = staticEmailContent.replace('{{customerName}}', orderDetails.customerName);
            const emailContentMobile = emailContentCustomerName.replace('{{customerMobile}}', orderDetails.customerMobile);
            const emailContentMailId = emailContentMobile.replace('{{customerEmail}}', orderDetails.customerEmail);
            const emailContentStoreName = storeDetails ? emailContentMailId.replace('{{storeName}}', storeDetails.storeName) : "";
            const emailContentStoreCode = storeDetails ? emailContentStoreName.replace('{{storeCode}}', storeDetails.storeCode) : "";
            const emailContentBrandName = storeDetails ? emailContentStoreCode.replace('{{brandName}}', storeDetails.client.name) : "";
            const emailContentOrderNo = emailContentBrandName.replace('{{orderNo}}', orderDetails.orderNo);
            const emailContentOrderType = emailContentOrderNo.replace('{{orderType}}', orderDetails.orderType);
            const emailContentOrderDateTime = emailContentOrderType.replace('{{orderDate}}', moment(orderDetails.createdAt).format("MMM Do YYYY"));
            const emailContentOrderAmount = emailContentOrderDateTime.replace('{{orderAmount}}', orderDetails.amountPaid);
            const emailContentPaymentStatus = emailContentOrderAmount.replace('{{orderPaymentStatus}}', 'Success');
            const emailContentAddress = emailContentPaymentStatus.replace('{{deliveryAddress}}', JSON.stringify(orderDetails.shippingAddress));
            const htmlBody = emailContentAddress.replace('{{orderItems}}', JSON.stringify(productArr));

            sendEmail(senderName, senderEmail, recipients, null, subject, textBody, htmlBody);

            const appId = "JM148M7Y50DZSRAUPHZ80YC6";
            const campaignName = "Order Confirmation" + orderDetails.orderNo;
            const apiSecret = "J246NK1TOBAC";

            const payload = {
                ANDROID: {
                    message: `Yay! Your order is confirmed. 🍽️ We're preparing it with love and will deliver soon!`,
                    title: "Order Confirmation"
                },
                IOS: {
                    message: `Yay! Your order is confirmed. 🍽️ We're preparing it with love and will deliver soon!`,
                    title: "Order Confirmation"
                },
                WEB: {
                    message: `Yay! Your order is confirmed. 🍽️ We're preparing it with love and will deliver soon!`,
                    title: "Order Confirmation",
                    iconURL: "https://your-icon-url.com/icon.png"
                }
            };

            const targetAudience = "User";
            const targetUserAttributes = {
                attribute: "USER_ATTRIBUTE_USER_MOBILE",
                comparisonParameter: "is",
                attributeValue: orderDetails.customerMobile
            };

            moengageNotification.sendMoengagePush(appId, campaignName, apiSecret, payload, targetAudience, targetUserAttributes)
            const timestamp = Math.floor(new Date().getTime() / 1000.0);
            const action = 'Purchase';
            const attributes = {
                category: singleProductName,
                category_id: singleProductId,
                product_name: singleProductName,
                product_id: singleProductId,
                product_price: singleProductPrice,
                total_item_price: orderDetails.grandTotal,
                shipping_price: orderDetails.shippingAmount,
                total_payment: orderDetails.amountPaid,
                payment_type: orderDetails.paymentMethod,
                shipping_type: orderDetails.orderType,
                Brand: 'Wow! Eats'
            };
            const platform = 'Android';
            const appVersion = '1.2.3';
            const currentTime = timestamp;
            const userTimezoneOffset = 1800;
            moengageNotification.sendEventData(orderDetails.customerId, action, attributes, platform, appVersion, currentTime, userTimezoneOffset)
            return res.status(200).send({ success: true, message: "Update status successfully", errorNode: { errorCode: 0, errorMsg: "Update status successfully" } });
        } else if (type == 'Subscription') {
            var orderDetails = await models.subscription.findOne({
                attributes: ["id", "platform", "customerId", "amount"],
                where: {
                    id: orderId
                }
            });
            await models.subscriptionPaymentDetails.create({
                subscriptionId: orderDetails.id,
                PaymentMethod: 'RAZORPAY',
                orderStatus: 'Success',
                paymentMode: orderDetails.platform,
                currency: 'INR',
                amount: Math.abs(orderDetails.amount)
            }).then(async function (value) {
                var currentDate = new Date();
                var expDate = moment(currentDate).add(365, 'days')
                await models.subscription.update({
                    status: 'Yes',
                    fromDate: new Date(),
                    toDate: expDate
                }, { where: { id: orderDetails.id } });
                await mloyal.insertPrimeBillingDataActionNew(orderDetails.id);
                return res.status(200).send({ success: true, message: "Update status successfully", errorNode: { errorCode: 0, errorMsg: "Update status successfully" } });
            });
        } else if (type == 'Wallet') {
            var orderDetails = await models.wallets.findOne({
                attributes: ["id", "platform", "customerId", "amount"],
                where: {
                    id: orderId
                }
            });
            var customerDetails = await models.customers.findOne({
                attributes: ["id", "mobile"],
                where: {
                    id: orderDetails.customerId
                }
            });
            let storeCode = 'Web_001';
            if (orderDetails.platform.toLowerCase() == 'android') {
                storeCode = 'Mob_001';
            }
            await models.paymentDetails.create({
                walletId: orderDetails.id,
                PaymentMethod: 'RAZORPAY',
                orderStatus: 'Success',
                paymentMode: orderDetails.platform,
                currency: 'INR',
                amount: Math.abs(orderDetails.amount)
            }).then(async function (value) {
                await models.wallets.update({
                    status: 'Yes',
                }, { where: { id: orderDetails.id } });

                let discountValue = await models.configuration.findOne({ where: { configurationType: 'Bonus percentage' } });
                var discounAamount = 10;

                if (discountValue && discountValue.value !== 0) {
                    discounAamount = Number(discountValue.value);
                }
                var totalTransectionAmount = (discounAamount / 100) * Number(orderDetails.amount);
                let totalAmount = Number(totalTransectionAmount) + Number(orderDetails.amount);

                const timestamp = Math.floor(new Date().getTime() / 1000.0);
                const action = 'Wallet_Recharge';
                const attributes = {
                    total_payment: totalAmount,
                    payment_status: 'Success',
                    payment_type: 'Wallet',
                    Brand: 'Wow! Eats'
                };
                const platform = 'Android';
                const appVersion = '1.2.3';
                const currentTime = timestamp;
                const userTimezoneOffset = 1800;
                await moengageNotification.sendEventData(customerDetails.id, action, attributes, platform, appVersion, currentTime, userTimezoneOffset)

                return res.status(200).send({ success: true, message: "Update status successfully", errorNode: { errorCode: 0, errorMsg: "Update status successfully" } });
            });

        }
    } catch (error) {
        console.log("error---" + JSON.stringify(error));
        return res.status(500).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
    }
};

async function amazonPayCharge(token, orderId, paymentMode, payAmount) {
    var orderDetails = await models.orders.findOne({
        attributes: ["id", "storeId", "customerId", "orderNo", "orderType", "platform", "grandTotal", "customerName", "customerMobile", "couponCode", "mloyalApplyPointId"],
        where: {
            id: orderId
        }
    });
    let payAmount1 = payAmount;
    const currentDateTime = await getCurrentDateTimeFormatted();
    const signatureKey = await getSignatureKey(payAmount1, orderId, token, currentDateTime, "POST", paymentMode);
    if (paymentMode == 'amazonPayLatter') {
        var requestBody = {
            "accessToken": token,
            "amount": payAmount1,
            "attributableProgram": "S2SPay",
            "callbackUrl": "https://staging.wowmomo.com:3311/admin/payment/amazonPay-payment-response",
            "chargeId": orderId,
            "currencyCode": "INR",
            "intent": "Capture",
            "merchantId": amazonPayLaterMerchantId,
            "noteToCustomer": "TestSellerNote",
            "referenceId": orderId.toString(),
            "selectedPaymentInstrumentType": "AmazonPayLater"
        }
        var headers = {
            'Content-Type': 'application/json',
            'x-amz-algorithm': 'AWS4-HMAC-SHA384',
            'x-amz-client-id': amazonPayLaterMerchantId,
            'x-amz-date': currentDateTime,
            'x-amz-expires': '900',
            'x-amz-source': 'Browser',
            'x-amz-user-agent': 'Postman',
            'x-amz-user-ip': '52.95.75.13',
            'Authorization': `AMZ ${amazonPayLaterAccessKey}:${signatureKey}`
        }
    } else if (paymentMode == 'amazonPayWallet') {
        var requestBody = {
            "accessToken": token,
            "amount": payAmount1,
            "attributableProgram": "S2SPay",
            "callbackUrl": "https://staging.wowmomo.com:3311/admin/payment/amazonPay-payment-response",
            "chargeId": orderId,
            "currencyCode": "INR",
            "intent": "Capture",
            "merchantId": amazonPayBalanceMerchantId,
            "noteToCustomer": "TestSellerNote",
            "referenceId": orderId.toString()
        }
        var headers = {
            'Content-Type': 'application/json',
            'x-amz-algorithm': 'AWS4-HMAC-SHA384',
            'x-amz-client-id': amazonPayBalanceMerchantId,
            'x-amz-date': currentDateTime,
            'x-amz-expires': '900',
            'x-amz-source': 'Browser',
            'x-amz-user-agent': 'Postman',
            'x-amz-user-ip': '52.95.75.13',
            'Authorization': `AMZ ${amazonPayBalanceAccessKey}:${signatureKey}`
        }
    }

    let apiUrl = `https://${amazonPayUrl}/v1/payments/charge`;

    var chargeApiResponse = await axios.post(apiUrl, requestBody, { headers }).then(async response => {
        let data = {};
        if (response.data && response.data.status == 'CaptureApproved') {

            await genarateInvoice(orderId);
            let integrationCheck = await models.integration.findOne({ where: { slug: 'push-order-to-urbanpiper' } });
            if (integrationCheck && integrationCheck.status == 'Active') {
                await ubPiper.pushOrderData(orderId, orderDetails.storeId);
            }

            let templateId = '1707168691550055808';
            let message = `Wow! Eats: Your order is accepted! We're preparing your delicious meal. Sit tight!`
            let countryCode = '91'
            await sendSMS(countryCode, orderDetails.customerMobile, templateId, message);
            await whatsappSMS.storeAcceptTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);
            await cartataRemove.itemRemove(orderId);
            await models.orders.update({
                paymentStatus: 'Done',
            }, { where: { id: orderId } });
            if (orderDetails.orderType == 'Delivery') {
                await deliveryPartner.checkAvailablePartner(orderId);
            }
            if (orderDetails.couponCode && orderDetails.couponCode != '' && orderDetails.couponCode != null) {
                const mloyalApply = await models.mloyalApply.findOne({ where: { storeId: orderDetails.storeId, customerId: orderDetails.customerId, coupon: orderDetails.couponCode, status: "Not Executed" } });
                if (mloyalApply) {
                    await models.mloyalApply.update({
                        status: 'Executed',
                    }, { where: { id: mloyalApply.id } });
                }
            };
            if (orderDetails.mloyalApplyPointId && orderDetails.mloyalApplyPointId != '' && orderDetails.mloyalApplyPointId != null) {
                const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { id: orderDetails.mloyalApplyPointId, status: "Not Executed" } });
                if (mloyalApplyPoints) {
                    await models.mloyalApplyPoints.update({
                        status: 'Executed',
                    }, { where: { id: mloyalApplyPoints.id } });
                }
            };
            data = {
                "success": true,
                "status": response.data.status,
                "url": null
            }
            return data;
        } else if (response.data && response.data.status == 'CapturePending') {
            data = {
                "success": true,
                "status": response.data.status,
                "url": response.data.amazonPayUrl
            }
            return data;
        } else {
            data = {
                "success": false,
                "status": "Failed",
                "url": ""
            }
            return data;
        }
    }).catch(error => {
        console.error('Error:', error);
        return false;
    });
    return chargeApiResponse;
};

async function amazonPayChargeForWallet(token, walletId, paymentMode, payAmount) {
    let orderDetails = await models.wallets.findOne({
        where: {
            id: walletId
        }
    });
    var customerDetails = await models.customers.findOne({
        attributes: ["id", "mobile"],
        where: {
            id: orderDetails.customerId
        }
    });
    let payAmount1 = payAmount;
    const currentDateTime = await getCurrentDateTimeFormatted();
    const signatureKey = await getSignatureKey(payAmount1, walletId, token, currentDateTime, "POST", paymentMode);
    if (paymentMode == 'amazonPayLatter') {
        var requestBody = {
            "accessToken": token,
            "amount": payAmount1,
            "attributableProgram": "S2SPay",
            "callbackUrl": "https://staging.wowmomo.com:3311/admin/payment/amazonPay-payment-response",
            "chargeId": walletId,
            "currencyCode": "INR",
            "intent": "Capture",
            "merchantId": amazonPayLaterMerchantId,
            "noteToCustomer": "TestSellerNote",
            "referenceId": walletId.toString(),
            "selectedPaymentInstrumentType": "AmazonPayLater"
        }
        var headers = {
            'Content-Type': 'application/json',
            'x-amz-algorithm': 'AWS4-HMAC-SHA384',
            'x-amz-client-id': amazonPayLaterMerchantId,
            'x-amz-date': currentDateTime,
            'x-amz-expires': '900',
            'x-amz-source': 'Browser',
            'x-amz-user-agent': 'Postman',
            'x-amz-user-ip': '52.95.75.13',
            'Authorization': `AMZ ${amazonPayLaterAccessKey}:${signatureKey}`
        }
    } else if (paymentMode == 'amazonPayWallet') {
        var requestBody = {
            "accessToken": token,
            "amount": payAmount1,
            "attributableProgram": "S2SPay",
            "callbackUrl": "https://staging.wowmomo.com:3311/admin/payment/amazonPay-payment-response",
            "chargeId": walletId,
            "currencyCode": "INR",
            "intent": "Capture",
            "merchantId": amazonPayBalanceMerchantId,
            "noteToCustomer": "TestSellerNote",
            "referenceId": walletId.toString()
        }
        var headers = {
            'Content-Type': 'application/json',
            'x-amz-algorithm': 'AWS4-HMAC-SHA384',
            'x-amz-client-id': amazonPayBalanceMerchantId,
            'x-amz-date': currentDateTime,
            'x-amz-expires': '900',
            'x-amz-source': 'Browser',
            'x-amz-user-agent': 'Postman',
            'x-amz-user-ip': '52.95.75.13',
            'Authorization': `AMZ ${amazonPayBalanceAccessKey}:${signatureKey}`
        }
    }

    let apiUrl = `https://${amazonPayUrl}/v1/payments/charge`;

    var chargeApiResponse = await axios.post(apiUrl, requestBody, { headers }).then(async response => {
        let data = {};
        if (response.data && response.data.status == 'CaptureApproved') {
            await models.wallets.update({
                status: 'Done',
            }, { where: { id: walletId } });
            let discountValue = await models.configuration.findOne({ where: { configurationType: 'Bonus percentage' } });
            var discounAamount = 10;

            if (discountValue && discountValue.value !== 0) {
                discounAamount = Number(discountValue.value);
            }
            var totalTransectionAmount = (discounAamount / 100) * 100;
            let totalAmount = Number(totalTransectionAmount) + 100;
            data = {
                "success": true,
                "status": response.data.status,
                "url": null
            }
            return data;
        } else if (response.data && response.data.status == 'CapturePending') {
            data = {
                "success": true,
                "status": response.data.status,
                "url": response.data.amazonPayUrl
            }
            return data;
        } else {
            data = {
                "success": false,
                "status": "Failed",
                "url": ""
            }
            return data;
        }
    }).catch(error => {
        console.error('Error:', error);
        return false;
    });
    return chargeApiResponse;
};

async function amazonPayChargeForSubscription(token, subscriptionId, paymentMode, payAmount) {
    let orderDetails = await models.subscription.findOne({
        where: {
            id: subscriptionId
        }
    });
    var customerDetails = await models.customers.findOne({
        attributes: ["id", "mobile"],
        where: {
            id: orderDetails.customerId
        }
    });
    let payAmount1 = payAmount;
    const currentDateTime = await getCurrentDateTimeFormatted();
    const signatureKey = await getSignatureKey(payAmount1, subscriptionId, token, currentDateTime, "POST", paymentMode);
    if (paymentMode == 'amazonPayLatter') {
        var requestBody = {
            "accessToken": token,
            "amount": payAmount1,
            "attributableProgram": "S2SPay",
            "callbackUrl": "https://staging.wowmomo.com:3311/admin/payment/amazonPay-payment-response",
            "chargeId": subscriptionId,
            "currencyCode": "INR",
            "intent": "Capture",
            "merchantId": amazonPayLaterMerchantId,
            "noteToCustomer": "TestSellerNote",
            "referenceId": subscriptionId.toString(),
            "selectedPaymentInstrumentType": "AmazonPayLater"
        }
        var headers = {
            'Content-Type': 'application/json',
            'x-amz-algorithm': 'AWS4-HMAC-SHA384',
            'x-amz-client-id': amazonPayLaterMerchantId,
            'x-amz-date': currentDateTime,
            'x-amz-expires': '900',
            'x-amz-source': 'Browser',
            'x-amz-user-agent': 'Postman',
            'x-amz-user-ip': '52.95.75.13',
            'Authorization': `AMZ ${amazonPayLaterAccessKey}:${signatureKey}`
        }
    } else if (paymentMode == 'amazonPayWallet') {
        var requestBody = {
            "accessToken": token,
            "amount": payAmount1,
            "attributableProgram": "S2SPay",
            "callbackUrl": "https://staging.wowmomo.com:3311/admin/payment/amazonPay-payment-response",
            "chargeId": subscriptionId,
            "currencyCode": "INR",
            "intent": "Capture",
            "merchantId": amazonPayBalanceMerchantId,
            "noteToCustomer": "TestSellerNote",
            "referenceId": subscriptionId.toString()
        }
        var headers = {
            'Content-Type': 'application/json',
            'x-amz-algorithm': 'AWS4-HMAC-SHA384',
            'x-amz-client-id': amazonPayBalanceMerchantId,
            'x-amz-date': currentDateTime,
            'x-amz-expires': '900',
            'x-amz-source': 'Browser',
            'x-amz-user-agent': 'Postman',
            'x-amz-user-ip': '52.95.75.13',
            'Authorization': `AMZ ${amazonPayBalanceAccessKey}:${signatureKey}`
        }
    }

    let apiUrl = `https://${amazonPayUrl}/v1/payments/charge`;

    var chargeApiResponse = await axios.post(apiUrl, requestBody, { headers }).then(async response => {
        let data = {};
        if (response.data && response.data.status == 'CaptureApproved') {
            var currentDate = new Date();
            var expDate = moment(currentDate).add(365, 'days')
            await models.subscription.update({
                status: 'Yes',
                fromDate: new Date(),
                toDate: expDate
            }, { where: { id: subscriptionId } });
            await mloyal.insertPrimeBillingDataActionNew(subscriptionId);
            data = {
                "success": true,
                "status": response.data.status,
                "url": null
            }
            return data;
        } else if (response.data && response.data.status == 'CapturePending') {
            data = {
                "success": true,
                "status": response.data.status,
                "url": response.data.amazonPayUrl
            }
            return data;
        } else {
            data = {
                "success": false,
                "status": "Failed",
                "url": ""
            }
            return data;
        }
    }).catch(error => {
        console.error('Error:', error);
        return false;
    });
    return chargeApiResponse;
};

async function getSignatureKey(payAmount, orderId, token, dateTime, method, paymentMode) {
    const currentDate = await getCurrentDateFormatted();

    if (paymentMode == 'amazonPayWallet') {
        if (method == 'GET') {
            var fields = {
                "accessToken": token,
                "merchantId": amazonPayBalanceMerchantId,
                "instrumentTypes": "AmazonPayBalance"
            };
            var headers = {
                'x-amz-date': dateTime,
                'x-amz-user-ip': '52.95.75.13',
                'x-amz-user-agent': 'Postman',
                'x-amz-client-id': amazonPayBalanceMerchantId,
                'x-amz-expires': '900',
                'x-amz-algorithm': 'AWS4-HMAC-SHA384',
                'x-amz-source': 'Browser'
            };
        } else if (method == 'POST') {
            var fields = {
                "accessToken": token,
                "amount": payAmount,
                "attributableProgram": "S2SPay",
                "callbackUrl": "https://staging.wowmomo.com:3311/admin/payment/amazonPay-payment-response",
                "chargeId": orderId,
                "currencyCode": "INR",
                "intent": "Capture",
                "merchantId": amazonPayBalanceMerchantId,
                "noteToCustomer": "TestSellerNote",
                "referenceId": orderId.toString()
            };
            var headers = {
                'x-amz-algorithm': 'AWS4-HMAC-SHA384',
                'x-amz-client-id': amazonPayBalanceMerchantId,
                'x-amz-date': dateTime,
                'x-amz-expires': '900',
                'x-amz-source': 'Browser',
                'x-amz-user-agent': 'Postman',
                'x-amz-user-ip': '52.95.75.13'
            };
        }
    } else if (paymentMode == 'amazonPayLatter') {
        if (method == 'GET') {
            var fields = {
                "accessToken": token,
                "amount": payAmount,
                "merchantId": amazonPayLaterMerchantId,
                "instrumentTypes": "AmazonPayLater"
            };
            var headers = {
                'x-amz-date': dateTime,
                'x-amz-user-ip': '52.95.75.13',
                'x-amz-user-agent': 'Postman',
                'x-amz-client-id': amazonPayLaterMerchantId,
                'x-amz-expires': '900',
                'x-amz-algorithm': 'AWS4-HMAC-SHA384',
                'x-amz-source': 'Browser'
            };
        } else if (method == 'POST') {
            var fields = {
                "accessToken": token,
                "amount": payAmount,
                "attributableProgram": "S2SPay",
                "callbackUrl": "https://staging.wowmomo.com:3311/admin/payment/amazonPay-payment-response",
                "chargeId": orderId,
                "currencyCode": "INR",
                "intent": "Capture",
                "merchantId": amazonPayLaterMerchantId,
                "noteToCustomer": "TestSellerNote",
                "referenceId": orderId.toString(),
                "selectedPaymentInstrumentType": "AmazonPayLater"
            };
            var headers = {
                'x-amz-algorithm': 'AWS4-HMAC-SHA384',
                'x-amz-client-id': amazonPayLaterMerchantId,
                'x-amz-date': dateTime,
                'x-amz-expires': '900',
                'x-amz-source': 'Browser',
                'x-amz-user-agent': 'Postman',
                'x-amz-user-ip': '52.95.75.13'
            };
        }
    }

    var formatted_params = await create_formated_params(fields);
    var formatted_headers = await create_formated_params(headers);

    if (method == 'GET') {
        var canonical_request = await create_canonical_request(method, `${amazonPayUrl}/v1/payments/instruments`, formatted_headers, formatted_params);
    } else if (method == 'POST') {
        var canonical_request = await create_canonical_request(method, `${amazonPayUrl}/v1/payments/charge`, formatted_headers, formatted_params);
    }
    var hashed_canonical_request = await create_hashed_canonocal_request(canonical_request);
    var stringToSign = "AWS4-HMAC-SHA384" + "\n" + dateTime + "\n" + `${currentDate}/eu-west-1/AmazonPay/aws4_request` + "\n" + hashed_canonical_request;
    if (paymentMode == 'amazonPayWallet') {
        var kSecret = amazonPayBalanceSecretKey;
    } else if (paymentMode == 'amazonPayLatter') {
        var kSecret = amazonPayLaterSecretKey;
    }
    var signatureKey = await getSignatureKey1(kSecret, currentDate, "eu-west-1", "AmazonPay");
    var hash = cryptoJS.HmacSHA384(stringToSign, signatureKey);
    var signature = cryptoJS.enc.Base64.stringify(hash);
    console.log('signature:' + await Base64EncodeUrl(signature));
    return Base64EncodeUrl(signature)
};

async function Base64EncodeUrl(str) {
    return str.replace(/\+/g, '-').replace(/\//g, '_').replace(/\=+$/, '');
};

async function getSignatureKey1(key, dateStamp, regionName, serviceName) {

    var kSecret = Buffer.from("AWS4" + key, "UTF-8").toString('binary');

    var kDate = cryptoJS.HmacSHA384(dateStamp, kSecret);

    var kRegion = cryptoJS.HmacSHA384(regionName, kDate);

    var kService = cryptoJS.HmacSHA384(serviceName, kRegion);

    var kSigning = cryptoJS.HmacSHA384("aws4_request", kService);

    return kSigning;
};

async function create_formated_params(fields) {
    var formated_params = ""
    var i = 0;
    Object.keys(fields).sort().forEach(function (key) {
        if (i == 0)
            formated_params += encodeURIComponent(key) + "=" + encodeURIComponent(fields[key]);
        else
            formated_params += "&" + encodeURIComponent(key) + "=" + encodeURIComponent(fields[key]);
        i++;

    });
    return formated_params;
};

async function create_canonical_request(method, uri, headers, params) {
    if (method == 'GET') {
        return method + "\n" + uri + "\n" + params + "\n" + headers + "\n"

    } else if (method == 'POST') {
        return method + "\n" + uri + "\n" + "\n" + headers + "\n" + params
    }
};

async function create_hashed_canonocal_request(canonical_request) {

    const hash = crypto.createHash('sha384');

    hash.update(canonical_request, 'utf-8');

    var hashed_canonical_request = hash.digest("hex");

    return hashed_canonical_request;

};

async function getCurrentDateTimeFormatted() {
    const now = new Date();

    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    const hours = String(now.getUTCHours()).padStart(2, '0');
    const minutes = String(now.getUTCMinutes()).padStart(2, '0');
    const seconds = String(now.getUTCSeconds()).padStart(2, '0');

    const formattedDateTime = `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
    return formattedDateTime;
};

async function getCurrentDateFormatted() {
    const now = new Date();

    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');

    const formattedDate = `${year}${month}${day}`;
    return formattedDate;
};

async function genarateInvoice(orderId) {
    var id = orderId;
    var templateHtml = "";
    var orderDetails = await models.orders.findOne({ where: { id: id } });
    let orderItemDetails = await models.orderItems.findAll({ where: { orderId: orderDetails.id } });
    let soldByName = '';
    let soldByEmail = '';
    let soldByAddress = '';
    let soldByGstNo = '';

    var storeDetails = await models.stores.findOne({ where: { id: orderDetails.storeId } });
    var trData = `<tbody style="width: 100%;">`
    var trData1 = `<tbody style="width: 100%;">`

    let gstDetails = await models.stategst.findOne({ where: { state: storeDetails.state } });
    if (gstDetails) {
        soldByGstNo = gstDetails.gstNo;
    }
    for (var i = 0; i < orderItemDetails.length; i++) {
        var addonsDetails = await models.orderAddons.findAll({ where: { orderItemId: orderItemDetails[i].id, orderId: orderDetails.id } });
        trData += `<tr>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ${orderItemDetails[i].name}</td>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ₹${orderItemDetails[i].originalPrice}</td>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ${orderItemDetails[i].qty}</td>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ₹${(Number(orderItemDetails[i].price) * Number(orderItemDetails[i].qty)).toFixed(2)}</td>
                    </tr>`
        if (addonsDetails.length > 0) {
            for (var io = 0; io < addonsDetails.length; io++) {
                trData += `<tr>
                                <td
                                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                    ${addonsDetails[io].title}</td>
                                <td
                                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                    ₹${addonsDetails[io].price}</td>
                                <td
                                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                    1</td>
                                <td
                                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                    ₹${addonsDetails[io].price}</td>
                            </tr>`
            }
        }
    }
    trData += `</tbody>`

    var imageUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAH1AfIDASIAAhEBAxEB/8QAHgABAAEDBQEAAAAAAAAAAAAAAAkBBwgCAwQFBgr/xABSEAABAwMCBAQDAwgGBQkHBQABAAIDBAURBgcIEiExCRNBUSJhcRQykRUWI0JSgaHBFzNikrHRJENy0vAYJTRTY3OCosIZJiejpLLDg5O00+L/xAAcAQEAAwEBAQEBAAAAAAAAAAAAAgMEAQUGBwj/xABAEQACAQIEAgUKAgkEAwEAAAAAAQIDEQQSITEFQQYTUWGRBxQiMnGBobHR4TPBFRcjQkNSU6LxFjRy8ERigpL/2gAMAwEAAhEDEQA/AJU0REAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREARFtz1EFLC+oqZmRRRgue97g1rQPUk9kBuIsad5/EA4f9oJaq1fl52obxTgj7JbB5jA/2dL90fuysRdd+Lnr24UFTSaL29tlrfK0tiqJpnzSMPuOzc91S68E7LV9xJQbJUEUG1dx/8U1ZKZRuZWwl55uSI8jQDnoMf8dlrofEC4paCoiqP6Sq2oMTgTFN8bHDp0dn/juuqpJ7RZ3Jra5OMijF0H4u99p4YKfcLbaiqOTDZai31D2OwM5PI7PXt6rMfZvjP2C3ulioNLauZSXOXAFBcW+RKSfRpPwuPyBXesjopae07KlKOrL5oqNc1wDmkEHsQqqwrCIiAIiIAiIgCIiAIiIAiIgCIvAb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1oa0YA6AKqiSQREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQHU36yR3WDmYA2eMZY73+RXgpoZIJDDMzlew4IV010Oo7A2viNXSsAqGDOP2gupnGjw6LU9jmOLHggg4IK0qREIiIAiIgCIuystnmu1SGgcsLPvu+XsgN2w2OS6TeZICKdh+I+jvkF7yKKOGNsUTQ1rRgALTTU0NJC2CBgaxowAFuqLdySQREXDoREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAeZ1Pp/z2uuFEweYB+kYP1h7/VeOyQrrd+hXjtU6fMLnXGjYfLd/WNH6vzXUzjR5nJTJRFIiMlMlFvUdJPXTtpoGEvefQdB80BvWu21F0qm08IwM5c70AVw6Chgt9M2ngaAB3PufdbVptUFqphDGMvPV7vUlc5RbJJBERcOhERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBUc1r2lj2gtIwQfVVRAeE1JYHW6U1VK0mnefT9QroldSeGKoidDMwOY8YIK8FetP1Fvqy2CN0kMh+AgdvkpJkWjq4YZaiVsMTC57zgBXAsNkitMGXAOnePjd7fILi6asAt8Yq6poNQ8dB+yF3642dSCIi4dCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAqEA9wCqogCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiA//Z';

    html1 = `<!DOCTYPE html>
                <html lang="en">
                
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>Document</title>
                </head>
                
                <body>
                    <section style="background-color: #fff;">
                        <div
                            style="width: 14cm; height: 20cm; background-color: #fff; margin: auto; box-shadow: 0px 3px 15px rgb(0 0 0 / 10%); padding: 15px;">
                            <div id="prt" style="background-color: #fff; padding: 0;">
                                <table cellspacing="0" cellpadding="0"
                                    style="font-family: 'Roboto', sans-serif !important; width: 100%; ">
                                    <tbody style="border: solid 1px #ddd; vertical-align: top;">
                                        <tr>
                                            <td>
                                                <table cellspacing="0" cellpadding="0" style="width: 100%;">
                                                    <tbody>
                                                        <tr style="margin: 0 auto;">
                                                            <td style="text-align: center;" colspan="2">
                                                                <img style="width: 100px;"
                                                                    src="${imageUrl}" alt="image">
                                                            </td>
                                                            <td>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 9px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                                    Order Number: #${orderDetails.orderNo}</p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 9px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                                    Invoice Number: INV-WOWMOMO-SUUNTO-0001</p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 9px; font-weight: normal; line-height: 12px; color: #333;">
                                                                    Order Date: ${moment(orderDetails.createdAt).format('DD-MM-YYYY')}</p>
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td colspan="3" style="text-align: center;">
                                                                <h3 style="font-size: 12px;
                                                                    font-weight: bold;
                                                                    color: #333;
                                                                    background-color: #ddd;
                                                                    font-family: 'Roboto', sans-serif !important;
                                                                    padding: 5px 0;
                                                                    margin: 10px 0;
                                                                    margin-bottom: 5px;">Tax Invoice</h3>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                                <table cellspacing="0" cellpadding="0"
                                                    style="border-bottom: solid 1px #ddd; padding-bottom: 10px;">
                                                    <tbody>
                                                        <tr>
                                                            <td
                                                                style="width: 33%; padding: 10px; padding-bottom: 0; vertical-align: top;">
                                                                <h4
                                                                    style="font-size: 10px; line-height: 18px; font-family: 'Roboto', sans-serif !important; font-weight: 500; margin: 0; margin-bottom: 3px;">
                                                                    Sold By:</h4>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: bold; line-height: 12px; color: #333;">
                                                                   ${storeDetails.storeName}</p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                                    ${storeDetails.address}
                                                                </p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                                    <b>Email:</b> ${storeDetails.email}
                                                                </p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                                    <b>GSTIN:</b> ${soldByGstNo}
                                                                </p>
                                                            </td>
                                                            <td
                                                                style="width: 33%; padding: 10px; padding-bottom: 0; vertical-align: top;">
                                                                <h4
                                                                    style="font-size: 10px; line-height: 18px; font-family: 'Roboto', sans-serif !important; font-weight: 500; margin: 0; margin-bottom: 3px;">
                                                                    Delivery Address:</h4>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: bold; line-height: 12px; color: #333;">
                                                                    ${orderDetails.customerName}</p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; font-size: 8px; font-weight: normal; line-height: 16px; color: #333; margin: 0; margin-bottom: 5px; word-break: break-word;">
                                                                    ${orderDetails.customerEmail}
                                                                    ${orderDetails.shippingAddress}
                                                                    ${orderDetails.shippingState},
                                                                    ${orderDetails.shippingCity},
                                                                    ${orderDetails.shippingPin}
                                                                </p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 2px; color: #333;">
                                                                    <b>Phone:</b> ${orderDetails.customerMobile}
                                                                </p>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                                <table cellspacing="0" cellpadding="0" style="width: 100%;">
                                                    <tbody>
                                                        <tr>
                                                            <td style="padding: 10px; padding-bottom: 0;">
                                                                <table style="width: 100%; border-collapse: collapse;">
                                                                    <thead style="width: 100%;">
                                                                        <tr>
                                                                            <th
                                                                                style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                                Item</th>
                                                                            <th
                                                                                style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                                Unit Price</th>
                                                                            <th
                                                                                style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                                Qty</th>
                                                                            <th
                                                                                style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                                Total</th>
                                                                        </tr>
                                                                    </thead>
                                                                   ${trData}
                                                                </table>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                                <table cellspacing="0" cellpadding="0"
                                                    style="width: 100%; border-bottom: solid 1px #ddd;">
                                                    <tr>
                                                        <td style="padding: 10px;">
                                                            <p
                                                                style="font-family: 'Roboto', sans-serif !important; font-size: 7px; font-weight: normal; line-height: 14px; color: #333; margin: 0;">
                                                                <b style="display: block; font-weight: 500 !important;">NOTICE:</b>
                                                                The goods sold are intended for end-user consumption and not for
                                                                re-sale.
                                                            </p>
                                                        </td>
                                                        <td style="padding: 10px; text-align: right;">
                                                            <p
                                                                style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: normal; color: #333; margin: 0; margin-bottom: 5px;">
                                                                Delivery Charges: ₹ ${orderDetails.shippingAmount == null ? 0 : orderDetails.shippingAmount}</p>
                                                            <p
                                                                style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: normal; color: #333; margin: 0; margin-bottom: 5px;">
                                                                GST: ₹ ${orderDetails.tax == null ? 0 : orderDetails.tax}</p>
                                                            <p
                                                                style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: normal; color: #333; margin: 0; margin-bottom: 5px;">
                                                                Packaging Charges: ₹ ${orderDetails.charge == null ? 0 : orderDetails.charge}</p>
                                                            <p
                                                                style="font-size: 10px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0;">
                                                                Sub Total: ₹${((Number(orderDetails.grandTotal) + (orderDetails.couponAmount == null ? 0 : Number(orderDetails.couponAmount))).toFixed(2))}</p>
                                                        </td>
                                                    </tr>
                                                </table>
                                                <table cellspacing="0" cellpadding="0" style="width: 100%;">
                                                    <tbody>
                                                        <tr>
                                                            <td colspan="3" style="text-align: center;">
                                                                <h3 style="font-size: 9px;
                                                                font-weight: bold;
                                                                color: #333;
                                                                background-color: #ddd;
                                                                font-family: 'Roboto', sans-serif !important;
                                                                padding: 8px 0;
                                                                margin: 10px 0;
                                                                margin-bottom: 5px;">Order Information</h3>
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td style="padding: 10px;">
                                                                <p
                                                                    style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0; margin-bottom: 5px;">
                                                                    Payment Method:  ${orderDetails.paymentMethod}</p>
                                                                <p
                                                                    style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0; margin-bottom: 5px;">
                                                                    Order Number: #${orderDetails.orderNo}</p>
                                                                <p
                                                                    style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0; margin-bottom: 5px;">
                                                                    Order Date: ${moment(orderDetails.createdAt).format('DD-MM-YYYY')}</p>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                                <table cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse;">
                                                    <tbody>
                                                        <tr>
                                                            <td
                                                                style="text-align: right; font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                Product Item Total:</td>
                                                            <td
                                                                style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                ₹ ${((Number(orderDetails.grandTotal) + (orderDetails.couponAmount == null ? 0 : Number(orderDetails.couponAmount))).toFixed(2))}</td>
                                                        </tr>                                                
                                                        <tr>
                                                            <td
                                                                style="text-align: right; font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                Coupon Discount: (Coupon Code: ${orderDetails.couponCode == null ? '' : orderDetails.couponCode})</td>
                                                            <td
                                                                style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                - ₹ ${orderDetails.couponAmount == null ? 0 : orderDetails.couponAmount}</td>
                                                        </tr>
                                                        <tr>
                                                            <td
                                                                style="text-align: right; font-size: 8px; font-weight: bold; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                Grand Total:</td>
                                                            <td
                                                                style="font-size: 8px; font-weight: bold; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                ${orderDetails.grandTotal}</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                                <table cellspacing="0" cellpadding="0" style="width: 100%; border-top: solid 1px #ddd; margin-top: 20px; padding-top: 5px;">
                                                    <tbody>
                                                        <tr>
                                                            <td style="text-align: center; font-family: 'Roboto', sans-serif !important; font-size: 7px; font-weight: normal; color: #333;">Invoice was created on a computer and is valid without the signature and seal.</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                            <div style="page-break-after: always;"></div>
                        </div>
                    </section>
                </body>
                
                </html>`;

    templateHtml += html1;

    const dateTime = new Date();
    const nameDateTime = `${dateTime.getDate()}-${dateTime.getMonth() + 1}-${dateTime.getFullYear()}_${dateTime.getTime()}`;
    const fileName = `Invoice${nameDateTime}.pdf`;

    const directory = path.join(__dirname, '../../public/admin/pdf');
    if (!fs.existsSync(directory)) {
        helper.createDirectory('public/admin/pdf/');
    }

    const filePath = path.join(directory, fileName);
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    await page.setContent(templateHtml, {
        waitUntil: 'domcontentloaded'
    });
    await page.pdf({
        path: filePath,
        format: 'A4',
        printBackground: true
    });

    await browser.close();
    await models.orders.update(
        { invoiceNo: fileName },
        { where: { id: id } }
    );
    return true;
};

module.exports = {
    paymentReturn,
    ccavnuePaymentRetry,
    // amazonPayAuthToken,
    amazonPayTransection,
    // amazonPayWebAuthToken,
    amazonPayWebTransection,
    addWalletMoney,
    subscriptionMoneyAdd,
    amazonPayPaymentResponse,
    amazonPayQrPaymentResponse,
    amazonPayUpiPaymentResponse,
    successOrderStatus,
    successOrderStatusNew
};