var models = require('../../models');
var jwt = require('jsonwebtoken');
const SECRET = process.env.SECRET;
var Sequelize = require("sequelize");
const Op = Sequelize.Op
const moment = require('moment');
const ubPiper = require("../../helpers/ubPiper");
const ccavnue = require("../../helpers/ccavnue");
const amazonPay = require("../../helpers/amazonPay");
const mloyal = require("../../helpers/mloyal");
const logger = require("../../helpers/logEvents");
const sendSMS = require('../../helpers/sendSms');
const deliveryPartner = require("../../helpers/deliveryPartner");
const easyPay = require("../../helpers/easyPay");
const whatsappSMS = require('../../helpers/whatsappSms');
const axios = require('axios');
const { log } = require('winston');
const dealCodeMaster = require("../../helpers/dealCodeMaster");
const razorPay = require("../../helpers/razorPay");
const moengageNotification = require('../../helpers/moengageNotification');
const sendEmail = require("../../helpers/sendMail");
const cashbackHelper = require('../../helpers/cashbackCheck');
const referralCashback = require("../../helpers/referralCashback");
var validation = require("../../helpers/validation");
const distance = require("../../helpers/storeDistance");
const path = require('path');
const fs = require("fs");
const { format } = require('date-fns');


const addOrderNew = async (req, res) => {
    const customerId = req.body.customerId;
    const paymentMode = req.body.paymentMode;
    const platform = req.body.platform ? req.body.platform : null;
    const cookingInstruction = req.body.cookingInstruction ? req.body.cookingInstruction : null;
    const currentDate1 = dd_mm_yyyy();
    const deliveryPartnerName = req.body.deliveryPartnerName ? req.body.deliveryPartnerName : null;
    const isServiceableStore = req.body.isServiceableStore;

    const encryptedAppVersion = req.headers['appversion'];
    const encryptedDeviceId = req.headers['deviceid'];
    const encryptedDeviceName = req.headers['devicename'];
    const encryptedIp = req.headers['ip'];
    const encryptedPlatform = req.headers['platform'];
    const encryptedLatitude = req.headers['latitude'];
    const encryptedLongitude = req.headers['longitude'];

    if (!encryptedAppVersion && !encryptedDeviceId && !encryptedDeviceName && !encryptedIp && !encryptedPlatform && !encryptedLatitude && !encryptedLongitude) {
        return res.status(400).send({
            success: false,
            details: "",
            errorNode: { errorCode: 4, errorMsg: "Some headers are missing" }
        });
    }

    const checkHeaders = await validation.headerData(encryptedAppVersion, encryptedDeviceId, encryptedDeviceName, encryptedIp, encryptedPlatform, encryptedLatitude, encryptedLongitude)
    if (checkHeaders.success) {
        checkHeaders.data.Event = 'Order';
    } else {
        return res.status(200).send({
            success: false,
            details: "",
            errorNode: { errorCode: 1, errorMsg: "Wrong headers" }
        });
    }

    saveHeaderData(customerId, checkHeaders.data);

    let shippingMethod = 'Free Shipping';

    if (!customerId) {
        return res.status(200).send({
            data: {
                success: false,
                message: "Customer is required"
            },
            errorNode: {
                errorCode: 1,
                errorMsg: "Customer is required"
            }
        });
    }
    const customerCheck = await models.customers.findOne({ attributes: ['id', 'fullName', 'mobile', 'email', 'razorpayCustomerId'], where: { id: customerId } });
    if (!customerCheck) {
        return res.status(200).send({
            data: {
                success: false,
                message: "Customer not found"
            },
            errorNode: {
                errorCode: 1,
                errorMsg: "Customer not found"
            }
        });
    }
    let customerName = customerCheck.fullName;
    let customerMobile = customerCheck.mobile;
    let razorpayCustomerIdCheck = customerCheck.razorpayCustomerId ? customerCheck.razorpayCustomerId : null;
    var cartitems = await models.carts.findAll({
        where: { customerId: customerId, status: "Not Executed" },
        include: [
            {
                model: models.products,
            },
            {
                model: models.cartAddonsItem,
                attributes: ["id", "addonsId", "productId"],
                include: {
                    model: models.addons,
                    attributes: ["id", "aGroupsId", "storeId", "productTitle", "productPrice", 'vegOnly', 'productRefId'],
                },
            },
        ]
    })
    if (cartitems.length > 0) {
        const ordertype = cartitems[0].orderType ? cartitems[0].orderType : 'Delivery';

        var billingAddress = '';
        var shippingAddress = '';
        var shippingCity = '';
        var shippingState = '';
        var shippingPin = '';
        var shippingCountry = '';
        var shippingLandmark = '';
        var shippingLat = '';
        var shippingLng = '';
        var shippingCustomerMobile = '';
        if (ordertype == 'Delivery') {
            var customerShippingAddressIdCheck = await models.manageAddresses.findOne({ where: { customerId: customerId, isPrimary: 'Yes' } });
            if (!customerShippingAddressIdCheck) {
                return res.status(200).send({
                    data: {
                        success: false,
                        message: "Please save an address"
                    },
                    errorNode: {
                        errorCode: 1,
                        errorMsg: "Please save an address"
                    }
                });
            }
            const addressPin = await distance.getPinCodeFromLatLng(customerShippingAddressIdCheck.latitude, customerShippingAddressIdCheck.longitude, customerShippingAddressIdCheck.pin);

            billingAddress = customerShippingAddressIdCheck.address1;
            shippingAddress = customerShippingAddressIdCheck.address;
            shippingCity = customerShippingAddressIdCheck.city;
            shippingState = customerShippingAddressIdCheck.state;
            shippingPin = addressPin;
            shippingCountry = customerShippingAddressIdCheck.country;
            shippingLandmark = customerShippingAddressIdCheck.landmark;
            shippingLat = customerShippingAddressIdCheck.latitude;
            shippingLng = customerShippingAddressIdCheck.longitude;
            customerName = customerShippingAddressIdCheck.customerName;
            shippingCustomerMobile = customerShippingAddressIdCheck.customerMobile;
        } else {
            shippingCustomerMobile = customerMobile
        }
        let storeId = cartitems[0].storeId;
        let amountPaid = 0;
        let productTotalPrice = 0;
        let itemPrice = 0;
        let productOriginalPrice = 0;
        let productSpecialPrice = 0;
        let productPrice = 0;
        let cartTotalShippingPrice = 0;
        let cartOriginalPrice = 0;
        let cartTotalSpecialPrice = 0;
        let cartItemSpecialPrice = 0;
        let totalGst = 0;
        let allItemGst = [];
        let allItemCharges = [];
        var onlyproductPice = 0;
        var packagingChargesForPrimeCustomer = 0;
        var totalChargesForPremiumCustomer = 0;
        var getInstentCashback = false;
        var freeShippingChargesAvilable = false;

        let customerPremiumCheck = await models.subscription.findOne({ where: { customerId: customerId } });
        if (customerPremiumCheck && customerPremiumCheck.status == 'Yes' && customerPremiumCheck.fromDate != '' && customerPremiumCheck.fromDate != null && customerPremiumCheck.toDate != '' && customerPremiumCheck.toDate != null) {
            let packagingChargesDiscountForPermiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Packaging charges discount for premium customer" } });
            let noOfFreeDeliveryForPremiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "No of free delivery for premium customer" } });
            let freeDeliveryDurationForPremiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Free delivery duration for premium customer" } });

            let packagingChargesDiscount = (packagingChargesDiscountForPermiumCustomer && packagingChargesDiscountForPermiumCustomer.value != '' && packagingChargesDiscountForPermiumCustomer.value != null) ? packagingChargesDiscountForPermiumCustomer.value : 50;
            let noOfFreeDelivery = (noOfFreeDeliveryForPremiumCustomer && noOfFreeDeliveryForPremiumCustomer.value != '' && noOfFreeDeliveryForPremiumCustomer.value != null) ? noOfFreeDeliveryForPremiumCustomer.value : 5;
            let freeDeliveryDuration = (freeDeliveryDurationForPremiumCustomer && freeDeliveryDurationForPremiumCustomer.value != '' && freeDeliveryDurationForPremiumCustomer.value != null) ? freeDeliveryDurationForPremiumCustomer.value : 90;
            var currentDate = moment(new Date()).format('YYYY-MM-DD');
            let freeDeliveryStartDate = moment(customerPremiumCheck.fromDate).format('YYYY-MM-DD');
            let freeDeliveryEndDate = moment(customerPremiumCheck.toDate).format('YYYY-MM-DD');
            let freeDeliveryDurationPhase = 365 / Number(freeDeliveryDuration);

            if (moment(customerPremiumCheck.fromDate).format('YYYY-MM-DD') <= currentDate && moment(customerPremiumCheck.toDate).format('YYYY-MM-DD') >= currentDate) {
                packagingChargesForPrimeCustomer = Math.abs(packagingChargesDiscount);
                getInstentCashback = true;
            }

            if (freeDeliveryDurationPhase > 0) {
                for (var d = 0; d < freeDeliveryDurationPhase; d++) {
                    let maxDate = moment(freeDeliveryStartDate).add(freeDeliveryDuration, 'days').format('YYYY-MM-DD')
                    maxDate > freeDeliveryEndDate ? maxDate = freeDeliveryEndDate : maxDate = maxDate;
                    if (freeDeliveryStartDate <= currentDate && maxDate >= currentDate) {
                        let customerOrderCount = await models.orders.count({
                            where: {
                                customerId: customerId,
                                paymentStatus: 'Done',
                                orderType: 'Delivery',
                                orderStatus: 'Order Delivered',
                                createdAt: {
                                    [Sequelize.Op.gte]: freeDeliveryStartDate,
                                    [Sequelize.Op.lte]: maxDate
                                }
                            }
                        });
                        if (customerOrderCount < noOfFreeDelivery) {
                            console.log("get free delivery");
                            freeShippingChargesAvilable = true;
                        }
                        break;
                    }
                    freeDeliveryStartDate = moment(maxDate).add(1, 'days').format('YYYY-MM-DD');
                }
            }
        };
        let itemCharges = 0;
        let totalItemCharges = 0;
        for (var j = 0; j < cartitems.length; j++) {
            let addons = [];
            let addonsprice = 0;
            if (cartitems[j].cartAddonsItems) {
                var addonitems = cartitems[j].cartAddonsItems;
                for (cai = 0; cai < addonitems.length; cai++) {
                    if (addonitems[cai]) {
                        var oneAddon = addonitems[cai];
                        var addonproduct = oneAddon.addon; console.log(addonproduct);
                        if (addonproduct) {
                            if (addonproduct.productPrice != null && addonproduct.productPrice != '' && addonproduct.productPrice > 0) {
                                addonsprice = addonsprice + Math.abs(addonproduct.productPrice);
                            }
                            addons.push({
                                storeId: storeId,
                                orderItemId: 0,
                                orderId: 0,
                                customerId: customerId,
                                addonsId: oneAddon.id,
                                productId: oneAddon.productId,
                                addonRefId: addonproduct.productRefId,
                                rootProductId: cartitems[j].productId,
                                title: addonproduct.productTitle,
                                price: addonproduct.productPrice,
                                vegOnly: addonproduct.vegOnly
                            });
                        }
                    }

                }
            }
            if (cartitems[j].productId && cartitems[j].productId != null && cartitems[j].productId != '') {
                var isAvailableSpecialPrice = false;
                var currentDateTime = moment(Date.now()).format("YYYY-MM-DD HH:mm:ss");
                if (cartitems[j].product.specialPrice && cartitems[j].product.specialPrice != null && cartitems[j].product.specialPrice != '' && cartitems[j].product.specialPrice > 0) {
                    if (cartitems[j].product.specialPriceFor != '' && cartitems[j].product.specialPriceFor != null) {
                        let specialPriceForArr = cartitems[j].product.specialPriceFor.split(',').map(item => item.trim());
                        if (specialPriceForArr.includes(ordertype)) {
                            if (cartitems[j].product.specialPriceFrom != null && cartitems[j].product.specialPriceTo != null) {
                                if (moment(cartitems[j].product.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDateTime && moment(cartitems[j].product.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDateTime) {
                                    isAvailableSpecialPrice = true;
                                }
                            } else if (cartitems[j].product.specialPriceFrom != null && cartitems[j].product.specialPriceTo == null) {
                                if (moment(cartitems[j].product.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDateTime) {
                                    isAvailableSpecialPrice = true;
                                }
                            } else if (cartitems[j].product.specialPriceFrom == null && cartitems[j].product.specialPriceTo != null) {
                                if (moment(cartitems[j].product.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDateTime) {
                                    isAvailableSpecialPrice = true;
                                }
                            } else if (cartitems[j].product.specialPriceFrom == null && cartitems[j].product.specialPriceTo == null) {
                                isAvailableSpecialPrice = true;
                            }
                        }
                    }
                }
                if (isAvailableSpecialPrice == true) {
                    itemPrice = cartitems[j].product.specialPrice;
                } else {
                    itemPrice = cartitems[j].product.price ? cartitems[j].product.price : 0;
                }
                productPrice = itemPrice;
                cartItemSpecialPrice = itemPrice;
            }

            if (cartitems[j].itemQuantity >= 1) {
                addonsprice = (Math.abs(cartitems[j].itemQuantity) * Math.abs(addonsprice));
                productTotalPrice = (Math.abs(cartitems[j].itemQuantity) * Math.abs(itemPrice)) + addonsprice;
                productOriginalPrice = (Math.abs(cartitems[j].itemQuantity) * Math.abs(productPrice)) + addonsprice;
                productSpecialPrice = (Math.abs(cartitems[j].itemQuantity) * Math.abs(cartItemSpecialPrice));
            }

            var cartId = cartitems[j].id;
            let itemGst = [];
            let totalItemGst = 0;
            if (cartitems[j].product.taxIds != '' && cartitems[j].product.taxIds != null) {
                itemGst = await getTaxAmount(productTotalPrice, storeId, cartitems[j].product.taxIds);
                allItemGst[cartId] = itemGst;
                totalGst = totalGst + Math.abs(itemGst.itemTotalTax);
                totalItemGst = Math.abs(itemGst.itemTotalTax);
            }

            onlyproductPice += productTotalPrice;
            productTotalPrice = productTotalPrice + totalItemGst;
            productTotalPrice = parseFloat(productTotalPrice.toFixed(2));
            amountPaid += productTotalPrice;
            cartOriginalPrice += productOriginalPrice;
            cartTotalSpecialPrice += productSpecialPrice;
        }
        let customerTotalCartPrice = amountPaid;
        let couponCodeType = null;
        let couponCodeValue = null;
        let couponAmount = 0;

        var couponCode = '';
        if (ordertype == 'Delivery') {
            shippingMethod = 'Shipping Charge';
            if (Number(cartOriginalPrice) < 500) {
                let deliveryCharge = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery charges" } });
                let deliveryChargeAmount = (deliveryCharge && deliveryCharge.value != '') ? deliveryCharge.value : 39;
                cartTotalShippingPrice = Number(deliveryChargeAmount);
            }
        }
        let deliveryCharges = freeShippingChargesAvilable == true ? 0 : cartTotalShippingPrice;
        let deliveryChargesDiscount = freeShippingChargesAvilable == true ? cartTotalShippingPrice : 0;
        let cartTotalItemDiscount = 0;
        let cartOriginalDiscountedPrice = 0;
        let itemDiscountValue = await models.configuration.findOne({ where: { configurationType: 'Item Discount in percentage' } });
        var itemDiscounAamount = (itemDiscountValue && itemDiscountValue.value) ? Math.abs(itemDiscountValue.value) : 0;
        cartTotalItemDiscount = (cartOriginalPrice * itemDiscounAamount) / 100;
        cartOriginalDiscountedPrice = cartOriginalPrice - cartTotalItemDiscount;
        customerTotalCartPrice = customerTotalCartPrice - cartTotalItemDiscount;
        amountPaid = amountPaid - cartTotalItemDiscount;
        if (getInstentCashback == true) {
            var instantDiscountValue = 0;
            var chasbackCheck = await models.instantCashback.findAll({ attributes: ["id", "cashbackValue", "minPurchaseLimit", "maxPurchaseLimit"], where: { status: 'Yes' } });
            if (chasbackCheck && chasbackCheck.length > 0) {
                for (var q = 0; q < chasbackCheck.length; q++) {
                    if ((chasbackCheck[q].minPurchaseLimit != '' || chasbackCheck[q].minPurchaseLimit != null) && (chasbackCheck[q].maxPurchaseLimit != '' || chasbackCheck[q].maxPurchaseLimit != null)) {
                        if (cartOriginalDiscountedPrice >= Math.abs(chasbackCheck[q].minPurchaseLimit) && cartOriginalDiscountedPrice <= Math.abs(chasbackCheck[q].maxPurchaseLimit)) {
                            instantDiscountValue = (cartOriginalDiscountedPrice * Number(chasbackCheck[q].cashbackValue)) / 100;
                            cartTotalItemDiscount += instantDiscountValue
                            amountPaid = amountPaid - instantDiscountValue;
                            customerTotalCartPrice = customerTotalCartPrice - instantDiscountValue;
                            cartOriginalDiscountedPrice = cartOriginalDiscountedPrice - instantDiscountValue;
                        }
                    } else if (chasbackCheck[q].minPurchaseLimit != '' && chasbackCheck[q].minPurchaseLimit != null && (chasbackCheck[q].maxPurchaseLimit == '' || chasbackCheck[q].maxPurchaseLimit == null)) {
                        if (Math.abs(chasbackCheck[q].minPurchaseLimit) <= cartOriginalDiscountedPrice) {
                            instantDiscountValue = (cartOriginalDiscountedPrice * Number(chasbackCheck[q].cashbackValue)) / 100;
                            cartTotalItemDiscount += instantDiscountValue
                            amountPaid = amountPaid - instantDiscountValue;
                            customerTotalCartPrice = customerTotalCartPrice - instantDiscountValue;
                            cartOriginalDiscountedPrice = cartOriginalDiscountedPrice - instantDiscountValue;
                        }
                    }
                }
            }
        }
        const mloyalApply = await models.mloyalApply.findOne({ where: { storeId: storeId, customerId: customerId, status: "Not Executed" } });
        const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, storeId: storeId, status: "Not Executed" } });
        var storeDetails = await models.stores.findOne({
            where: { id: storeId }
        });
        // let packageCharge = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Packaging charges amount in percentage" } });
        // let packingChargeAmount = (packageCharge && packageCharge.value != '' && packageCharge.value != '') ? packageCharge.value : 10;
        // packagingAmount = Number(packingChargeAmount);
        // if (ordertype == 'Delivery') {
        //     itemCharges = (Math.abs(cartOriginalDiscountedPrice) * Math.abs(packagingAmount)) / 100;
        //     totalCharges = totalCharges + Math.abs(itemCharges);
        //     totalItemCharges = totalItemCharges + Math.abs(itemCharges);
        // } else if (ordertype == 'Dinein') {
        //     totalCharges = 0;
        //     totalItemCharges = 0;
        // } else if (ordertype == 'Take-Away') {
        //     totalCharges = 10;
        //     totalItemCharges = 10;
        // }
        let totalCharges = await checkPackageCharge(ordertype, storeDetails.storeCode, storeDetails.clientId, Math.abs(cartOriginalDiscountedPrice));
        totalItemCharges = totalCharges;
        itemCharges = totalCharges;
        let discountChargesAmount = 0;
        if (packagingChargesForPrimeCustomer != 0) {
            discountChargesAmount = totalItemCharges * (Math.abs(packagingChargesForPrimeCustomer) / 100);
            totalItemCharges = totalItemCharges - discountChargesAmount;
            totalChargesForPremiumCustomer = totalChargesForPremiumCustomer + Math.abs(totalItemCharges);
        }
        let cartPointsDiscount = 0;
        if (mloyalApplyPoints && mloyalApplyPoints.points > 0) {
            if (mloyalApply) {
                const transInfo = await mloyal.loyalityClosingBalance(customerMobile);
                if (transInfo && transInfo.status == true) {
                    const redeemAbleBalance = Number(transInfo.LoyalityRechargeValue);
                    if (redeemAbleBalance > 0) {
                        if (mloyalApplyPoints.points > redeemAbleBalance) {
                            cartPointsDiscount = Math.abs(redeemAbleBalance);
                            amountPaid = amountPaid - cartPointsDiscount;
                            customerTotalCartPrice = customerTotalCartPrice - cartPointsDiscount;

                            await models.mloyalApplyPoints.update({
                                points: redeemAbleBalance,
                                status: 'In Progress',
                            }, { where: { id: mloyalApplyPoints.id } });
                        } else {
                            cartPointsDiscount = Math.abs(mloyalApplyPoints.points);
                            amountPaid = amountPaid - cartPointsDiscount;
                            customerTotalCartPrice = customerTotalCartPrice - cartPointsDiscount;

                            await models.mloyalApplyPoints.update({
                                status: 'In Progress',
                            }, { where: { id: mloyalApplyPoints.id } });
                        }
                    } else {
                        await models.mloyalApplyPoints.update({
                            status: 'Removed',
                        }, { where: { id: mloyalApplyPoints.id } });
                    }
                }
            } else {
                const pointvalidation = await mloyal.mloyalPointsValidationNew(customerMobile, mloyalApplyPoints.points, mloyalApplyPoints.storeCode);
                if (pointvalidation.status == true) {
                    cartPointsDiscount = Math.abs(mloyalApplyPoints.points);
                    amountPaid = amountPaid - cartPointsDiscount;
                    customerTotalCartPrice = customerTotalCartPrice - cartPointsDiscount;

                    await models.mloyalApplyPoints.update({
                        status: 'In Progress',
                    }, { where: { id: mloyalApplyPoints.id } });
                }
            }
        }
        customerTotalCartPrice = customerTotalCartPrice + (totalChargesForPremiumCustomer > 0 ? totalChargesForPremiumCustomer : totalItemCharges);
        amountPaid = amountPaid + (totalChargesForPremiumCustomer > 0 ? totalChargesForPremiumCustomer : totalItemCharges);
        customerTotalCartPrice = customerTotalCartPrice + deliveryCharges;
        amountPaid = amountPaid + deliveryCharges;

        let cartDiscount = 0;
        if (mloyalApply) {
            var discountData = await dealCodeMaster.dealCodeChecking(mloyalApply.dealCode, customerId, cartOriginalDiscountedPrice, true);
            if (discountData && discountData.length > 0 && discountData[0].success == true && discountData[0].valid == true) {
                cartDiscount = Math.abs(discountData[0].totalOffer);
                customerTotalCartPrice = customerTotalCartPrice - cartDiscount;
                cartOriginalDiscountedPrice = cartOriginalDiscountedPrice - cartDiscount;
                amountPaid = amountPaid - cartDiscount;
                couponCodeValue = mloyalApply.coupon;
                couponCode = mloyalApply.coupon;
                couponCodeType = mloyalApply.applytype;
                couponAmount += cartDiscount
            }
        } else {
            let dealCode = 'No Dealcode'
            var discountData = await dealCodeMaster.dealCodeChecking(dealCode, customerId, cartOriginalDiscountedPrice, true);
            if (discountData && discountData.length > 0 && discountData[0].success == true && discountData[0].valid == true) {
                cartDiscount = Math.abs(discountData[0].totalOffer);
                customerTotalCartPrice = customerTotalCartPrice - cartDiscount;
                cartOriginalDiscountedPrice = cartOriginalDiscountedPrice - cartDiscount;
                amountPaid = amountPaid - cartDiscount;
                couponCodeValue = 'No Dealcode';
                couponCode = 'No Dealcode';
                couponAmount += cartDiscount
            }
        }

        const pickupOtp = generateRandom4DigitNumber();
        const returnOtp = generateRandom4DigitNumber();
        const deliveryOtp = generateRandom4DigitNumber();
        let totalDiscountAmount = (deliveryChargesDiscount + cartTotalItemDiscount + couponAmount + discountChargesAmount);
        const orderAmountPaid = customerTotalCartPrice <= 0 ? "0.00" : customerTotalCartPrice;
        const orderGrandTotalAmount = amountPaid <= 0 ? "0.00" : amountPaid;
        await models.orders.create({
            orderStatus: 'Payment Pending',
            storeId: storeId,
            shippingMethod: shippingMethod,
            customerId: customerId,
            paymentMethod: paymentMode ? paymentMode : null,
            paymentStatus: 'Pending',
            grandTotal: orderGrandTotalAmount,
            amountPaid: orderAmountPaid,
            shippingAmount: deliveryCharges,
            total: cartOriginalDiscountedPrice,
            instructions: cookingInstruction,
            baseGrandTotal: cartTotalSpecialPrice,
            itemTotalDiscount: Math.abs(cartTotalItemDiscount),
            orderTotalDiscount: totalDiscountAmount,
            discountAmount: couponAmount,
            orderType: ordertype,
            customerName: customerName,
            customerMobile: shippingCustomerMobile,
            customerEmail: customerCheck.email,
            shippingAddress: shippingAddress,
            billingAddress: billingAddress != "" ? billingAddress : shippingAddress,
            shippingCity: shippingCity,
            shippingState: shippingState,
            shippingPin: shippingPin,
            shippingCountry: shippingCountry,
            shippinglandmark: shippingLandmark,
            shippingLat: shippingLat,
            shippingLng: shippingLng,
            couponCode: couponCode,
            couponCodeType: couponCodeType,
            couponCodeValue: couponCodeValue,
            couponAmount: couponAmount,
            deliveryPartnerName: deliveryPartnerName,
            isServiceableStore: isServiceableStore,
            walletAmount: cartPointsDiscount,
            mloyalApplyPointId: (mloyalApplyPoints && mloyalApplyPoints.points > 0) ? mloyalApplyPoints.id : null,
            tax: totalGst,
            charge: totalChargesForPremiumCustomer != 0 ? totalChargesForPremiumCustomer : totalCharges,
            platform: platform,
            pickup_otp: pickupOtp,
            return_otp: returnOtp,
            createdAt: new Date()
        }).then(async function (order) {
            var newOrderId = currentDate1 + order.id;
            await models.orders.update({
                orderNo: newOrderId
            }, { where: { storeId: storeId, id: order.id } }).then(async function (ord) {
                if (ordertype == 'Delivery') {
                    await models.orderCharges.create({
                        chargesOn: 'order',
                        chargesAppliedId: order.id,
                        chargesTax: 'No',
                        liabilityOn: 'aggregator',
                        title: 'Delivery charge',
                        chargeId: 0,
                        value: cartTotalShippingPrice,
                        type: 'fixed',
                        storeId: storeId
                    });
                }

                for (var i = 0; i < cartitems.length; i++) {
                    let addonsprice = 0;
                    if (cartitems[i].cartAddonsItems) {
                        var addonitems = cartitems[i].cartAddonsItems;
                        for (cai = 0; cai < addonitems.length; cai++) {
                            var oneAddon = addonitems[cai];
                            var addonproduct = oneAddon.addon;
                            if (addonproduct) {
                                if (addonproduct.productPrice != null && addonproduct.productPrice != '' && addonproduct.productPrice > 0) {
                                    addonsprice = addonsprice + Math.abs(addonproduct.productPrice);

                                }
                            }
                        }
                    }
                    let productPrice = 0;
                    let cartItemTitle = null;
                    let cartItemWeight = null;
                    let cartItemProductId = null;
                    let cartItemProductRefId = null;
                    let vegOnly = null;
                    let itemPrice = 0;
                    let cartItemSpecialPrice = 0;
                    let totalItemTax = 0;
                    let itemTaxDetails;
                    let totalItemCharge = 0;
                    let itemChargeDetails;

                    if (cartitems[i].productId && cartitems[i].productId != null && cartitems[i].productId != '') {
                        var isAvailableSpecialPrice = false;
                        var currentDateTime = moment(Date.now()).format("YYYY-MM-DD HH:mm:ss");
                        if (cartitems[i].product.specialPrice && cartitems[i].product.specialPrice != null && cartitems[i].product.specialPrice != '' && cartitems[i].product.specialPrice > 0) {
                            if (cartitems[i].product.specialPriceFor != '' && cartitems[i].product.specialPriceFor != null) {
                                let specialPriceForArr = cartitems[i].product.specialPriceFor.split(',').map(item => item.trim());
                                if (specialPriceForArr.includes(ordertype)) {
                                    if (cartitems[i].product.specialPriceFrom != null && cartitems[i].product.specialPriceTo != null) {
                                        if (moment(cartitems[i].product.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDateTime && moment(cartitems[i].product.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDateTime) {
                                            isAvailableSpecialPrice = true;
                                        }
                                    } else if (cartitems[i].product.specialPriceFrom != null && cartitems[i].product.specialPriceTo == null) {
                                        if (moment(cartitems[i].product.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDateTime) {
                                            isAvailableSpecialPrice = true;
                                        }
                                    } else if (cartitems[i].product.specialPriceFrom == null && cartitems[i].product.specialPriceTo != null) {
                                        if (moment(cartitems[i].product.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDateTime) {
                                            isAvailableSpecialPrice = true;
                                        }
                                    } else if (cartitems[i].product.specialPriceFrom == null && cartitems[i].product.specialPriceTo == null) {
                                        isAvailableSpecialPrice = true;
                                    }
                                }
                            }
                        }
                        if (isAvailableSpecialPrice == true) {
                            itemPrice = cartitems[i].product.specialPrice;
                        } else {
                            itemPrice = cartitems[i].product.price ? cartitems[i].product.price : 0;
                        }
                        productPrice = itemPrice;
                        cartItemSpecialPrice = itemPrice;

                        cartItemTitle = cartitems[i].product.title ? cartitems[i].product.title : null;
                        cartItemWeight = cartitems[i].product.weight ? cartitems[i].product.weight : null;
                        cartItemShortDescription = cartitems[i].product.shortDescription ? cartitems[i].product.shortDescription : null;
                        cartItemProductId = cartitems[i].productId ? cartitems[i].productId : null;
                        cartItemProductRefId = cartitems[i].product.refId ? cartitems[i].product.refId : null;
                        vegOnly = cartitems[i].product.vegOnly ? cartitems[i].product.vegOnly : null;
                    }
                    if (!cartItemSpecialPrice) {
                        cartItemSpecialPrice = productPrice;
                    }
                    let itemtotal = (Number(cartitems[i].itemQuantity) * Number(cartItemSpecialPrice));
                    addonsprice = (Number(cartitems[i].itemQuantity) * Number(addonsprice));

                    var cartid = cartitems[i].id;
                    if (typeof allItemGst[cartid] !== 'undefined' && typeof allItemGst[cartid].itemTotalTax !== 'undefined') {
                        totalItemTax = allItemGst[cartid].itemTotalTax;
                        itemTaxDetails = allItemGst[cartid].itemtax;
                    }

                    if (typeof allItemCharges[cartid] !== 'undefined' && typeof allItemCharges[cartid].itemTotalChaarges !== 'undefined') {
                        totalItemCharge = allItemCharges[cartid].itemTotalChaarges;
                        itemChargeDetails = allItemCharges[cartid].itemCharges;
                    }
                    await models.orderItems.create({
                        orderId: order.id,
                        storeId: storeId,
                        productId: cartItemProductId,
                        productRefId: cartItemProductRefId,
                        configProductId: cartitems[i].configProductId ? cartitems[i].configProductId : null,
                        name: cartItemTitle,
                        qty: cartitems[i].itemQuantity,
                        price: Math.abs(cartItemSpecialPrice),
                        vegOnly: vegOnly,
                        weight: cartItemWeight,
                        originalPrice: Math.abs(productPrice),
                        totalPrice: itemtotal + addonsprice,
                        gstAmount: Math.abs(totalItemTax),
                        charge: Math.abs(totalItemCharge),
                        addonsAmount: Math.abs(addonsprice),
                    }).then(async function (itemone) {
                        if (itemTaxDetails && itemTaxDetails.length > 0) {
                            for (var tx = 0; tx < itemTaxDetails.length; tx++) {
                                var singletax = itemTaxDetails[tx];
                                await models.orderTaxes.create({
                                    taxAppliedOn: 'item',
                                    taxAppliedId: itemone.id,
                                    liabilityOn: 'aggregator',
                                    title: singletax.title,
                                    taxId: singletax.id,
                                    value: singletax.taxAmount,
                                    percentage: singletax.value,
                                    storeId: storeId
                                })
                            }
                        }

                        if (itemChargeDetails && itemChargeDetails.length > 0) {
                            for (var ch = 0; ch < itemChargeDetails.length; ch++) {
                                var singlecharge = itemChargeDetails[ch];
                                await models.orderCharges.create({
                                    chargesOn: 'item',
                                    chargesAppliedId: itemone.id,
                                    chargesTax: 'No',
                                    liabilityOn: 'aggregator',
                                    title: singlecharge.title,
                                    chargeId: singlecharge.id,
                                    value: singlecharge.chargeAmount,
                                    type: singlecharge.type,
                                    storeId: storeId
                                })
                            }
                        }

                        if (cartitems[i].cartAddonsItems) {
                            var addonitems = cartitems[i].cartAddonsItems;
                            for (cai = 0; cai < addonitems.length; cai++) {
                                if (addonitems[cai]) {
                                    var oneAddon = addonitems[cai];
                                    var addonproduct = oneAddon.addon;
                                    if (addonproduct) {
                                        if (addonproduct.productPrice != null && addonproduct.productPrice != '' && addonproduct.productPrice > 0) {
                                            addonsprice = addonsprice + Math.abs(addonproduct.productPrice);
                                        }
                                        await models.orderAddons.create({
                                            storeId: storeId,
                                            orderItemId: itemone.id,
                                            orderId: order.id,
                                            customerId: customerId,
                                            addonsId: oneAddon.addonsId,
                                            productId: oneAddon.productId,
                                            addonRefId: addonproduct.productRefId,
                                            rootProductId: cartitems[i].productId,
                                            title: addonproduct.productTitle,
                                            price: addonproduct.productPrice,
                                            vegOnly: addonproduct.vegOnly
                                        });
                                    }
                                }

                            }
                        }

                    });

                    let orderStatusDetails = await models.orderStatus.findOne({ attributes: ["id", "status", "comments"], where: { storeId: storeId, status: 'Received' } });
                    let orderStatusMsg = orderStatusDetails ? orderStatusDetails.comments : null;

                    await models.orderStatusHistory.create({
                        orderId: order.id,
                        storeId: storeId,
                        productId: cartItemProductId,
                        orderStatus: 'Payment Pending',
                        message: orderStatusMsg,
                        userName: customerName,
                        createdBy: customerId,
                    })
                }

                if (paymentMode == 'RAZORPAY' || paymentMode == 'Razorpay') {
                    var forPaymentDetails = {
                        orderId: order.id,
                        orderNo: order.orderNo,
                        paymentStatus: order.paymentStatus,
                    };
                } else if (paymentMode == 'HDFC') {
                    var forPaymentDetails = await ccavnue.ccavnueSendDetails(order.id, platform);
                } else if (paymentMode == 'AMAZONPAYWALLET') {
                    var forPaymentDetails = await amazonPay.amazonPayWalletPayment(order.id);
                } else if (paymentMode == 'AMAZONPAYQR') {
                    var forPaymentDetails = await amazonPay.amazonPayQrPayment(order.id);
                } else if (paymentMode == 'AMAZONPAYAPP') {
                    var forPaymentDetails = {
                        orderId: order.id,
                        orderNo: order.orderNo,
                        paymentStatus: order.paymentStatus,
                    };
                } else if (paymentMode == 'WOWWALLET') {
                    var forPaymentDetails = {
                        orderId: order.id,
                        orderNo: order.orderNo,
                        paymentStatus: order.paymentStatus,
                    };
                } else if (paymentMode == 'UPI') {
                    var forPaymentDetails = {
                        orderId: order.id,
                        orderNo: order.orderNo,
                        paymentStatus: order.paymentStatus,
                    };
                } else if (paymentMode == 'EASYPAY') {
                    var forPaymentDetails = await easyPay.easyPayPayment(order.id);
                } else {
                    var forPaymentDetails = await easyPay.easyPayPayment(order.id);
                }
                const orderTotalAmount = order.grandTotal < 1 ? "0.00" : order.grandTotal.toFixed(2);
                if (razorpayCustomerIdCheck == null) {
                    let razorpayCustomerAdd = await createRazorpayCustomerNew(customerName, customerMobile);

                    const razorpayCustomerId = razorpayCustomerAdd.success ? razorpayCustomerAdd.data.id : null;
                    razorpayCustomerIdCheck = razorpayCustomerId;
                    if (razorpayCustomerId && razorpayCustomerId != null) {
                        await models.customers.update({
                            razorpayCustomerId: razorpayCustomerId
                        }, { where: { id: customerId } })
                    }
                }

                return res.status(200).send({
                    data: {
                        success: true,
                        forPaymentDetails: forPaymentDetails,
                        orderId: newOrderId,
                        storeId: storeId,
                        orderOnlyId: order.id,
                        amount: orderTotalAmount,
                        coupon: order.couponCode,
                        discount_amount: order.couponAmount,
                        message: 'Order placed successfully',
                        razorpayCustomerId: razorpayCustomerIdCheck,
                    },
                    errorNode: {
                        errorCode: 0,
                        errorMsg: "No Error"
                    }
                });
            }).catch(function (error) {
                return res.status(200).send({
                    data: {
                        success: false,
                        message: "something went wrong4"
                    },
                    errorNode: {
                        errorCode: 1,
                        errorMsg: error
                    }
                });
            });
        }).catch(function (error) {
            return res.status(200).send({
                data: {
                    success: false,
                    message: "something went wrong3"
                },
                errorNode: {
                    errorCode: 1,
                    errorMsg: error
                }
            });
        });
    } else {
        return res.status(200).send({
            data: {
                success: false,
                message: "Your Cart is Empty"
            },
            errorNode: {
                errorCode: 1,
                errorMsg: "Please add item in cart"
            }
        });
    }
};

const addOrder = async (req, res) => {
    const customerId = req.body.customerId;
    const paymentMode = req.body.paymentMode;
    const platform = req.body.platform ? req.body.platform : null;
    const cookingInstruction = req.body.cookingInstruction ? req.body.cookingInstruction : null;
    const currentDate1 = dd_mm_yyyy();
    const deliveryPartnerName = req.body.deliveryPartnerName ? req.body.deliveryPartnerName : null;
    const isServiceableStore = req.body.isServiceableStore;
    let shippingMethod = 'Free Shipping';

    const encryptedAppVersion = req.headers['appversion'];
    const encryptedDeviceId = req.headers['deviceid'];
    const encryptedDeviceName = req.headers['devicename'];
    const encryptedIp = req.headers['ip'];
    const encryptedPlatform = req.headers['platform'];
    const encryptedLatitude = req.headers['latitude'];
    const encryptedLongitude = req.headers['longitude'];

    if (!encryptedAppVersion && !encryptedDeviceId && !encryptedDeviceName && !encryptedIp && !encryptedPlatform && !encryptedLatitude && !encryptedLongitude) {
        return res.status(400).send({
            success: false,
            details: "",
            errorNode: { errorCode: 4, errorMsg: "Some headers are missing" }
        });
    }

    const checkHeaders = await validation.headerData(encryptedAppVersion, encryptedDeviceId, encryptedDeviceName, encryptedIp, encryptedPlatform, encryptedLatitude, encryptedLongitude)
    if (checkHeaders.success) {
        checkHeaders.data.Event = 'Order';
    } else {
        return res.status(200).send({
            success: false,
            details: "",
            errorNode: { errorCode: 1, errorMsg: "Wrong headers" }
        });
    }

    saveHeaderData(customerId, checkHeaders.data);


    if (!customerId) {
        return res.status(200).send({
            data: {
                success: false,
                message: "Customer is required"
            },
            errorNode: {
                errorCode: 1,
                errorMsg: "Customer is required"
            }
        });
    }
    const customerCheck = await models.customers.findOne({ attributes: ['id', 'fullName', 'mobile', 'email', 'razorpayCustomerId'], where: { id: customerId } });
    if (!customerCheck) {
        return res.status(200).send({
            data: {
                success: false,
                message: "Customer not found"
            },
            errorNode: {
                errorCode: 1,
                errorMsg: "Customer not found"
            }
        });
    }
    let customerName = customerCheck.fullName;
    let customerMobile = customerCheck.mobile;
    let razorpayCustomerIdCheck = customerCheck.razorpayCustomerId ? customerCheck.razorpayCustomerId : null;
    var cartitems = await models.carts.findAll({
        where: { customerId: customerId, status: "Not Executed" },
        include: [
            {
                model: models.products,
            },
            {
                model: models.cartAddonsItem,
                attributes: ["id", "addonsId", "productId"],
                include: {
                    model: models.addons,
                    attributes: ["id", "aGroupsId", "storeId", "productTitle", "productPrice", 'vegOnly', 'productRefId'],
                },
            },
        ]
    })
    if (cartitems.length > 0) {
        const ordertype = cartitems[0].orderType ? cartitems[0].orderType : 'Delivery';

        var billingAddress = '';
        var shippingAddress = '';
        var shippingCity = '';
        var shippingState = '';
        var shippingPin = '';
        var shippingCountry = '';
        var shippingLandmark = '';
        var shippingLat = '';
        var shippingLng = '';
        var shippingCustomerMobile = '';
        if (ordertype == 'Delivery') {
            var customerShippingAddressIdCheck = await models.manageAddresses.findOne({ where: { customerId: customerId, isPrimary: 'Yes' } });
            if (!customerShippingAddressIdCheck) {
                return res.status(200).send({
                    data: {
                        success: false,
                        message: "Please save an address"
                    },
                    errorNode: {
                        errorCode: 1,
                        errorMsg: "Please save an address"
                    }
                });
            }
            const addressPin = await distance.getPinCodeFromLatLng(customerShippingAddressIdCheck.latitude, customerShippingAddressIdCheck.longitude, customerShippingAddressIdCheck.pin);

            billingAddress = customerShippingAddressIdCheck.address1;
            shippingAddress = customerShippingAddressIdCheck.address;
            shippingCity = customerShippingAddressIdCheck.city;
            shippingState = customerShippingAddressIdCheck.state;
            shippingPin = addressPin;
            shippingCountry = customerShippingAddressIdCheck.country;
            shippingLandmark = customerShippingAddressIdCheck.landmark;
            shippingLat = customerShippingAddressIdCheck.latitude;
            shippingLng = customerShippingAddressIdCheck.longitude;
            customerName = customerShippingAddressIdCheck.customerName;
            shippingCustomerMobile = customerShippingAddressIdCheck.customerMobile;
        } else {
            shippingCustomerMobile = customerMobile
        }
        let storeId = cartitems[0].storeId;
        let amountPaid = 0;
        let productTotalPrice = 0;
        let itemPrice = 0;
        let productOriginalPrice = 0;
        let productSpecialPrice = 0;
        let productPrice = 0;
        let cartTotalShippingPrice = 0;
        let cartOriginalPrice = 0;
        let cartTotalSpecialPrice = 0;
        let cartItemSpecialPrice = 0;
        let totalGst = 0;
        let allItemGst = [];
        let allItemCharges = [];
        var onlyproductPice = 0;
        var packagingChargesForPrimeCustomer = 0;
        var totalChargesForPremiumCustomer = 0;
        var getInstentCashback = false;
        var freeShippingChargesAvilable = false;

        let customerCartDetailsArr = [];

        let customerPremiumCheck = await models.subscription.findOne({ where: { customerId: customerId } });
        if (customerPremiumCheck && customerPremiumCheck.status == 'Yes' && customerPremiumCheck.fromDate != '' && customerPremiumCheck.fromDate != null && customerPremiumCheck.toDate != '' && customerPremiumCheck.toDate != null) {
            if (moment(customerPremiumCheck.fromDate).format('YYYY-MM-DD') <= currentDate && moment(customerPremiumCheck.toDate).format('YYYY-MM-DD') >= currentDate) {

                let packagingChargesDiscountForPermiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Packaging charges discount for premium customer" } });
                let noOfFreeDeliveryForPremiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "No of free delivery for premium customer" } });
                let freeDeliveryDurationForPremiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Free delivery duration for premium customer" } });

                let packagingChargesDiscount = (packagingChargesDiscountForPermiumCustomer && packagingChargesDiscountForPermiumCustomer.value != '' && packagingChargesDiscountForPermiumCustomer.value != null) ? packagingChargesDiscountForPermiumCustomer.value : 50;
                let noOfFreeDelivery = (noOfFreeDeliveryForPremiumCustomer && noOfFreeDeliveryForPremiumCustomer.value != '' && noOfFreeDeliveryForPremiumCustomer.value != null) ? noOfFreeDeliveryForPremiumCustomer.value : 5;
                let freeDeliveryDuration = (freeDeliveryDurationForPremiumCustomer && freeDeliveryDurationForPremiumCustomer.value != '' && freeDeliveryDurationForPremiumCustomer.value != null) ? freeDeliveryDurationForPremiumCustomer.value : 90;
                var currentDate = moment(new Date()).format('YYYY-MM-DD');
                let freeDeliveryStartDate = moment(customerPremiumCheck.fromDate).format('YYYY-MM-DD');
                let freeDeliveryEndDate = moment(customerPremiumCheck.toDate).format('YYYY-MM-DD');
                let freeDeliveryDurationPhase = 365 / Number(freeDeliveryDuration);

                packagingChargesForPrimeCustomer = Math.abs(packagingChargesDiscount);
                getInstentCashback = true;

                if (freeDeliveryDurationPhase > 0) {
                    for (var d = 0; d < freeDeliveryDurationPhase; d++) {
                        let maxDate = moment(freeDeliveryStartDate).add(freeDeliveryDuration, 'days').format('YYYY-MM-DD')
                        maxDate > freeDeliveryEndDate ? maxDate = freeDeliveryEndDate : maxDate = maxDate;
                        if (freeDeliveryStartDate <= currentDate && maxDate >= currentDate) {
                            let customerOrderCount = await models.orders.count({
                                where: {
                                    customerId: customerId,
                                    paymentStatus: 'Done',
                                    orderType: 'Delivery',
                                    orderStatus: 'Order Delivered',
                                    createdAt: {
                                        [Sequelize.Op.gte]: freeDeliveryStartDate,
                                        [Sequelize.Op.lte]: maxDate
                                    }
                                }
                            });
                            if (customerOrderCount < noOfFreeDelivery) {
                                console.log("get free delivery");
                                freeShippingChargesAvilable = true;
                            }
                            break;
                        }
                        freeDeliveryStartDate = moment(maxDate).add(1, 'days').format('YYYY-MM-DD');
                    }
                }
            }
        };

        let itemDiscountValue = await models.configuration.findOne({ where: { configurationType: 'Item Discount in percentage' } });
        let itemDiscountValueForPrime = await models.configuration.findOne({ where: { configurationType: 'Item discount for premium customer in percentage' } });

        let itemCharges = 0;
        let totalItemCharges = 0;
        let cartTotalItemDiscount = 0;
        let cartOriginalDiscountedPrice = 0;
        for (var j = 0; j < cartitems.length; j++) {
            let addons = [];
            let addonsprice = 0;
            if (cartitems[j].cartAddonsItems) {
                let addonCheck = await cartItemAddonCheck(cartitems[j].cartAddonsItems, cartitems[j].productId, customerId, storeId);
                if (addonCheck && addonCheck.isAddonAvailable == true) {
                    addonsprice = addonCheck.addonsprice;
                    addons = addonCheck.addons;
                }
            }

            let productPrice = 0;
            let cartItemTitle = null;
            let cartItemWeight = null;
            var cartItemProductId = null;
            let cartItemShortDescription = null;
            let cartItemProductRefId = null;
            let vegOnly = null;

            if (cartitems[j].productId && cartitems[j].productId != null && cartitems[j].productId != '') {
                let isAvailableSpecialPrice = false;
                if (cartitems[j].product.specialPrice && cartitems[j].product.specialPrice != null && cartitems[j].product.specialPrice != '' && cartitems[j].product.specialPrice > 0) {
                    isAvailableSpecialPrice = await cartItemSpecialPriceCheck(cartitems[j].product.specialPrice, cartitems[j].product.specialPriceFor, cartitems[j].product.specialPriceFrom, cartitems[j].product.specialPriceTo, ordertype);
                }
                if (isAvailableSpecialPrice == true) {
                    itemPrice = cartitems[j].product.specialPrice;
                } else {
                    itemPrice = cartitems[j].product.price ? cartitems[j].product.price : 0;
                }
                productPrice = itemPrice;
                cartItemSpecialPrice = itemPrice;

                cartItemTitle = cartitems[j].product.title ? cartitems[j].product.title : null;
                cartItemWeight = cartitems[j].product.weight ? cartitems[j].product.weight : null;
                cartItemShortDescription = cartitems[j].product.shortDescription ? cartitems[j].product.shortDescription : null;
                cartItemProductId = cartitems[j].productId ? cartitems[j].productId : null;
                cartItemProductRefId = cartitems[j].product.refId ? cartitems[j].product.refId : null;
                vegOnly = cartitems[j].product.vegOnly ? cartitems[j].product.vegOnly : null;
            }

            if (cartitems[j].itemQuantity >= 1) {
                addonsprice = (Math.abs(cartitems[j].itemQuantity) * Math.abs(addonsprice));
                productTotalPrice = (Math.abs(cartitems[j].itemQuantity) * Math.abs(itemPrice)) + addonsprice;
                productOriginalPrice = (Math.abs(cartitems[j].itemQuantity) * Math.abs(productPrice)) + addonsprice;
                productSpecialPrice = (Math.abs(cartitems[j].itemQuantity) * Math.abs(cartItemSpecialPrice));
            }
            onlyproductPice += productTotalPrice;
            productTotalPrice = productTotalPrice;
            productTotalPrice = parseFloat(productTotalPrice.toFixed(2));
            amountPaid += productTotalPrice;
            cartOriginalPrice += productOriginalPrice;
            cartTotalSpecialPrice += productSpecialPrice;
            cartOriginalDiscountedPrice += productSpecialPrice;

            let productPriceAfterInstantDiscount = (Math.abs(cartitems[j].itemQuantity) * Math.abs(productPrice));

            let itemDiscounAamount = (itemDiscountValue && itemDiscountValue.value) ? Math.abs(itemDiscountValue.value) : 0;
            if (Number(itemDiscounAamount) > 0) {
                let productItemDiscount = (productPriceAfterInstantDiscount * Number(itemDiscounAamount)) / 100;
                productPriceAfterInstantDiscount = productPriceAfterInstantDiscount - Number(productItemDiscount);
                cartTotalItemDiscount += productItemDiscount;
                cartOriginalDiscountedPrice = cartTotalSpecialPrice - productItemDiscount;
                customerTotalCartPrice = customerTotalCartPrice - productItemDiscount;
                amountPaid = amountPaid - productItemDiscount;
            }

            if (getInstentCashback == true) {
                var itemDiscounAamountForPrime = (itemDiscountValueForPrime && itemDiscountValueForPrime.value) ? Math.abs(itemDiscountValueForPrime.value) : 0;
                if (Number(itemDiscounAamountForPrime) > 0) {
                    var instantDiscountValue = (productPriceAfterInstantDiscount * Number(itemDiscounAamountForPrime)) / 100;
                    productPriceAfterInstantDiscount = productPriceAfterInstantDiscount - instantDiscountValue;
                    cartTotalItemDiscount += instantDiscountValue;
                    cartOriginalDiscountedPrice = cartOriginalDiscountedPrice - instantDiscountValue;
                    customerTotalCartPrice = customerTotalCartPrice - instantDiscountValue;
                    amountPaid = amountPaid - instantDiscountValue;
                }
            }

            customerCartDetailsArr.push({
                "id": cartitems[j].id,
                "storeId": cartitems[j].storeId,
                "productId": cartitems[j].productId,
                "itemQuantity": cartitems[j].itemQuantity,
                "orderType": cartitems[j].orderType,
                "productRefId": cartItemProductRefId,
                "configProductId": cartitems[j].configProductId ? cartitems[j].configProductId : null,
                "vegOnly": vegOnly,
                "weight": cartItemWeight,
                "originalPrice": Math.abs(productPrice),
                "addonsArr": addons,
                "product": {
                    "id": cartitems[j].product.id,
                    "title": cartitems[j].product.title,
                    "slug": cartitems[j].product.slug,
                    "taxIds": cartitems[j].product.taxIds,
                    "price": productPriceAfterInstantDiscount / cartitems[j].itemQuantity,
                    "addonPrice": addonsprice / cartitems[j].itemQuantity,
                }
            });
        }
        let customerTotalCartPrice = amountPaid;

        // /////////////////////////// dealCodeChecking calculation start /////////////////////
        const mloyalApply = await models.mloyalApply.findOne({ where: { storeId: storeId, customerId: customerId, status: "Not Executed" } });
        const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, storeId: storeId, status: "Not Executed" } });

        let cartCouponDiscount = 0;
        let dealcodeDiscountedProductArr = [];
        let couponCodeType = null;
        let couponCodeValue = null;
        let couponAmount = 0;
        var couponCode = '';
        if (mloyalApply) {
            var discountData = await dealCodeMaster.dealCodeChecking(mloyalApply.dealCode, customerId, cartOriginalDiscountedPrice, true, customerCartDetailsArr);
            if (discountData && discountData.length > 0 && discountData[0].success == true && discountData[0].valid == true) {
                cartCouponDiscount = Math.abs(discountData[0].totalOffer);
                customerTotalCartPrice = customerTotalCartPrice - cartCouponDiscount;
                cartOriginalDiscountedPrice = cartOriginalDiscountedPrice - cartCouponDiscount;
                amountPaid = amountPaid - cartCouponDiscount;
                couponCodeValue = mloyalApply.coupon;
                couponCode = mloyalApply.coupon;
                couponCodeType = mloyalApply.applytype;
                couponAmount += cartCouponDiscount;
                dealcodeDiscountedProductArr = discountData[0].discountProductDetails;

            }
        }

        let discountedProductArr = [];
        let customerCartDetailsArr2 = [];
        if (cartCouponDiscount > 0) {
            if (dealcodeDiscountedProductArr.length > 0) {
                if (customerCartDetailsArr.length > 0) {
                    if (dealcodeDiscountedProductArr.length > 0) {
                        for (var r = 0; r < customerCartDetailsArr.length; r++) {
                            for (var s = 0; s < dealcodeDiscountedProductArr.length; s++) {
                                if (customerCartDetailsArr[r].productId == dealcodeDiscountedProductArr[s].id) {
                                    discountedProductArr.push({
                                        "id": customerCartDetailsArr[r].productId,
                                        "itemQuantity": customerCartDetailsArr[r].itemQuantity,
                                        "productPrice": customerCartDetailsArr[r].product.price,
                                    });
                                    break;
                                }

                            }
                        }

                    }
                }

                if (discountedProductArr.length > 0) {
                    const sumOfDiscountedProductPrice = discountedProductArr.map(item => Number(item.productPrice) * Number(item.itemQuantity)).reduce((sum, current) => sum + current, 0);

                    for (var k = 0; k < customerCartDetailsArr.length; k++) {
                        let productCalPriceAfterDiscount = customerCartDetailsArr[k].product.price;
                        for (var r = 0; r < discountedProductArr.length; r++) {
                            if (customerCartDetailsArr[k].productId == discountedProductArr[r].id) {
                                let productCalPrice = Number(discountedProductArr[r].productPrice);
                                let productCalQty = Number(discountedProductArr[r].itemQuantity);
                                let productDiscount = 0;
                                if (parseFloat(discountData[0].totalOffer).toFixed(2) > 0) {
                                    productDiscount = parseFloat(discountData[0].totalOffer * (productCalPrice * productCalQty) / sumOfDiscountedProductPrice).toFixed(2);
                                }
                                productCalPriceAfterDiscount = (parseFloat(productCalPrice) - parseFloat(productDiscount / productCalQty)).toFixed(2);
                                break;
                            }
                        }

                        customerCartDetailsArr2.push({
                            "id": customerCartDetailsArr[k].id,
                            "storeId": customerCartDetailsArr[k].storeId,
                            "productId": customerCartDetailsArr[k].productId,
                            "itemQuantity": customerCartDetailsArr[k].itemQuantity,
                            "orderType": customerCartDetailsArr[k].orderType,
                            "productRefId": customerCartDetailsArr[k].productRefId,
                            "configProductId": customerCartDetailsArr[k].configProductId,
                            "vegOnly": customerCartDetailsArr[k].vegOnly,
                            "weight": customerCartDetailsArr[k].weight,
                            "originalPrice": customerCartDetailsArr[k].originalPrice,
                            "addonsArr": customerCartDetailsArr[k].addonsArr,
                            "product": {
                                "id": customerCartDetailsArr[k].product.id,
                                "title": customerCartDetailsArr[k].product.title,
                                "slug": customerCartDetailsArr[k].product.slug,
                                "taxIds": customerCartDetailsArr[k].product.taxIds,
                                "price": productCalPriceAfterDiscount,
                                "addonPrice": customerCartDetailsArr[k].product.addonPrice,
                            }
                        });
                    }
                }
            }
        }
        if (customerCartDetailsArr2.length == 0) {
            customerCartDetailsArr2 = customerCartDetailsArr;
        }

        let customerCartDetailsArr3 = [];
        for (var j = 0; j < customerCartDetailsArr2.length; j++) {
            var cartId = cartitems[j].id;
            let itemGst = [];
            let totalItemGst = 0;
            let totalItemCharge = 0;
            let itemTaxDetails = [];
            let itemChargeDetails = [];

            let productTotalPriceData = customerCartDetailsArr2[j].product.price * customerCartDetailsArr2[j].itemQuantity;
            if (customerCartDetailsArr2[j].product.taxIds != '' && customerCartDetailsArr2[j].product.taxIds != null) {
                itemGst = await getTaxAmount(productTotalPriceData, storeId, customerCartDetailsArr2[j].product.taxIds);
                allItemGst[cartId] = itemGst;
                totalGst = totalGst + Math.abs(itemGst.itemTotalTax);
                if (itemGst.itemTotalTax && typeof itemGst.itemTotalTax !== 'undefined') {
                    totalItemGst = Math.abs(itemGst.itemTotalTax);
                    itemTaxDetails = allItemGst[cartId].itemtax;
                }
                if (itemGst.itemTotalChaarges && typeof itemGst.itemTotalChaarges !== 'undefined') {
                    totalItemCharge = Math.abs(itemGst.itemTotalChaarges);
                    itemChargeDetails = allItemCharges[cartId].itemCharges;
                }
            }

            customerCartDetailsArr3.push({
                "id": customerCartDetailsArr2[j].id,
                "storeId": customerCartDetailsArr2[j].storeId,
                "productId": customerCartDetailsArr2[j].productId,
                "itemQuantity": customerCartDetailsArr2[j].itemQuantity,
                "orderType": customerCartDetailsArr2[j].orderType,
                "productRefId": customerCartDetailsArr2[j].productRefId,
                "configProductId": customerCartDetailsArr2[j].configProductId,
                "vegOnly": customerCartDetailsArr2[j].vegOnly,
                "weight": customerCartDetailsArr2[j].weight,
                "originalPrice": customerCartDetailsArr2[j].originalPrice,
                "gstAmount": totalItemGst,
                "charge": totalItemCharge,
                "itemTaxDetails": itemTaxDetails,
                "itemChargeDetails": itemChargeDetails,
                "addonsArr": customerCartDetailsArr2[j].addonsArr,
                "product": {
                    "id": customerCartDetailsArr2[j].product.id,
                    "title": customerCartDetailsArr2[j].product.title,
                    "slug": customerCartDetailsArr2[j].product.slug,
                    "taxIds": customerCartDetailsArr2[j].product.taxIds,
                    "price": customerCartDetailsArr2[j].product.price,
                    "addonPrice": customerCartDetailsArr2[j].product.addonPrice,
                }
            });
        }



        if (ordertype == 'Delivery') {
            shippingMethod = 'Shipping Charge';
            if (Number(cartOriginalPrice) < 500) {
                let deliveryCharge = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery charges" } });
                let deliveryChargeAmount = (deliveryCharge && deliveryCharge.value != '') ? deliveryCharge.value : 39;
                cartTotalShippingPrice = Number(deliveryChargeAmount);
            }
        }
        let deliveryCharges = freeShippingChargesAvilable == true ? 0 : cartTotalShippingPrice;
        let deliveryChargesDiscount = freeShippingChargesAvilable == true ? cartTotalShippingPrice : 0;
        var storeDetails = await models.stores.findOne({
            where: { id: storeId }
        });

        let totalCharges = await checkPackageCharge(ordertype, storeDetails.storeCode, storeDetails.clientId, Math.abs(onlyproductPice));
        totalItemCharges = totalCharges;
        itemCharges = totalCharges;
        let discountChargesAmount = 0;
        if (packagingChargesForPrimeCustomer != 0) {
            discountChargesAmount = totalItemCharges * (Math.abs(packagingChargesForPrimeCustomer) / 100);
            totalItemCharges = totalItemCharges - discountChargesAmount;
            totalChargesForPremiumCustomer = totalChargesForPremiumCustomer + Math.abs(totalItemCharges);
        }
        let cartPointsDiscount = 0;
        if (mloyalApplyPoints && mloyalApplyPoints.points > 0) {
            if (mloyalApply) {
                const transInfo = await mloyal.loyalityClosingBalance(customerMobile);
                if (transInfo && transInfo.status == true) {
                    const redeemAbleBalance = Number(transInfo.LoyalityRechargeValue);
                    if (redeemAbleBalance > 0) {
                        if (mloyalApplyPoints.points > redeemAbleBalance) {
                            cartPointsDiscount = Math.abs(redeemAbleBalance);
                            amountPaid = amountPaid - cartPointsDiscount;
                            customerTotalCartPrice = customerTotalCartPrice - cartPointsDiscount;

                            await models.mloyalApplyPoints.update({
                                points: redeemAbleBalance,
                                status: 'In Progress',
                            }, { where: { id: mloyalApplyPoints.id } });
                        } else {
                            cartPointsDiscount = Math.abs(mloyalApplyPoints.points);
                            amountPaid = amountPaid - cartPointsDiscount;
                            customerTotalCartPrice = customerTotalCartPrice - cartPointsDiscount;

                            await models.mloyalApplyPoints.update({
                                status: 'In Progress',
                            }, { where: { id: mloyalApplyPoints.id } });
                        }
                    } else {
                        await models.mloyalApplyPoints.update({
                            status: 'Removed',
                        }, { where: { id: mloyalApplyPoints.id } });
                    }
                }
            } else {
                const pointvalidation = await mloyal.mloyalPointsValidationNew(customerMobile, mloyalApplyPoints.points, mloyalApplyPoints.storeCode);
                if (pointvalidation.status == true) {
                    cartPointsDiscount = Math.abs(mloyalApplyPoints.points);
                    amountPaid = amountPaid - cartPointsDiscount;
                    customerTotalCartPrice = customerTotalCartPrice - cartPointsDiscount;

                    await models.mloyalApplyPoints.update({
                        status: 'In Progress',
                    }, { where: { id: mloyalApplyPoints.id } });
                }
            }
        }
        customerTotalCartPrice = customerTotalCartPrice + (totalChargesForPremiumCustomer > 0 ? totalChargesForPremiumCustomer : totalItemCharges);
        amountPaid = amountPaid + (totalChargesForPremiumCustomer > 0 ? totalChargesForPremiumCustomer : totalItemCharges);
        customerTotalCartPrice = customerTotalCartPrice + deliveryCharges + totalGst;
        amountPaid = amountPaid + deliveryCharges + totalGst;

        const pickupOtp = generateRandom4DigitNumber();
        const returnOtp = generateRandom4DigitNumber();
        const deliveryOtp = generateRandom4DigitNumber();
        let totalDiscountAmount = (deliveryChargesDiscount + cartTotalItemDiscount + couponAmount + discountChargesAmount);
        const orderAmountPaid = customerTotalCartPrice <= 0 ? "0.00" : customerTotalCartPrice;
        const orderGrandTotalAmount = amountPaid <= 0 ? "0.00" : amountPaid;
        await models.orders.create({
            orderStatus: 'Payment Pending',
            storeId: storeId,
            shippingMethod: shippingMethod,
            customerId: customerId,
            paymentMethod: paymentMode ? paymentMode : null,
            paymentStatus: 'Pending',
            grandTotal: orderGrandTotalAmount,
            amountPaid: orderAmountPaid,
            shippingAmount: deliveryCharges,
            total: cartOriginalDiscountedPrice,
            instructions: cookingInstruction,
            baseGrandTotal: cartTotalSpecialPrice,
            itemTotalDiscount: Math.abs(cartTotalItemDiscount),
            orderTotalDiscount: totalDiscountAmount,
            discountAmount: couponAmount,
            orderType: ordertype,
            customerName: customerName,
            customerMobile: shippingCustomerMobile,
            customerEmail: customerCheck.email,
            shippingAddress: shippingAddress,
            billingAddress: billingAddress != "" ? billingAddress : shippingAddress,
            shippingCity: shippingCity,
            shippingState: shippingState,
            shippingPin: shippingPin,
            shippingCountry: shippingCountry,
            shippinglandmark: shippingLandmark,
            shippingLat: shippingLat,
            shippingLng: shippingLng,
            couponCode: couponCode,
            couponCodeType: couponCodeType,
            couponCodeValue: couponCodeValue,
            couponAmount: couponAmount,
            deliveryPartnerName: deliveryPartnerName,
            walletAmount: cartPointsDiscount,
            isServiceableStore: isServiceableStore,
            mloyalApplyPointId: (mloyalApplyPoints && mloyalApplyPoints.points > 0) ? mloyalApplyPoints.id : null,
            tax: totalGst,
            charge: totalChargesForPremiumCustomer != 0 ? totalChargesForPremiumCustomer : totalCharges,
            platform: platform,
            pickup_otp: pickupOtp,
            return_otp: returnOtp,
            createdAt: new Date()
        }).then(async function (order) {
            var newOrderId = currentDate1 + order.id;
            await models.orders.update({
                orderNo: newOrderId
            }, { where: { storeId: storeId, id: order.id } }).then(async function (ord) {
                if (ordertype == 'Delivery') {
                    await models.orderCharges.create({
                        chargesOn: 'order',
                        chargesAppliedId: order.id,
                        chargesTax: 'No',
                        liabilityOn: 'aggregator',
                        title: 'Delivery charge',
                        chargeId: 0,
                        value: cartTotalShippingPrice,
                        type: 'fixed',
                        storeId: storeId
                    });
                }

                for (var i = 0; i < customerCartDetailsArr3.length; i++) {
                    await models.orderItems.create({
                        orderId: order.id,
                        storeId: storeId,
                        productId: customerCartDetailsArr3[i].product.id,
                        productRefId: customerCartDetailsArr3[i].productRefId,
                        configProductId: customerCartDetailsArr3[i].configProductId,
                        name: customerCartDetailsArr3[i].product.title,
                        qty: customerCartDetailsArr3[i].itemQuantity,
                        price: customerCartDetailsArr3[i].product.price,
                        vegOnly: customerCartDetailsArr3[i].vegOnly,
                        weight: customerCartDetailsArr3[i].weight,
                        originalPrice: customerCartDetailsArr3[i].originalPrice,
                        // totalPrice: (customerCartDetailsArr3[i].product.price * customerCartDetailsArr3[i].itemQuantity) + (customerCartDetailsArr3[i].product.addonPrice * customerCartDetailsArr3[i].itemQuantity),
                        totalPrice: (customerCartDetailsArr3[i].originalPrice * customerCartDetailsArr3[i].itemQuantity) + (customerCartDetailsArr3[i].product.addonPrice * customerCartDetailsArr3[i].itemQuantity),
                        gstAmount: customerCartDetailsArr3[i].gstAmount,
                        charge: customerCartDetailsArr3[i].charge,
                        addonsAmount: customerCartDetailsArr3[i].product.addonPrice,
                    }).then(async function (itemone) {
                        if (customerCartDetailsArr3[i].itemTaxDetails && customerCartDetailsArr3[i].itemTaxDetails.length > 0) {
                            for (var tx = 0; tx < customerCartDetailsArr3[i].itemTaxDetails.length; tx++) {
                                var singletax = customerCartDetailsArr3[i].itemTaxDetails[tx];
                                await models.orderTaxes.create({
                                    taxAppliedOn: 'item',
                                    taxAppliedId: itemone.id,
                                    liabilityOn: 'aggregator',
                                    title: singletax.title,
                                    taxId: singletax.id,
                                    value: singletax.taxAmount,
                                    percentage: singletax.value,
                                    storeId: storeId
                                })
                            }
                        }

                        if (customerCartDetailsArr3[i].itemChargeDetails && customerCartDetailsArr3[i].itemChargeDetails.length > 0) {
                            for (var ch = 0; ch < customerCartDetailsArr3[i].itemChargeDetails.length; ch++) {
                                var singlecharge = customerCartDetailsArr3[i].itemChargeDetails[ch];
                                await models.orderCharges.create({
                                    chargesOn: 'item',
                                    chargesAppliedId: itemone.id,
                                    chargesTax: 'No',
                                    liabilityOn: 'aggregator',
                                    title: singlecharge.title,
                                    chargeId: singlecharge.id,
                                    value: singlecharge.chargeAmount,
                                    type: singlecharge.type,
                                    storeId: storeId
                                })
                            }
                        }

                        if (customerCartDetailsArr3[i].addonsArr) {
                            var addonitems = customerCartDetailsArr3[i].addonsArr;
                            for (cai = 0; cai < addonitems.length; cai++) {
                                if (addonitems[cai]) {
                                    var oneAddon = addonitems[cai];
                                    var addonproduct = oneAddon;
                                    if (addonproduct) {
                                        if (addonproduct.price != null && addonproduct.price != '' && addonproduct.price > 0) {
                                            addonsprice = (customerCartDetailsArr3[i].product.addonPrice * customerCartDetailsArr3[i].itemQuantity) + Math.abs(addonproduct.price);
                                        }
                                        await models.orderAddons.create({
                                            storeId: storeId,
                                            orderItemId: itemone.id,
                                            orderId: order.id,
                                            customerId: customerId,
                                            addonsId: oneAddon.addonsId,
                                            productId: oneAddon.productId,
                                            addonRefId: addonproduct.addonRefId,
                                            rootProductId: customerCartDetailsArr3[i].product.id,
                                            title: addonproduct.title,
                                            price: addonproduct.price,
                                            vegOnly: addonproduct.vegOnly
                                        });
                                    }
                                }

                            }
                        }

                    });

                    let orderStatusDetails = await models.orderStatus.findOne({ attributes: ["id", "status", "comments"], where: { storeId: storeId, status: 'Received' } });
                    let orderStatusMsg = orderStatusDetails ? orderStatusDetails.comments : null;

                    await models.orderStatusHistory.create({
                        orderId: order.id,
                        storeId: storeId,
                        productId: customerCartDetailsArr3[i].product.id,
                        orderStatus: 'Payment Pending',
                        message: orderStatusMsg,
                        userName: customerName,
                        createdBy: customerId,
                    })
                }

                if (paymentMode == 'RAZORPAY' || paymentMode == 'Razorpay') {
                    var forPaymentDetails = {
                        orderId: order.id,
                        orderNo: order.orderNo,
                        paymentStatus: order.paymentStatus,
                    };
                } else if (paymentMode == 'HDFC') {
                    var forPaymentDetails = await ccavnue.ccavnueSendDetails(order.id, platform);
                } else if (paymentMode == 'AMAZONPAYWALLET') {
                    var forPaymentDetails = await amazonPay.amazonPayWalletPayment(order.id);
                } else if (paymentMode == 'AMAZONPAYQR') {
                    var forPaymentDetails = await amazonPay.amazonPayQrPayment(order.id);
                } else if (paymentMode == 'AMAZONPAYAPP') {
                    var forPaymentDetails = {
                        orderId: order.id,
                        orderNo: order.orderNo,
                        paymentStatus: order.paymentStatus,
                    };
                } else if (paymentMode == 'WOWWALLET') {
                    var forPaymentDetails = {
                        orderId: order.id,
                        orderNo: order.orderNo,
                        paymentStatus: order.paymentStatus,
                    };
                } else if (paymentMode == 'UPI') {
                    var forPaymentDetails = {
                        orderId: order.id,
                        orderNo: order.orderNo,
                        paymentStatus: order.paymentStatus,
                    };
                } else if (paymentMode == 'EASYPAY') {
                    var forPaymentDetails = await easyPay.easyPayPayment(order.id);
                } else {
                    var forPaymentDetails = await easyPay.easyPayPayment(order.id);
                }
                const orderTotalAmount = order.grandTotal < 1 ? "0.00" : order.grandTotal.toFixed(2);
                if (razorpayCustomerIdCheck == null) {
                    let razorpayCustomerAdd = await createRazorpayCustomerNew(customerName, customerMobile);

                    const razorpayCustomerId = razorpayCustomerAdd.success ? razorpayCustomerAdd.data.id : null;
                    razorpayCustomerIdCheck = razorpayCustomerId;
                    if (razorpayCustomerId && razorpayCustomerId != null) {
                        await models.customers.update({
                            razorpayCustomerId: razorpayCustomerId
                        }, { where: { id: customerId } })
                    }
                }

                return res.status(200).send({
                    data: {
                        success: true,
                        forPaymentDetails: forPaymentDetails,
                        orderId: newOrderId,
                        storeId: storeId,
                        orderOnlyId: order.id,
                        amount: orderTotalAmount,
                        coupon: order.couponCode,
                        discount_amount: order.couponAmount,
                        message: 'Order placed successfully',
                        razorpayCustomerId: razorpayCustomerIdCheck,
                    },
                    errorNode: {
                        errorCode: 0,
                        errorMsg: "No Error"
                    }
                });
            })
        })
    } else {
        return res.status(200).send({
            data: {
                success: false,
                message: "Your Cart is Empty"
            },
            errorNode: {
                errorCode: 1,
                errorMsg: "Please add item in cart"
            }
        });
    }
};

async function cartItemAddonCheck(addonitems, cartitemsProductId, customerId, storeId) {

    let addons = [];
    let addonsprice = 0;
    for (cai = 0; cai < addonitems.length; cai++) {
        if (addonitems[cai]) {
            var oneAddon = addonitems[cai];
            var addonproduct = oneAddon.addon; console.log(addonproduct);
            if (addonproduct) {
                if (addonproduct.productPrice != null && addonproduct.productPrice != '' && addonproduct.productPrice > 0) {
                    addonsprice = addonsprice + Math.abs(addonproduct.productPrice);
                }
                addons.push({
                    storeId: storeId,
                    orderItemId: 0,
                    orderId: 0,
                    customerId: customerId,
                    addonsId: oneAddon.addonsId,
                    productId: oneAddon.productId,
                    addonRefId: addonproduct.productRefId,
                    rootProductId: cartitemsProductId,
                    title: addonproduct.productTitle,
                    price: addonproduct.productPrice,
                    vegOnly: addonproduct.vegOnly
                });
            }
        }

    }
    return {
        isAddonAvailable: addons.length > 0 ? true : false,
        addonsprice: addonsprice,
        addons: addons
    };
}

async function cartItemSpecialPriceCheck(specialPrice, specialPriceFor, specialPriceFrom, specialPriceTo, ordertype) {
    var isAvailableSpecialPrice = false;
    var currentDateTime = moment(Date.now()).format("YYYY-MM-DD HH:mm:ss");
    if (specialPrice && specialPrice != null && specialPrice != '' && specialPrice > 0) {

        if (specialPriceFor != '' && specialPriceFor != null) {
            let specialPriceForArr = specialPriceFor.split(',').map(item => item.trim());
            if (specialPriceForArr.includes(ordertype)) {
                if (specialPriceFrom != null && specialPriceTo != null) {
                    if (moment(specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDateTime && moment(specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDateTime) {
                        isAvailableSpecialPrice = true;
                    }
                } else if (specialPriceFrom != null && specialPriceTo == null) {
                    if (moment(specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDateTime) {
                        isAvailableSpecialPrice = true;
                    }
                } else if (specialPriceFrom == null && specialPriceTo != null) {
                    if (moment(specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDateTime) {
                        isAvailableSpecialPrice = true;
                    }
                } else if (specialPriceFrom == null && specialPriceTo == null) {
                    isAvailableSpecialPrice = true;
                }
            }
        }
    }
    return isAvailableSpecialPrice;
}

const orderList = async (req, res) => {
    var customerId = req.body.customerId;
    const limit = req.body.limit ? req.body.limit : 10;
    const pageNumber = req.body.pageNumber ? req.body.pageNumber : 1;

    if (pageNumber == 1) {
        var offset = 0;
    } else {
        var offset = ((pageNumber) - 1) * limit;
    }

    if (customerId && customerId != '') {
        var customerCheck = await models.customers.findOne({ where: { id: customerId } });
        let totalOrderCount = 0
        if (customerCheck) {
            let list = [];
            var orderDetailsList = await models.orders.findAll({ attributes: ['id', 'storeId', 'invoiceNo', 'orderNo', 'orderStatus', 'paymentStatus', 'shippingMethod', 'shippingAmount', 'amountPaid', 'customerName', 'customerEmail', 'customerMobile', 'billingAddress', 'shippingAddress', 'shippingCity', 'shippingState', 'shippingPin', 'shippingCountry', 'cancleReason', 'cancleMessage', 'createdAt', 'updatedAt', 'paymentDateTime', 'orderType'], where: { customerId: customerId }, order: [['id', 'DESC']], limit: limit, offset: offset });

            if (orderDetailsList.length > 0) {
                totalOrderCount = await models.orders.count({ where: { customerId: customerId } });
                for (var i = 0; i < orderDetailsList.length; i++) {
                    var orderId = orderDetailsList[i].id;
                    var orderItemDetailsList = await models.orderItems.findAll({
                        where: { orderId: orderId },
                        include: [
                            {
                                model: models.orderAddons,
                                attributes: ["id", "price", "title", "vegOnly", "orderItemId", "rootProductId"]
                            },
                        ]
                    });

                    var storeDetails = await models.stores.findOne({ attributes: ['clientId', 'address', 'logo', 'startHour', 'endHour', 'status'], where: { id: orderDetailsList[i].storeId } });
                    let openStore = true;
                    var image = '';
                    if (storeDetails) {
                        if (storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
                            if (storeDetails.status == 'Yes') {
                                let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
                                if (checkStoreTime && checkStoreTime == true) {
                                    openStore = true;
                                } else {
                                    openStore = false;
                                }
                            } else {
                                openStore = false;
                            }
                        }
                        var brandDetails = await models.client.findOne({ attributes: ['id', 'name', 'image'], where: { id: storeDetails.clientId } });
                        if (brandDetails.id == 1) {
                            image = 'wowmomo.jpg';
                        } else if (brandDetails.id == 2) {
                            image = 'wowchaina.jpg';
                        } else if (brandDetails.id == 4) {
                            image = 'wowchicken.jpg';
                        } else if (brandDetails.id == 11) {
                            image = 'wowkulfi.jpg';
                        }
                    }
                    let avaiableReview = false;
                    if (customerId && customerId != '' && customerId != null) {
                        const customerReviewCheck = await models.customerReview.findAll({ attributes: ['id', 'productId'], where: { customerId: customerId, orderId: orderDetailsList[i].id, status: 'active' } });
                        if (customerReviewCheck.length > 0) {
                            avaiableReview = true;
                        }
                    }
                    var seconds = 0;
                    if (orderDetailsList[i].paymentDateTime != '' && orderDetailsList[i].paymentDateTime != null) {
                        seconds = (new Date().getTime() - (orderDetailsList[i].paymentDateTime).getTime()) / 1000;
                    }
                    list.push({
                        'id': orderDetailsList[i].id,
                        'storeId': orderDetailsList[i].storeId,
                        'openStore': openStore,
                        'brandName': brandDetails ? brandDetails.name : null,
                        'brandImage': image ? `${req.app.locals.adminbaseurl}client/${image}` : `${req.app.locals.adminbaseurl}noimage.png`,
                        'orderNo': orderDetailsList[i].orderNo,
                        'orderStatus': orderDetailsList[i].orderStatus,
                        'orderType': orderDetailsList[i].orderType,
                        'invoice': orderDetailsList[i].invoiceNo ? req.app.locals.baseurl + 'admin/pdf/' + orderDetailsList[i].invoiceNo : null,
                        'paymentStatus': orderDetailsList[i].paymentStatus,
                        'shippingMethod': orderDetailsList[i].shippingMethod,
                        'shippingAmount': orderDetailsList[i].shippingAmount,
                        'amountPaid': orderDetailsList[i].amountPaid,
                        'customerName': orderDetailsList[i].customerName,
                        'customerEmail': orderDetailsList[i].customerEmail,
                        'customerMobile': orderDetailsList[i].customerMobile,
                        'billingAddress': orderDetailsList[i].billingAddress,
                        'shippingAddress': orderDetailsList[i].shippingAddress,
                        'shippingCity': orderDetailsList[i].shippingCity,
                        'shippingState': orderDetailsList[i].shippingState,
                        'shippingPin': orderDetailsList[i].shippingPin,
                        'shippingCountry': orderDetailsList[i].shippingCountry,
                        'cancleReason': orderDetailsList[i].cancleReason,
                        'cancleMessage': orderDetailsList[i].cancleMessage,
                        'createdAt': orderDetailsList[i].createdAt,
                        'updatedAt': orderDetailsList[i].paymentDateTime,
                        'avaiableReview': avaiableReview,
                        'productDetails': orderItemDetailsList,
                        'storeAddress': storeDetails && storeDetails.address ? storeDetails.address : null,
                        'remainingTime': (seconds == 0 || seconds > 60) ? 0 : Math.floor(60 - Number(seconds)),
                        // 'logo': (storeDetails.logo != '' && storeDetails.logo != null) ? req.app.locals.baseurl + 'admin/stores/' + storeDetails.logo : req.app.locals.baseurl + 'admin/client/no_image.jpg'
                    });
                }
            }
            return res.status(200).send({
                success: true,
                totalOrderCount: totalOrderCount,
                details: list,
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        } else {
            return res.status(200).send({
                success: false,
                message: 'Customer not found',
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Error"
                }
            });
        }
    } else {
        return res.status(200).send({
            success: false,
            message: 'CustomerId is required',
            errorNode: {
                errorCode: 1,
                errorMsg: "Error"
            }
        });
    }
};

const orderListNew = async (req, res) => {
    var customerId = req.body.customerId;
    const limit = req.body.limit ? req.body.limit : 10;
    const pageNumber = req.body.pageNumber ? req.body.pageNumber : 1;

    if (pageNumber == 1) {
        var offset = 0;
    } else {
        var offset = ((pageNumber) - 1) * limit;
    }

    if (customerId && customerId != '') {
        var customerCheck = await models.customers.findOne({ where: { id: customerId } });
        let totalOrderCount = 0
        if (customerCheck) {
            let list = [];
            var orderDetailsList = await models.orders.findAll({ attributes: ['id', 'storeId', 'invoiceNo', 'orderNo', 'orderStatus', 'paymentStatus', 'shippingMethod', 'shippingAmount', 'amountPaid', 'customerName', 'customerEmail', 'customerMobile', 'billingAddress', 'shippingAddress', 'shippingCity', 'shippingState', 'shippingPin', 'shippingCountry', 'cancleReason', 'cancleMessage', 'createdAt', 'updatedAt', 'paymentDateTime', 'orderType'], where: { customerId: customerId }, order: [['id', 'DESC']], limit: limit, offset: offset });

            if (orderDetailsList.length > 0) {
                totalOrderCount = await models.orders.count({ where: { customerId: customerId } });
                for (var i = 0; i < orderDetailsList.length; i++) {
                    var orderId = orderDetailsList[i].id;
                    var orderItemDetailsList = await models.orderItems.findAll({
                        where: { orderId: orderId },
                        include: [
                            {
                                model: models.orderAddons,
                                attributes: ["id", "price", "title", "vegOnly", "orderItemId", "rootProductId"]
                            },
                        ]
                    });

                    var storeDetails = await models.stores.findOne({ attributes: ['clientId', 'address', 'logo', 'startHour', 'endHour', 'status'], where: { id: orderDetailsList[i].storeId } });
                    let openStore = true;
                    var image = '';
                    if (storeDetails) {
                        if (storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
                            if (storeDetails.status == 'Yes') {
                                let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
                                if (checkStoreTime && checkStoreTime == true) {
                                    openStore = true;
                                } else {
                                    openStore = false;
                                }
                            } else {
                                openStore = false;
                            }
                        }
                        var brandDetails = await models.client.findOne({ attributes: ['id', 'name', 'image'], where: { id: storeDetails.clientId } });
                        if (brandDetails.id == 1) {
                            image = 'wowmomo.jpg';
                        } else if (brandDetails.id == 2) {
                            image = 'wowchaina.jpg';
                        } else if (brandDetails.id == 4) {
                            image = 'wowchicken.jpg';
                        } else if (brandDetails.id == 11) {
                            image = 'wowkulfi.jpg';
                        }
                    }
                    let avaiableReview = false;
                    if (customerId && customerId != '' && customerId != null) {
                        const customerReviewCheck = await models.customerReview.findAll({ attributes: ['id', 'productId'], where: { customerId: customerId, orderId: orderDetailsList[i].id, status: 'active' } });
                        if (customerReviewCheck.length > 0) {
                            avaiableReview = true;
                        }
                    }
                    var seconds = 0;
                    if (orderDetailsList[i].paymentDateTime != '' && orderDetailsList[i].paymentDateTime != null) {
                        seconds = (new Date().getTime() - (orderDetailsList[i].paymentDateTime).getTime()) / 1000;
                    }
                    list.push({
                        'id': orderDetailsList[i].id,
                        'storeId': orderDetailsList[i].storeId,
                        'openStore': openStore,
                        'brandName': brandDetails ? brandDetails.name : null,
                        'brandImage': image ? `${req.app.locals.adminbaseurl}client/${image}` : `${req.app.locals.adminbaseurl}noimage.png`,
                        'orderNo': orderDetailsList[i].orderNo,
                        'orderStatus': orderDetailsList[i].orderStatus,
                        'orderType': orderDetailsList[i].orderType,
                        'invoice': orderDetailsList[i].invoiceNo ? req.app.locals.baseurl + 'admin/pdf/' + orderDetailsList[i].invoiceNo : null,
                        'paymentStatus': orderDetailsList[i].paymentStatus,
                        'shippingMethod': orderDetailsList[i].shippingMethod,
                        'shippingAmount': orderDetailsList[i].shippingAmount,
                        'amountPaid': orderDetailsList[i].amountPaid,
                        'customerName': orderDetailsList[i].customerName,
                        'customerEmail': orderDetailsList[i].customerEmail,
                        'customerMobile': orderDetailsList[i].customerMobile,
                        'billingAddress': orderDetailsList[i].billingAddress,
                        'shippingAddress': orderDetailsList[i].shippingAddress,
                        'shippingCity': orderDetailsList[i].shippingCity,
                        'shippingState': orderDetailsList[i].shippingState,
                        'shippingPin': orderDetailsList[i].shippingPin,
                        'shippingCountry': orderDetailsList[i].shippingCountry,
                        'cancleReason': orderDetailsList[i].cancleReason,
                        'cancleMessage': orderDetailsList[i].cancleMessage,
                        'createdAt': orderDetailsList[i].createdAt,
                        'updatedAt': orderDetailsList[i].paymentDateTime,
                        'avaiableReview': avaiableReview,
                        'productDetails': orderItemDetailsList,
                        'storeAddress': storeDetails && storeDetails.address ? storeDetails.address : null,
                        'remainingTime': (seconds == 0 || seconds > 60) ? 0 : Math.floor(60 - Number(seconds)),
                        // 'logo': (storeDetails.logo != '' && storeDetails.logo != null) ? req.app.locals.baseurl + 'admin/stores/' + storeDetails.logo : req.app.locals.baseurl + 'admin/client/no_image.jpg'
                    });
                }
            }
            return res.status(200).send({
                success: true,
                totalOrderCount: totalOrderCount,
                details: list,
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        } else {
            return res.status(200).send({
                success: false,
                message: 'Customer not found',
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Error"
                }
            });
        }
    } else {
        return res.status(200).send({
            success: false,
            message: 'CustomerId is required',
            errorNode: {
                errorCode: 1,
                errorMsg: "Error"
            }
        });
    }
};

const customerWiseOrderData = async (req, res) => {
    var mobile = req.body.mobile_no;
    try {
        if (mobile && mobile != '') {
            var customerCheck = await models.customers.findOne({ attributes: ['id'], where: { mobile: mobile } });
            let totalOrderCount = 0
            if (customerCheck) {
                let list = [];
                var orderDetailsList = await models.orders.findAll({ attributes: ['id', 'storeId', 'invoiceNo', 'orderNo', 'orderStatus', 'paymentStatus', 'shippingMethod', 'shippingAmount', 'amountPaid', 'customerName', 'customerEmail', 'customerMobile', 'billingAddress', 'shippingAddress', 'shippingCity', 'shippingState', 'shippingPin', 'shippingCountry', 'cancleReason', 'cancleMessage', 'createdAt', 'updatedAt', 'paymentDateTime'], where: { customerId: customerCheck.id }, order: [['id', 'DESC']] });

                if (orderDetailsList.length > 0) {
                    totalOrderCount = await models.orders.count({ where: { customerId: customerCheck.id } });
                    for (var i = 0; i < orderDetailsList.length; i++) {
                        var orderId = orderDetailsList[i].id;
                        var orderItemDetailsList = await models.orderItems.findAll({
                            where: { orderId: orderId },
                            include: [
                                {
                                    model: models.orderAddons,
                                    attributes: ["id", "price", "title", "vegOnly", "orderItemId", "rootProductId"]
                                },
                            ]
                        });

                        var storeDetails = await models.stores.findOne({ attributes: ['clientId', 'address', 'logo', 'startHour', 'endHour', 'status'], where: { id: orderDetailsList[i].storeId } });
                        let openStore = true;
                        var image = '';
                        if (storeDetails) {
                            if (storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
                                if (storeDetails.status == 'Yes') {
                                    let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
                                    if (checkStoreTime && checkStoreTime == true) {
                                        openStore = true;
                                    } else {
                                        openStore = false;
                                    }
                                } else {
                                    openStore = false;
                                }
                            }
                            var brandDetails = await models.client.findOne({ attributes: ['id', 'name', 'image'], where: { id: storeDetails.clientId } });
                            if (brandDetails.id == 1) {
                                image = 'wowmomo.jpg';
                            } else if (brandDetails.id == 2) {
                                image = 'wowchaina.jpg';
                            } else if (brandDetails.id == 4) {
                                image = 'wowchicken.jpg';
                            } else if (brandDetails.id == 11) {
                                image = 'wowkulfi.jpg';
                            }
                        }
                        let avaiableReview = false;
                        const customerReviewCheck = await models.customerReview.findAll({ attributes: ['id', 'productId'], where: { customerId: customerCheck.id, orderId: orderDetailsList[i].id, status: 'active' } });
                        if (customerReviewCheck.length > 0) {
                            avaiableReview = true;
                        }
                        var seconds = 0;
                        if (orderDetailsList[i].paymentDateTime != '' && orderDetailsList[i].paymentDateTime != null) {
                            seconds = (new Date().getTime() - (orderDetailsList[i].paymentDateTime).getTime()) / 1000;
                        }
                        list.push({
                            'id': orderDetailsList[i].id,
                            'storeId': orderDetailsList[i].storeId,
                            'openStore': openStore,
                            'brandName': brandDetails ? brandDetails.name : null,
                            'brandImage': image ? `${req.app.locals.adminbaseurl}client/${image}` : `${req.app.locals.adminbaseurl}noimage.png`,
                            'orderNo': orderDetailsList[i].orderNo,
                            'orderStatus': orderDetailsList[i].orderStatus,
                            'invoice': orderDetailsList[i].invoiceNo ? req.app.locals.baseurl + 'admin/pdf/' + orderDetailsList[i].invoiceNo : null,
                            'paymentStatus': orderDetailsList[i].paymentStatus,
                            'shippingMethod': orderDetailsList[i].shippingMethod,
                            'shippingAmount': orderDetailsList[i].shippingAmount,
                            'amountPaid': orderDetailsList[i].amountPaid,
                            'customerName': orderDetailsList[i].customerName,
                            'customerEmail': orderDetailsList[i].customerEmail,
                            'customerMobile': orderDetailsList[i].customerMobile,
                            'billingAddress': orderDetailsList[i].billingAddress,
                            'shippingAddress': orderDetailsList[i].shippingAddress,
                            'shippingCity': orderDetailsList[i].shippingCity,
                            'shippingState': orderDetailsList[i].shippingState,
                            'shippingPin': orderDetailsList[i].shippingPin,
                            'shippingCountry': orderDetailsList[i].shippingCountry,
                            'cancleReason': orderDetailsList[i].cancleReason,
                            'cancleMessage': orderDetailsList[i].cancleMessage,
                            'createdAt': orderDetailsList[i].createdAt,
                            'updatedAt': orderDetailsList[i].paymentDateTime,
                            'avaiableReview': avaiableReview,
                            'orderItemDetails': orderItemDetailsList,
                            'storeAddress': storeDetails && storeDetails.address ? storeDetails.address : null,
                            'remainingTime': (seconds == 0 || seconds > 60) ? 0 : Math.floor(60 - Number(seconds)),
                        });
                    }
                }
                return res.status(200).send({
                    success: true,
                    totalOrderCount: totalOrderCount,
                    details: list,
                    errorNode: {
                        errorCode: 0,
                        errorMsg: "No Error"
                    }
                });
            } else {
                return res.status(200).send({
                    success: false,
                    message: 'Customer not found',
                    errorNode: {
                        errorCode: 1,
                        errorMsg: "Error"
                    }
                });
            }
        } else {
            return res.status(200).send({
                success: false,
                message: 'CustomerId is required',
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Error"
                }
            });
        }
    } catch (error) {
        return res.status(500).send({
            success: false,
            message: "Something went wrong",
            errorNode: {
                errorCode: 1,
                errorMsg: error
            }
        });
    }
};

const cancelOrder = async (req, res, next) => {
    var orderId = req.body.orderId;
    var reason = req.body.reason;
    const platform = req.body.platform ? req.body.platform : '';

    if (orderId && orderId != "") {
        if (reason && reason != "") {
            await models.orders.update({
                orderStatus: "Cancelled",
                cancelReason: reason,
            }, { where: { id: orderId } }).then(async function (order_update) {
                await ubPiper.pushOrderStatus(orderId, 'cancelled', 'customer_cancellation');
                let orderDetails = await models.orders.findOne({ where: { id: orderId, orderStatus: 'Cancelled' } });
                if (orderDetails.assignedDeliveryPartner == 'Yes') {
                    let delivaryTaskDetails = await models.deliveryHistory.findOne({ attributes: ["id", "taskId"], where: { orderId: orderDetails.id, orderNo: orderDetails.orderNo } });
                    if (delivaryTaskDetails.taskId != null) {
                        if (orderDetails.deliveryPartnerName == 'Adloggs') {
                            await deliveryPartner.cancelAdloggsDeliveryPartner(delivaryTaskDetails.taskId);
                        } else if (orderDetails.deliveryPartnerName == 'Pidge') {
                            let delivaryTransactionDetails = await models.deliveryStatusHistory.findOne({ attributes: ["id", "taskId"], where: { taskId: delivaryTaskDetails.taskId, currentStatus: 'Out for Pickup' } });
                            if (delivaryTransactionDetails) {
                                await deliveryPartner.unallocateRider(delivaryTaskDetails.taskId);
                            }
                            await deliveryPartner.cancelDeliveryPartner(delivaryTaskDetails.taskId);
                        }
                    }
                }

                var customerCheck = await models.customers.findOne({ attributes: ['id', 'mobile', 'useNewLoyality'], where: { id: orderDetails.customerId } });
                if (orderDetails.paymentStatus == 'Done' && (orderDetails.paymentMethod == 'RAZORPAY' || orderDetails.paymentMethod == 'Razorpay') && orderDetails.razorpayPaymentId != '' && orderDetails.razorpayPaymentId != null) {
                    let statusCheck = await razorPay.paymentStatusCheck(orderDetails.razorpayPaymentId, orderDetails.orderNo);
                    if (statusCheck && statusCheck.status == 'captured') {
                        await razorPay.refundPayment(orderDetails.razorpayPaymentId, Math.abs(statusCheck.amount), orderDetails.orderNo);
                        let actualAmount = (statusCheck.amount / 100);
                        let templateId = '1707168691575583389';
                        let message = `We have initiated a refund of Rs.${Math.abs(actualAmount)} for ${orderDetails.orderNo} to your original payment mode, which should reflect in 4-7 business days. -Wow! Eats`
                        let countryCode = '91'
                        sendSMS(countryCode, customerCheck.mobile, templateId, message);
                    }
                }
                if (orderDetails.mloyalApplyPointId && orderDetails.mloyalApplyPointId != '' && orderDetails.mloyalApplyPointId != null) {
                    const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { id: orderDetails.mloyalApplyPointId, status: 'Executed' } });
                    if (mloyalApplyPoints) {
                        if (customerCheck.useNewLoyality == 'Yes') {
                            var reversePoint = await mloyal.mloyalReversPointsNew(customerCheck.mobile, mloyalApplyPoints.points, mloyalApplyPoints.createdAt, mloyalApplyPoints.refBillNo, mloyalApplyPoints.storeCode);
                        }
                        if (reversePoint && reversePoint.status == true) {
                            await models.mloyalApplyPoints.update({
                                status: "Removed"
                            }, { where: { id: mloyalApplyPoints.id } })
                            let templateId = '1707168691575583389';
                            let message = `We have initiated a refund of Rs.${mloyalApplyPoints.points} for ${orderDetails.orderNo} to your Wow! Eats Wallet, which should reflect in 5-10 mins. -Wow! Eats`
                            let countryCode = '91'
                            sendSMS(countryCode, customerCheck.mobile, templateId, message);
                        }
                    }
                };
                const timestamp = Math.floor(new Date().getTime() / 1000.0);
                const action = 'Click_Cancel_Order';
                const attributes = {
                    cancel_status: 'Cancelled',
                    Brand: 'Wow! Eats'
                };
                const platform = 'Android';
                const appVersion = '1.2.3';
                const currentTime = timestamp;
                const userTimezoneOffset = 1800;
                await moengageNotification.sendEventData(customerCheck.id, action, attributes, platform, appVersion, currentTime, userTimezoneOffset)
                if (customerCheck.useNewLoyality == 'Yes') {
                    await mloyal.cancelBilling(customerCheck.mobile, orderDetails.orderNo);
                }

                res.status(200).send({
                    success: true,
                    message: 'Order successfully cancelled.',
                    errorNode: {
                        errorCode: 0,
                        errorMsg: "Order successfully cancelled."
                    }
                });
            });
        } else {
            res.status(400).send({
                success: false,
                message: 'Cancel Reason is required',
                errorNode: {
                    errorCode: 0,
                    errorMsg: "Cancel Reason is required"
                }
            });
        }
    } else {
        res.status(400).send({
            success: false,
            message: 'Order Id is required',
            errorNode: {
                errorCode: 0,
                errorMsg: "Order Id is required"
            }
        });
    }
};

const orderDetails = async (req, res) => {
    var orderId = req.body.orderId;
    const platform = req.body.platform ? req.body.platform : '';
    let token = req.headers["token"];

    try {
        jwt.verify(token, SECRET, async (err, decoded) => {
            console.log(err);
            if (err) {
                res.json("Invalid Token");
            } else {

                if (orderId && orderId != '') {
                    var list = [];
                    var orderDetails = await models.orders.findOne({ where: { id: orderId } });
                    if (orderDetails) {
                        var itemBaseGrandTotal = 0;
                        var orderItemDetailsList = await models.orderItems.findAll({
                            where: { orderId: orderId },
                            include: [
                                {
                                    model: models.orderAddons,
                                    attributes: ["id", "addonsId", "productId", "price", "title", "vegOnly", "orderItemId", "rootProductId"]
                                }
                            ]
                        });

                        if (orderItemDetailsList.length > 0) {
                            var orderItemList = [];
                            for (var j = 0; j < orderItemDetailsList.length; j++) {
                                let vendorName = null;
                                let brandName = null;
                                let orderItemStatus = null;
                                let orderItemDeliveryDate = null;

                                let orderStatusHistoryProduct = await models.orderStatusHistory.findOne({ attributes: ['id', 'orderStatus', 'message', 'createdAt'], where: { orderId: orderItemDetailsList[j].orderId, productId: orderItemDetailsList[j].productId }, order: [["id", "DESC"]] });
                                orderItemStatus = orderStatusHistoryProduct ? orderStatusHistoryProduct.orderStatus : null;
                                if (orderStatusHistoryProduct && orderStatusHistoryProduct.orderStatus == 'Order Delivered') {
                                    orderItemDeliveryDate = orderStatusHistoryProduct ? moment(orderStatusHistoryProduct.createdAt).format('dd-mmm-yyyy') : null;
                                }
                                itemBaseGrandTotal += Math.abs(orderItemDetailsList[j].totalPrice)
                                orderItemList.push({
                                    'id': orderItemDetailsList[j].id,
                                    'storeId': orderItemDetailsList[j].storeId,
                                    'orderId': orderItemDetailsList[j].orderId,
                                    'productId': orderItemDetailsList[j].productId,
                                    'name': orderItemDetailsList[j].name,
                                    'description': orderItemDetailsList[j].description,
                                    'qty': orderItemDetailsList[j].qty,
                                    'originalPrice': orderItemDetailsList[j].originalPrice,
                                    'discountType': orderItemDetailsList[j].discountType,
                                    'discountPercent': orderItemDetailsList[j].discountPercent,
                                    'discounAamount': orderItemDetailsList[j].discounAamount,
                                    'price': orderItemDetailsList[j].originalPrice,
                                    'totalPrice': orderItemDetailsList[j].totalPrice,
                                    'gst': orderItemDetailsList[j].gst,
                                    'gstAmount': orderItemDetailsList[j].gstAmount,
                                    'shippingAmount': orderItemDetailsList[j].shippingAmount,
                                    'courierAwbNo': orderItemDetailsList[j].courierAwbNo,
                                    'courierWebsiteLink': orderItemDetailsList[j].courierWebsiteLink,
                                    'courierContactNo': orderItemDetailsList[j].courierContactNo,
                                    'expectedDeliveryInDays': orderItemDetailsList[j].expectedDeliveryInDays,
                                    "brandName": brandName,
                                    "vendorName": vendorName,
                                    "deliveredDate": orderItemDeliveryDate,
                                    "orderStatus": orderItemStatus,
                                    "orderAdons": orderItemDetailsList[j].orderAdons ? orderItemDetailsList[j].orderAdons : []
                                });
                            }
                        }
                        var storeDetails = await models.stores.findOne({ where: { id: orderDetails.storeId } });
                        var brandDetails = await models.client.findOne({ attributes: ['id', 'name', 'image'], where: { id: storeDetails.clientId } });

                        let openStore = true;
                        if (storeDetails && storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
                            if (storeDetails.status == 'Yes') {
                                let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
                                if (checkStoreTime && checkStoreTime == true) {
                                    openStore = true;
                                } else {
                                    openStore = false;
                                }
                            } else {
                                openStore = false;
                            }
                        }
                        storeDetails.openStore = openStore;
                        let image = '';
                        if (brandDetails.id == 1) {
                            image = 'wowmomo.jpg';
                        } else if (brandDetails.id == 2) {
                            image = 'wowchaina.jpg';
                        } else if (brandDetails.id == 4) {
                            image = 'wowchicken.jpg';
                        } else if (brandDetails.id == 11) {
                            image = 'wowkulfi.jpg';
                        }

                        let discountAmount = 0;//cartOriginalPrice - cartTotalPrice;
                        if (orderDetails.couponCode && orderDetails.couponCode != '' && orderDetails.couponCode != null && orderDetails.discountAmount != null && orderDetails.discountAmount != '') {
                            discountAmount = orderDetails.discountAmount;
                        };
                        let pointDetails = '';
                        if (orderDetails.mloyalApplyPointId && orderDetails.mloyalApplyPointId != '' && orderDetails.mloyalApplyPointId != null) {
                            pointDetails = await models.mloyalApplyPoints.findOne({ where: { id: orderDetails.mloyalApplyPointId } });
                        }

                        let deliveryDetails = await models.deliveryHistory.findOne({ where: { orderId: orderId, orderNo: orderDetails.orderNo } });
                        if (deliveryDetails && deliveryDetails.taskId != '') {
                            var deliveryStatusHistory = await models.deliveryStatusHistory.findOne({ where: { taskId: deliveryDetails.taskId, currentStatus: 'Out for Pickup' } });
                        }
                        let isDeliveryPartnerAssign = 'No';
                        if (deliveryStatusHistory) {
                            isDeliveryPartnerAssign = 'Yes';
                        }

                        var seconds = 0;
                        if (orderDetails.paymentDateTime != '' && orderDetails.paymentDateTime != null) {
                            seconds = (new Date().getTime() - (orderDetails.paymentDateTime).getTime()) / 1000;
                        }
                        let deliveryOtp = null;
                        if (orderDetails.paymentStatus == 'Done' && orderDetails.orderType == 'Delivery' && orderDetails.delivery_otp && orderDetails.orderStatus !== 'Cancelled' && orderDetails.orderStatus !== 'Order Delivered') {
                            deliveryOtp = orderDetails.delivery_otp;
                        }
                        list.push({
                            'id': orderDetails.id,
                            'storeId': orderDetails.storeId,
                            'brandName': brandDetails ? brandDetails.name : null,
                            'brandImage': image ? `${req.app.locals.adminbaseurl}client/${image}` : `${req.app.locals.adminbaseurl}noimage.png`,
                            'orderNo': orderDetails.orderNo,
                            'orderStatus': orderDetails.orderStatus,
                            'isDeliveryPartnerAssign': isDeliveryPartnerAssign,
                            'deliveryOtp': deliveryOtp,
                            'orderType': orderDetails.orderType,
                            'paymentStatus': orderDetails.paymentStatus,
                            'tax': orderDetails.tax,
                            'packingCharges': orderDetails.charge,
                            'cartTotalShippingPrice': orderDetails.shippingAmount,
                            'discountCoupon': orderDetails.couponCode,
                            'couponDiscount': discountAmount,
                            'mloyalApplyPoint': pointDetails ? pointDetails.points : 0,
                            'shippingMethod': orderDetails.shippingMethod,
                            'shippingAmount': orderDetails.shippingAmount,
                            'amountPaid': itemBaseGrandTotal.toFixed(2),
                            'customerName': orderDetails.customerName,
                            'customerEmail': orderDetails.customerEmail,
                            'customerMobile': orderDetails.customerMobile,
                            'billingAddress': orderDetails.billingAddress,
                            'shippingAddress': orderDetails.shippingAddress,
                            'shippingCity': orderDetails.shippingCity,
                            'shippingState': orderDetails.shippingState,
                            'shippingPin': orderDetails.shippingPin,
                            'shippingCountry': orderDetails.shippingCountry,
                            'cancleReason': orderDetails.cancleReason,
                            'cancleMessage': orderDetails.cancleMessage,
                            'orderDate&Time': orderDetails.createdAt,
                            'updatedAt': orderDetails.paymentDateTime,
                            'remainingTime': (seconds == 0 || seconds > 60) ? 0 : Math.floor(60 - Number(seconds)),
                            'productDetails': orderItemList,
                            'storeDetails': storeDetails
                        });
                        return res.status(200).send({ data: { success: true, details: list[0], message: 'Order details found' }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        return res.status(200).send({ data: { success: false, details: {}, message: 'Order not found' }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, message: 'Order id is required' }, errorNode: { errorCode: 1, errorMsg: "Error" } });
                }
            }
        });
    } catch (error) {
        return res.status(500).send({ data: { success: false, message: "Something went wrong" }, errorNode: { errorCode: 1, errorMsg: error } });
    }
};

const orderDetailsNew = async (req, res) => {
    var orderId = req.body.orderId;
    const platform = req.body.platform ? req.body.platform : '';
    let token = req.headers["token"];

    try {
        jwt.verify(token, SECRET, async (err, decoded) => {
            console.log(err);
            if (err) {
                res.json("Invalid Token");
            } else {

                if (orderId && orderId != '') {
                    var list = [];
                    var orderDetails = await models.orders.findOne({ where: { id: orderId } });
                    if (orderDetails) {
                        var itemBaseGrandTotal = 0;
                        var orderItemDetailsList = await models.orderItems.findAll({
                            where: { orderId: orderId },
                            include: [
                                {
                                    model: models.orderAddons,
                                    attributes: ["id", "addonsId", "productId", "price", "title", "vegOnly", "orderItemId", "rootProductId"]
                                }
                            ]
                        });

                        if (orderItemDetailsList.length > 0) {
                            var orderItemList = [];
                            for (var j = 0; j < orderItemDetailsList.length; j++) {
                                let vendorName = null;
                                let brandName = null;
                                let orderItemStatus = null;
                                let orderItemDeliveryDate = null;

                                let orderStatusHistoryProduct = await models.orderStatusHistory.findOne({ attributes: ['id', 'orderStatus', 'message', 'createdAt'], where: { orderId: orderItemDetailsList[j].orderId, productId: orderItemDetailsList[j].productId }, order: [["id", "DESC"]] });
                                orderItemStatus = orderStatusHistoryProduct ? orderStatusHistoryProduct.orderStatus : null;
                                if (orderStatusHistoryProduct && orderStatusHistoryProduct.orderStatus == 'Order Delivered') {
                                    orderItemDeliveryDate = orderStatusHistoryProduct ? moment(orderStatusHistoryProduct.createdAt).format('dd-mmm-yyyy') : null;
                                }
                                itemBaseGrandTotal += Math.abs(orderItemDetailsList[j].totalPrice)
                                orderItemList.push({
                                    'id': orderItemDetailsList[j].id,
                                    'storeId': orderItemDetailsList[j].storeId,
                                    'orderId': orderItemDetailsList[j].orderId,
                                    'productId': orderItemDetailsList[j].productId,
                                    'name': orderItemDetailsList[j].name,
                                    'description': orderItemDetailsList[j].description,
                                    'qty': orderItemDetailsList[j].qty,
                                    'originalPrice': orderItemDetailsList[j].originalPrice,
                                    'discountType': orderItemDetailsList[j].discountType,
                                    'discountPercent': orderItemDetailsList[j].discountPercent,
                                    'discounAamount': orderItemDetailsList[j].discounAamount,
                                    'price': orderItemDetailsList[j].price,
                                    'totalPrice': orderItemDetailsList[j].totalPrice,
                                    'gst': orderItemDetailsList[j].gst,
                                    'gstAmount': orderItemDetailsList[j].gstAmount,
                                    'shippingAmount': orderItemDetailsList[j].shippingAmount,
                                    'courierAwbNo': orderItemDetailsList[j].courierAwbNo,
                                    'courierWebsiteLink': orderItemDetailsList[j].courierWebsiteLink,
                                    'courierContactNo': orderItemDetailsList[j].courierContactNo,
                                    'expectedDeliveryInDays': orderItemDetailsList[j].expectedDeliveryInDays,
                                    "brandName": brandName,
                                    "vendorName": vendorName,
                                    "deliveredDate": orderItemDeliveryDate,
                                    "orderStatus": orderItemStatus,
                                    "orderAdons": orderItemDetailsList[j].orderAdons ? orderItemDetailsList[j].orderAdons : []
                                });
                            }
                        }
                        var storeDetails = await models.stores.findOne({ where: { id: orderDetails.storeId } });
                        var brandDetails = await models.client.findOne({ attributes: ['id', 'name', 'image'], where: { id: storeDetails.clientId } });

                        let image = '';
                        if (brandDetails.id == 1) {
                            image = 'wowmomo.jpg';
                        } else if (brandDetails.id == 2) {
                            image = 'wowchaina.jpg';
                        } else if (brandDetails.id == 4) {
                            image = 'wowchicken.jpg';
                        } else if (brandDetails.id == 11) {
                            image = 'wowkulfi.jpg';
                        }

                        let discountAmount = 0;//cartOriginalPrice - cartTotalPrice;
                        if (orderDetails.couponCode && orderDetails.couponCode != '' && orderDetails.couponCode != null && orderDetails.discountAmount != null && orderDetails.discountAmount != '') {
                            discountAmount = orderDetails.discountAmount;
                        };
                        let pointDetails = '';
                        if (orderDetails.mloyalApplyPointId && orderDetails.mloyalApplyPointId != '' && orderDetails.mloyalApplyPointId != null) {
                            pointDetails = await models.mloyalApplyPoints.findOne({ where: { id: orderDetails.mloyalApplyPointId } });
                        }

                        let deliveryDetails = await models.deliveryHistory.findOne({ where: { orderId: orderId, orderNo: orderDetails.orderNo } });
                        if (deliveryDetails && deliveryDetails.taskId != '') {
                            var deliveryStatusHistory = await models.deliveryStatusHistory.findOne({ where: { taskId: deliveryDetails.taskId, currentStatus: 'Out for Pickup' } });
                        }
                        let isDeliveryPartnerAssign = 'No';
                        if (deliveryStatusHistory) {
                            isDeliveryPartnerAssign = 'Yes';
                        }

                        var seconds = 0;
                        if (orderDetails.paymentDateTime != '' && orderDetails.paymentDateTime != null) {
                            seconds = (new Date().getTime() - (orderDetails.paymentDateTime).getTime()) / 1000;
                        }
                        let deliveryOtp = null;
                        if (orderDetails.paymentStatus == 'Done' && orderDetails.orderType == 'Delivery' && orderDetails.delivery_otp && orderDetails.orderStatus !== 'Cancelled' && orderDetails.orderStatus !== 'Order Delivered') {
                            deliveryOtp = orderDetails.delivery_otp;
                        }
                        list.push({
                            'id': orderDetails.id,
                            'storeId': orderDetails.storeId,
                            'brandName': brandDetails ? brandDetails.name : null,
                            'brandImage': image ? `${req.app.locals.adminbaseurl}client/${image}` : `${req.app.locals.adminbaseurl}noimage.png`,
                            'orderNo': orderDetails.orderNo,
                            'orderStatus': orderDetails.orderStatus,
                            'orderType': orderDetails.orderType,
                            'isDeliveryPartnerAssign': isDeliveryPartnerAssign,
                            'deliveryOtp': deliveryOtp,
                            'paymentStatus': orderDetails.paymentStatus,
                            'tax': orderDetails.tax,
                            'packingCharges': orderDetails.charge,
                            'cartTotalShippingPrice': orderDetails.shippingAmount,
                            'discountCoupon': orderDetails.couponCode,
                            'couponDiscount': discountAmount,
                            'mloyalApplyPoint': pointDetails ? pointDetails.points : 0,
                            'shippingMethod': orderDetails.shippingMethod,
                            'shippingAmount': orderDetails.shippingAmount,
                            'amountPaid': itemBaseGrandTotal,
                            'customerName': orderDetails.customerName,
                            'customerEmail': orderDetails.customerEmail,
                            'customerMobile': orderDetails.customerMobile,
                            'billingAddress': orderDetails.billingAddress,
                            'shippingAddress': orderDetails.shippingAddress,
                            'shippingCity': orderDetails.shippingCity,
                            'shippingState': orderDetails.shippingState,
                            'shippingPin': orderDetails.shippingPin,
                            'shippingCountry': orderDetails.shippingCountry,
                            'cancleReason': orderDetails.cancleReason,
                            'cancleMessage': orderDetails.cancleMessage,
                            'orderDate&Time': orderDetails.createdAt,
                            'updatedAt': orderDetails.paymentDateTime,
                            'remainingTime': (seconds == 0 || seconds > 60) ? 0 : Math.floor(60 - Number(seconds)),
                            'productDetails': orderItemList,
                            'storeDetails': storeDetails
                        });
                        return res.status(200).send({ data: { success: true, details: list[0], message: 'Order details found' }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        return res.status(200).send({ data: { success: false, details: {}, message: 'Order not found' }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, message: 'Order id is required' }, errorNode: { errorCode: 1, errorMsg: "Error" } });
                }
            }
        });
    } catch (error) {
        return res.status(500).send({ data: { success: false, message: "Something went wrong" }, errorNode: { errorCode: 1, errorMsg: error } });
    }
};

const appReOrder = async (req, res) => {
    var storeId = req.body.storeId;
    var orderId = req.body.orderId;
    if (storeId && storeId != '' && orderId && orderId != "") {
        var orderDetails = await models.orders.findOne({ attributes: ['id', 'orderNo', 'customerId', 'orderType'], where: { storeId: storeId, id: orderId } });
        if (orderDetails) {
            var customerId = orderDetails.customerId;
            var orderItem = await models.orderItems.findAll({ attributes: ['id', 'orderId', 'configProductId', 'name', 'qty', 'price', 'totalPrice'], where: { storeId: storeId, orderId: orderId } });

            if (orderItem.length > 0) {
                const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, status: "Not Executed" } });
                if (mloyalApply) {
                    await models.mloyalApply.update({
                        status: "Removed"
                    }, { where: { id: mloyalApply.id } });
                }
                const mloyalApplyPoint = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, status: "Not Executed" } });
                if (mloyalApplyPoint) {
                    await models.mloyalApplyPoints.update({
                        status: "Removed"
                    }, { where: { id: mloyalApplyPoint.id } });
                }
                await models.carts.destroy({
                    where: {
                        customerId: customerId,
                        status: "Not Executed"
                    }
                });
                let cartItemArr = [];
                for (let i = 0; i < orderItem.length; i++) {
                    var orderItemId = orderItem[i].id;
                    var productCheck = await models.products.findOne({ attributes: ['id', 'title'], where: { storeId: storeId, title: orderItem[i].name } });
                    if (productCheck) {
                        await models.carts.create({
                            storeId: storeId,
                            customerId: customerId,
                            productId: productCheck.id,
                            orderType: orderDetails.orderType,
                            configProductId: orderItem[i].configProductId ? orderItem[i].configProductId : null,
                            itemQuantity: orderItem[i].qty,
                            status: "Not Executed"
                        }).then(async function (cart) {
                            let addonsArr = await models.orderAddons.findAll({ attributes: ['title'], where: { storeId: storeId, customerId: customerId, orderItemId: orderItemId } });
                            if (addonsArr.length > 0) {
                                for (var i = 0; i < addonsArr.length; i++) {
                                    let addongroups = await models.addongroups.findAll({ attributes: ['id'], where: { storeId: storeId, productId: productCheck.id } });
                                    let addongroupIdsArr = addongroups.map(addGr => addGr.id);
                                    let addonsCheck = await models.addons.findOne({ attributes: ['id'], where: { storeId: storeId, productTitle: addonsArr[i].title, aGroupsId: { [Op.in]: addongroupIdsArr } } });
                                    await models.cartAddonsItem.create({
                                        storeId: storeId,
                                        cartId: cart.id,
                                        customerId: customerId,
                                        addonsId: addonsCheck.id,
                                        productId: null,
                                        rootProductId: productCheck.id,
                                        status: "Not Executed"
                                    })
                                }
                            }
                            cartItemArr.push(
                                cart.id
                            );
                        });
                    }
                }
                if (cartItemArr && cartItemArr.length > 0) {
                    return res.status(200).send({
                        success: true,
                        message: "Previous order item successfully added in your cart",
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                } else {
                    return res.status(200).send({
                        success: false,
                        message: "Item alredy added in your cart",
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                }
            } else {
                return res.status(200).send({
                    success: false,
                    message: "Order item not found",
                    errorNode: {
                        errorCode: 1,
                        errorMsg: "error"
                    }
                });
            }
        } else {
            return res.status(200).send({
                success: false,
                message: "Order not found",
                errorNode: {
                    errorCode: 1,
                    errorMsg: "error"
                }
            });
        }
    } else {
        return res.status(200).send({
            success: false,
            message: "Order Id and storeId is required",
            errorNode: {
                errorCode: 1,
                errorMsg: "error"
            }
        });
    }
};

const preOrderDetails = async (req, res) => {
    const storeId = req.body.storeId;
    const customerId = req.body.customerId;
    const couponCode = req.body.couponCode ? req.body.couponCode : null;
    let list = [];
    let cartTotalPrice = 0;
    let cartTotalShippingPrice = 0;
    let cartOriginalPrice = 0;
    let cartTotalSpecialPrice = 0;
    let couponDiscount = 0;
    let customerTotalCartPrice = 0;
    let customerCouponDetails = [];
    let token = req.headers["token"];

    jwt.verify(token, SECRET, async (err, decoded) => {
        if (err) {
            res.json("Invalid Token");
        } else {
            if (storeId && storeId != "") {
                if (customerId && customerId != "") {
                    var cartItem = await models.carts.findAll({
                        where: { customerId: customerId, storeId: storeId, status: "Not Executed" },
                        include: [
                            {
                                model: models.products,
                                attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice"],
                            },
                            {
                                model: models.service,
                                attributes: ["id", "slug", "name", "shortDescription", "price", "discountedPrice", "image"],
                            },
                        ],
                    });

                    var cartItemCount = await models.carts.findAll({
                        where: { storeId: storeId, customerId: customerId, status: "Not Executed" },
                        attributes: [[Sequelize.literal("DISTINCT `productId`"), "productId"]],
                    });

                    if (cartItem.length > 0) {
                        for (var j = 0; j < cartItem.length; j++) {

                            let productPrice = 0;
                            let itemPrice = 0;
                            let cartItemTitle = '';
                            let cartItemSlug = '';
                            let cartItemSize = '';
                            let cartItemWeight = '';
                            let cartItemShortDescription = '';
                            let cartItemSpecialPrice = '';
                            let cartItemId = '';
                            let cartItemType = '';
                            let cartItemShippingCost = 0;
                            let cartItemThumbnailImages = req.app.locals.baseurl + "admin/category/no_image.jpg";

                            if (cartItem[j].productId && cartItem[j].productId != null && cartItem[j].productId != '') {

                                let productImages = await models.productImages.findOne({ attributes: ["id", "productId", "file", "imageTitle"], where: { productId: cartItem[j].productId, storeId: storeId, isPrimary: "Yes" } });
                                if (productImages && productImages.file && productImages.file) {
                                    cartItemThumbnailImages = productImages.file != "" && productImages.file != null ? req.app.locals.baseurl + "admin/products/image/" + productImages.file : req.app.locals.baseurl + "admin/category/no_image.jpg";
                                }

                                if (cartItem[j].product.specialPrice && cartItem[j].product.specialPrice != null && cartItem[j].product.specialPrice != '' && cartItem[j].product.specialPrice != 0) {
                                    itemPrice = cartItem[j].product.specialPrice;
                                } else {
                                    itemPrice = cartItem[j].product.price ? cartItem[j].product.price : 0;
                                }

                                productPrice = cartItem[j].product.price ? cartItem[j].product.price : 0;
                                cartItemTitle = cartItem[j].product.title ? cartItem[j].product.title : null;
                                cartItemSlug = cartItem[j].product.slug ? cartItem[j].product.slug : null;
                                cartItemWeight = cartItem[j].product.weight ? cartItem[j].product.weight : null;
                                cartItemShortDescription = cartItem[j].product.shortDescription ? cartItem[j].product.shortDescription : 0;
                                cartItemSpecialPrice = cartItem[j].product.specialPrice ? cartItem[j].product.specialPrice : null;
                                cartItemId = cartItem[j].productId ? cartItem[j].productId : null;
                                cartItemType = 'product';

                            } else if (cartItem[j].serviceId && cartItem[j].serviceId != null && cartItem[j].serviceId != '') {

                                if (cartItem[j].configProductId && cartItem[j].configProductId != null && cartItem[j].configProductId != '') {
                                    let servicePriceDetails = await models.servicePrice.findOne({ attributes: ["id", "price", "discountedPrice"], where: { id: cartItem[j].configProductId, storeId: storeId, serviceId: cartItem[j].service.id } });

                                    let configServicePrice = cartItem[j].service.price ? cartItem[j].service.price : 0;
                                    let configServiceSpecialPrice = cartItem[j].service.discountedPrice ? cartItem[j].service.discountedPrice : null;

                                    if (servicePriceDetails) {
                                        if (servicePriceDetails.discountedPrice && servicePriceDetails.discountedPrice != null && servicePriceDetails.discountedPrice != '' && servicePriceDetails.discountedPrice != 0) {
                                            itemPrice = servicePriceDetails.discountedPrice;
                                        } else {
                                            itemPrice = servicePriceDetails.price;
                                        }
                                        configServicePrice = servicePriceDetails.price;
                                        configServiceSpecialPrice = servicePriceDetails.discountedPrice;
                                    }
                                    productPrice = configServicePrice;
                                    cartItemSpecialPrice = configServiceSpecialPrice;

                                } else {
                                    if (cartItem[j].service.discountedPrice && cartItem[j].service.discountedPrice != null && cartItem[j].service.discountedPrice != '' && cartItem[j].service.discountedPrice != 0) {
                                        itemPrice = cartItem[j].service.discountedPrice;
                                    } else {
                                        itemPrice = cartItem[j].service.price ? cartItem[j].service.price : 0;
                                    }
                                    productPrice = cartItem[j].service.price ? cartItem[j].service.price : 0;
                                    cartItemSpecialPrice = cartItem[j].service.discountedPrice ? cartItem[j].service.discountedPrice : 0;
                                }
                                cartItemTitle = cartItem[j].service.name ? cartItem[j].service.name : null;
                                cartItemSlug = cartItem[j].service.slug ? cartItem[j].service.slug : null;
                                cartItemSize = null;
                                cartItemWeight = null;
                                cartItemShortDescription = cartItem[j].service.shortDescription ? cartItem[j].service.shortDescription : null;
                                cartItemId = cartItem[j].serviceId ? cartItem[j].serviceId : null;
                                cartItemType = 'service';
                                cartItemThumbnailImages = (cartItem[j].service.image && cartItem[j].service.image != "" && cartItem[j].service.image != null) ? req.app.locals.baseurl + "admin/service/" + cartItem[j].service.image : req.app.locals.baseurl + "admin/category/no_image.jpg";

                            }

                            if (cartItem[j].itemQuantity >= 1) {
                                var productTotalPrice = (Math.abs(cartItem[j].itemQuantity) * Math.abs(itemPrice)) + cartItemShippingCost;
                                var productOriginalPrice = (Math.abs(cartItem[j].itemQuantity) * Math.abs(productPrice));
                                var productSpecialPrice = (Math.abs(cartItem[j].itemQuantity) * Math.abs(cartItemSpecialPrice));
                            }
                            cartTotalPrice += productTotalPrice;
                            cartTotalShippingPrice += cartItemShippingCost;
                            cartOriginalPrice += productOriginalPrice;
                            cartTotalSpecialPrice += productSpecialPrice;

                            customerTotalCartPrice = cartTotalPrice;
                            if (couponCode && couponCode != null && couponCode != '') {
                                if (customerCouponDetails.length > 0 && customerCouponDetails[0].discountedPrice != 0) {
                                    customerTotalCartPrice = customerCouponDetails[0].offerPrice;
                                    couponDiscount = customerCouponDetails[0].discountedPrice;
                                }
                            }

                            list.push({
                                cartId: cartItem[j].id,
                                customerId: cartItem[j].customerId,
                                itemQuantity: cartItem[j].itemQuantity,
                                status: cartItem[j].status,
                                id: cartItemId,
                                title: cartItemTitle,
                                slug: cartItemSlug,
                                weight: cartItemWeight,
                                shortDescription: cartItemShortDescription,
                                specialPrice: cartItemSpecialPrice,
                                price: Math.trunc(Number(productPrice)),
                                thumbnailImages: cartItemThumbnailImages,
                                productTotalPrice: productTotalPrice,
                                type: cartItemType,
                            });
                        }

                        res.status(200).send({ success: true, details: list, cartTotalPrice: cartTotalPrice, cartItemCount: cartItemCount.length, cartTotalShippingPrice: cartTotalShippingPrice, cartOriginalPrice: cartOriginalPrice, CartDiscount: cartOriginalPrice - cartTotalPrice, cartTotalSpecialPrice: cartTotalSpecialPrice, couponDiscount: couponDiscount, couponAppliedPrice: customerTotalCartPrice, customerCouponDetails: customerCouponDetails, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        res.status(200).send({ success: false, details: [], message: "Your cart is empty", cartItemCount: cartItemCount.length, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ success: false, message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
                }
            } else {
                res.status(200).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
            }
        }
    });
};

const updateShadowfaxOrderStatus = async (req, res) => {
    const taskId = req.body.sfx_order_id;
    const currentStatus = req.body.order_status;
    const requestDateTime = req.body.allot_time;
    const pickupEta = req.body.pickup_eta ? req.body.pickup_eta : null;
    const dropoffEta = req.body.drop_eta ? req.body.drop_eta : null;
    const runnerName = req.body.rider_name ? req.body.rider_name : null;
    const runnerPhoneNumber = req.body.rider_contact ? req.body.rider_contact : null;
    const runnerLat = req.body.rider_latitude ? req.body.rider_latitude : null;
    const runnerLng = req.body.rider_longitude ? req.body.rider_longitude : null;

    try {
        let taskIdCheck = await models.deliveryHistory.findOne({ attributes: ['id', 'taskId', 'orderId', 'orderNo'], where: { taskId: taskId } });
        if (taskIdCheck) {
            let orderDetails = await models.orders.findOne({ attributes: ['id', 'customerName', 'customerMobile'], where: { id: taskIdCheck.orderId, orderNo: taskIdCheck.orderNo } });
            let customerMobile = orderDetails.customerMobile;
            let status = "";
            if (currentStatus == 'ACCEPTED') {
                status = 'Looking For Delivery Partner';
            } else if (currentStatus == 'ALLOTTED') {
                status = 'Partner Assigned';
            } else if (currentStatus == 'ARRIVED') {
                status = 'Reached For Pickup';
                whatsappSMS.riderAcceptTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);
            } else if (currentStatus == 'DISPATCHED') {
                status = 'Pickup Complete';
                let templateId = '1707168691568007306';
                let message = `Wow! Eats: Your delivery partner has picked up your order. It'll be at your doorstep soon!`
                let countryCode = '91'
                sendSMS(countryCode, customerMobile, templateId, message);
                whatsappSMS.riderPicksTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);
            } else if (currentStatus == 'ARRIVED_CUSTOMER_DOORSTEP') {
                status = 'Reached For Delivery';
            } else if (currentStatus == 'DELIVERED') {
                status = 'Delivered';
                let templateId = '1707168691572682871';
                let message = `Wow! Eats: Your order has been delivered! Enjoy your tasty meal and share your feedback.`
                let countryCode = '91'
                sendSMS(countryCode, customerMobile, templateId, message);
                whatsappSMS.riderDeliverTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);
            } else if (currentStatus == 'CANCELLED') {
                status = 'Cancelled';
                let templateId = '1707168691575583389';
                let message = `Wow! Eats: We're sorry for the inconvenience. Refund initiation for your order is in progress.`
                let countryCode = '91'
                sendSMS(countryCode, customerMobile, templateId, message);
            } else if (currentStatus == 'RETURNED_TO_SELLER') {
                status = 'The SKU items of the order or the cod amount has been returned to the seller. ';
            } else if (currentStatus == 'UNDELIVERED') {
                status = 'In the case of Milk Run Delivery Model, instead of  `CANCELLED_BY_CUSTOMER  `, below `UNDELIVERED` will be passed.';
            }
            await models.deliveryStatusHistory.create({
                taskId: taskId,
                currentStatus: status,
                requestDateTime: moment(requestDateTime).format('YYYY-MM-DDTHH:mm:ss'),
                pickupEta: pickupEta,
                dropoffEta: dropoffEta,
                runnerName: runnerName,
                runnerPhoneNumber: runnerPhoneNumber,
                runnerLat: runnerLat,
                runnerLng: runnerLng,
                createdAt: Date.now()
            }).then(async function (order) {
                return res.status(200).send({ success: true, message: "Update Successfully", errorNode: { errorCode: 0, errorMsg: "Update Successfully" } });
            })
        } else {
            return res.status(200).send({ success: false, message: "Task Id is invalid", errorNode: { errorCode: 1, errorMsg: "Task Id is invalid" } });
        }
    } catch (error) {
        console.log("error---" + JSON.stringify(error));
        return res.status(500).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
    }

};

const updateOrderStatus = async (req, res) => {
    const taskId = req.body.id;
    const orderNo = req.body.dd_channel.order_id;
    const referenceId = req.body.reference_id;
    const status = req.body.status;

    logger.Logger.pidgeDeliveryStatusUpdate(`Updating status for Task Id: ${taskId} and status: ${status}-------` + JSON.stringify(req.body));

    try {
        let taskIdCheck = await models.deliveryHistory.findOne({ attributes: ['id', 'taskId', 'orderId', 'orderNo'], where: { taskId: taskId, orderNo: orderNo } });
        if (taskIdCheck) {
            let orderDetails = await models.orders.findOne({ attributes: ['id', 'orderNo', 'customerName', 'customerId', 'customerMobile', 'amountPaid', 'tax', 'shippingAmount'], where: { id: taskIdCheck.orderId, orderNo: taskIdCheck.orderNo } });
            if (status == 'fulfilled' || status == 'completed') {
                let integrationCheck = await models.integration.findOne({ where: { slug: 'push-order-to-urbanpiper' } });

                if (req.body.fulfillment && req.body.fulfillment.status != '') {
                    let customerMobile = orderDetails.customerMobile;
                    var currentStatus = req.body.fulfillment.status;
                    let status = "";
                    let runnerName = req.body.fulfillment.rider ? req.body.fulfillment.rider.name : "";
                    let runnerMobile = req.body.fulfillment.rider ? req.body.fulfillment.rider.mobile : "";
                    let dropOtp = req.body.fulfillment.drop ? req.body.fulfillment.drop.otp : null;
                    const requestDateTime = req.body.fulfillment.updated_at;


                    if (currentStatus == 'CREATED') {
                        status = 'Looking For Delivery Partner';
                    } else if (currentStatus == 'OUT_FOR_PICKUP') {
                        let trackCode = req.body.fulfillment.track_code;
                        let trackingLink = `https://t.pidge.in/?t=${trackCode}`
                        status = 'Out for Pickup';
                        if (integrationCheck && integrationCheck.status == 'Active') {
                            let data = {
                                "platform_order_id": orderDetails.orderNo,
                                "status": "ASSIGNED",
                                "rider_data": {
                                    "rider_name": runnerName,
                                    "rider_phone_number": runnerMobile
                                }
                            }
                            await ubPiper.pushRiderData(orderDetails.id, data);
                        }
                        await models.orders.update({
                            orderStatus: 'Awaiting Pickup'
                        }, { where: { id: orderDetails.id } });
                        await models.orderStatusHistory.create({
                            orderStatus: 'Awaiting Pickup',
                            orderId: orderDetails.id
                        })
                        whatsappSMS.riderAcceptTheOrderSms(orderDetails.customerMobile, orderDetails.customerName, trackingLink);
                    } else if (currentStatus == 'REACHED_PICKUP') {
                        status = 'Reached For Pickup';
                        if (integrationCheck && integrationCheck.status == 'Active') {
                            let data = {
                                "platform_order_id": orderDetails.orderNo,
                                "status": "AT-STORE",
                                "rider_data": {
                                    "rider_name": runnerName,
                                    "rider_phone_number": runnerMobile
                                }
                            }
                            await ubPiper.pushRiderData(orderDetails.id, data);
                        }
                    } else if (currentStatus == 'PICKED_UP') {
                        status = 'Pickup Complete';
                        const appId = "JM148M7Y50DZSRAUPHZ80YC6";
                        const campaignName = "Delivery Tracking" + orderDetails.orderNo;
                        const apiSecret = "J246NK1TOBAC";

                        const payload = {
                            ANDROID: {
                                message: "Your meal is on the way! 🚴‍♂️ Track your delivery and get ready to indulge.",
                                title: "Delivery Tracking"
                            },
                            IOS: {
                                message: "Your meal is on the way! 🚴‍♂️ Track your delivery and get ready to indulge.",
                                title: "Delivery Tracking"
                            },
                            WEB: {
                                message: "Your meal is on the way! 🚴‍♂️ Track your delivery and get ready to indulge.",
                                title: "Delivery Tracking",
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
                        await models.orders.update({
                            orderStatus: 'Out For Delivery'
                        }, { where: { id: orderDetails.id } });
                        await models.orderStatusHistory.create({
                            orderStatus: 'Out For Delivery',
                            orderId: orderDetails.id
                        })
                        let templateId = '1707168691568007306';
                        let message = `Wow! Eats: Your delivery partner has picked up your order. It'll be at your doorstep soon!`
                        let countryCode = '91'
                        sendSMS(countryCode, customerMobile, templateId, message);
                    } else if (currentStatus == 'OUT_FOR_DELIVERY') {
                        let trackCode = req.body.fulfillment.track_code;
                        let trackingLink = `https://t.pidge.in/?t=${trackCode}`
                        status = 'Start For Delivery';
                        const appId = "JM148M7Y50DZSRAUPHZ80YC6";
                        const campaignName = "Delivery Tracking" + orderDetails.orderNo;
                        const apiSecret = "J246NK1TOBAC";

                        const payload = {
                            ANDROID: {
                                message: "Your meal is on the way! 🚴‍♂️ Track your delivery and get ready to indulge.",
                                title: "Delivery Tracking"
                            },
                            IOS: {
                                message: "Your meal is on the way! 🚴‍♂️ Track your delivery and get ready to indulge.",
                                title: "Delivery Tracking"
                            },
                            WEB: {
                                message: "Your meal is on the way! 🚴‍♂️ Track your delivery and get ready to indulge.",
                                title: "Delivery Tracking",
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
                        if (integrationCheck && integrationCheck.status == 'Active') {
                            let data = {
                                "platform_order_id": orderDetails.orderNo,
                                "status": "OUT-FOR-DELIVERY",
                                "rider_data": {
                                    "rider_name": runnerName,
                                    "rider_phone_number": runnerMobile
                                }
                            }
                            await ubPiper.pushRiderData(orderDetails.id, data);
                        }
                        let templateId = '1707168691564457581';
                        let message = `Wow! Eats: Great news! Your delivery partner is on the way. Get ready to enjoy your meal!`
                        let countryCode = '91'
                        sendSMS(countryCode, customerMobile, templateId, message);
                        whatsappSMS.riderPicksTheOrderSms(orderDetails.customerMobile, orderDetails.customerName, trackingLink);
                    } else if (currentStatus == 'REACHED_DELIVERY') {
                        status = 'Reached For Delivery';
                        await models.orders.update({
                            orderStatus: 'Order Arrived'
                        }, { where: { id: orderDetails.id } });
                        await models.orderStatusHistory.create({
                            orderStatus: 'Order Arrived',
                            orderId: orderDetails.id
                        })
                    } else if (currentStatus == 'DELIVERED') {
                        var customerCheck = await models.customers.findOne({ attributes: ['id', 'mobile', 'useNewLoyality', 'referredBy'], where: { id: orderDetails.customerId } });
                        let storeCode = 'MOB_001';
                        if (orderDetails.platform != 'android') {
                            storeCode = 'WEB_001';
                        }
                        await referralCashback.cashbackCheck(orderDetails.customerId);
                        status = 'Delivered';
                        if (integrationCheck && integrationCheck.status == 'Active') {
                            let data = {
                                "platform_order_id": orderDetails.orderNo,
                                "status": "DELIVERED",
                                "rider_data": {
                                    "rider_name": runnerName,
                                    "rider_phone_number": runnerMobile
                                }
                            }
                            await ubPiper.pushRiderData(orderDetails.id, data);
                        }
                        await models.orders.update({
                            orderStatus: 'Order Delivered',
                            isCompleted: true
                        }, { where: { id: orderDetails.id } });
                        await models.orderStatusHistory.create({
                            orderStatus: 'Order Delivered',
                            orderId: orderDetails.id
                        })
                        let templateId = '1707168691572682871';
                        let message = `Wow! Eats: Your order has been delivered! Enjoy your tasty meal and share your feedback.`
                        let countryCode = '91'
                        sendSMS(countryCode, customerMobile, templateId, message);
                        whatsappSMS.riderDeliverTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);

                        if (customerCheck) {
                            let orderAmount = parseFloat(orderDetails.amountPaid).toFixed(2);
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
                                        }, { where: { id: orderDetails.id } });
                                        await mloyal.mloyalAddCustomerPointsNew(customerCheck.mobile, bonusPoints, storeCode, 'Order delivery cashback', orderDetails.id, expiryDate, 'Order Cashback');
                                    }
                                    let message = `Woohoo! Rs.${bonusPoints} added to your wallet! Use it on orders Rs.200+ on Wow Eats App today. For details, call 9836198361. T%26C*`;
                                    sendSMS('91', customerCheck.mobile, '1707172112513547266', message);
                                }
                            }
                        }
                    }
                    if (dropOtp != null) {
                        await models.orders.update({
                            delivery_otp: dropOtp
                        }, { where: { id: orderDetails.id } });
                    }

                    await models.deliveryStatusHistory.create({
                        taskId: taskId,
                        deliveryPartnerName: req.body.fulfillment.channel ? req.body.fulfillment.channel.name : "",
                        currentStatus: status,
                        requestDateTime: moment(requestDateTime).format('YYYY-MM-DDTHH:mm:ss'),
                        runnerName: runnerName,
                        runnerPhoneNumber: runnerMobile,
                        createdAt: Date.now()
                    }).then(async function (order) {
                        return res.status(200).send({ success: true, message: "Update Successfully", errorNode: { errorCode: 0, errorMsg: "Update Successfully" } });
                    });

                }
            } else if (status == 'cancelled' || status == 'pending') {

                let updatedStatus = "";
                if (status == 'pending' && (req.body.fulfillment.status == 'CANCELLED' || req.body.fulfillment.status == 'cancelled')) {
                    updatedStatus = 'Cancelled';
                } else if (status == 'cancelled') {
                    updatedStatus = 'Cancelled';
                }
                if (updatedStatus != '') {
                    let deliveryPartnerDetails = await models.deliveryStatusHistory.findOne({ where: { taskId: taskId }, order: [["id", "DESC"]] });
                    let checkDeliveryStatus = await models.deliveryStatusHistory.findOne({ where: { taskId: taskId, currentStatus: 'Delivered' } });
                    if (checkDeliveryStatus) {
                        return res.status(200).send({ success: true, message: "Update Successfully", errorNode: { errorCode: 0, errorMsg: "Update Successfully" } });
                    } else {
                        await models.deliveryStatusHistory.create({
                            taskId: taskId,
                            deliveryPartnerName: deliveryPartnerDetails.deliveryPartnerName,
                            currentStatus: updatedStatus,
                            requestDateTime: moment(req.body.updated_at).format('YYYY-MM-DDTHH:mm:ss'),
                            runnerName: "",
                            runnerPhoneNumber: "",
                            createdAt: Date.now()
                        }).then(async function (order) {
                            if (integrationCheck && integrationCheck.status == 'Active') {
                                let data = {
                                    "platform_order_id": orderDetails.orderNo,
                                    "status": "CANCELLED",
                                    "rider_data": {
                                        "rider_name": deliveryPartnerDetails.runnerName,
                                        "rider_phone_number": deliveryPartnerDetails.runnerPhoneNumber
                                    }
                                }
                                await ubPiper.pushRiderData(orderDetails.id, data);
                            }
                            return res.status(200).send({ success: true, message: "Update Successfully", errorNode: { errorCode: 0, errorMsg: "Update Successfully" } });
                        })
                    }
                }
            }
        } else {
            return res.status(200).send({ success: false, message: "Order status not fulfilled", errorNode: { errorCode: 1, errorMsg: "Order status not fulfilled" } });
        }
    } catch (error) {
        return res.status(500).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
    }
};

const trackOrder = async (req, res) => {
    const orderId = req.body.orderId;
    const orderNo = req.body.orderNo;

    try {
        let taskIdCheck = await models.deliveryHistory.findOne({ attributes: ['id', 'taskId'], where: { orderId: orderId, orderNo: orderNo } });
        if (taskIdCheck) {
            let orderDetails = await models.orders.findOne({ where: { id: orderId, orderNo: orderNo } });
            let deliveryStatusHistory = await models.deliveryStatusHistory.findOne({ where: { taskId: taskIdCheck.taskId }, order: [["id", "DESC"]] });
            if (orderDetails && orderDetails.assignedDeliveryPartner == 'Yes' && deliveryStatusHistory.runnerName != '' && deliveryStatusHistory.runnerPhoneNumber != '') {
                let storeDetails = await models.stores.findOne({ where: { id: orderDetails.storeId } });
                if (storeDetails) {
                    var options = {
                        method: 'GET',
                        maxBodyLength: Infinity,
                        url: `https://api.pidge.in/v1.0/store/channel/vendor/order/${taskIdCheck.taskId}/fulfillment/tracking`,
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': await generatePidgeJWTKey()
                        }
                    };

                    await axios(options).then(async function (response) {
                        if (response && response.data && response.data.data) {
                            await models.deliveryStatusHistory.update({
                                runnerLat: response.data.data.location.latitude,
                                runnerLng: response.data.data.location.longitude
                            }, { where: { id: deliveryStatusHistory.id } }).then(async function (data) {
                                var resData = {
                                    "shippingLat": orderDetails.shippingLat,
                                    "shippingLng": orderDetails.shippingLng,
                                    "storeLat": storeDetails.latitude,
                                    "storeLng": storeDetails.longitude,
                                    "deliveryPartnerDetails": {
                                        "riderName": deliveryStatusHistory.runnerName,
                                        "riderMobile": deliveryStatusHistory.runnerPhoneNumber,
                                        "status": orderDetails.orderStatus,
                                        "location": {
                                            "latitude": response.data.data.location.latitude,
                                            "longitude": response.data.data.location.longitude
                                        }
                                    }
                                }
                                return res.status(200).send({
                                    success: true,
                                    data: resData,
                                    errorNode: {
                                        errorCode: 0,
                                        errorMsg: "No Error"
                                    }
                                });
                            });
                        } else {
                            let deliveryPartnerDetails = await models.deliveryStatusHistory.findOne({ where: { id: deliveryStatusHistory.id } });
                            if (deliveryPartnerDetails) {
                                var resData = {
                                    "shippingLat": orderDetails.shippingLat,
                                    "shippingLng": orderDetails.shippingLng,
                                    "storeLat": storeDetails.latitude,
                                    "storeLng": storeDetails.longitude,
                                    "deliveryPartnerDetails": {
                                        "riderName": deliveryPartnerDetails.runnerName,
                                        "riderMobile": deliveryPartnerDetails.runnerPhoneNumber,
                                        "status": orderDetails.orderStatus,
                                        "location": {
                                            "latitude": deliveryPartnerDetails.runnerLat,
                                            "longitude": deliveryPartnerDetails.runnerLng
                                        }
                                    }
                                }
                                return res.status(200).send({
                                    success: true,
                                    data: resData,
                                    errorNode: {
                                        errorCode: 0,
                                        errorMsg: "No Error"
                                    }
                                });
                            }
                        }
                    }).catch(async function (error) {
                        let deliveryPartnerDetails = await models.deliveryStatusHistory.findOne({ where: { id: deliveryStatusHistory.id } });
                        if (deliveryPartnerDetails) {
                            var resData = {
                                "shippingLat": orderDetails.shippingLat,
                                "shippingLng": orderDetails.shippingLng,
                                "storeLat": storeDetails.latitude,
                                "storeLng": storeDetails.longitude,
                                "deliveryPartnerDetails": {
                                    "riderName": deliveryPartnerDetails.runnerName,
                                    "riderMobile": deliveryPartnerDetails.runnerPhoneNumber,
                                    "status": orderDetails.orderStatus,
                                    "location": {
                                        "latitude": deliveryPartnerDetails.runnerLat,
                                        "longitude": deliveryPartnerDetails.runnerLng
                                    }
                                }
                            }
                            return res.status(200).send({
                                success: true,
                                data: resData,
                                errorNode: {
                                    errorCode: 0,
                                    errorMsg: "No Error"
                                }
                            });
                        }
                    });
                } else {
                    return res.status(200).send({
                        success: false,
                        message: "Store not found",
                        errorNode: {
                            errorCode: 1,
                            errorMsg: "Store not found"
                        }
                    });
                }
            } else {
                return res.status(200).send({
                    success: false,
                    message: "Partner not assigned",
                    errorNode: {
                        errorCode: 1,
                        errorMsg: "Partner not assigned"
                    }
                });
            }
        } else {
            return res.status(200).send({
                success: false,
                message: "Partner not assigned",
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Partner not assigned"
                }
            });
        }
    } catch (error) {
        return res.status(500).send({
            success: false,
            message: "Something went wrong",
            errorNode: {
                errorCode: 1,
                errorMsg: error
            }
        });
    }
};

const trackOrderTest = async (req, res) => {
    const orderId = req.body.orderId;
    const orderNo = req.body.orderNo;

    try {
        let taskIdCheck = await models.deliveryHistory.findOne({ attributes: ['id', 'taskId'], where: { orderId: orderId, orderNo: orderNo } });
        if (taskIdCheck) {
            let orderDetails = await models.orders.findOne({ where: { id: orderId, orderNo: orderNo } });
            if (orderDetails && orderDetails.assignedDeliveryPartner == 'Yes') {
                let storeDetails = await models.stores.findOne({ where: { id: orderDetails.storeId } });
                if (storeDetails) {

                    var deliveryPartnerDetails = {
                        "rider": {
                            "name": "Sanu Das",
                            "img": null,
                            "mobile": 987549087
                        },
                        "status": "OUT_FOR_PICKUP",
                        "location": {
                            "latitude": 22.5284509,
                            "longitude": 88.3831081
                        }
                    }
                }

                var resData = {
                    "shippingLat": orderDetails.shippingLat,
                    "shippingLng": orderDetails.shippingLng,
                    "storeLat": storeDetails.latitude,
                    "storeLng": storeDetails.longitude,
                    "deliveryPartnerDetails": deliveryPartnerDetails
                }
                return res.status(200).send({
                    success: true,
                    data: resData,
                    errorNode: {
                        errorCode: 0,
                        errorMsg: "No Error"
                    }
                });
            } else {
                return res.status(200).send({
                    success: false,
                    message: "Store not found",
                    errorNode: {
                        errorCode: 1,
                        errorMsg: "Store not found"
                    }
                });
            }
        } else {
            return res.status(200).send({
                success: false,
                message: "Partner not assigned",
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Partner not assigned"
                }
            });
        }
    } catch (error) {
        return res.status(500).send({
            success: false,
            message: "Something went wrong",
            errorNode: {
                errorCode: 1,
                errorMsg: error
            }
        });
    }
};

const walateAdd = async (req, res) => {
    const customerId = req.body.customerId;
    const platform = req.body.platform ? req.body.platform : null;
    const currentDate = dd_mm_yyyy();
    const paymentMode = req.body.paymentMode;
    const amount = req.body.amount;

    await models.wallets.create({
        customerId: customerId,
        amount: amount,
        paymentMethod: paymentMode,
        platform: platform,
        status: "No"
    }).then(async function (wallet) {
        var forPaymentDetails = {
            walletId: wallet.id,
            orderNo: wallet.id
        };
        return res.status(200).send({
            data: {
                success: true,
                paymentMode: paymentMode,
                forPaymentDetails: forPaymentDetails,
                message: 'amount add successfully'
            },
            errorNode: {
                errorCode: 0,
                errorMsg: "No Error"
            }
        });
    });
};

const addSubscription = async (req, res) => {
    const customerId = req.body.customerId;
    const platform = req.body.platform ? req.body.platform : null;
    const currentDate = dd_mm_yyyy();
    const paymentMode = req.body.paymentMode;
    const amount = req.body.amount;

    var subscriptionCheck = await models.subscription.findOne({ where: { customerId: customerId } });
    if (subscriptionCheck) {
        await models.subscription.update({
            customerId: customerId,
            amount: amount,
            paymentMethod: paymentMode,
            platform: platform,
            status: "No"
        }, { where: { id: subscriptionCheck.id } }).then(async function (subscription) {
            var forPaymentDetails = {
                subscriptionId: subscriptionCheck.id,
                orderNo: subscriptionCheck.id
            };
            return res.status(200).send({
                data: {
                    success: true,
                    paymentMode: paymentMode,
                    forPaymentDetails: forPaymentDetails,
                    message: 'amount add successfully'
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        })
    } else {
        await models.subscription.create({
            customerId: customerId,
            amount: amount,
            paymentMethod: paymentMode,
            platform: platform,
            status: "No"
        }).then(async function (subscription) {
            var forPaymentDetails = {
                subscriptionId: subscription.id,
                orderNo: subscription.id
            };
            return res.status(200).send({
                data: {
                    success: true,
                    paymentMode: paymentMode,
                    forPaymentDetails: forPaymentDetails,
                    message: 'amount add successfully'
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        });
    }
};

const orderCheck = async (req, res) => {
    var id = req.body.id;
    var data = await models.orders.findOne({
        where: {
            id: id
        }

    }).then(async function (orders) {
        if (orders) {
            if (orders.paymentStatus == 'Done') {
                return res.status(200).send({ success: true, message: 'ok' });

            } else {
                return res.status(200).send({ success: false, message: 'ok' });
            }
        } else {
            return res.status(200).send({ success: false, message: 'oNo data found' });
        }
    })
};

const repetedOrderList = async (req, res) => {
    var customerId = req.body.customerId;
    try {
        if (!customerId) {
            return res.status(200).send({
                success: false,
                message: 'CustomerId is required',
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Error"
                }
            });
        }
        var customerCheck = await models.customers.findOne({ attribute: ['id'], where: { id: customerId } });
        if (!customerCheck) {
            return res.status(200).send({
                success: false,
                message: 'Customer not found',
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Error"
                }
            });
        }
        let list = [];
        var orderDetailsList = await models.orders.findAll({
            attributes: [
                'id', 'storeId', 'invoiceNo', 'orderNo', 'orderStatus', 'paymentStatus',
                'shippingMethod', 'shippingAmount', 'amountPaid', 'customerName',
                'customerEmail', 'customerMobile', 'billingAddress', 'shippingAddress',
                'shippingCity', 'shippingState', 'shippingPin', 'shippingCountry',
                'cancleReason', 'cancleMessage', 'createdAt'
            ],
            where: {
                customerId: customerId,
                orderStatus: {
                    [Op.or]: ['Order Delivered', 'dispatched', 'completed']
                }
            },
            order: [['id', 'DESC']],
            limit: 4
        });
        if (orderDetailsList.length > 0) {
            for (var i = 0; i < orderDetailsList.length; i++) {
                var orderId = orderDetailsList[i].id;
                var orderItemDetailsList = await models.orderItems.findAll({
                    where: { orderId: orderId },
                    include: [
                        {
                            model: models.orderAddons,
                            attributes: ["id", "addonsId", "productId", "price", "title", "vegOnly", "orderItemId", "rootProductId"]
                        },
                    ]
                });
                let storeDetails = await models.stores.findOne({
                    attributes: ['clientId', 'address', 'logo', 'storeName', 'startHour', 'endHour'],
                    where: { id: orderDetailsList[i].storeId },
                    include: [{
                        model: models.client,
                        attributes: ['name', 'image1']
                    }]
                });
                let openStore = false;
                if (storeDetails && storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
                    let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
                    if (checkStoreTime && checkStoreTime == true) {
                        openStore = true;
                    }
                }
                let avaiableReview = false;
                if (customerId && customerId != '' && customerId != null) {
                    const customerReviewCheck = await models.customerReview.findAll({ attributes: ['id', 'productId'], where: { customerId: customerId, orderId: orderDetailsList[i].id, status: 'active' } });
                    if (customerReviewCheck.length > 0) {
                        avaiableReview = true;
                    }
                }
                if (orderItemDetailsList.length > 0) {
                    var productDetails = await models.products.findOne({ attributes: ['upImageUrl'], where: { title: orderItemDetailsList[0].name } });
                    let logo = productDetails ? productDetails.upImageUrl : req.app.locals.baseurl + 'admin/client/no_image.jpg';
                    list.push({
                        'id': orderDetailsList[i].id,
                        'storeId': orderDetailsList[i].storeId,
                        'storeName': storeDetails ? storeDetails.storeName : null,
                        'openStore': openStore,
                        'brandName': (storeDetails && storeDetails.client.name) ? storeDetails.client.name : null,
                        'brandImage': (storeDetails && storeDetails.client.image1 != '' && storeDetails.client.image1 != null) ? req.app.locals.baseurl + 'admin/client/' + storeDetails.client.image1 : req.app.locals.baseurl + 'admin/client/no_image.jpg',
                        'orderNo': orderDetailsList[i].orderNo,
                        'orderStatus': orderDetailsList[i].orderStatus,
                        'invoice': orderDetailsList[i].invoiceNo ? req.app.locals.baseurl + 'admin/pdf/' + orderDetailsList[i].invoiceNo : null,
                        'paymentStatus': orderDetailsList[i].paymentStatus,
                        'shippingMethod': orderDetailsList[i].shippingMethod,
                        'shippingAmount': orderDetailsList[i].shippingAmount,
                        'amountPaid': orderDetailsList[i].amountPaid,
                        'customerName': orderDetailsList[i].customerName,
                        'customerEmail': orderDetailsList[i].customerEmail,
                        'customerMobile': orderDetailsList[i].customerMobile,
                        'billingAddress': orderDetailsList[i].billingAddress,
                        'shippingAddress': orderDetailsList[i].shippingAddress,
                        'shippingCity': orderDetailsList[i].shippingCity,
                        'shippingState': orderDetailsList[i].shippingState,
                        'shippingPin': orderDetailsList[i].shippingPin,
                        'shippingCountry': orderDetailsList[i].shippingCountry,
                        'cancleReason': orderDetailsList[i].cancleReason,
                        'cancleMessage': orderDetailsList[i].cancleMessage,
                        'createdAt': orderDetailsList[i].createdAt,
                        'avaiableReview': avaiableReview,
                        'productDetails': orderItemDetailsList,
                        'storeAddress': storeDetails.address,
                        'logo': logo
                    });
                }
            }
        }
        return res.status(200).send({
            success: true,
            details: list,
            errorNode: {
                errorCode: 0,
                errorMsg: "No Error"
            }
        });
    } catch (error) {
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const orderRetryPayment = async (req, res) => {
    const customerId = req.body.customerId;
    const orderId = req.body.orderId;
    const paymentMode = req.body.paymentMode;
    const platform = req.body.platform ? req.body.platform : null;

    if (customerId && customerId != '') {
        if (orderId && orderId != '') {
            var orderDetails = await models.orders.findOne({ where: { id: orderId, customerId: customerId } });
            if (orderDetails) {
                if (paymentMode == 'RAZORPAY') {
                    var forPaymentDetails = {
                        orderId: orderDetails.id,
                        orderNo: orderDetails.orderNo,
                        paymentStatus: orderDetails.paymentStatus,
                    };
                }
                await models.orders.update({
                    paymentMethod: paymentMode
                }, { where: { id: orderDetails.id } }).then(async function (ord) {
                    return res.status(200).send({
                        data: {
                            success: true,
                            forPaymentDetails: forPaymentDetails ? forPaymentDetails : [],
                            orderId: orderDetails.orderNo,
                            storeId: orderDetails.storeId,
                            orderOnlyId: orderDetails.id,
                            amount: orderDetails.grandTotal,
                            message: 'orderDetails placed successfully'
                        },
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                });
            } else {
                return res.status(200).send({
                    data: {
                        success: false,
                        message: "Order not found"
                    },
                    errorNode: {
                        errorCode: 1,
                        errorMsg: "Order not found"
                    }
                });
            }
        } else {
            return res.status(200).send({
                data: {
                    success: false,
                    message: "Order is required"
                },
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Order is required"
                }
            });
        }
    } else {
        return res.status(200).send({
            data: {
                success: false,
                message: "Customer is required"
            },
            errorNode: {
                errorCode: 1,
                errorMsg: "Customer is required"
            }
        });
    }
};

const unallocateDeliveryPartner = async (req, res) => {
    const orderId = req.body.orderId;
    if (orderId) {
        let orderDetails = await models.orders.findOne({ attributes: ["id", "orderNo", "assignedDeliveryPartner", "deliveryPartnerName", "customerId"], where: { id: orderId } });
        if (orderDetails.assignedDeliveryPartner == 'Yes') {
            let delivaryTaskDetails = await models.deliveryHistory.findOne({ attributes: ["id", "taskId"], where: { orderId: orderDetails.id, orderNo: orderDetails.orderNo } });
            if (delivaryTaskDetails && delivaryTaskDetails.taskId != null) {
                await deliveryPartner.unallocateRider(delivaryTaskDetails.taskId);
                return res.status(200).send({
                    data: {
                        success: true,
                        message: "Rider unallocate sucessfully completed",
                    },
                    errorNode: {
                        errorCode: 0,
                        errorMsg: ""
                    }
                });
            }
        }
    } else {
        return res.status(200).send({
            data: {
                success: false,
                message: "Order id is required",
            },
            errorNode: {
                errorCode: 0,
                errorMsg: ""
            }
        });
    }
};

const getPidgeOrderStatus = async (req, res, next) => {
    const orderId = req.body.orderId;
    if (orderId) {
        let orderDetails = await models.orders.findOne({ attributes: ["id", "orderNo", "assignedDeliveryPartner", "deliveryPartnerName", "customerId"], where: { id: orderId } });
        let delivaryTaskDetails = await models.deliveryHistory.findOne({ attributes: ["id", "taskId"], where: { orderId: orderDetails.id, orderNo: orderDetails.orderNo } });
        if (orderDetails.assignedDeliveryPartner == 'Yes' && delivaryTaskDetails && delivaryTaskDetails.taskId != null) {
            let response = await deliveryPartner.getOrderStatus(delivaryTaskDetails.taskId);
            if (response) {
                return res.status(200).send({
                    data: {
                        success: true,
                        data: response
                    },
                    errorNode: {
                        errorCode: 0,
                        errorMsg: ""
                    }
                });
            } else {
                return res.status(200).send({
                    data: {
                        success: false,
                        data: {}
                    },
                    errorNode: {
                        errorCode: 0,
                        errorMsg: ""
                    }
                });
            }

        } else {
            return res.status(200).send({
                data: {
                    success: false,
                    message: "Delivery partner not assign",
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: ""
                }
            });
        }
    } else {
        return res.status(200).send({
            data: {
                success: false,
                message: "Order id is required",
            },
            errorNode: {
                errorCode: 0,
                errorMsg: ""
            }
        });
    }
};

const getOrderStatus = async (req, res) => {
    const customerId = req.body.customerId;
    const currentDate = moment();
    const startOfDay = currentDate.clone().startOf('day');
    const endOfDay = currentDate.endOf('day');
    const fromDateTime = startOfDay.format('YYYY-MM-DD HH:mm:ss');
    const toDateTime = endOfDay.format('YYYY-MM-DD HH:mm:ss');
    try {
        if (!customerId) {
            return res.status(200).send({
                data: {
                    success: false,
                    message: 'Customer id is required'
                },
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Error"
                }
            });
        }
        var todayOrderData = await models.orders.findOne({ attributes: ['id', 'orderNo', 'orderType', 'orderStatus', 'createdAt', 'updatedAt'], where: { customerId: customerId, paymentStatus: 'Done', createdAt: { [Op.between]: [fromDateTime, toDateTime] } }, order: [["id", "DESC"]] });
        if (!todayOrderData) {
            return res.status(200).send({
                data: {
                    success: false,
                    details: {},
                    message: 'Order not found'
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        } else {
            var data = '';
            var seconds = 0;
            var orderDetails = await models.orders.findOne({ attributes: ['id', 'orderNo', 'orderType', 'orderStatus', 'createdAt', 'updatedAt'], where: { customerId: customerId, paymentStatus: 'Done', orderStatus: { [Op.notIn]: ['Cancelled', 'Order Delivered'] }, createdAt: { [Op.between]: [fromDateTime, toDateTime] } }, order: [["id", "DESC"]] });
            if (orderDetails) {
                if (orderDetails.updatedAt != '' && orderDetails.updatedAt != null) {
                    seconds = Math.abs(new Date().getTime() - (orderDetails.updatedAt).getTime()) / 3600000;
                }
                data = {
                    "orderId": orderDetails.id,
                    "orderNo": orderDetails.orderNo,
                    "orderDate": moment(orderDetails.createdAt).format('YYYY-MM-DD HH:mm:ss'),
                    "statusUpdateTime": moment(orderDetails.updatedAt).format('YYYY-MM-DD HH:mm:ss'),
                    "orderType": orderDetails.orderType,
                    "status": orderDetails.orderStatus,
                    'remainingTime': seconds,
                    'isActiveStatus': seconds > 1 ? false : true
                }
            } else {
                if (todayOrderData.updatedAt != '' && todayOrderData.updatedAt != null) {
                    seconds = Math.abs(new Date().getTime() - (todayOrderData.updatedAt).getTime()) / 3600000;
                }
                data = {
                    "orderId": todayOrderData.id,
                    "orderNo": todayOrderData.orderNo,
                    "orderDate": moment(todayOrderData.createdAt).format('YYYY-MM-DD HH:mm:ss'),
                    "statusUpdateTime": moment(todayOrderData.updatedAt).format('YYYY-MM-DD HH:mm:ss'),
                    "orderType": todayOrderData.orderType,
                    "status": todayOrderData.orderStatus,
                    'remainingTime': seconds,
                    'isActiveStatus': seconds > 1 ? false : true

                }
            }
            return res.status(200).send({
                data: {
                    success: true,
                    details: data,
                    message: 'Order details found'
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        }
    } catch (error) {
        return res.status(500).send({
            data: {
                success: false,
                message: "Something went wrong"
            },
            errorNode: {
                errorCode: 1,
                errorMsg: error
            }
        });
    }
};

const genarateRazorPayOrderId = async (req, res) => {
    const type = req.body.type;
    const orderId = req.body.orderId;
    const razorpayOrderId = req.body.razorpayOrderId;

    if (type === 'Order') {
        try {
            const order = await models.orders.findOne({ where: { id: orderId } });
            if (!order) {
                return res.status(404).send({
                    success: false,
                    message: 'Order not found',
                    errorNode: {
                        errorCode: 1,
                        errorMsg: 'Order not found'
                    }
                });
            } else {
                const orderUpdate = await models.orders.update({
                    razorpayOrderId: razorpayOrderId
                }, { where: { id: orderId } });

                res.status(200).send({
                    success: true,
                    order_update: orderUpdate,
                    message: 'Order ID generated successfully.',
                    errorNode: {
                        errorCode: 0,
                        errorMsg: 'Order ID generated successfully.'
                    }
                });
            }
        } catch (error) {
            console.error('Error updating order:', error);
            res.status(500).send({
                success: false,
                message: 'An error occurred while updating the order',
                errorNode: {
                    errorCode: 2,
                    errorMsg: 'An error occurred while updating the order'
                }
            });
        }
    } else if (type === 'Wallet') {
        const wallet = await models.wallets.findOne({ where: { id: orderId } });
        if (!wallet) {
            return res.status(404).send({
                success: false,
                message: 'Order not found',
                errorNode: {
                    errorCode: 1,
                    errorMsg: 'Order not found'
                }
            });
        } else {
            const walletUpdate = await models.wallets.update({
                razorpayOrderId: razorpayOrderId
            }, { where: { id: orderId } });

            res.status(200).send({
                success: true,
                order_update: walletUpdate,
                message: 'Order ID generated successfully.',
                errorNode: {
                    errorCode: 0,
                    errorMsg: 'Order ID generated successfully.'
                }
            });
        }
    } else if (type === 'Subscription') {
        const subscription = await models.subscription.findOne({ where: { id: orderId } });
        if (!subscription) {
            return res.status(404).send({
                success: false,
                message: 'Order not found',
                errorNode: {
                    errorCode: 1,
                    errorMsg: 'Order not found'
                }
            });
        } else {
            const subscriptionUpdate = await models.subscription.update({
                razorpayOrderId: razorpayOrderId
            }, { where: { id: orderId } });

            res.status(200).send({
                success: true,
                order_update: subscriptionUpdate,
                message: 'Order ID generated successfully.',
                errorNode: {
                    errorCode: 0,
                    errorMsg: 'Order ID generated successfully.'
                }
            });
        }
    } else {
        res.status(400).send({
            success: false,
            message: 'Invalid type',
            errorNode: {
                errorCode: 3,
                errorMsg: 'Invalid type'
            }
        });
    }
};

const updateAdloggsOrderStatus = async (req, res) => {
    const taskId = req.body.order_uuid;
    const statusId = req.body.order_status_id;

    logger.Logger.adloggsDeliveryStatusUpdate(`Updating status for Task Id: ${taskId} and status: ${statusId}-------` + JSON.stringify(req.body));

    try {
        let taskIdCheck = await models.deliveryHistory.findOne({ attributes: ['id', 'taskId', 'orderId', 'orderNo'], where: { taskId: taskId } });
        if (taskIdCheck) {
            let orderDetails = await models.orders.findOne({ where: { id: taskIdCheck.orderId, orderNo: taskIdCheck.orderNo } });
            let integrationCheck = await models.integration.findOne({ where: { slug: 'push-order-to-urbanpiper' } });

            if (req.body.deliveryStaffDetails && req.body.deliveryStaffDetails != '') {
                let customerMobile = orderDetails.customerMobile;
                var currentStatus = statusId;
                let status = "";
                let runnerName = req.body.deliveryStaffDetails.name ? req.body.deliveryStaffDetails.name : "";
                let runnerMobile = req.body.deliveryStaffDetails.phone ? req.body.deliveryStaffDetails.phone : "";
                const requestDateTime = Date.now();


                if (currentStatus == '2') {
                    status = 'Looking For Delivery Partner';
                } else if (currentStatus == '3') {
                    status = 'Out for Pickup';
                    if (integrationCheck && integrationCheck.status == 'Active') {
                        let data = {
                            "platform_order_id": orderDetails.orderNo,
                            "status": "ASSIGNED",
                            "rider_data": {
                                "rider_name": runnerName,
                                "rider_phone_number": runnerMobile
                            }
                        }
                        await ubPiper.pushRiderData(orderDetails.id, data);
                    }
                    await models.orders.update({
                        orderStatus: 'Awaiting Pickup'
                    }, { where: { id: orderDetails.id } });
                    whatsappSMS.riderAcceptTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);
                } else if (currentStatus == '11') {
                    status = 'Reached For Pickup';
                    if (integrationCheck && integrationCheck.status == 'Active') {
                        let data = {
                            "platform_order_id": orderDetails.orderNo,
                            "status": "AT-STORE",
                            "rider_data": {
                                "rider_name": runnerName,
                                "rider_phone_number": runnerMobile
                            }
                        }
                        await ubPiper.pushRiderData(orderDetails.id, data);
                    }
                } else if (currentStatus == '4') {
                    status = 'Pickup Complete';
                    const appId = "JJM148M7Y50DZSRAUPHZ80YC6";
                    const campaignName = "Delivery Tracking" + orderDetails.orderNo;
                    const apiSecret = "J246NK1TOBAC";

                    const payload = {
                        ANDROID: {
                            message: "Your meal is on the way! 🚴‍♂️ Track your delivery and get ready to indulge.",
                            title: "Delivery Tracking"
                        },
                        IOS: {
                            message: "Your meal is on the way! 🚴‍♂️ Track your delivery and get ready to indulge.",
                            title: "Delivery Tracking"
                        },
                        WEB: {
                            message: "Your meal is on the way! 🚴‍♂️ Track your delivery and get ready to indulge.",
                            title: "Delivery Tracking",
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
                    await models.orders.update({
                        orderStatus: 'Out For Delivery'
                    }, { where: { id: orderDetails.id } });
                    let templateId = '1707168691568007306';
                    let message = `Wow! Eats: Your delivery partner has picked up your order. It'll be at your doorstep soon!`
                    let countryCode = '91'
                    sendSMS(countryCode, customerMobile, templateId, message);
                } else if (currentStatus == '9') {
                    status = 'Start For Delivery';
                    if (integrationCheck && integrationCheck.status == 'Active') {
                        let data = {
                            "platform_order_id": orderDetails.orderNo,
                            "status": "OUT-FOR-DELIVERY",
                            "rider_data": {
                                "rider_name": runnerName,
                                "rider_phone_number": runnerMobile
                            }
                        }
                        await ubPiper.pushRiderData(orderDetails.id, data);
                    }
                    let templateId = '1707168691564457581';
                    let message = `Wow! Eats: Great news! Your delivery partner is on the way. Get ready to enjoy your meal!`
                    let countryCode = '91'
                    sendSMS(countryCode, customerMobile, templateId, message);
                    whatsappSMS.riderPicksTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);
                } else if (currentStatus == '8') {
                    status = 'Reached For Delivery';
                    await models.orders.update({
                        orderStatus: 'Order Arrived'
                    }, { where: { id: orderDetails.id } });
                } else if (currentStatus == '5') {
                    var customerCheck = await models.customers.findOne({ attributes: ['id', 'mobile', 'useNewLoyality', 'referredBy'], where: { id: orderDetails.customerId } });
                    await referralCashback.cashbackCheck(orderDetails.customerId);
                    status = 'Delivered';
                    const timestamp = Math.floor(new Date().getTime() / 1000.0);
                    const customerId = orderDetails.customerId;
                    const action = 'Order_feedback';
                    const attributes = {
                        product: 'momo',
                        color: 'nothing',
                        Brand: 'Wow! Eats'
                    };
                    const platform = 'Android';
                    const appVersion = '1.2.3';
                    const currentTime = timestamp;
                    const userTimezoneOffset = 1800;
                    await moengageNotification.sendEventData(customerId, action, attributes, platform, appVersion, currentTime, userTimezoneOffset)
                    if (integrationCheck && integrationCheck.status == 'Active') {
                        let data = {
                            "platform_order_id": orderDetails.orderNo,
                            "status": "DELIVERED",
                            "rider_data": {
                                "rider_name": runnerName,
                                "rider_phone_number": runnerMobile
                            }
                        }
                        await ubPiper.pushRiderData(orderDetails.id, data);
                    }
                    await models.orders.update({
                        orderStatus: 'Order Delivered',
                        isCompleted: true
                    }, { where: { id: orderDetails.id } });
                    let templateId = '1707168691572682871';
                    let message = `Wow! Eats: Your order has been delivered! Enjoy your tasty meal and share your feedback.`
                    let countryCode = '91'
                    await sendSMS(countryCode, customerMobile, templateId, message);
                    whatsappSMS.riderDeliverTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);

                    if (customerCheck) {
                        let storeCode = 'MOB_001';
                        if (orderDetails.platform != 'android') {
                            storeCode = 'WEB_001';
                        }
                        let orderAmount = parseFloat(orderDetails.amountPaid).toFixed(2);
                        if (orderAmount > 0) {
                            let response = await cashbackHelper.cashbackCheck(orderAmount, customerCheck.mobile);

                            if (response.success == true && response.mloyalBonusPointForOrder > 0) {
                                let expiryDate = null;
                                let checkExpiry = await models.walletLifecycleConfig.findOne({ where: { transactionType: 'Order Cashback' } });
                                if (checkExpiry && checkExpiry.expDays && checkExpiry.expDays > 0) {
                                    expiryDate = moment().add(checkExpiry.expDays, 'days').format('YYYY-MM-DD');
                                }
                                let bonusPoints = parseFloat(response.mloyalBonusPointForOrder).toFixed(2);
                                if (customerCheck.useNewLoyality == 'Yes') {
                                    await mloyal.mloyalAddCustomerPointsNew(customerCheck.mobile, bonusPoints, storeCode, 'Order delivery cashback', orderDetails.id, expiryDate, 'Order Cashback');
                                }
                                let message = `Woohoo! Rs.${bonusPoints} added to your wallet! Use it on orders Rs.200+ on Wow Eats App today. For details, call 9836198361. T%26C*`;
                                sendSMS('91', customerCheck.mobile, '1707172112513547266', message);
                            }
                        }
                    }
                } else if (currentStatus == '13') {
                    status = 'Return';
                    if (integrationCheck && integrationCheck.status == 'Active') {
                        let data = {
                            "platform_order_id": orderDetails.orderNo,
                            "status": "RETURN",
                            "rider_data": {
                                "rider_name": runnerName,
                                "rider_phone_number": runnerMobile
                            }
                        }
                        await ubPiper.pushRiderData(orderDetails.id, data);
                    }
                    await models.orders.update({
                        orderStatus: 'Order Return'
                    }, { where: { id: orderDetails.id } });
                } else if (currentStatus == '6') {
                    status = 'Cancelled';
                    let deliveryPartnerDetails = await models.deliveryStatusHistory.findOne({ where: { taskId: taskId }, order: [["id", "DESC"]] });
                    let checkDeliveryStatus = await models.deliveryStatusHistory.findOne({ where: { taskId: taskId, currentStatus: 'Delivered' } });
                    if (checkDeliveryStatus) {
                        return res.status(200).send({ success: true, message: "Update Successfully", errorNode: { errorCode: 0, errorMsg: "Update Successfully" } });
                    } else {
                        await models.deliveryStatusHistory.create({
                            taskId: taskId,
                            deliveryPartnerName: deliveryPartnerDetails.deliveryPartnerName,
                            currentStatus: status,
                            requestDateTime: moment(req.body.updated_at).format('YYYY-MM-DDTHH:mm:ss'),
                            runnerName: "",
                            runnerPhoneNumber: "",
                            createdAt: Date.now()
                        }).then(async function (order) {
                            if (integrationCheck && integrationCheck.status == 'Active') {
                                let data = {
                                    "platform_order_id": orderDetails.orderNo,
                                    "status": "CANCELLED",
                                    "rider_data": {
                                        "rider_name": deliveryPartnerDetails.runnerName,
                                        "rider_phone_number": deliveryPartnerDetails.runnerPhoneNumber
                                    }
                                }
                                await ubPiper.pushRiderData(orderDetails.id, data);
                            }
                            return res.status(200).send({ success: true, message: "Update Successfully", errorNode: { errorCode: 0, errorMsg: "Update Successfully" } });
                        })
                    }
                }
                if (currentStatus != '6') {
                    await models.deliveryStatusHistory.create({
                        taskId: taskId,
                        deliveryPartnerName: req.body.deliveryStaffDetails ? req.body.deliveryStaffDetails.name : "",
                        currentStatus: status,
                        requestDateTime: moment(requestDateTime).format('YYYY-MM-DDTHH:mm:ss'),
                        runnerName: runnerName,
                        runnerPhoneNumber: runnerMobile,
                        createdAt: Date.now()
                    }).then(async function (order) {
                        return res.status(200).send({ success: true, message: "Update Successfully", errorNode: { errorCode: 0, errorMsg: "Update Successfully" } });
                    })
                }
            }
        } else {
            return res.status(200).send({ success: false, message: "Order status not fulfilled", errorNode: { errorCode: 1, errorMsg: "Order status not fulfilled" } });
        }
    } catch (error) {
        return res.status(500).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
    }
};

const deliveryPartnerAssign = async (req, res) => {
    try {
        const orderId = req.body.orderId;
        const deliveryPartnerName = req.body.deliveryPartnerName;

        let orderDetails = await models.orders.findOne({ where: { id: orderId, assignedDeliveryPartner: 'No', ordertype: 'Delivery' } });
        if (!orderDetails) {
            return res.status(200).send({
                data: {
                    success: true,
                    message: "Order Not Found",
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: ""
                }
            });
        }
        if (deliveryPartnerName == "Pidge") {
            await deliveryPartner.checkAvailablePartner(orderId);
        } else if (deliveryPartnerName == "Adloggs") {
            await deliveryPartner.checkAdloggsDeliveryPartner(orderId);
        }
        await models.orders.update({
            deliveryPartnerName: deliveryPartnerName
        }, { where: { id: orderId } });

        return res.status(200).send({
            data: {
                success: true,
                message: "Success",
            },
            errorNode: {
                errorCode: 0,
                errorMsg: ""
            }
        });
    } catch (error) {
        console.error(error);
        return res.status(500).send({
            data: {
                success: false,
                message: null,
            },
            errorNode: {
                errorCode: 1,
                errorMsg: error.message
            }
        });
    }
};

const checkTodayOrderCount = async (req, res, next) => {

    const currentDate = moment().subtract(1, 'days'); // Move to yesterday
    const startOfYesterday = currentDate.clone().startOf('day'); // Start of yesterday
    const endOfYesterday = currentDate.clone().endOf('day'); // End of yesterday
    const fromDateTime = startOfYesterday.subtract(5, 'hours').subtract(30, 'minutes').format('YYYY-MM-DD HH:mm:ss');
    const toDateTime = endOfYesterday.subtract(5, 'hours').subtract(30, 'minutes').format('YYYY-MM-DD HH:mm:ss');
    try {
        // Retrieve today's orders
        const todayOrderCount = await models.orders.count({
            where: {
                paymentStatus: 'Done',
                ordertype: {
                    [Op.or]: ['Delivery', 'Dinein', 'Take-Away']  // Corrected `Takeway` to `Takeaway`
                },
                createdAt: {
                    [Op.between]: [fromDateTime, toDateTime]
                }
            }
        });
        const senderName = "Wow Eats App Order";
        const senderEmail = "appsupport@wowmomo.com";
        const recipients = "vineet.agarwala@bluehorse.in";
        const subject = "Successful Order Count";
        const textBody = "We have receive some order via mobile app. Please check order count.";
        // Read email content from a file
        const staticEmailContent = fs.readFileSync('public/emailContents/orderCount.html', 'utf8');

        // Replace placeholders in the email content
        const emailContentOrderCount = staticEmailContent.replace('{{orderCount}}', todayOrderCount);
        const htmlBody = emailContentOrderCount.replace('{{countDate}}', endOfYesterday.format('YYYY-MM-DD'));

        sendEmail(senderName, senderEmail, recipients, null, subject, textBody, htmlBody);

        // If called from an HTTP request, respond with JSON
        if (res) {
            res.status(200).json({ message: "Today's order count and details retrieved successfully", count: todayOrderCount });
        }

    } catch (error) {

        if (res) {
            req.flash('errors', 'Something went wrong');
            return res.redirect('back');
        }
    }
};

const getCustomerOtp = async (req, res) => {
    const mobile = req.body.mobile || "";
    const countryCode = req.body.countryCode || "";

    if (!mobile || !countryCode) {
        return res.status(200).send({
            success: false,
            errorNode: { errorCode: 1, errorMsg: "Please provide mobile number and country code" }
        });
    }

    if (mobile == 9999999998 || mobile == '9999999998') {
        return res.status(200).send({
            success: false,
            errorNode: { errorCode: 2, errorMsg: "Invalid mobile number" }
        });
    }

    const otp = Math.floor(100000 + Math.random() * 900000);

    const customer = await models.customers.findOne({
        attributes: ['id', 'status'],
        where: { mobile: mobile }
    });

    if (customer) {
        if (customer.status === 'No') {
            return res.status(200).send({
                success: false,
                errorNode: { errorCode: 3, errorMsg: "Your profile is locked, kindly contact customer support" }
            });
        }

        await models.customers.update({ otp: otp }, { where: { id: customer.id } });

        return res.status(200).send({ success: true, otp });
    }

    return res.status(200).send({
        success: false,
        errorNode: { errorCode: 4, errorMsg: "Customer not found" }
    });
};

function dd_mm_yyyy() {
    now = new Date();
    year = "" + now.getFullYear().toString().substr(-2);
    month = "" + (now.getMonth() + 1);
    day = "" + now.getDate();
    return day + month + year;
};

async function generatePidgeJWTKey() {
    let data1 = {
        "username": "wowmomo_4_6690_669",
        "password": "8e3e9a59da1e"
    }
    var config = {
        method: 'post',
        url: 'https://api.pidge.in/v1.0/store/channel/vendor/login',
        headers: {
            'Content-Type': 'application/json'
        },
        data: data1
    };
    let token = ""
    await axios(config).then(async function (response) {
        let responseData = response.data.data;
        if (responseData) {
            token = responseData.token
        }
    }).catch(function (error) {
        console.log('Error----' + error);
    });
    return token;
};

async function getTaxAmount(totalamount, storeId, taxId) {
    var taxids = taxId.split(',');
    var itemtax = [];
    var itemTotalTax = 0;
    for (j = 0; j < taxids.length; j++) {
        var taxdetails = await models.taxes.findOne({ attributes: ['id', 'title', 'description', 'value'], where: { refId: taxids[j] } });
        if (taxdetails != null) {
            itemtax.push({
                id: taxdetails.id,
                title: taxdetails.title,
                description: taxdetails.description,
                value: taxdetails.value,
                taxAmount: (Math.abs(taxdetails.value) * Math.abs(totalamount)) / 100
            });
            itemTotalTax = itemTotalTax + ((Math.abs(taxdetails.value) * Math.abs(totalamount)) / 100);

        }
    }
    return { 'itemTotalTax': itemTotalTax, 'itemtax': itemtax };
};

async function getChargesAount(totalamount, storeId, charges, qty) {
    var allcharges = charges.split(',');
    var itemCharges = [];
    var itemTotalChaarges = 0;
    //storeId: storeId,
    for (j = 0; j < allcharges.length; j++) {
        var chargedetails = await models.charges.findOne({ attributes: ['id', 'title', 'description', 'value', 'type'], where: { refId: allcharges[j] } });
        if (chargedetails != null) {

            if (chargedetails.type == 'percentage') {
                var amount = (Math.abs(chargedetails.value) * Math.abs(totalamount)) / 100;
            } else {
                var amount = chargedetails.value * qty;
            }

            itemCharges.push({
                id: chargedetails.id,
                title: chargedetails.title,
                description: chargedetails.description,
                value: chargedetails.value,
                chargeAmount: amount,
                type: chargedetails.type
            });
            itemTotalChaarges = itemTotalChaarges + amount;

        }

    }
    return { 'itemTotalChaarges': itemTotalChaarges, 'itemCharges': itemCharges };
};

function generateRandom4DigitNumber() {
    const min = 1000; // Minimum 4-digit number
    const max = 9999; // Maximum 4-digit number
    return Math.floor(Math.random() * (max - min + 1)) + min;
};

async function isStoreOpen(openHour, closeHour) {
    const startHour = openHour;   // Start hour in 24-hour format (11 AM)
    const endHour = closeHour;      // End hour in 24-hour format (1 AM next day)

    const currentHour = moment(Date.now()).format('HH:MM:SS');

    if (startHour < endHour) {
        // Case where end time is on the same calendar day
        if (currentHour >= startHour && currentHour < endHour) {
            return true;
        } else {
            return false;
        }
    } else {
        // Case where end time spans past midnight
        if (currentHour >= startHour || currentHour < endHour) {
            return true;
        } else {
            return false;
        }
    }
};

async function createRazorpayCustomerNew(fullName, mobile) {

    const apiUrlUserInfo = 'https://api.razorpay.com/v1/customers';

    // Razorpay Basic Auth credentials
    const keyId = 'rzp_live_5jzYvwoe2J1HoA';
    const keySecret = 'xK8owQoTlum6Yih6ujXHZht5';

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    try {
        const userInfo = {
            name: fullName,
            contact: mobile,
            fail_existing: "0"
        };

        const response = await axios.post(apiUrlUserInfo, userInfo, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Basic ${auth}`
            }
        });

        return {
            success: true,
            statusCode: response.status,
            data: response.data
        };

    } catch (error) {
        console.error("Razorpay customer creation error:", error.response?.data || error.message);
        return {
            success: false,
            statusCode: error.response?.status || 500,
            message: error.response?.data?.error?.description || error.message
        };
    }
};

async function checkPackageCharge(storeType, storeCode, brandId, cartFinalPrice) {
    const packageCharge = await models.packagingChargesConfig.findOne({ where: { title: `${storeType} Packaging charges` } });
    let packagingAmount = 0;
    if (packageCharge && packageCharge.value != '' && packageCharge.value != null) {
        if (packageCharge.storeCode && packageCharge.storeCode != '' && packageCharge.storeCode != null) {
            let storeCodeArr = packageCharge.storeCode.split(',');
            if (packageCharge.selectStoreType == 'include') {
                if (storeCodeArr.includes(storeCode)) {
                    if (packageCharge.configurationType == 'percentage') {
                        packagingAmount = (Number(packageCharge.value) * cartFinalPrice) / 100;
                    } else {
                        packagingAmount = Number(packageCharge.value);
                    }
                } else {
                    packagingAmount = 0;
                }
            } else if (packageCharge.selectStoreType == 'exclude') {
                if (storeCodeArr.includes(storeCode)) {
                    packagingAmount = 0;
                } else {
                    if (packageCharge.configurationType == 'percentage') {
                        packagingAmount = (Number(packageCharge.value) * cartFinalPrice) / 100;
                    } else {
                        packagingAmount = Number(packageCharge.value);
                    }
                }
            }
        } else if (packageCharge.brandId && packageCharge.brandId != '' && packageCharge.brandId != null) {
            let brandIds = packageCharge.brandId.split(',');
            if (brandIds.includes(String(brandId))) {
                if (packageCharge.configurationType == 'percentage') {
                    packagingAmount = (Number(packageCharge.value) * cartFinalPrice) / 100;
                } else {
                    packagingAmount = Number(packageCharge.value);
                }
            }
        }
    }
    return packagingAmount;
};

const saveHeaderData = (customerId, headerData) => {
    const folderPath = path.join(__dirname, '../../public', 'logs', 'HeaderData', String(customerId));
    const logFilePath = path.join(folderPath, 'headers.log');

    // Ensure the directory exists
    if (!fs.existsSync(folderPath)) {
        fs.mkdirSync(folderPath, { recursive: true });
    }

    // Create log message
    const timestamp = format(new Date(), 'yyyy-MM-dd HH:mm:ss');
    const message = `${timestamp} : ${JSON.stringify(headerData)}\n`;

    // Write or append to the file
    fs.appendFile(logFilePath, message, (error) => {
        if (error) {
            console.error('Error writing header log:', error);
        } else {
            console.log('Header log written successfully.');
        }
    });
};


module.exports = {
    addOrder,
    addOrderNew,
    orderList,
    orderListNew,
    cancelOrder,
    orderDetails,
    orderDetailsNew,
    appReOrder,
    preOrderDetails,
    updateShadowfaxOrderStatus,
    updateOrderStatus,
    trackOrder,
    trackOrderTest,
    walateAdd,
    addSubscription,
    orderCheck,
    repetedOrderList,
    orderRetryPayment,
    unallocateDeliveryPartner,
    getPidgeOrderStatus,
    getOrderStatus,
    genarateRazorPayOrderId,
    updateAdloggsOrderStatus,
    deliveryPartnerAssign,
    checkTodayOrderCount,
    getCustomerOtp,
    customerWiseOrderData
};