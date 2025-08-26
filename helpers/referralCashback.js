var models = require('../models');
const mloyal = require("../helpers/mloyal");
const moment = require('moment');
const sendSMS = require('../helpers/sendSms');
var Sequelize = require("sequelize");
const Op = Sequelize.Op

async function cashbackCheck(customerId) {
    var customerCheck = await models.customers.findOne({ attributes: ['id', 'mobile', 'useNewLoyality', 'referredBy'], where: { id: customerId } });
    if (customerCheck && customerCheck.referredBy != '' && customerCheck.referredBy != null) {
        let customerOrderDetails = await models.orders.count({
            where: {
                customerId: customerId,
                paymentStatus: 'Done',
                orderStatus: {
                    [Op.or]: ['Order Delivered', 'dispatched', 'completed']
                }
            }
        });

        let storeCode = 'MOB_001';
        if (customerOrderDetails == 0) {
            let referalConfigurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum referal count' } });
            let maximumReferalCount = (referalConfigurationCheck && referalConfigurationCheck.value != '' && referalConfigurationCheck.value != null) ? referalConfigurationCheck.value : 5;
            const successReferCount = await models.referrals.count({
                where: { referrerId: customerCheck.referredBy, rewardCredited: true }
            });
            if (successReferCount < Number(maximumReferalCount)) {
                let earnConfigurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Earn amount per refer' } });
                let earnAmountPerRefer = (earnConfigurationCheck && earnConfigurationCheck.value != '' && earnConfigurationCheck.value != null) ? earnConfigurationCheck.value : 50;
                let checkReferalDetails = await models.referrals.findOne({
                    where: { referrerId: customerCheck.referredBy, refereeId: customerId }
                });
                let refererDetails = await models.customers.findOne({ attributes: ['id', 'mobile', 'useNewLoyality'], where: { id: customerCheck.referredBy } });
                if (checkReferalDetails && refererDetails && refererDetails.useNewLoyality == 'Yes') {
                    let expiryDate = null;
                    let checkExpiry = await models.walletLifecycleConfig.findOne({ where: { transactionType: 'Referal Cashback' } });
                    if (checkExpiry && checkExpiry.expDays && checkExpiry.expDays > 0) {
                        expiryDate = moment().add(checkExpiry.expDays, 'days').format('YYYY-MM-DD');
                    }
                    let bonusPoints = Number(earnAmountPerRefer);
                    await mloyal.mloyalAddCustomerPointsNew(refererDetails.mobile, bonusPoints, storeCode, 'Referal Cashback', null, expiryDate, 'Referral cashback');
                    let message = `Woohoo! Rs.${bonusPoints} added to your wallet! Use it on orders Rs.200+ on Wow Eats App today. For details, call 9836198361. T%26C*`;
                    sendSMS('91', refererDetails.mobile, '1707172112513547266', message);

                    await models.referrals.update({
                        rewardCredited: true,
                        rewardAmount: bonusPoints
                    }, { where: { id: checkReferalDetails.id } })
                }
            }
        }
    }
    return true;
};

module.exports = {
    cashbackCheck
};
