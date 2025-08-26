var models = require('../models');

async function amazonPayWalletPayment(orderId) {
    console.log(orderId);
    await models.orders.findOne({
        where: {
            id: orderId
        },

    }).then(async function (orders) {
        if (orders) {
            if (orders.paymentStatus != 'Done') {
                fropaymentdetails = {
                    action: `https://staging.wowmomo.com:3311/admin/amazonPay-payment-request/${orderId}`,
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

async function amazonPayQrPayment(orderId) {
    console.log("kkkkkkkkkkhh" + orderId);
    console.log(orderId);
    await models.orders.findOne({
        where: {
            id: orderId
        },

    }).then(async function (orders) {
        if (orders) {
            let payAmount = orders.grandTotal;
            if (orders.paymentStatus != 'Done') {
                fropaymentdetails = {
                    action: `https://staging.wowmomo.com:3311/admin/amazonPay-qr-payment-request/${orderId}/${payAmount}`,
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

module.exports = {
    amazonPayWalletPayment: amazonPayWalletPayment,
    amazonPayQrPayment: amazonPayQrPayment

};