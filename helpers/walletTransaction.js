var models = require('../models');
const moment = require('moment');

async function walletTransactionSubmit(customerId, transactionType, transactionAmount, orderId, transactionId, reason) {
    try {
        if (customerId && customerId != null && customerId != '') {
            if (transactionType && transactionType != null && transactionType != '') {
                if (transactionAmount && transactionAmount != null && transactionAmount != '') {                    
                    let customerDetails = await models.customers.findOne({ attributes:['id','walletBalance','mobile'], where: { id: customerId } });
                    let closingBalance = customerDetails.walletBalance ? Number(customerDetails.walletBalance) + Number(transactionAmount) : Number(transactionAmount);
                    let walletTransectionAdd = true;
                    if (transactionType == 'debt') {
                        if (customerDetails && customerDetails.walletBalance && customerDetails.walletBalance != null) {
                            if (Number(transactionAmount) > Number(customerDetails.walletBalance)) {
                                walletTransectionAdd = false;
                            } 
                        }
                        closingBalance = customerDetails.walletBalance ? Number(customerDetails.walletBalance) - Number(transactionAmount) : 0;
                    }
                    if (walletTransectionAdd == true) {
                        await models.walletTransection.create({
                            customerId: customerId,
                            transactionAmount: transactionAmount,
                            transactionType: transactionType,
                            closingBalance: closingBalance,
                            orderId: orderId,
                            transactionId: transactionId,
                            reason: reason,
                        })
                        return true;
                    } else {
                        return false;
                    }
                } else {
                    return false;
                }
            } else {
                return false;
            }
        } else {
            return false;
        }
    } catch (err) {
        return false;
    }
}

async function walletPointsValidation(customerId, points) {
    try {
        if (customerId && customerId != null && customerId != '') {
            if (points && points != null && points != '') {
                let customerDetails = await models.customers.findOne({ attributes:['id','walletBalance','mobile'], where: { id: customerId } });
                if (customerDetails && customerDetails.walletBalance && customerDetails.walletBalance != null) {
                    if (Number(customerDetails.walletBalance) >= Number(points)) {
                        return true;
                    }
                    return false;
                } else {
                    return false;
                }
            } else {
                return false;
            }
        } else {
            return false;
        }
    } catch (err) {
        return false;
    }
}

async function walletTransactionHistory(customerId) {
    try {
        if (customerId && customerId != null && customerId != '') {
                let customerDetails = await models.customers.findOne({ attributes:['id','walletBalance','mobile'], where: { id: customerId } });
                let customerDetailsArr = [];
                if (customerDetails ) {
                    customerDetailsArr.push({
                        "LoyalityPoints": customerDetails.walletBalance,
                        "LoyalityPointsValue": Number(customerDetails.walletBalance),
                    })
                }

                let customerWalletTransection = await models.walletTransection.findAll({ attributes:['id','transactionAmount','transactionType', 'closingBalance', 'createdAt'], where: { customerId: customerId }, order: [['id', 'DESC']] });
                let customerWalletTransectionArr = [];
                if (customerWalletTransection.length > 0 ) {
                    
                    for (var j = 0; j < customerWalletTransection.length; j++) {

                        let transactionTypeData = '';
                        let transactionAmountData = '0';
                        if (customerWalletTransection[j].transactionType == 'cr' ) {
                            transactionTypeData = 'Earning';
                            transactionAmountData = '' + customerWalletTransection[j].transactionAmount;
                        } else if (customerWalletTransection[j].transactionType == 'debt'){
                            transactionTypeData = 'Burning';
                            transactionAmountData = '-' + customerWalletTransection[j].transactionAmount;
                        }
                        customerWalletTransectionArr.push({
                            "Detail": transactionTypeData,
                            "BillDate": moment(customerWalletTransection[j].createdAt).format('DD-MM-YYYY'),
                            "Points": transactionAmountData,
                        })
                    }
                    
                    return {success: true, CUSTOMER_DETAILS: customerDetailsArr, EARN_BURN_HISTORY: customerWalletTransectionArr, COUPON_HISTORY: [], BONUSPOINT_DETAILS: [], message: "list successfully get"};
                } else {
                    return {success: true, CUSTOMER_DETAILS: customerDetailsArr, EARN_BURN_HISTORY: customerWalletTransectionArr, COUPON_HISTORY: [], BONUSPOINT_DETAILS: [], message: "no data found"};
                }
            } else {
                return {success: false, customerWalletTransection: [], message: "customer id is required"};
            }
    } catch (err) {
        return {success: false, customerWalletTransection: [], message: "something went wrong"};
    }
}

module.exports = {
    walletTransactionSubmit: walletTransactionSubmit,
    walletPointsValidation: walletPointsValidation,
    walletTransactionHistory: walletTransactionHistory,

};