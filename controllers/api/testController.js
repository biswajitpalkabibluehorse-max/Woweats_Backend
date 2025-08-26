var models = require('../../models');
var Sequelize = require("sequelize");
const Op = Sequelize.Op
var ubPiperMenuSync = require("../../helpers/ubPiperMenuSync");
const mloyal = require("../../helpers/mloyal");
const sendSMS = require('../../helpers/sendSms');
const master = require("../../helpers/master");
const razorPay = require("../../helpers/razorPay");
const dealCodeMaster = require('../../helpers/dealCodeMaster');
const fs = require('fs');
const path = require('path');
const moment = require('moment');
const sendEmail = require('../../helpers/sendMail');
const referralCashback = require("../../helpers/referralCashback");

const updateMasterData = async (req, res) => {
    try {
        let response = await master.categoryDataSync()
        res.status(200).json({
            message: 'Successfully destroyed inactive store data',
            data: response,
        });
    } catch (error) {
        console.error('Error deleting store data:', error.message);
        res.status(500).json({ error: 'Failed to delete store data' });
    }
};

const updateBestSellingProduct = async (req, res) => {
    try {
        let response = await master.updateBestSellingProduct()
        res.status(200).json({
            message: 'Successfully destroyed inactive store data',
            data: response,
        });
    } catch (error) {
        console.error('Error deleting store data:', error.message);
        res.status(500).json({ error: 'Failed to delete store data' });
    }
};

const refundOrderAmount = async (req, res) => {
    const orderId = req.body.orderId;
    try {
        let orderDetails = await models.orders.findOne({
            where: { id: orderId, paymentStatus: 'Done' }
        });

        var customerCheck = await models.customers.findOne({
            attributes: ['id', 'mobile', 'useNewLoyality'],
            where: { id: orderDetails.customerId }
        });

        if ((orderDetails.paymentMethod === 'RAZORPAY' || orderDetails.paymentMethod === 'Razorpay') && orderDetails.razorpayPaymentId) {
            let statusCheck = await razorPay.paymentStatusCheck(orderDetails.razorpayPaymentId, orderDetails.orderNo);

            if (statusCheck && statusCheck.status == 'captured') {
                await razorPay.refundPayment(orderDetails.razorpayPaymentId, Math.abs(statusCheck.amount), orderDetails.orderNo);

                let templateId = '1707168691575583389';
                let message = `We have initiated a refund of Rs.${orderDetails.grandTotal} for ${orderDetails.orderNo} to your original payment mode, which should reflect in 4-7 business days.`;
                sendSMS('91', customerCheck.mobile, templateId, message);
            }
        }

        if (orderDetails.mloyalApplyPointId) {
            const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({
                where: { id: orderDetails.mloyalApplyPointId, status: 'Executed' }
            });

            if (mloyalApplyPoints) {
                let reversePoint;
                if (customerCheck.useNewLoyality == 'Yes') {
                    reversePoint = await mloyal.mloyalReversPointsNew(
                        customerCheck.mobile,
                        mloyalApplyPoints.points,
                        mloyalApplyPoints.createdAt,
                        mloyalApplyPoints.refBillNo,
                        mloyalApplyPoints.storeCode
                    );
                }

                if (reversePoint && reversePoint.status == true) {
                    await models.mloyalApplyPoints.update(
                        { status: "Removed" },
                        { where: { id: mloyalApplyPoints.id } }
                    );

                    let templateId = '1707168691575583389';
                    let message = `We have initiated a refund of Rs.${mloyalApplyPoints.points} for ${orderDetails.orderNo} to your Wow! Eats Wallet, which should reflect in 5-10 mins. -Wow! Eats`;
                    sendSMS('91', customerCheck.mobile, templateId, message);
                }
            }
        }
        res.status(200).json({
            message: 'Successfully refund your order amount',
            data: [],
        });
    } catch (error) {
        console.error('Error deleting store data:', error.message);
        res.status(500).json({ error: 'Failed to delete store data' });
    }
};

const refundRazorPayAmount = async (req, res) => {
    const razorpayPaymentId = req.body.razorpayPaymentId;
    try {
        if (razorpayPaymentId) {
            let statusCheck = await razorPay.paymentStatusCheck(razorpayPaymentId, 'refundRazorPayAmount');
            if (statusCheck && statusCheck.status == 'captured') {
                await razorPay.refundPayment(razorpayPaymentId, Math.abs(statusCheck.amount), 'refundRazorPayAmount');
            }
        }
        res.status(200).json({
            message: 'Successfully refund your order amount',
            data: [],
        });
    } catch (error) {
        console.error('Error deleting store data:', error.message);
        res.status(500).json({ error: 'Failed to delete store data' });
    }
};

const pendingMenuSync = async (req, res) => {
    const limit = req.body.limit ? req.body.limit : 10;
    const storeStatus = req.body.status ? req.body.status : 'Yes';
    const orderBy = req.body.orderBy ? req.body.orderBy : 'DESC';
    const clientId = req.body.clientId ? req.body.clientId : 1;
    const menuSyncSatus = req.body.menuSyncSatus ? req.body.menuSyncSatus : null;
    let storeDetails = await models.stores.findAll({
        attributes: ['id', 'refId', 'clientId'],
        where: {
            clientId: clientId,
            status: storeStatus,
            menuSyncSatus: menuSyncSatus
        },
        limit: limit,
        order: [['id', orderBy]],
    });

    let data = [];
    if (storeDetails && storeDetails.length > 0) {
        for (let k = 0; k < storeDetails.length; k++) {
            let fileName = `${storeDetails[k].refId}.json`;
            let jsonData = await getJsonData(fileName); // Ensure that data is fetched before continuing
            if (jsonData && jsonData.menu) {
                await ubPiperMenuSync.menuSync(jsonData.bill_components, jsonData.menu, storeDetails[k]);
                data.push({
                    "status": 'Done',
                    "refId": storeDetails[k].refId
                });
            }
        }
    }

    // Send the response only after all JSON data has been fetched
    return res.status(200).send({
        success: true,
        data: data,
        errorNode: {
            errorCode: 0,
            errorMsg: "No Error"
        }
    });
};

async function getJsonData(fileName) {
    const filePath = path.join(__dirname, '../../public/storeWiseMenu/', fileName);
    let jsonData = '';
    try {
        const data = fs.readFileSync(filePath, 'utf8'); // Synchronously read the file
        jsonData = JSON.parse(data); // Parse JSON data
    } catch (err) {
        console.error('Error reading the file:', err);
        jsonData = null; // Return null or handle the error gracefully
    }
    return jsonData;
}

const getVisitCount = async (req, res) => {
    const orderId = req.body.orderId;
    let orderDetails = await models.orders.findOne({ where: { id: orderId } });

    if (orderDetails) {
        var customerCheck = await models.customers.findOne({ attributes: ['id', 'mobile', 'useNewLoyality', 'referredBy'], where: { id: orderDetails.customerId } });
        if (customerCheck) {
            let customerOrderDetails = await models.orders.count({
                where: {
                    customerId: orderDetails.customerId,
                    paymentStatus: 'Done',
                    orderStatus: {
                        [Op.or]: ['Order Delivered', 'dispatched', 'completed']
                    }
                }
            });
            let storeCode = 'MOB_001';
            if (orderDetails.platform != 'android') {
                storeCode = 'WEB_001';
            }
            if (customerOrderDetails == 0) {
                if (customerCheck && customerCheck.referredBy != '' && customerCheck.referredBy != null) {
                    let referalConfigurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum referal count' } });
                    let maximumReferalCount = (referalConfigurationCheck && referalConfigurationCheck.value != '' && referalConfigurationCheck.value != null) ? referalConfigurationCheck.value : 5;
                    const successReferCount = await models.referrals.count({
                        where: { referrerId: customerCheck.referredBy, rewardCredited: true }
                    });
                    if (successReferCount <= Number(maximumReferalCount)) {
                        let earnConfigurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Earn amount per refer' } });
                        let earnAmountPerRefer = (earnConfigurationCheck && earnConfigurationCheck.value != '' && earnConfigurationCheck.value != null) ? earnConfigurationCheck.value : 50;
                        let checkReferalDetails = await models.referrals.findOne({
                            where: { referrerId: customerCheck.referredBy, refereeId: orderDetails.customerId }
                        });
                        let refererDetails = await models.customers.findOne({ attributes: ['id', 'mobile', 'useNewLoyality'], where: { id: customerCheck.referredBy } });
                        if (checkReferalDetails && refererDetails && refererDetails.useNewLoyality == 'Yes') {
                            let expiryDate = null;
                            let checkExpiry = await models.walletLifecycleConfig.findOne({ where: { transactionType: 'Referal Cashback' } });
                            if (checkExpiry && checkExpiry.expDays && checkExpiry.expDays > 0) {
                                expiryDate = moment().add(checkExpiry.expDays, 'days').format('YYYY-MM-DD');
                            }
                            let bonusPoints = Number(earnAmountPerRefer);
                            await mloyal.mloyalAddCustomerPointsNew(refererDetails.mobile, bonusPoints, storeCode, 'Referal Cashback', null, expiryDate, 'Referal Cashback');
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
            return res.status(200).send({
                success: true,
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        } else {
            return res.status(200).send({
                success: false,
                data: [],
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Customer not found"
                }
            });
        }
    }
}

const customerWalletAdd = async (req, res) => {
    try {
        const { mobileNumbers } = req.body;

        if (!Array.isArray(mobileNumbers) || mobileNumbers.length === 0) {
            return res.status(400).json({ message: 'mobileNumbers array is required' });
        }

        const mloyalBonusPointForNewCus = 100;
        const storeCode = 'MOB_001'; // replace with your actual storeCode
        const templateId = '1707172112513547266';
        const countryCode = '91';
        let expiryDate = null;
        let checkExpiry = await models.walletLifecycleConfig.findOne({ where: { transactionType: 'Welcome Bonus' } });
        if (checkExpiry && checkExpiry.expDays && checkExpiry.expDays > 0) {
            expiryDate = moment().add(checkExpiry.expDays, 'days').format('YYYY-MM-DD');
        }

        for (const mobile of mobileNumbers) {
            // Add points
            await mloyal.mloyalAddCustomerPointsNew(mobile, mloyalBonusPointForNewCus, storeCode, 'Welcome Bonus', null, expiryDate, 'Welcome Bonus');

            // Send SMS
            const message = `Woohoo! Rs.${mloyalBonusPointForNewCus} added to your wallet! Use it on orders Rs.200+ on Wow Eats App today. For details, call 9836198361. T%26C*`;
            await sendSMS(countryCode, mobile, templateId, message);
        }

        res.status(200).json({ message: 'Points added and SMS sent to all customers successfully!' });

    } catch (error) {
        console.error('Error adding points and sending SMS:', error);
        res.status(500).json({ message: 'Internal Server Error', error: error.message });
    }
};

const sendReportEmail = async (req, res) => {

    try {
        const yesterdayDate = moment().subtract(1, 'days').startOf('day').format('YYYY-MM-DD');
        const lastWeekDate = moment().subtract(8, 'days').startOf('day').format('YYYY-MM-DD');

        const reportData = await models.dailyBasisOrderReport.findAll({
            attributes: ['totalOrder', 'ditaOrder', 'deliveryOrder', 'cancelledOrder', 'date'],
            where: {
                date: {
                    [Op.in]: [
                        yesterdayDate,
                        lastWeekDate
                    ]
                }
            },
            order: [['date', 'DESC']]
        });

        const yesterdayData = reportData.find(report => moment(report.date).format('YYYY-MM-DD') == yesterdayDate);
        const lastWeekData = reportData.find(report => moment(report.date).format('YYYY-MM-DD') == lastWeekDate);

        if (!yesterdayData || !lastWeekData) {
            return res.status(404).json({
                success: false,
                message: 'Comparison data missing for one or both dates'
            });
        }

        const getPercentageChange = (current, previous) => {
            if (previous === 0) return '0.00%';
            const diff = ((current - previous) / previous) * 100;
            const sign = diff >= 0 ? '+' : '';
            return `${sign}${diff.toFixed(2)}%`;
        };

        const comparison = {
            totalOrderDifference: getPercentageChange(yesterdayData.totalOrder, lastWeekData.totalOrder),
            ditaOrderDifference: getPercentageChange(yesterdayData.ditaOrder, lastWeekData.ditaOrder),
            deliveryOrderDifference: getPercentageChange(yesterdayData.deliveryOrder, lastWeekData.deliveryOrder),
            cancelledOrderDifference: getPercentageChange(yesterdayData.cancelledOrder, lastWeekData.cancelledOrder)
        };
        // Calculate differences
        // const comparison = {
        // totalOrderDifference: yesterdayData.totalOrder - lastWeekData.totalOrder,
        // ditaOrderDifference: yesterdayData.ditaOrder - lastWeekData.ditaOrder,
        // deliveryOrderDifference: yesterdayData.deliveryOrder - lastWeekData.deliveryOrder,
        // cancelledOrderDifference: yesterdayData.cancelledOrder - lastWeekData.cancelledOrder
        // };

        const {
            totalOrderDifference,
            ditaOrderDifference,
            deliveryOrderDifference,
            cancelledOrderDifference
        } = comparison;

        const senderName = "Wow Eats App Reports";
        const senderEmail = "appsupport@wowmomo.com";
        const recipients = "vineet.agarwala@bluehorse.in, abdul.barik@bluehorse.in";
        const subject = `Wow Eats Daily Sales Overview - ${moment(yesterdayData.date).format('MMMM D, YYYY')}`;
        const textBody = "Please find attached orders report.";

        const staticEmailContent = fs.readFileSync('public/emailContents/orderReport.html', 'utf8');
        const emailContentYesterDayDate = staticEmailContent.replace('{{yesterdayDate}}', moment(yesterdayData.date).format('DD-MM-YYYY'));
        const emailContentLastWeekDate = emailContentYesterDayDate.replace('{{lastWeekDate}}', moment(lastWeekData.date).format('DD-MM-YYYY'));
        const emailContentYesterdayTotalOrder = emailContentLastWeekDate.replace('{{yesterdayTotalOrder}}', yesterdayData.totalOrder);
        const emailContentYesterdayDitaOrder = emailContentYesterdayTotalOrder.replace('{{yesterdayDitaOrder}}', yesterdayData.ditaOrder);
        const emailContentYesterdayDeliveryOrder = emailContentYesterdayDitaOrder.replace('{{yesterdayDeliveryOrder}}', yesterdayData.deliveryOrder);
        const emailContentYesterdayCancelOrder = emailContentYesterdayDeliveryOrder.replace('{{yesterdayCancelOrder}}', yesterdayData.cancelledOrder);
        const emailContentlastWeekTotalOrder = emailContentYesterdayCancelOrder.replace('{{lastWeekTotalOrder}}', lastWeekData.totalOrder);
        const emailContentlastWeekDitaOrder = emailContentlastWeekTotalOrder.replace('{{lastWeekDitaOrder}}', lastWeekData.ditaOrder);
        const emailContentlastWeekDeliveryOrder = emailContentlastWeekDitaOrder.replace('{{lastWeekDeliveryOrder}}', lastWeekData.deliveryOrder);
        const emailContentlastWeekCancelOrder = emailContentlastWeekDeliveryOrder.replace('{{lastWeekCancelOrder}}', lastWeekData.cancelledOrder);
        const emailContentTotalOrderDifference = emailContentlastWeekCancelOrder.replace('{{totalOrderDifference}}', totalOrderDifference);
        const emailContentDitaOrderDifference = emailContentTotalOrderDifference.replace('{{ditaOrderDifference}}', ditaOrderDifference);
        const emailContentDeliveryOrderDifference = emailContentDitaOrderDifference.replace('{{deliveryOrderDifference}}', deliveryOrderDifference);
        const emailContentToDayDate = emailContentDeliveryOrderDifference.replace('{{TodayDate}}', moment(yesterdayData.date).format('DD-MM-YYYY'));
        const htmlBody = emailContentToDayDate.replace('{{cancelledOrderDifference}}', cancelledOrderDifference);


        const result = await sendEmail(
            senderName,
            senderEmail,
            recipients,
            null,
            subject,
            textBody,
            htmlBody
        );
        if (result.messageId) {
            return res.status(200).json({
                success: true,
                message: 'Email sent successfully',
                messageId: result.messageId
            });
        } else {
            return res.status(500).json({
                success: false,
                message: 'Email failed to send',
                error: result.error
            });
        }

    } catch (error) {
        console.error('Error sending report email:', {
            error: error.message,
            stack: error.stack
        });
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

const addCustomerReferralCode = async (req, res) => {
    const limit = req.body.limit ? req.body.limit : 10;
    try {
        let customerCheck = await models.customers.findAll({
            attributes: ['id'],
            where: {
                [Op.or]: [
                    { referralCode: '' },
                    { referralCode: { [Op.is]: null } }
                ]
            },
            limit: limit
        });
        if (customerCheck && customerCheck.length > 0) {
            for (let i = 0; i < customerCheck.length; i++) {
                let referralCode = await generateAlphanumericReferralCode();
                if (referralCode) {
                    await models.customers.update(
                        { referralCode: referralCode },
                        { where: { id: customerCheck[i].id } }
                    );
                }
            }
        }
        res.status(200).json({
            message: 'Successfully updated customer referral codes',
            data: '',
        });
    } catch (error) {
        console.error('Error deleting store data:', error.message);
        res.status(500).json({ error: 'Failed to delete store data' });
    }
};

const generateAlphanumericReferralCode = async () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let referralCode = '';
    let exists = true;

    while (exists) {
        referralCode = '';
        for (let i = 0; i < 6; i++) {
            referralCode += chars.charAt(Math.floor(Math.random() * chars.length));
        }

        const existing = await models.customers.findOne({ where: { referralCode: referralCode } });
        if (!existing) exists = false;
    }

    return referralCode;
};

const referalCashback = async (req, res) => {
    const orderId = req.body.orderId ? req.body.orderId : 10;
    try {
        const orderDetails = await models.orders.findOne({
            attributes: ["id", "customerId"],
            where: { id: orderId }
        });
        await referralCashback.cashbackCheck(orderDetails.customerId);
        res.status(200).json({
            message: 'Successfully updated customer referral codes',
            data: '',
        });
    } catch (error) {
        console.error('Error deleting store data:', error.message);
        res.status(500).json({ error: 'Failed to delete store data' });
    }
};

module.exports = {
    updateMasterData,
    updateBestSellingProduct,
    refundOrderAmount,
    pendingMenuSync,
    refundRazorPayAmount,
    getVisitCount,
    customerWalletAdd,
    sendReportEmail,
    addCustomerReferralCode,
    referalCashback
};