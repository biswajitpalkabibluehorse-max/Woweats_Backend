const axios = require('axios');
const keyId = process.env.razorpay_api_key;
const keySecret = process.env.razorpay_api_secret;
const logger = require("../helpers/logEvents");


async function refundPayment(paymentId, amount, orderNo) {
    const base64Credentials = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const options = {
        method: 'post',
        url: `https://api.razorpay.com/v1/payments/${paymentId}/refund`,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Basic ${base64Credentials}`
        },
        data: {
            amount: amount
        }
    };
    logger.Logger.refundPayment(`Automatic refund process iniciated for Order No: ${orderNo}`);
    await axios(options).then(response => {
        logger.Logger.refundPayment(`Automatic refund process iniciated for Order No: ${orderNo}` + JSON.stringify(response.data));
        console.log(response.data);
        return;
    }).catch(error => {
        console.error(error);
        return;
    });
};

async function paymentStatusCheck(paymentId, orderNo) {
    let response = await axios.get(`https://api.razorpay.com/v1/payments/${paymentId}`, {
        auth: {
            username: keyId,
            password: keySecret
        }
    }).then(response => {
        logger.Logger.refundPayment(`Check current payment status Order No: ${orderNo}` + JSON.stringify(response.data));
        console.log(response.data);
        return response.data;
    }).catch(error => {
        console.error(`Failed to retrieve payment details: ${error.response}`);
        return;
    });
    return response;
};



module.exports = {
    refundPayment: refundPayment,
    paymentStatusCheck: paymentStatusCheck
};