var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
const mloyal = require("../../helpers/mloyal");
const logger = require("../../helpers/logEvents");
const sendSMS = require('../../helpers/sendSms');
const sendOtpSms = require('../../helpers/sendOtpSms');
const cashbackHelper = require('../../helpers/cashbackCheck');
const referralCashback = require("../../helpers/referralCashback");
var Sequelize = require("sequelize");
const Op = Sequelize.Op
const moment = require('moment');


const pushOrder = async (req, res, next) => {
    var token = req.headers["token"];
    const { orderId, storeId } = req.body;
    console.log(storeId); console.log('orderId' + orderId);
    var orderDetails = models.orders.findOne({
        where: {
            id: orderId,
            storeId: storeId
        },
    }).then(async function (orders) {
        let customerAddress = {
            city: orders.shippingCity,
            country: orders.shippingCountry,
            instructions: '',
            landmark: '',
            latitude: '',
            longitude: '',
            line_1: '',
            line_2: '',
            pincode: orders.shippingPin
        };

        let customer = {
            name: orders.customerName,
            email: orders.customerEmail,
            phone_number: orders.customerMobile,
            address: customerAddress
        };
        // console.log(customer);
        if (orders) {
            let orderItemDetails = await models.orderItems.findAll({
                where: { orderId: orderId, storeId: storeId }
            });

            let totalCharges = 0;
            let totalItemTax = 0;
            let totalItemCharges = 0;
            let totalItemDiscount = 0;
            let productsArr = []
            if (orderItemDetails.length > 0) {
                for (var i = 0; i < orderItemDetails.length; i++) {
                    let brandDetails = '';
                    let productImageDetails = '';
                    let vendorDetails = {};
                    let item = orderItemDetails[i];
                    let addons = await getAddonsList(item.id, 'item');
                    let taxes = [];
                    let itemtaxces = await models.orderTaxes.findAll({
                        where: { taxAppliedOn: 'item', taxAppliedId: item.id }
                    });
                    for (var p = 0; p < itemtaxces.length; p++) {
                        let itemtax = itemtaxces[p];
                        totalItemTax = totalItemTax + itemtax.value;
                        taxes.push({
                            "liability_on": itemtax.liabilityOn,
                            "title": itemtax.title,
                            "value": itemtax.value,
                            "percentage": itemtax.percentage
                        });
                    }
                    let charges = [];

                    let chargesall = await models.orderCharges.findAll({
                        where: { chargesOn: 'item', chargesAppliedId: item.id }
                    });
                    for (var q = 0; q < chargesall.length; q++) {
                        let chargetaxes = [];
                        let onecharge = chargesall[q];
                        totalCharges = totalCharges + onecharge.value;
                        totalItemCharges = totalItemCharges + onecharge.value;
                        let chargesTaxces = await models.orderTaxes.findAll({
                            where: { taxAppliedOn: 'charges', taxAppliedId: onecharge.id }
                        });

                        for (var r = 0; r < chargesTaxces.length; r++) {
                            let onechargetax = chargesTaxces[r];
                            chargetaxes.push({
                                "liability_on": onechargetax.liabilityOn,
                                "title": onechargetax.title,
                                "value": onechargetax.value,
                                "percentage": onechargetax.percentage
                            });
                        }

                        charges.push({
                            "title": onecharge.title,
                            "value": onecharge.value,
                            "taxes": chargetaxes
                        });
                    }

                    productsArr.push({
                        "addons": addons,
                        "variants": variants,
                        "taxes": taxes,
                        "charges": charges,
                        "title": item.name,
                        "total": item.totalPrice,
                        "discount": item.discounAamount,
                        "price_per_unit": item.price,
                        "quantity": item.qty,
                        "ref_id": item.productRefId,
                        "subtotal": item.totalPrice
                    });
                }
            }

            var paymentMethod = 'WowEatsAmazon';
            var paystatus = 'paid';
            if (orders.paymentMethod == 'Cash on delivery') {
                paymentMethod = 'offline';
                paystatus = 'not paid';
            }

            let charges = [];

            let chargesall = await models.orderCharges.findAll({
                where: { chargesOn: 'order', chargesAppliedId: orderId }
            });
            let ordercharges = 0;
            for (var q = 0; q < chargesall.length; q++) {
                let chargetaxes = [];
                let onecharge = chargesall[q];
                ordercharges = ordercharges + onecharge.value;
                totalCharges = totalCharges + onecharge.value;
                let chargesTaxces = await models.orderTaxes.findAll({
                    where: { taxAppliedOn: 'charges', taxAppliedId: onecharge.id }
                });

                for (var r = 0; r < chargesTaxces.length; r++) {
                    let onechargetax = chargesTaxces[r];
                    chargetaxes.push({
                        "liability_on": onechargetax.liabilityOn,
                        "title": onechargetax.title,
                        "value": onechargetax.value,
                        "percentage": onechargetax.percentage
                    });
                }

                charges.push({
                    "title": onecharge.title,
                    "value": onecharge.value,
                    "taxes": chargetaxes
                });
            }

            let fulfillmentMode = 'delivery';
            if (orders.orderType == 'Dinein') {
                fulfillmentMode = 'pickup';
            } else if (orders.orderType == 'Take-Away') {
                fulfillmentMode = 'pickup';
            }

            let meta = {
                charges: charges,
                created: Date.parse(orders.createdAt),
                current_status: "placed",
                discount_code: orders.couponCode,
                fulfillment_mode: fulfillmentMode,
                instructions: orders.instructions,
                is_edit: false,
                item_level_charges: totalItemCharges,
                item_level_discount: orders.discountAmount,
                item_level_taxes: totalItemTax,
                location_ref_id: orders.storeRefId,
                order_level_charges: ordercharges,
                order_level_discount: orders.discountAmount,
                order_no: orders.orderNo,
                restaurant_name: orders.restaurantName,
                sub_total: orders.total,
                total: orders.grandTotal,
                total_charges: totalCharges,
                total_discount: orders.discountAmount,
                total_taxes: orders.tax
            };


            let discounts = [];
            let payment = {
                amount_balance: orders.total,
                amount_paid: orders.total,
                mode: paymentMethod,
                status: paystatus
            };
            let orderdetails = {
                customer: customer,
                items: productsArr,
                meta: meta,
                discounts: discounts,
                payment: payment
            };
            var request = require('request');
            var options = {
                'method': 'POST',
                'url': '{will be shared by urban piper}',
                'headers': {
                    'Authorization': 'apikey username:password',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ orderdetails })
            };
            const urbanPiperLog = await models.urbanPiperLog.create({
                apilist: 'pushOrderData',
                linkedId: orderId,
                requestjson: JSON.stringify(options),
                responcejson: '',
                responceMessage: '',
            })
            console.log('full orders 00000000');
            console.log(orderdetails);
        }
    });

    async function getAddonsList(underId, type = 'item') {
        let orderAddonssAll = await models.orderAddons.findAll({
            where: { addonsUnder: type, underId: underId }
        });
        let addons = [];
        for (var k = 0; k < orderAddonssAll.length; k++) {
            let addon = orderAddonssAll[k];
            addons.push({
                "price_per_unit": addon.pricePerUnit,
                "ref_id": addon.addonRefId,
                "title": addon.title,
            });
        }
        return addons;
    }
    return res.status(200).send({ data: { success: true, message: "Order push Success fully" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
};

const orderStatusUpdate = async (req, res, next) => {
    var token = req.headers['authorization'];
    if (!token) {
        return res.status(401).send({ responseCode: 401, responseMessage: "Token is required" });
    }
    token = token.slice(7);
    jwt.verify(token, SECRET, async (err, decoded) => {
        if (err) {
            return res.status(401).send({ responseCode: 401, responseMessage: "Invalid Token" });
        } else {
            var orderNo = req.body.order_no;
            logger.Logger.orderStatusUpdate('Order status update for: ' + orderNo + JSON.stringify(req.body));
            var newStatus = "";

            if (req.body.new_status == 'placed') {
                newStatus = 'Order Placed';
            } else if (req.body.new_status == 'acknowledged') {
                newStatus = 'Order Being Prepared';
            } else if (req.body.new_status == 'food_ready') {
                newStatus = 'Awaiting Pickup';
            } else {
                newStatus = req.body.new_status;
            }


            var reason = req.body.reason; console.log('orderNo' + orderNo + 'newStatus' + newStatus + 'reason');
            if (orderNo && orderNo != "") {
                await models.orders.findOne({
                    where: {
                        orderNo: orderNo
                    },
                }).then(async function (orders) {
                    if (orders.orderType == 'Dinein' && req.body.new_status == 'food_ready') {
                        newStatus = 'Food Ready'
                    }
                    let isCompleted = false;
                    if (orders.orderType != 'Delivery') {
                        if (req.body.new_status == 'completed' || req.body.new_status == 'dispatched') {
                            if (orders.isCompleted == false) {
                                var customerCheck = await models.customers.findOne({ attributes: ['id', 'mobile', 'useNewLoyality', 'referredBy'], where: { id: orders.customerId } });
                                if (customerCheck) {
                                    await referralCashback.cashbackCheck(customerCheck.id);
                                    let storeCode = 'MOB_001';
                                    if (orders.platform != 'android') {
                                        storeCode = 'WEB_001';
                                    }
                                    isCompleted = true;
                                    let orderAmount = parseFloat(orders.amountPaid).toFixed(2);
                                    if (orderAmount > 0) {
                                        let response = await cashbackHelper.cashbackCheck(orderAmount, customerCheck.mobile);

                                        if (response.success == true && response.mloyalBonusPointForOrder > 0) {
                                            let bonusPoints = parseFloat(response.mloyalBonusPointForOrder).toFixed(2);
                                            if (customerCheck.useNewLoyality == 'Yes') {
                                                let expiryDate = null;
                                                let checkExpiry = await models.walletLifecycleConfig.findOne({ where: { transactionType: 'Order Cashback' } });
                                                if (checkExpiry && checkExpiry.expDays && checkExpiry.expDays > 0) {
                                                    expiryDate = moment().add(checkExpiry.expDays, 'days').format('YYYY-MM-DD');
                                                }
                                                await models.orders.update({
                                                    cashbackAmount: bonusPoints
                                                }, { where: { id: orders.id } });
                                                mloyal.mloyalAddCustomerPointsNew(customerCheck.mobile, bonusPoints, storeCode, 'Order Cashback', orders.id, expiryDate, 'Order Cashback');
                                            }
                                            let message = `Woohoo! Rs.${bonusPoints} added to your wallet! Use it on orders Rs.200+ on Wow Eats App today. For details, call 9836198361. T%26C*`;
                                            sendSMS('91', customerCheck.mobile, '1707172112513547266', message);
                                        }
                                    }
                                }
                            } else {
                                isCompleted = true;
                            }
                        }
                    }
                    await models.orders.update({
                        orderStatus: newStatus,
                        isCompleted: isCompleted,
                        cancelReason: reason,
                    }, { where: { orderNo: orderNo } }).then(async function (order_update) {
                        await models.orderStatusHistory.create({
                            orderStatus: newStatus,
                            orderId: orders.id
                        })

                        res.status(200).send({ responseCode: 200, responseMessage: "Order Status Successfully Updated" });
                    }).catch(function (error) {
                        res.status(400).send({ responseCode: 400, responseMessage: "Order Status not Updated" });
                    });
                }).catch(function (error) {
                    res.status(400).send({ responseCode: 400, responseMessage: "Order Not found" });
                });

            } else {
                res.status(400).send({ responseCode: 400, responseMessage: "Order id is required" });
            }
        }
    })
};

const ubOrderStatusUpdate = async (req, res, next) => {

    var orderId = req.body.order_id;
    var newStatus = req.body.new_status;
    var reason = req.body.reason;
    if (orderId && orderId != "") {
        models.orders.findOne({
            where: {
                id: orderId
            },

        }).then(async function (orders) {
            if (orders) {
                var request = require('request');
                var options = {
                    'method': 'POST',
                    'url': '{will be shared by urban piper}',
                    'headers': {
                        'Authorization': 'apikey username: password',
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        "order_no": orders.orderNo,
                        "new_status": newStatus,
                        "reason": reason
                    })

                };

                await models.urbanPiperLog.create({
                    apilist: 'orderStatusToUb',
                    linkedId: orders.id,
                    requestjson: JSON.stringify(options),
                    responcejson: '',
                    responceMessage: '',
                })
                request(options, function (error, response) {
                    if (error) {
                        return res.status(500).send({ data: { success: false, message: 'Order status updated failed' }, errorNode: { errorCode: 1, errorMsg: "Order status updated failed" } });
                    } else {

                        return res.status(200).send({ data: { success: true, message: 'Order staatus successfully updated.' }, errorNode: { errorCode: 0, errorMsg: "Order staatus successfully updated." } });
                    }
                });
            } else {
                return res.status(400).send({ data: { success: false, message: 'Order id is not found' }, errorNode: { errorCode: 1, errorMsg: "Order number is required" } });
            }

        });
    } else {
        return res.status(400).send({ data: { success: false, message: 'Order number is required' }, errorNode: { errorCode: 1, errorMsg: "Order number is required" } });
    }
};

module.exports = {
    pushOrder,
    orderStatusUpdate,
    ubOrderStatusUpdate
};