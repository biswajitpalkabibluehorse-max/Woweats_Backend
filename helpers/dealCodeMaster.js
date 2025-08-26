var models = require('../models');
var Sequelize = require("sequelize");
const mloyal = require("../helpers/mloyal");
const Op = Sequelize.Op
const moment = require('moment');


async function dealCodeChecking(dealCode, customerId, cartTotalPrice, applyCoupon = false, customerCartDetailsArr = []) {
    let dealCodeCheckResult = [];
    var dealCodeDetails = await models.dealCode.findOne({ where: { dealCode: dealCode, status: 'Yes' } });
    let customerCartDetails = [];
    if (customerCartDetailsArr.length > 0) {
        customerCartDetails = customerCartDetailsArr;
    } else {
        customerCartDetails = await models.carts.findAll({ attributes: ["id", "storeId", "productId", "itemQuantity", "orderType"], include: [{ model: models.products, attributes: ['id', 'title', 'slug', 'price'], required: false }], where: { customerId: customerId, status: 'Not Executed' } });
    }
    var currentDate = moment(Date.now()).format('YYYY-MM-DD HH:mm:ss');
    var currentDay = moment().format('dddd').toLowerCase();

    if (customerCartDetails.length > 0) {
        if (dealCodeDetails) {
            let usesCustomerCheckResponce = false;
            if (dealCodeDetails.usesPerCustomer && dealCodeDetails.usesPerCustomer != null && dealCodeDetails.usesPerCustomer != '') {
                usesCustomerCheckResponce = await usesCustomerCheck(customerId, dealCodeDetails.usesPerCustomer, dealCodeDetails.usesFrequency, dealCode);
            } else {
                usesCustomerCheckResponce = true;
            }
            if (usesCustomerCheckResponce == true) {
                if (dealCodeDetails.brandids && dealCodeDetails.brandids != null && dealCodeDetails.brandids != '') {
                    var storesDetails = await models.stores.findOne({ attributes: ["id", "clientId", "refId"], where: { id: customerCartDetails[0].storeId } });
                    var dealCodeBrandsCheckResponce = await dealCodeBrandsCheck(dealCodeDetails.brandids, storesDetails);
                    if (dealCodeBrandsCheckResponce == true) {
                        var dealCodeStoreCheckResponce = false;
                        if (applyCoupon == true) {
                            dealCodeStoreCheckResponce = await dealCodeStoreCheck(dealCodeDetails.storeRefIds, storesDetails);
                        } else {
                            dealCodeStoreCheckResponce = true;
                        }
                        if (dealCodeStoreCheckResponce == true) {
                            var dealCodeChannelsCheckResponce = await dealCodeChannelsCheck(dealCodeDetails.channels, customerCartDetails[0].orderType);
                            if (dealCodeChannelsCheckResponce == true) {
                                var offerFromOfferToCheckResponce = await offerFromOfferToCheck(dealCodeDetails.offerFrom, dealCodeDetails.offerTo, currentDate, currentDay, dealCodeDetails);
                                if (offerFromOfferToCheckResponce == true) {

                                    if (applyCoupon == true) {
                                        if (dealCodeDetails.purchesProductids && dealCodeDetails.purchesProductids != null && dealCodeDetails.purchesProductids != '') {
                                            const purchesProductidsArr = dealCodeDetails.purchesProductids ? dealCodeDetails.purchesProductids.split(",") : [];
                                            let masterProductArr = [];
                                            if (purchesProductidsArr.length > 0) {
                                                var masterProductList = await models.masterProducts.findAll({ attributes: ["id", "title"], where: { id: { [Op.in]: purchesProductidsArr } } });
                                                if (masterProductList.length > 0) {
                                                    for (var m = 0; m < masterProductList.length; m++) {
                                                        masterProductArr.push(
                                                            masterProductList[m].title.toLowerCase()
                                                        )
                                                    }
                                                }
                                            }
                                            const purchesProductOfferCheckVal = await purchesProductOfferCheck(dealCodeDetails.purchesProductQty, customerCartDetails, masterProductArr, dealCodeDetails.purchaseProductType);
                                            if (purchesProductOfferCheckVal && purchesProductOfferCheckVal.cartOfferProductIdsArr.length > 0) {
                                                cartTotalPrice = Number(purchesProductOfferCheckVal.cartOfferProductPrice)
                                            } else {
                                                cartTotalPrice = 0;
                                            }
                                        } else if (dealCodeDetails.purchesProductCategoryids && dealCodeDetails.purchesProductCategoryids != null && dealCodeDetails.purchesProductCategoryids != '') {
                                            const productCategoryidsArr = dealCodeDetails.purchesProductCategoryids ? dealCodeDetails.purchesProductCategoryids.split(",") : [];
                                            let masterCategoryArr = [];
                                            if (productCategoryidsArr.length > 0) {
                                                var masterCategoryList = await models.masterCategories.findAll({ attributes: ["id", "title"], where: { id: { [Op.in]: productCategoryidsArr } } });

                                                if (masterCategoryList.length > 0) {
                                                    for (var w = 0; w < masterCategoryList.length; w++) {
                                                        masterCategoryArr.push(
                                                            masterCategoryList[w].title.toLowerCase()
                                                        )
                                                    }
                                                }
                                            }
                                            let customerCartItemDetailsArray = [];
                                            for (var c = 0; c < customerCartDetails.length; c++) {
                                                var cartProductCategoryDetails = await models.productCategory.findOne({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { productId: customerCartDetails[c].productId, storeId: customerCartDetails[c].storeId } });
                                                customerCartItemDetailsArray.push({
                                                    id: customerCartDetails[c].id,
                                                    storeId: customerCartDetails[c].storeId,
                                                    productId: customerCartDetails[c].productId,
                                                    itemQuantity: customerCartDetails[c].itemQuantity,
                                                    productTitle: customerCartDetails[c].product.title,
                                                    productPrice: customerCartDetails[c].product.price,
                                                    categoryId: cartProductCategoryDetails ? cartProductCategoryDetails.categoryId : null,
                                                    categoryTitle: cartProductCategoryDetails ? cartProductCategoryDetails.category.title : null,
                                                });
                                            }
                                            let purchesProductCategoryOfferCheckVal = '';
                                            if (dealCodeDetails.discountType == 'item') {
                                                purchesProductCategoryOfferCheckVal = await purchesProductCategoryOfferCheck(null, customerCartItemDetailsArray, masterCategoryArr, dealCodeDetails.purchaseProductType);
                                            } else {
                                                purchesProductCategoryOfferCheckVal = await purchesProductCategoryOfferCheck(dealCodeDetails.purchesProductQty, customerCartItemDetailsArray, masterCategoryArr, dealCodeDetails.purchaseProductType);
                                            }
                                            if (purchesProductCategoryOfferCheckVal && purchesProductCategoryOfferCheckVal.cartOfferProductIdsArr.length > 0) {
                                                cartTotalPrice = Number(purchesProductCategoryOfferCheckVal.cartOfferProductPrice)
                                            } else {
                                                cartTotalPrice = 0;
                                            }
                                        }
                                    }
                                    if (cartTotalPrice > 0) {
                                        let isCartTotalEligible = false;
                                        if (dealCodeDetails.minCartvalue != null) {
                                            if (Number(cartTotalPrice) >= dealCodeDetails.minCartvalue) {
                                                isCartTotalEligible = true;
                                            }
                                        } else {
                                            isCartTotalEligible = true;
                                        }

                                        if (isCartTotalEligible == true) {
                                            if (dealCodeDetails.discountType != 'item') {
                                                var offerPriceCalculationResponse = await offerPriceCalculation(dealCodeDetails.discountValue, cartTotalPrice, dealCode, dealCodeDetails.minCartvalue, customerCartDetails, dealCodeDetails.purchesProductids, dealCodeDetails.purchesProductCategoryids, dealCodeDetails.purchesProductQty, dealCodeDetails.maxDiscountValue, dealCodeDetails.discountType, dealCodeDetails.purchaseProductType, dealCodeDetails.title, dealCodeDetails.description, dealCodeDetails.tagOnApp);
                                                return offerPriceCalculationResponse;
                                            } else {
                                                let getInstentCashback = false;
                                                let customerPremiumCheck = await models.subscription.findOne({ where: { customerId: customerId } });
                                                if (customerPremiumCheck && customerPremiumCheck.status == 'Yes' && customerPremiumCheck.fromDate != '' && customerPremiumCheck.fromDate != null && customerPremiumCheck.toDate != '' && customerPremiumCheck.toDate != null) {
                                                    if (moment(customerPremiumCheck.fromDate).format('YYYY-MM-DD') <= currentDate && moment(customerPremiumCheck.toDate).format('YYYY-MM-DD') >= currentDate) {
                                                        getInstentCashback = true;
                                                    }
                                                }
                                                let discountedCartDetails = [];
                                                let itemDiscountValue = await models.configuration.findOne({ where: { configurationType: 'Item Discount in percentage' } });
                                                var itemDiscounAamount = (itemDiscountValue && itemDiscountValue.value) ? Math.abs(itemDiscountValue.value) : 0;

                                                for (var cd = 0; cd < customerCartDetails.length; cd++) {
                                                    var productdiscount = (Math.abs(customerCartDetails[cd].product.price) * itemDiscounAamount) / 100;
                                                    var productDiscountedPrice = (Math.abs(customerCartDetails[cd].product.price) - productdiscount)
                                                    discountedCartDetails.push({
                                                        "id": customerCartDetails[cd].id,
                                                        "storeId": customerCartDetails[cd].storeId,
                                                        "productId": customerCartDetails[cd].productId,
                                                        "itemQuantity": customerCartDetails[cd].itemQuantity,
                                                        "product": {
                                                            "id": customerCartDetails[cd].product.id,
                                                            "title": customerCartDetails[cd].product.title,
                                                            "slug": customerCartDetails[cd].product.slug,
                                                            "price": productDiscountedPrice
                                                        }
                                                    });
                                                }


                                                let customerCartDetailsForPrime = [];
                                                if (getInstentCashback == true && discountedCartDetails.length > 0) {
                                                    let cartOriginalPrice = 0
                                                    for (var ab = 0; ab < discountedCartDetails.length; ab++) {
                                                        cartOriginalPrice += Math.abs(discountedCartDetails[ab].product.price)
                                                    }
                                                    let cashbackValueInPercentage = 0;
                                                    var chasbackCheck = await models.instantCashback.findAll({ attributes: ["id", "cashbackValue", "minPurchaseLimit", "maxPurchaseLimit"], where: { status: 'Yes' } });
                                                    if (chasbackCheck && chasbackCheck.length > 0) {
                                                        for (var q = 0; q < chasbackCheck.length; q++) {
                                                            if ((chasbackCheck[q].minPurchaseLimit != '' || chasbackCheck[q].minPurchaseLimit != null) && (chasbackCheck[q].maxPurchaseLimit != '' || chasbackCheck[q].maxPurchaseLimit != null)) {
                                                                if (cartOriginalPrice >= Math.abs(chasbackCheck[q].minPurchaseLimit) && cartOriginalPrice <= Math.abs(chasbackCheck[q].maxPurchaseLimit)) {
                                                                    cashbackValueInPercentage = Number(chasbackCheck[q].cashbackValue);
                                                                }
                                                            } else if (chasbackCheck[q].minPurchaseLimit != '' && chasbackCheck[q].minPurchaseLimit != null && (chasbackCheck[q].maxPurchaseLimit == '' || chasbackCheck[q].maxPurchaseLimit == null)) {
                                                                cashbackValueInPercentage = Number(chasbackCheck[q].cashbackValue);
                                                            }
                                                        }
                                                    }
                                                    if (cashbackValueInPercentage > 0) {
                                                        for (var pd = 0; pd < discountedCartDetails.length; pd++) {
                                                            var productOfferdiscount = (Math.abs(discountedCartDetails[pd].product.price) * cashbackValueInPercentage) / 100;
                                                            var offerProductPrice = (Math.abs(discountedCartDetails[pd].product.price) - productOfferdiscount)
                                                            customerCartDetailsForPrime.push({
                                                                "id": discountedCartDetails[pd].id,
                                                                "storeId": discountedCartDetails[pd].storeId,
                                                                "productId": discountedCartDetails[pd].productId,
                                                                "itemQuantity": discountedCartDetails[pd].itemQuantity,
                                                                "product": {
                                                                    "id": discountedCartDetails[pd].product.id,
                                                                    "title": discountedCartDetails[pd].product.title,
                                                                    "slug": discountedCartDetails[pd].product.slug,
                                                                    "price": offerProductPrice
                                                                }
                                                            });
                                                        }
                                                    }
                                                }
                                                let finalCartDetails = customerCartDetailsForPrime.length > 0 ? customerCartDetailsForPrime : discountedCartDetails;
                                                var discountTypeItemOfferPriceCalculationResponse = await discountTypeItemOfferPriceCalculation(finalCartDetails, dealCodeDetails, cartTotalPrice, dealCode);
                                                return discountTypeItemOfferPriceCalculationResponse;
                                            }
                                        } else {
                                            dealCodeCheckResult.push({
                                                success: true,
                                                valid: false,
                                                dealCode: dealCode,
                                                discountValue: 0,
                                                discountType: dealCodeDetails.discountType,
                                                totalOffer: 0,
                                                brandChecking: true,
                                                channelChecking: true,
                                                storeChecking: true,
                                                dateTimeChecking: true,
                                                tagOnApp: dealCodeDetails.tagOnApp,
                                                message: 'Your cart total is below the minimum required for this coupon. Add more items to apply the discount!'
                                            });
                                            return dealCodeCheckResult;
                                        }
                                    } else {
                                        dealCodeCheckResult.push({
                                            success: true,
                                            valid: false,
                                            dealCode: dealCode,
                                            discountValue: 0,
                                            discountType: dealCodeDetails.discountType,
                                            title: dealCodeDetails.title,
                                            description: dealCodeDetails.description,
                                            discountValue: dealCodeDetails.discountValue,
                                            totalOffer: 0,
                                            brandChecking: true,
                                            channelChecking: true,
                                            storeChecking: true,
                                            dateTimeChecking: true,
                                            tagOnApp: dealCodeDetails.tagOnApp,
                                            message: "your cart item not valid for this deal code"
                                        });
                                        return dealCodeCheckResult;
                                    }

                                } else {
                                    dealCodeCheckResult.push({
                                        success: true,
                                        valid: false,
                                        dealCode: dealCode,
                                        discountValue: 0,
                                        discountType: dealCodeDetails.discountType,
                                        title: dealCodeDetails.title,
                                        description: dealCodeDetails.description,
                                        discountValue: dealCodeDetails.discountValue,
                                        totalOffer: 0,
                                        brandChecking: true,
                                        channelChecking: true,
                                        storeChecking: true,
                                        dateTimeChecking: false,
                                        tagOnApp: dealCodeDetails.tagOnApp,
                                        message: "Invalid Code"
                                    });
                                    return dealCodeCheckResult;
                                }
                            } else {
                                dealCodeCheckResult.push({
                                    success: true,
                                    valid: false,
                                    dealCode: dealCode,
                                    discountValue: 0,
                                    discountType: dealCodeDetails.discountType,
                                    title: dealCodeDetails.title,
                                    description: dealCodeDetails.description,
                                    discountValue: dealCodeDetails.discountValue,
                                    totalOffer: 0,
                                    brandChecking: true,
                                    channelChecking: false,
                                    storeChecking: true,
                                    dateTimeChecking: false,
                                    tagOnApp: dealCodeDetails.tagOnApp,
                                    message: "This offer is applicable for only on " + dealCodeDetails.channels + " orders."
                                });
                                return dealCodeCheckResult;
                            }
                        } else {
                            dealCodeCheckResult.push({
                                success: true,
                                valid: false,
                                dealCode: dealCode,
                                discountValue: 0,
                                discountType: dealCodeDetails.discountType,
                                title: dealCodeDetails.title,
                                description: dealCodeDetails.description,
                                discountValue: dealCodeDetails.discountValue,
                                totalOffer: 0,
                                brandChecking: true,
                                channelChecking: false,
                                storeChecking: false,
                                dateTimeChecking: false,
                                tagOnApp: dealCodeDetails.tagOnApp,
                                message: "Selected products not belong to the eligible store for this offer."
                            });
                            return dealCodeCheckResult;
                        }
                    } else {
                        dealCodeCheckResult.push({
                            success: true,
                            valid: false,
                            dealCode: dealCode,
                            discountValue: 0,
                            discountType: dealCodeDetails.discountType,
                            title: dealCodeDetails.title,
                            description: dealCodeDetails.description,
                            discountValue: dealCodeDetails.discountValue,
                            totalOffer: 0,
                            brandChecking: false,
                            channelChecking: false,
                            storeChecking: false,
                            dateTimeChecking: false,
                            tagOnApp: dealCodeDetails.tagOnApp,
                            message: "Selected products not belong to the eligible brand for this offer."
                        });
                        return dealCodeCheckResult;
                    }
                } else {
                    dealCodeCheckResult.push({
                        success: true,
                        valid: false,
                        dealCode: dealCode,
                        discountValue: 0,
                        discountType: "",
                        title: "",
                        description: "",
                        discountValue: "",
                        totalOffer: 0,
                        brandChecking: false,
                        channelChecking: false,
                        storeChecking: false,
                        dateTimeChecking: false,
                        tagOnApp: null,
                        message: "Invalid Code"
                    });
                    return dealCodeCheckResult;
                }
            } else {
                dealCodeCheckResult.push({
                    success: true,
                    valid: false,
                    dealCode: dealCode,
                    discountValue: 0,
                    discountType: "",
                    title: "",
                    description: "",
                    discountValue: "",
                    totalOffer: 0,
                    brandChecking: false,
                    channelChecking: false,
                    storeChecking: false,
                    dateTimeChecking: false,
                    tagOnApp: null,
                    message: "Oops! You've already used this coupon."
                });
                return dealCodeCheckResult;
            }
        } else {
            dealCodeCheckResult.push({
                success: true,
                valid: false,
                dealCode: dealCode,
                discountValue: 0,
                discountType: "",
                title: "",
                description: "",
                discountValue: "",
                totalOffer: 0,
                brandChecking: false,
                channelChecking: false,
                storeChecking: false,
                dateTimeChecking: false,
                tagOnApp: null,
                message: "Invalid Code"
            });
            return dealCodeCheckResult;
        }
    } else {
        dealCodeCheckResult.push({
            success: true,
            valid: false,
            dealCode: dealCode,
            discountValue: 0,
            discountType: '',
            title: "",
            description: "",
            discountValue: "",
            totalOffer: 0,
            brandChecking: false,
            channelChecking: false,
            storeChecking: false,
            dateTimeChecking: false,
            tagOnApp: null,
            message: "Your cart is empty"
        });
        return dealCodeCheckResult;
    }
};

async function usesCustomerCheck(customerId, usesPerCustomer, usesFrequency, dealCode) {
    let whereClause = {
        customerId: customerId,
        paymentStatus: 'Done',
        couponCode: dealCode,
        orderStatus: {
            [Op.ne]: 'Cancelled'
        }
    };

    // If the frequency is perDay, filter orders created today
    if (usesFrequency === 'perDay') {
        const startOfToday = moment().startOf('day').toDate();
        const endOfToday = moment().endOf('day').toDate();

        whereClause.createdAt = {
            [Op.between]: [startOfToday, endOfToday]
        };
    }

    const customerOrderCount = await models.orders.count({
        where: whereClause
    });

    // Return true if the usage is under the allowed limit
    return customerOrderCount < usesPerCustomer;
}

async function dealCodeBrandsCheck(brandids, storesDetails) {
    const brandidsArr = brandids ? brandids.split(",") : [];
    let brandsCheckValid = false;

    if (storesDetails && storesDetails.clientId && storesDetails.clientId != null && storesDetails.clientId != '') {
        if (brandidsArr.length > 0) {
            for (var l = 0; l < brandidsArr.length; l++) {
                if (brandidsArr[l] == storesDetails.clientId) {
                    brandsCheckValid = true;
                    break;
                }
            }
        }
    }
    return brandsCheckValid;
};

async function dealCodeStoreCheck(storeRefIds, storesDetails) {
    const storeIdsArr = storeRefIds ? storeRefIds.split(",") : [];
    let validStoreRefIdCheck = false;

    if (storesDetails && storesDetails.refId && storesDetails.refId != null && storesDetails.refId != '') {
        if (storeIdsArr.length > 0) {
            if (storeIdsArr.includes(storesDetails.refId)) {
                validStoreRefIdCheck = true;
            }
        } else {
            validStoreRefIdCheck = true;
        }
    }
    return validStoreRefIdCheck;
};

async function dealCodeChannelsCheck(dealcodeChannels, orderType) {
    const channelsArr = dealcodeChannels ? dealcodeChannels.split(",") : [];
    let channelsCheckValid = false;

    if (orderType && orderType != null && orderType != '') {
        if (channelsArr.length > 0) {
            for (var c = 0; c < channelsArr.length; c++) {
                if (channelsArr[c] == orderType) {
                    channelsCheckValid = true;
                    break;
                }
            }
        }
    }
    return channelsCheckValid;
}

async function offerFromOfferToCheck(offerFrom, offerTo, currentDate, currentDay, dealCodeDetails) {

    let avaiableDealCode = false;
    if (dealCodeDetails.offerBasedOn == "daysWise") {
        const daysObj = dealCodeDetails.days
        // const daysObj = JSON.parse(dealCodeDetails.days)
        if (daysObj[currentDay]) {
            const currentTime = moment(currentDate).format('HH:mm:ss');
            if (dealCodeDetails.startTime != null && dealCodeDetails.endTime != null) {
                if (moment(dealCodeDetails.startTime, 'HH:mm:ss') <= moment(currentTime, 'HH:mm:ss') && moment(dealCodeDetails.endTime, 'HH:mm:ss') >= moment(currentTime, 'HH:mm:ss')) {
                    avaiableDealCode = true;
                }
            } else if (dealCodeDetails.startTime == null && dealCodeDetails.endTime != null) {
                if (moment(dealCodeDetails.endTime, 'HH:mm:ss') >= moment(currentTime, 'HH:mm:ss')) {
                    avaiableDealCode = true;
                }
            } else if (dealCodeDetails.startTime != null && dealCodeDetails.endTime == null) {
                if (moment(dealCodeDetails.startTime, 'HH:mm:ss') <= moment(currentTime, 'HH:mm:ss')) {
                    avaiableDealCode = true;
                }
            } else if (dealCodeDetails.startTime == null && dealCodeDetails.endTime == null) {
                avaiableDealCode = true;
            } else {
                avaiableDealCode = true;
            }
        }
    } else {
        if (offerFrom != null && offerTo != null) {
            if (moment(offerFrom).format('YYYY-MM-DD HH:mm:ss') <= currentDate && moment(offerTo).format('YYYY-MM-DD HH:mm:ss') >= currentDate) {
                avaiableDealCode = true
            }
        } else if (offerFrom == null && offerTo != null) {
            if (moment(offerTo).format('YYYY-MM-DD HH:mm:ss') >= currentDate) {
                avaiableDealCode = true
            }
        } else if (offerFrom != null && offerTo == null) {
            if (moment(offerFrom).format('YYYY-MM-DD HH:mm:ss') <= currentDate) {
                avaiableDealCode = true
            }
        } else if (offerFrom == null && offerTo == null) {
            avaiableDealCode = true
        }
    }
    return avaiableDealCode;
};

async function offerPriceCalculation(discountValue, cartTotalPrice, dealCode, minCartvalue, customerCartDetails, purchesProductids, purchesProductCategoryids, purchesProductQty, maxDiscountValue, discountType, purchaseProductType, title, description, tagOnApp) {

    let dealCodeCheckResult = [];
    let discountValueData = 0;

    if (minCartvalue != null) {
        if (Number(cartTotalPrice) >= minCartvalue) {

            if (purchesProductids && purchesProductids != null && purchesProductids != '') {
                var fixedPurchesProductidsCheck = await purchesProductidsCheck(customerCartDetails, purchesProductids, purchesProductQty, dealCode, discountValue, maxDiscountValue, discountType, cartTotalPrice, purchaseProductType, title, description, tagOnApp);
                return fixedPurchesProductidsCheck;
            } else {
                if (purchesProductCategoryids && purchesProductCategoryids != null && purchesProductCategoryids != '') {
                    let customerCartItemDetailsArr = [];
                    for (var c = 0; c < customerCartDetails.length; c++) {
                        var cartProductCategoryDetails = await models.productCategory.findOne({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { productId: customerCartDetails[c].productId, storeId: customerCartDetails[c].storeId } });
                        customerCartItemDetailsArr.push({
                            id: customerCartDetails[c].id,
                            storeId: customerCartDetails[c].storeId,
                            productId: customerCartDetails[c].productId,
                            itemQuantity: customerCartDetails[c].itemQuantity,
                            productTitle: customerCartDetails[c].product.title,
                            productPrice: customerCartDetails[c].product.price,
                            categoryId: cartProductCategoryDetails ? cartProductCategoryDetails.categoryId : null,
                            categoryTitle: cartProductCategoryDetails ? cartProductCategoryDetails.category.title : null,
                        });
                    }

                    var fixedPurchesProductCategoryidsCheck = await purchesProductCategoryidsCheck(customerCartItemDetailsArr, purchesProductCategoryids, purchesProductQty, dealCode, discountValue, maxDiscountValue, discountType, cartTotalPrice, purchaseProductType, title, description, tagOnApp);

                    return fixedPurchesProductCategoryidsCheck;
                } else {
                    if (discountValue != null && discountValue != '') {
                        discountValueData = discountValue;

                        if (discountType == 'percentage') {
                            discountValueData = (Number(cartTotalPrice) * Number(discountValue)) / Number(100);
                            if (maxDiscountValue != null && maxDiscountValue != '') {
                                if (discountValueData >= maxDiscountValue) {
                                    discountValueData = maxDiscountValue;
                                }
                            }
                        } else if (discountType == 'value') {
                            discountValueData = null;
                        }

                        if (discountValueData != null) {
                            dealCodeCheckResult.push({
                                success: true,
                                valid: true,
                                dealCode: dealCode,
                                discountValue: discountValue,
                                discountType: discountType,
                                title: title,
                                description: description,
                                totalOffer: discountValueData,
                                discountProductDetails: customerCartDetails,
                                brandChecking: true,
                                channelChecking: true,
                                storeChecking: true,
                                dateTimeChecking: true,
                                tagOnApp: tagOnApp,
                                message: `Successfully get ${discountValueData} offer`
                            });
                        } else {
                            dealCodeCheckResult.push({
                                success: true,
                                valid: false,
                                dealCode: dealCode,
                                discountValue: discountValue,
                                discountType: discountType,
                                totalOffer: 0,
                                brandChecking: true,
                                channelChecking: true,
                                storeChecking: true,
                                dateTimeChecking: true,
                                tagOnApp: tagOnApp,
                                message: `This offer is logically wrong`
                            });
                        }
                    }
                    return dealCodeCheckResult;
                }
            }

        } else {
            dealCodeCheckResult.push({
                success: true,
                valid: false,
                dealCode: dealCode,
                discountValue: 0,
                discountType: discountType,
                totalOffer: 0,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                tagOnApp: tagOnApp,
                message: 'Your cart total is below the minimum required for this coupon. Add more items to apply the discount!'
            });
            return dealCodeCheckResult;
        }
    } else {
        if (purchesProductids && purchesProductids != null && purchesProductids != '') {
            var fixedPurchesProductidsCheck = await purchesProductidsCheck(customerCartDetails, purchesProductids, purchesProductQty, dealCode, discountValue, maxDiscountValue, discountType, cartTotalPrice, purchaseProductType, title, description, tagOnApp);

            return fixedPurchesProductidsCheck;
        } else {
            if (purchesProductCategoryids && purchesProductCategoryids != null && purchesProductCategoryids != '') {
                let customerCartItemDetailsArr = [];
                for (var c = 0; c < customerCartDetails.length; c++) {
                    var cartProductCategoryDetails = await models.productCategory.findOne({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { productId: customerCartDetails[c].productId, storeId: customerCartDetails[c].storeId } });
                    customerCartItemDetailsArr.push({
                        id: customerCartDetails[c].id,
                        storeId: customerCartDetails[c].storeId,
                        productId: customerCartDetails[c].productId,
                        itemQuantity: customerCartDetails[c].itemQuantity,
                        productTitle: customerCartDetails[c].product.title,
                        productPrice: customerCartDetails[c].product.price,
                        categoryId: cartProductCategoryDetails ? cartProductCategoryDetails.categoryId : null,
                        categoryTitle: cartProductCategoryDetails ? cartProductCategoryDetails.category.title : null,
                    });
                }

                var fixedPurchesProductCategoryidsCheck = await purchesProductCategoryidsCheck(customerCartItemDetailsArr, purchesProductCategoryids, purchesProductQty, dealCode, discountValue, maxDiscountValue, discountType, cartTotalPrice, purchaseProductType, title, description, tagOnApp);

                return fixedPurchesProductCategoryidsCheck;
            } else {
                if (discountValue != null && discountValue != '') {
                    discountValueData = discountValue;

                    if (discountType == 'percentage') {
                        discountValueData = (Number(cartTotalPrice) * Number(discountValue)) / Number(100);
                        if (maxDiscountValue != null && maxDiscountValue != '') {
                            if (discountValueData >= maxDiscountValue) {
                                discountValueData = maxDiscountValue;
                            }
                        }
                    } else if (discountType == 'value') {
                        discountValueData = Number(cartTotalPrice) - Number(discountValue);
                    }

                    dealCodeCheckResult.push({
                        success: true,
                        valid: true,
                        dealCode: dealCode,
                        discountValue: discountValue,
                        discountType: discountType,
                        title: title,
                        description: description,
                        totalOffer: discountValueData,
                        discountProductDetails: customerCartDetails,
                        brandChecking: true,
                        channelChecking: true,
                        storeChecking: true,
                        dateTimeChecking: true,
                        tagOnApp: tagOnApp,
                        message: `Successfully get ${discountValueData} offer`
                    });
                }
                return dealCodeCheckResult;
            }
        }
    }
};

async function purchesProductidsCheck(customerCartDetails, purchesProductids, purchesProductQty, dealCode, discountValue, maxDiscountValue, discountType, cartTotalPrice, purchaseProductType, title, description, tagOnApp) {

    const purchesProductidsArr = purchesProductids ? purchesProductids.split(",") : [];
    let masterProductArr = [];
    if (purchesProductidsArr.length > 0) {
        var masterProductList = await models.masterProducts.findAll({ attributes: ["id", "title"], where: { id: { [Op.in]: purchesProductidsArr } } });
        if (masterProductList.length > 0) {
            for (var m = 0; m < masterProductList.length; m++) {
                masterProductArr.push(
                    masterProductList[m].title.toLowerCase()
                )
            }
        }
    }
    var purchesProductOfferCheckVal = await purchesProductOfferCheck(purchesProductQty, customerCartDetails, masterProductArr, purchaseProductType);

    let purchesProductOfferCheckResult = [];
    let totalOffer = 0;
    if (purchesProductOfferCheckVal && purchesProductOfferCheckVal.cartOfferProductIdsArr.length > 0) {

        if (discountType == 'fixed') {
            if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                totalOffer = discountValue * Math.floor(purchesProductOfferCheckVal.cartOfferProductQty / purchesProductQty);
            } else {
                totalOffer = discountValue * purchesProductOfferCheckVal.cartOfferProductIdsArr.length;
            }
        } else if (discountType == 'percentage') {
            totalOffer = (Number(cartTotalPrice) * Number(discountValue)) / Number(100);
        } else if (discountType == 'value') {
            if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                if (purchesProductOfferCheckVal.cartProductDetailsArr.length) {
                    for (var p = 0; p < purchesProductOfferCheckVal.cartProductDetailsArr.length; p++) {
                        totalOffer += (purchesProductOfferCheckVal.cartProductDetailsArr[p].productPrice * purchesProductOfferCheckVal.cartProductDetailsArr[p].productQuantity) - (Number(discountValue) * Math.floor(purchesProductOfferCheckVal.cartProductDetailsArr[p].productQuantity / purchesProductQty) + ((purchesProductOfferCheckVal.cartProductDetailsArr[p].productQuantity % purchesProductQty) * purchesProductOfferCheckVal.cartProductDetailsArr[p].productPrice));
                    }
                }
            } else {
                totalOffer = Number(purchesProductOfferCheckVal.cartOfferProductPrice) - (Number(discountValue) * Number(purchesProductOfferCheckVal.cartOfferProductQty));
            }
        }

        if (maxDiscountValue && maxDiscountValue != null && maxDiscountValue != '') {
            if (totalOffer >= maxDiscountValue) {
                totalOffer = maxDiscountValue;
            }
        }

        let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: purchesProductOfferCheckVal.cartOfferProductIdsArr }, storeId: customerCartDetails[0].storeId } });
        purchesProductOfferCheckResult.push({
            success: true,
            valid: true,
            dealCode: dealCode,
            discountValue: discountValue,
            discountType: discountType,
            title: title,
            description: description,
            discountProductDetails: discountProductDetails,
            totalOffer: totalOffer,
            brandChecking: true,
            channelChecking: true,
            storeChecking: true,
            dateTimeChecking: true,
            tagOnApp: tagOnApp,
            message: `successfully get the offer with valid product and discount type ${discountType}`
        });

    } else {

        purchesProductOfferCheckResult.push({
            success: true,
            valid: false,
            dealCode: dealCode,
            discountValue: null,
            discountType: discountType,
            title: title,
            description: description,
            discountProductDetails: [],
            totalOffer: 0,
            brandChecking: true,
            channelChecking: true,
            storeChecking: true,
            dateTimeChecking: true,
            tagOnApp: tagOnApp,
            message: `This coupon is not applicable to the selected product.`
        });
    }
    return purchesProductOfferCheckResult;
};

async function purchesProductOfferCheck(purchesProductQty, customerCartDetails, masterProductArr, purchaseProductType) {

    let cartOfferProductIdsArr = [];
    let cartOfferProductQty = 0;
    let cartOfferProductPrice = 0;
    let cartProductDetailsArr = [];

    if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
        for (var i = 0; i < customerCartDetails.length; i++) {
            // let productCheckValid = false;
            let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
            let productTitile = customerCartDetails[i].product.title.toLowerCase();
            for (var j = 0; j < masterProductArr.length; j++) {
                if (productTitile == masterProductArr[j]) {
                    // if (customerCartDetails[i].itemQuantity >= purchesProductQty) {
                    //     productCheckValid = true;
                    //     break;
                    // }

                    if (purchaseProductType == 'exclude') {
                        if (customerCartDetails[i].itemQuantity >= purchesProductQty) {
                            productCheckValid = false;
                            break;
                        }
                    } else {
                        if (customerCartDetails[i].itemQuantity >= purchesProductQty) {
                            productCheckValid = true;
                            break;
                        }
                    }
                }
            }
            if (productCheckValid == true) {
                cartOfferProductIdsArr.push(
                    customerCartDetails[i].productId
                )
                cartOfferProductQty += Number(customerCartDetails[i].itemQuantity);
                cartOfferProductPrice += Number(customerCartDetails[i].itemQuantity) * Number(customerCartDetails[i].product.price);
                cartProductDetailsArr.push({
                    "productPrice": Number(customerCartDetails[i].product.price),
                    "productQuantity": Number(customerCartDetails[i].itemQuantity)
                })
            }
        }
    } else {
        for (var i = 0; i < customerCartDetails.length; i++) {
            // let productCheckValid = false;
            let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
            let productTitile = customerCartDetails[i].product.title.toLowerCase();
            if (masterProductArr.includes(productTitile)) {
                // productCheckValid = true;
                productCheckValid = (purchaseProductType == 'exclude') ? false : true;
            }
            if (productCheckValid == true) {
                cartOfferProductIdsArr.push(
                    customerCartDetails[i].productId
                )
                cartOfferProductQty += Number(customerCartDetails[i].itemQuantity);
                cartOfferProductPrice += Number(customerCartDetails[i].itemQuantity) * Number(customerCartDetails[i].product.price);
            }
        }
    }
    return { cartOfferProductIdsArr: cartOfferProductIdsArr, cartOfferProductQty: cartOfferProductQty, cartOfferProductPrice: cartOfferProductPrice, cartProductDetailsArr: cartProductDetailsArr };
};

async function purchesProductCategoryidsCheck(customerCartItemDetailsArr, purchesProductCategoryids, purchesProductQty, dealCode, discountValue, maxDiscountValue, discountType, cartTotalPrice, purchaseProductType, title, description, tagOnApp) {

    const productCategoryidsArr = purchesProductCategoryids ? purchesProductCategoryids.split(",") : [];
    let masterCategoryArr = [];
    if (productCategoryidsArr.length > 0) {
        var masterCategoryList = await models.masterCategories.findAll({ attributes: ["id", "title"], where: { id: { [Op.in]: productCategoryidsArr } } });

        if (masterCategoryList.length > 0) {
            for (var w = 0; w < masterCategoryList.length; w++) {
                masterCategoryArr.push(
                    masterCategoryList[w].title.toLowerCase()
                )
            }
        }
    }
    var purchesProductCategoryOfferCheckVal = await purchesProductCategoryOfferCheck(purchesProductQty, customerCartItemDetailsArr, masterCategoryArr, purchaseProductType);

    let purchesProductCategoryOfferCheckResult = [];
    let totalOffer = 0;
    if (purchesProductCategoryOfferCheckVal && purchesProductCategoryOfferCheckVal.cartOfferProductIdsArr.length > 0) {

        if (discountType == 'fixed') {
            if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                totalOffer = discountValue * Math.floor(purchesProductCategoryOfferCheckVal.cartOfferProductQty / purchesProductQty);
            } else {
                totalOffer = discountValue * purchesProductCategoryOfferCheckVal.cartOfferProductIdsArr.length;
            }
        } else if (discountType == 'percentage') {
            if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                if (Number(purchesProductCategoryOfferCheckVal.cartOfferProductQty) > Number(purchesProductQty)) {
                    totalOffer = (Number(cartTotalPrice) * Number(discountValue)) / 100;
                } else {
                    totalOffer = null;
                }
            } else {
                totalOffer = (Number(cartTotalPrice) * Number(discountValue)) / 100;
            }
        } else if (discountType == 'value') {
            totalOffer = Number(purchesProductCategoryOfferCheckVal.cartOfferProductPrice) - (Number(discountValue) * Number(purchesProductCategoryOfferCheckVal.cartOfferProductQty));
        }

        if (totalOffer != null) {
            if (maxDiscountValue && maxDiscountValue != null && maxDiscountValue != '') {
                if (totalOffer >= maxDiscountValue) {
                    totalOffer = maxDiscountValue;
                }
            }
            let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: purchesProductCategoryOfferCheckVal.cartOfferProductIdsArr }, storeId: customerCartItemDetailsArr[0].storeId } });
            purchesProductCategoryOfferCheckResult.push({
                success: true,
                valid: true,
                dealCode: dealCode,
                discountValue: discountValue,
                discountType: discountType,
                title: title,
                description: description,
                discountProductDetails: discountProductDetails,
                totalOffer: totalOffer,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                tagOnApp: tagOnApp,
                message: `successfully get the offer with valid category and discount type ${discountType}`
            });
        } else {
            purchesProductCategoryOfferCheckResult.push({
                success: true,
                valid: false,
                dealCode: dealCode,
                discountValue: discountValue,
                discountType: discountType,
                title: title,
                description: description,
                discountProductDetails: [],
                totalOffer: 0,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                tagOnApp: tagOnApp,
                message: `Your cart does not contain items from the eligible category for this coupon.`
            });
        }
    } else {
        purchesProductCategoryOfferCheckResult.push({
            success: true,
            valid: false,
            dealCode: dealCode,
            discountValue: null,
            discountType: discountType,
            title: title,
            description: description,
            discountProductDetails: [],
            totalOffer: 0,
            brandChecking: true,
            channelChecking: true,
            storeChecking: true,
            dateTimeChecking: true,
            tagOnApp: tagOnApp,
            message: `Your cart does not contain items from the eligible category for this coupon.`
        });

    }
    return purchesProductCategoryOfferCheckResult;
};

async function purchesProductCategoryOfferCheck(purchesProductQty, customerCartItemDetailsArr, masterCategoryArr, purchaseProductType) {

    let cartOfferProductIdsArr = [];
    let cartOfferProductQty = 0;
    let cartOfferProductPrice = 0;

    if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
        for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
            let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
            let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
            for (var j = 0; j < masterCategoryArr.length; j++) {
                if (productCategoryTitle == masterCategoryArr[j]) {
                    if (purchaseProductType == 'exclude') {
                        if (customerCartItemDetailsArr[i].itemQuantity >= purchesProductQty) {
                            productCheckValid = false;
                            break;
                        }
                    } else {
                        if (customerCartItemDetailsArr[i].itemQuantity >= purchesProductQty) {
                            productCheckValid = true;
                            break;
                        }
                    }
                }
            }
            if (productCheckValid == true) {
                cartOfferProductIdsArr.push(
                    customerCartItemDetailsArr[i].productId
                )
                cartOfferProductQty += Number(customerCartItemDetailsArr[i].itemQuantity);
                cartOfferProductPrice += Number(customerCartItemDetailsArr[i].itemQuantity) * Number(customerCartItemDetailsArr[i].productPrice);
            }
        }
    } else {
        for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
            // let productCheckValid = false;
            let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
            // let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
            // for (var j = 0; j < masterCategoryArr.length; j++) {
            //     if (productCategoryTitle == masterCategoryArr[j]) {
            //         // productCheckValid = true;
            //         productCheckValid = (purchaseProductType == 'exclude') ? false : true;
            //         break;
            //     }
            // }
            let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
            if (masterCategoryArr.includes(productCategoryTitle)) {
                productCheckValid = (purchaseProductType == 'exclude') ? false : true;
            }
            if (productCheckValid == true) {
                cartOfferProductIdsArr.push(
                    customerCartItemDetailsArr[i].productId
                )
                cartOfferProductQty += Number(customerCartItemDetailsArr[i].itemQuantity);
                cartOfferProductPrice += Number(customerCartItemDetailsArr[i].itemQuantity) * Number(customerCartItemDetailsArr[i].productPrice);
            }
        }
    }
    return { cartOfferProductIdsArr: cartOfferProductIdsArr, cartOfferProductQty: cartOfferProductQty, cartOfferProductPrice: cartOfferProductPrice };
};

async function discountTypeItemOfferPriceCalculation(customerCartDetails, dealCodeDetails, cartTotalPrice, dealCode) {

    if (dealCodeDetails.purchesProductids && dealCodeDetails.purchesProductids != null && dealCodeDetails.purchesProductids != '') {
        var itemPurchesProductidsCheckResponse = await itemPurchesProductidsCheck(customerCartDetails, dealCodeDetails.purchesProductids, dealCodeDetails.purchesProductQty, dealCode, dealCodeDetails.sameitem, dealCodeDetails.offerItemid, dealCodeDetails.offerItemprice, dealCodeDetails.maxDiscountValue, dealCodeDetails.offerItemCategory, dealCodeDetails.purchaseProductType, dealCodeDetails.title, dealCodeDetails.description, dealCodeDetails.discountedItemType, dealCodeDetails.offerItemQty);
        return itemPurchesProductidsCheckResponse;
    } else if (dealCodeDetails.purchesProductCategoryids && dealCodeDetails.purchesProductCategoryids != null && dealCodeDetails.purchesProductCategoryids != '') {
        let customerCartItemDetailsArr = [];
        for (var c = 0; c < customerCartDetails.length; c++) {
            var cartProductCategoryDetails = await models.productCategory.findOne({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { productId: customerCartDetails[c].productId, storeId: customerCartDetails[c].storeId } });
            customerCartItemDetailsArr.push({
                id: customerCartDetails[c].id,
                storeId: customerCartDetails[c].storeId,
                productId: customerCartDetails[c].productId,
                itemQuantity: customerCartDetails[c].itemQuantity,
                productTitle: customerCartDetails[c].product.title,
                productPrice: customerCartDetails[c].product.price,
                categoryId: cartProductCategoryDetails ? cartProductCategoryDetails.categoryId : null,
                categoryTitle: cartProductCategoryDetails ? cartProductCategoryDetails.category.title : null,
            });
        }

        var itemPurchesProductCategoryidsCheckResponse = await itemPurchesProductCategoryidsCheck(customerCartItemDetailsArr, dealCodeDetails.purchesProductCategoryids, dealCodeDetails.purchesProductQty, dealCode, dealCodeDetails.sameitem, dealCodeDetails.offerItemid, dealCodeDetails.offerItemprice, dealCodeDetails.maxDiscountValue, dealCodeDetails.purchaseProductType, dealCodeDetails.title, dealCodeDetails.description, dealCodeDetails.discountedItemType, dealCodeDetails.tagOnApp, dealCodeDetails.offerItemCategory, dealCodeDetails.offerItemQty);

        return itemPurchesProductCategoryidsCheckResponse;
    } else {
        if (dealCodeDetails.brandids && dealCodeDetails.brandids != null && dealCodeDetails.brandids != '') {
            var itemBrandidsCheckResponse = await itemBrandidsCheck(customerCartDetails, dealCodeDetails.purchesProductQty, dealCode, dealCodeDetails.sameitem, dealCodeDetails.offerItemid, dealCodeDetails.offerItemCategory, dealCodeDetails.offerItemprice, dealCodeDetails.maxDiscountValue, dealCodeDetails.title, dealCodeDetails.description);
            return itemBrandidsCheckResponse;
        }
    }
}

async function itemPurchesProductidsCheck(customerCartDetails, purchesProductids, purchesProductQty, dealCode, sameitem, offerItemid, offerItemprice, maxDiscountValue, offerItemCategory, purchaseProductType, title, description, discountedItemType, offerItemQty) {

    const purchesProductidsArr = purchesProductids ? purchesProductids.split(",") : [];
    let masterProductArr = [];
    if (purchesProductidsArr.length > 0) {
        var masterProductList = await models.masterProducts.findAll({ attributes: ["id", "title"], where: { id: { [Op.in]: purchesProductidsArr } } });
        if (masterProductList.length > 0) {
            for (var m = 0; m < masterProductList.length; m++) {
                masterProductArr.push(
                    masterProductList[m].title.toLowerCase()
                )
            }
        }
    }

    if (sameitem != 'yes') {
        var differentItemOfferCheckResponse = await differentItemOfferCheck(purchesProductQty, customerCartDetails, masterProductArr, offerItemid, offerItemCategory, purchaseProductType, discountedItemType);

        let differentItemOfferCheckResult = [];
        let totalOffer = 0;
        let totalOfferCartProductQty = 0;

        let discountedProductListArr = [];

        // offerItemDetailsArr.push({
        //     "offerItemCartQty": Number(customerCartDetails[i].itemQuantity),
        //     "offerProductId": customerCartDetails[i].productId,
        //     "offerProductPrice": Number(customerCartDetails[i].product.price),
        // })
        // "productId": customerCartDetails[i].productId,
        //                     "productPrice": Number(customerCartDetails[i].product.price),
        //                     "productQuantity": Number(customerCartDetails[i].itemQuantity)

        if (differentItemOfferCheckResponse && differentItemOfferCheckResponse.cartOfferProductIdsArr.length > 0) {

            if (offerItemprice && offerItemprice != null && offerItemprice != '') {

                if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {

                    if (differentItemOfferCheckResponse.offerItemDetailsArr.length > 0) {
                        for (var y = 0; y < differentItemOfferCheckResponse.offerItemDetailsArr.length; y++) {
                            if (differentItemOfferCheckResponse.offerItemDetailsArr[y].productId && differentItemOfferCheckResponse.offerItemDetailsArr[y].productId != null) {
                                for (var p = 0; p < differentItemOfferCheckResponse.cartProductDetailsArr.length; p++) {
                                    totalOfferCartProductQty += Number(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                                }
                                let offerProductCalculatedQty = Math.floor(totalOfferCartProductQty / purchesProductQty);
                                if (offerProductCalculatedQty >= differentItemOfferCheckResponse.offerItemDetailsArr[y].productQuantity) {
                                    offerProductCalculatedQty = differentItemOfferCheckResponse.offerItemDetailsArr[y].productQuantity;
                                }
                                totalOffer += (offerProductCalculatedQty * differentItemOfferCheckResponse.offerItemDetailsArr[y].productPrice) - (offerProductCalculatedQty * offerItemprice);
                            }
                        }
                    }


                    // if (differentItemOfferCheckResponse.offerProductId && differentItemOfferCheckResponse.offerProductId != null) {
                    //     for (var p = 0; p < differentItemOfferCheckResponse.cartProductDetailsArr.length; p++) {
                    //         totalOfferCartProductQty += Number(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                    //     }
                    //     let offerProductCalculatedQty = Math.floor(totalOfferCartProductQty / purchesProductQty);
                    //     if (offerProductCalculatedQty >= differentItemOfferCheckResponse.offerItemCartQty) {
                    //         offerProductCalculatedQty = differentItemOfferCheckResponse.offerItemCartQty;
                    //     }
                    //     totalOffer = (offerProductCalculatedQty * differentItemOfferCheckResponse.offerProductPrice) - (offerProductCalculatedQty * offerItemprice);
                    // }
                } else {
                    if (differentItemOfferCheckResponse.offerItemDetailsArr.length > 0) {
                        for (var y = 0; y < differentItemOfferCheckResponse.offerItemDetailsArr.length; y++) {
                            if (differentItemOfferCheckResponse.offerItemDetailsArr[y].productId && differentItemOfferCheckResponse.offerItemDetailsArr[y].productId != null) {
                                for (var p = 0; p < differentItemOfferCheckResponse.cartProductDetailsArr.length; p++) {
                                    totalOfferCartProductQty += Number(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                                }
                                if (totalOfferCartProductQty >= differentItemOfferCheckResponse.offerItemDetailsArr[y].productQuantity) {
                                    totalOfferCartProductQty = differentItemOfferCheckResponse.offerItemDetailsArr[y].productQuantity;
                                }
                                totalOffer += (totalOfferCartProductQty * differentItemOfferCheckResponse.offerItemDetailsArr[y].productPrice) - (totalOfferCartProductQty * offerItemprice);
                            }
                        }
                    }

                    // if (differentItemOfferCheckResponse.offerProductId && differentItemOfferCheckResponse.offerProductId != null) {
                    //     for (var p = 0; p < differentItemOfferCheckResponse.cartProductDetailsArr.length; p++) {
                    //         totalOfferCartProductQty += Number(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                    //     }
                    //     if (totalOfferCartProductQty >= differentItemOfferCheckResponse.offerItemCartQty) {
                    //         totalOfferCartProductQty = differentItemOfferCheckResponse.offerItemCartQty;
                    //     }
                    //     totalOffer = (totalOfferCartProductQty * differentItemOfferCheckResponse.offerProductPrice) - (totalOfferCartProductQty * offerItemprice);
                    // }
                }

                discountedProductListArr = differentItemOfferCheckResponse.offerItemDetailsArr;

            } else {

                if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {

                    // if (differentItemOfferCheckResponse.offerProductId && differentItemOfferCheckResponse.offerProductId != null) {
                    //     for (var p = 0; p < differentItemOfferCheckResponse.cartProductDetailsArr.length; p++) {
                    //         totalOfferCartProductQty += Number(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                    //     }
                    //     let offerProductCalculatedQty = Math.floor(totalOfferCartProductQty / purchesProductQty);
                    //     if (offerProductCalculatedQty >= differentItemOfferCheckResponse.offerItemCartQty) {
                    //         offerProductCalculatedQty = differentItemOfferCheckResponse.offerItemCartQty;
                    //     }
                    //     totalOffer = (offerProductCalculatedQty * differentItemOfferCheckResponse.offerProductPrice);
                    // }

                    // if (differentItemOfferCheckResponse.offerItemDetailsArr.length > 0) {
                    //     for (var y = 0; y < differentItemOfferCheckResponse.offerItemDetailsArr.length; y++) {
                    //         if (differentItemOfferCheckResponse.offerItemDetailsArr[y].productId && differentItemOfferCheckResponse.offerItemDetailsArr[y].productId != null) {
                    //             for (var p = 0; p < differentItemOfferCheckResponse.cartProductDetailsArr.length; p++) {
                    //                 totalOfferCartProductQty += Number(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                    //             }
                    //             let offerProductCalculatedQty = Math.floor(totalOfferCartProductQty / purchesProductQty);
                    //             if (offerProductCalculatedQty >= differentItemOfferCheckResponse.offerItemDetailsArr[y].productQuantity) {
                    //                 offerProductCalculatedQty = differentItemOfferCheckResponse.offerItemDetailsArr[y].productQuantity;
                    //             }
                    //             totalOffer += (offerProductCalculatedQty * differentItemOfferCheckResponse.offerItemDetailsArr[y].productPrice);
                    //         }
                    //     }
                    // }

                    if (differentItemOfferCheckResponse.offerItemDetailsArr.length > 0) {
                        if (differentItemOfferCheckResponse.cartProductDetailsArr.length > 0) {
                            for (var p = 0; p < differentItemOfferCheckResponse.cartProductDetailsArr.length; p++) {
                                if (differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity >= purchesProductQty) {
                                    if (differentItemOfferCheckResponse.offerCategoryProductArr.length > 0) {
                                        totalOfferCartProductQty += Number(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                                    } else {
                                        totalOfferCartProductQty += Number(Math.floor(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity / purchesProductQty));
                                    }
                                    // totalOfferCartProductQty += Number(Math.floor(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity / purchesProductQty));
                                }
                            }
                        }
                        if (differentItemOfferCheckResponse.offerCategoryProductArr.length > 0) {
                            totalOfferCartProductQty = Number(Math.floor(totalOfferCartProductQty / purchesProductQty));
                        }
                        const combinedProducts = [];
                        for (const item of differentItemOfferCheckResponse.offerItemDetailsArr) {
                            for (let j = 0; j < item.productQuantity; j++) {
                                combinedProducts.push({
                                    productId: item.productId,
                                    productPrice: item.productPrice,
                                    productQuantity: item.productQuantity
                                });
                            }
                        }
                        if (discountedItemType == 'Max') {
                            combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                        } else {
                            combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                        }
                        const offerProductsListArr = [];
                        if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                            for (let i = 0; i < Number(offerItemQty); i++) {
                                totalOffer += combinedProducts[i].productPrice;

                                offerProductsListArr.push({
                                    productId: combinedProducts[i].productId,
                                    productPrice: combinedProducts[i].productPrice,
                                    productQuantity: combinedProducts[i].productQuantity
                                });
                            }
                        } else {
                            for (let i = 0; i < Math.min(totalOfferCartProductQty, combinedProducts.length); i++) {
                                totalOffer += combinedProducts[i].productPrice;

                                offerProductsListArr.push({
                                    productId: combinedProducts[i].productId,
                                    productPrice: combinedProducts[i].productPrice,
                                    productQuantity: combinedProducts[i].productQuantity
                                });
                            }
                        }

                        if (offerProductsListArr.length > 0) {
                            const uniqueProducts = Array.from(
                                new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                            );
                            discountedProductListArr = uniqueProducts;
                        }
                    }

                } else {

                    // if (differentItemOfferCheckResponse.offerProductId && differentItemOfferCheckResponse.offerProductId != null) {
                    //     for (var p = 0; p < differentItemOfferCheckResponse.cartProductDetailsArr.length; p++) {
                    //         totalOfferCartProductQty += Number(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                    //     }
                    //     if (totalOfferCartProductQty >= differentItemOfferCheckResponse.offerItemCartQty) {
                    //         totalOfferCartProductQty = differentItemOfferCheckResponse.offerItemCartQty;
                    //     }
                    //     totalOffer = (totalOfferCartProductQty * differentItemOfferCheckResponse.offerProductPrice);
                    // }

                    // if (differentItemOfferCheckResponse.offerItemDetailsArr.length > 0) {
                    //     for (var y = 0; y < differentItemOfferCheckResponse.offerItemDetailsArr.length; y++) {
                    //         if (differentItemOfferCheckResponse.offerItemDetailsArr[y].offerProductId && differentItemOfferCheckResponse.offerItemDetailsArr[y].offerProductId != null) {
                    //             let totalOfferCartProductQtyData = 0; 
                    //             for (var p = 0; p < differentItemOfferCheckResponse.cartProductDetailsArr.length; p++) {
                    //                 totalOfferCartProductQtyData += Number(differentItemOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                    //             }
                    //             if (totalOfferCartProductQtyData >= differentItemOfferCheckResponse.offerItemDetailsArr[y].offerItemCartQty) {
                    //                 totalOfferCartProductQtyData = differentItemOfferCheckResponse.offerItemDetailsArr[y].offerItemCartQty;
                    //             }
                    //             totalOffer += (totalOfferCartProductQtyData * differentItemOfferCheckResponse.offerItemDetailsArr[y].offerProductPrice);
                    //         }
                    //     }
                    // }



                    if (differentItemOfferCheckResponse.offerItemDetailsArr.length > 0) {
                        // Step 1: Get total cart quantity
                        let totalCartQty = 0;
                        const combinedProducts = [];
                        for (const cartItem of differentItemOfferCheckResponse.cartProductDetailsArr) {
                            for (let i = 0; i < cartItem.productQuantity; i++) {
                                // combinedProducts.push({
                                //     productPrice: cartItem.productPrice
                                // });
                                combinedProducts.push({
                                    productId: cartItem.productId,
                                    productPrice: cartItem.productPrice,
                                    productQuantity: cartItem.productQuantity
                                });
                            }
                            totalCartQty += Number(cartItem.productQuantity);
                        }

                        // Step 2: Combine both arrays into one unified list of offer-eligible items

                        // Add offer items
                        let totalOfferItemQty = 0;
                        for (const item of differentItemOfferCheckResponse.offerItemDetailsArr) {
                            for (let j = 0; j < item.productQuantity; j++) {
                                // combinedProducts.push({
                                //     productPrice: item.productPrice
                                // });
                                combinedProducts.push({
                                    productId: item.productId,
                                    productPrice: item.productPrice,
                                    productQuantity: item.productQuantity
                                });
                            }
                            totalOfferItemQty += Number(item.productQuantity);
                        }

                        // Optional: Add cart items too if they are also candidates for discount (you can skip this if not needed)
                        /*
                        for (const item of differentItemOfferCheckResponse.cartProductDetailsArr) {
                          for (let i = 0; i < item.productQuantity; i++) {
                            combinedProducts.push({
                              productPrice: item.productPrice
                            });
                          }
                        }
                        */

                        let minItemQty = Math.min(totalCartQty, totalOfferItemQty);
                        // Step 3: Sort by price ascending
                        if (discountedItemType == 'Max') {
                            combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                        } else {
                            combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                        }
                        // combinedProducts.sort((a, b) => a.productPrice - b.productPrice);

                        // Step 4: Pick cheapest `totalCartQty` items and sum their prices
                        // for (let i = 0; i < Math.min(totalCartQty, combinedProducts.length); i++) {

                        const offerProductsListArr = [];
                        if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                            for (let i = 0; i < Number(offerItemQty); i++) {
                                totalOffer += combinedProducts[i].productPrice;

                                offerProductsListArr.push({
                                    productId: combinedProducts[i].productId,
                                    productPrice: combinedProducts[i].productPrice,
                                    productQuantity: combinedProducts[i].productQuantity
                                });
                            }
                        } else {
                            for (let i = 0; i < Math.min(minItemQty, combinedProducts.length); i++) {
                                totalOffer += combinedProducts[i].productPrice;

                                offerProductsListArr.push({
                                    productId: combinedProducts[i].productId,
                                    productPrice: combinedProducts[i].productPrice,
                                    productQuantity: combinedProducts[i].productQuantity
                                });
                            }
                        }

                        if (offerProductsListArr.length > 0) {
                            const uniqueProducts = Array.from(
                                new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                            );
                            discountedProductListArr = uniqueProducts;
                        }
                    }
                }
            }

            if (maxDiscountValue && maxDiscountValue != null && maxDiscountValue != '') {
                if (totalOffer >= maxDiscountValue) {
                    totalOffer = maxDiscountValue;
                }
            }

            let cartOfferProductIdList = [];
            if (discountedProductListArr.length > 0) {
                for (let i = 0; i < discountedProductListArr.length; i++) {
                    cartOfferProductIdList.push(
                        discountedProductListArr[i].productId
                    )
                }
            }

            // let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: differentItemOfferCheckResponse.cartOfferProductIdsArr }, storeId: customerCartDetails[0].storeId } });
            let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: cartOfferProductIdList } } });

            differentItemOfferCheckResult.push({
                success: true,
                valid: true,
                dealCode: dealCode,
                discountValue: null,
                discountType: 'item',
                title: title,
                description: description,
                discountProductDetails: discountProductDetails,
                totalOffer: totalOffer,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                message: `successfully get the offer`
            });
        } else {
            differentItemOfferCheckResult.push({
                success: true,
                valid: false,
                dealCode: dealCode,
                discountValue: null,
                discountType: 'item',
                discountProductDetails: [],
                totalOffer: 0,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                message: `The required offer item is not in your cart.`
            });
        }
        return differentItemOfferCheckResult;

    } else {
        var sameItemOfferCheckResponse = await sameItemOfferCheck(customerCartDetails, masterProductArr, purchaseProductType, discountedItemType);

        let sameItemOfferCheckResult = [];
        let totalOffer = 0;

        let discountedProductListArr = [];

        if (sameItemOfferCheckResponse && sameItemOfferCheckResponse.cartOfferProductIdsArr.length > 0) {
            if (offerItemprice && offerItemprice != null && offerItemprice != '') {
                if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                    const combinedProducts = [];
                    for (const item of sameItemOfferCheckResponse.cartProductDetailsArr) {
                        for (let j = 0; j < item.productQuantity; j++) {
                            combinedProducts.push({
                                productId: item.productId,
                                productPrice: item.productPrice,
                                productQuantity: item.productQuantity,
                            });
                        }
                    }
                    if (discountedItemType == 'Max') {
                        combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                    } else {
                        combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                    }
                    let reminder = Math.floor(combinedProducts.length / (Number(purchesProductQty) + 1))
                    if (reminder >= 1) {
                        const offerProductsListArr = [];
                        if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                            for (var p = 0; p < Math.min(Number(offerItemQty), reminder); p++) {
                                totalOffer += Number(combinedProducts[p].productPrice) - Number(offerItemprice);

                                offerProductsListArr.push({
                                    productId: combinedProducts[p].productId,
                                    productPrice: combinedProducts[p].productPrice,
                                    productQuantity: combinedProducts[p].productQuantity
                                });
                            }
                        } else {
                            for (var p = 0; p < reminder; p++) {
                                totalOffer += Number(combinedProducts[p].productPrice) - Number(offerItemprice);

                                offerProductsListArr.push({
                                    productId: combinedProducts[p].productId,
                                    productPrice: combinedProducts[p].productPrice,
                                    productQuantity: combinedProducts[p].productQuantity
                                });
                            }
                        }

                        if (offerProductsListArr.length > 0) {
                            const uniqueProducts = Array.from(
                                new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                            );
                            discountedProductListArr = uniqueProducts;
                        }

                    } else {
                        sameItemOfferCheckResult.push({
                            success: true,
                            valid: false,
                            dealCode: dealCode,
                            discountValue: null,
                            discountType: 'item',
                            discountProductDetails: [],
                            offerItemprice: null,
                            totalOffer: 0,
                            brandChecking: true,
                            channelChecking: true,
                            storeChecking: true,
                            dateTimeChecking: true,
                            tagOnApp: tagOnApp,
                            message: `Please add the required quantity to your cart to avail the offer.`
                        });
                    }
                } else {
                    const combinedProducts = [];
                    for (const item of sameItemOfferCheckResponse.cartProductDetailsArr) {
                        for (let j = 0; j < item.productQuantity; j++) {
                            combinedProducts.push({
                                productId: item.productId,
                                productPrice: item.productPrice,
                                productQuantity: item.productQuantity,
                            });
                        }
                    }
                    if (discountedItemType == 'Max') {
                        combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                    } else {
                        combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                    }
                    if (combinedProducts.length > 0) {
                        const offerProductsListArr = [];
                        if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                            for (var p = 0; p < Number(offerItemQty); p++) {
                                totalOffer += Number(combinedProducts[p].productPrice) - Number(offerItemprice);

                                offerProductsListArr.push({
                                    productId: combinedProducts[p].productId,
                                    productPrice: combinedProducts[p].productPrice,
                                    productQuantity: combinedProducts[p].productQuantity
                                });
                            }
                        } else {
                            for (var p = 0; p < combinedProducts.length; p++) {
                                totalOffer += Number(combinedProducts[p].productPrice) - Number(offerItemprice);

                                offerProductsListArr.push({
                                    productId: combinedProducts[p].productId,
                                    productPrice: combinedProducts[p].productPrice,
                                    productQuantity: combinedProducts[p].productQuantity
                                });
                            }
                        }
                        if (offerProductsListArr.length > 0) {
                            const uniqueProducts = Array.from(
                                new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                            );
                            discountedProductListArr = uniqueProducts;
                        }
                    }
                }
            } else {
                if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                    const combinedProducts = [];
                    for (const item of sameItemOfferCheckResponse.cartProductDetailsArr) {
                        for (let j = 0; j < item.productQuantity; j++) {
                            combinedProducts.push({
                                productId: item.productId,
                                productPrice: item.productPrice,
                                productQuantity: item.productQuantity,
                            });
                        }
                    }
                    if (discountedItemType == 'Max') {
                        combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                    } else {
                        combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                    }

                    let reminder = Math.floor(combinedProducts.length / (Number(purchesProductQty) + 1))

                    if (reminder >= 1) {
                        const offerProductsListArr = [];
                        if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                            for (var p = 0; p < Math.min(Number(offerItemQty), reminder); p++) {
                                totalOffer += combinedProducts[p].productPrice;

                                offerProductsListArr.push({
                                    productId: combinedProducts[p].productId,
                                    productPrice: combinedProducts[p].productPrice,
                                    productQuantity: combinedProducts[p].productQuantity
                                });
                            }
                        } else {
                            for (var p = 0; p < reminder; p++) {
                                totalOffer += Number(combinedProducts[p].productPrice);

                                offerProductsListArr.push({
                                    productId: combinedProducts[p].productId,
                                    productPrice: combinedProducts[p].productPrice,
                                    productQuantity: combinedProducts[p].productQuantity
                                });
                            }
                        }

                        if (offerProductsListArr.length > 0) {
                            const uniqueProducts = Array.from(
                                new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                            );
                            discountedProductListArr = uniqueProducts;
                        }
                    } else {
                        sameItemOfferCheckResult.push({
                            success: true,
                            valid: false,
                            dealCode: dealCode,
                            discountValue: null,
                            discountType: 'item',
                            discountProductDetails: [],
                            offerItemprice: null,
                            totalOffer: 0,
                            brandChecking: true,
                            channelChecking: true,
                            storeChecking: true,
                            dateTimeChecking: true,
                            tagOnApp: tagOnApp,
                            message: `Please add the required quantity to your cart to avail the offer.`
                        });
                    }
                } else {

                    const combinedProducts = [];
                    for (const item of sameItemOfferCheckResponse.cartProductDetailsArr) {
                        for (let j = 0; j < item.productQuantity; j++) {
                            combinedProducts.push({
                                productId: item.productId,
                                productPrice: item.productPrice,
                                productQuantity: item.productQuantity,
                            });
                        }
                    }
                    if (discountedItemType == 'Max') {
                        combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                    } else {
                        combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                    }
                    const offerProductsListArr = [];
                    if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                        for (var p = 0; p < Number(offerItemQty); p++) {
                            totalOffer += combinedProducts[p].productPrice;

                            offerProductsListArr.push({
                                productId: combinedProducts[p].productId,
                                productPrice: combinedProducts[p].productPrice,
                                productQuantity: combinedProducts[p].productQuantity
                            });
                        }
                    } else {
                        for (var p = 0; p < combinedProducts.length; p++) {
                            totalOffer += combinedProducts[p].productPrice;

                            offerProductsListArr.push({
                                productId: combinedProducts[p].productId,
                                productPrice: combinedProducts[p].productPrice,
                                productQuantity: combinedProducts[p].productQuantity
                            });
                        }
                    }
                    if (offerProductsListArr.length > 0) {
                        const uniqueProducts = Array.from(
                            new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                        );
                        discountedProductListArr = uniqueProducts;
                    }
                }
            }

            if (maxDiscountValue && maxDiscountValue != null && maxDiscountValue != '') {
                if (totalOffer >= maxDiscountValue) {
                    totalOffer = maxDiscountValue;
                }
            }

            let cartOfferProductIdList = [];
            if (discountedProductListArr.length > 0) {
                for (let i = 0; i < discountedProductListArr.length; i++) {
                    cartOfferProductIdList.push(
                        discountedProductListArr[i].productId
                    )
                }
            }

            // let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: sameItemOfferCheckResponse.cartOfferProductIdsArr }, storeId: customerCartDetails[0].storeId } });
            let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: cartOfferProductIdList } } });
            sameItemOfferCheckResult.push({
                success: true,
                valid: true,
                dealCode: dealCode,
                discountValue: null,
                discountType: 'item',
                title: title,
                description: description,
                discountProductDetails: discountProductDetails,
                totalOffer: totalOffer,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                message: `successfully get the offer with valid product`
            });
        } else {
            sameItemOfferCheckResult.push({
                success: true,
                valid: false,
                dealCode: dealCode,
                discountValue: null,
                discountType: 'item',
                discountProductDetails: [],
                totalOffer: 0,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                message: `The required offer item is not in your cart.`
            });
        }
        return sameItemOfferCheckResult;
    }
};

async function differentItemOfferCheck(purchesProductQty, customerCartDetails, masterProductArr, offerItemid, offerItemCategory, purchaseProductType, discountedItemType) {

    let cartOfferProductIdsArr = [];
    let cartOfferProductQty = 0;
    let cartOfferProductPrice = 0;
    let cartProductDetailsArr = [];
    let offerItemidCheckValid = false;
    let offerItemCartQty = 0;
    let offerProductId = null;
    let offerProductPrice = 0;
    let offerCategoryProductArr = [];
    let offerItemDetailsArr = []

    if ((offerItemid && offerItemid != null && offerItemid != '') || (offerItemCategory && offerItemCategory != null && offerItemCategory != '')) {
        if (offerItemid && offerItemid != null && offerItemid != '') {
            // let discountMasterProductsDetails = await models.masterProducts.findOne({ attributes: ["id", "slug", "title"], where: { id: offerItemid } });
            // if (discountMasterProductsDetails) {
            //     for (var i = 0; i < customerCartDetails.length; i++) {
            //         if (customerCartDetails[i].product.title == discountMasterProductsDetails.title) {
            //             offerItemidCheckValid = true;
            //             offerItemCartQty = Number(customerCartDetails[i].itemQuantity);
            //             offerProductId = customerCartDetails[i].productId;
            //             offerProductPrice = Number(customerCartDetails[i].product.price);
            //             break;
            //         }
            //     }
            // }

            const offerItemidsArr = offerItemid ? offerItemid.split(",") : [];
            let discountMasterProductsDetails = await models.masterProducts.findAll({ attributes: ["id", "slug", "title"], where: { id: { [Op.in]: offerItemidsArr } } });
            if (discountMasterProductsDetails.length > 0) {
                for (var i = 0; i < customerCartDetails.length; i++) {
                    let productCheckValid = false;
                    for (var j = 0; j < discountMasterProductsDetails.length; j++) {
                        if (customerCartDetails[i].product.title.toLowerCase() == discountMasterProductsDetails[j].title.toLowerCase()) {
                            productCheckValid = true;
                            break;
                        }
                    }
                    if (productCheckValid == true) {
                        offerItemDetailsArr.push({
                            "productId": customerCartDetails[i].productId,
                            "productPrice": Number(customerCartDetails[i].product.price),
                            "productQuantity": Number(customerCartDetails[i].itemQuantity)
                        })
                    }
                }
            }

            if (offerItemDetailsArr.length > 0) {
                offerItemidCheckValid = true;
            }
        } else {
            if (offerItemCategory && offerItemCategory != null && offerItemCategory != '') {

                const productCategoryidsArr = offerItemCategory ? offerItemCategory.split(",") : [];
                let masterCategoryArr = [];
                if (productCategoryidsArr.length > 0) {
                    var masterCategoryList = await models.masterCategories.findAll({ attributes: ["id", "title"], where: { id: { [Op.in]: productCategoryidsArr } } });

                    if (masterCategoryList.length > 0) {
                        for (var w = 0; w < masterCategoryList.length; w++) {
                            masterCategoryArr.push(
                                masterCategoryList[w].title.toLowerCase()
                            )
                        }
                    }
                }

                let customerCartItemDetailsArr = [];
                for (var c = 0; c < customerCartDetails.length; c++) {
                    var cartProductCategoryDetails = await models.productCategory.findOne({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { productId: customerCartDetails[c].productId, storeId: customerCartDetails[c].storeId } });
                    customerCartItemDetailsArr.push({
                        id: customerCartDetails[c].id,
                        storeId: customerCartDetails[c].storeId,
                        productId: customerCartDetails[c].productId,
                        itemQuantity: customerCartDetails[c].itemQuantity,
                        productTitle: customerCartDetails[c].product.title,
                        productPrice: customerCartDetails[c].product.price,
                        categoryId: cartProductCategoryDetails ? cartProductCategoryDetails.categoryId : null,
                        categoryTitle: cartProductCategoryDetails ? cartProductCategoryDetails.category.title : null,
                    });
                }

                if (customerCartItemDetailsArr.length > 0) {
                    if (masterCategoryArr.length > 0) {
                        for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
                            let productCheckValid = false;
                            // let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                            // for (var j = 0; j < masterCategoryArr.length; j++) {
                            //     if (productCategoryTitle == masterCategoryArr[j]) {
                            //         productCheckValid = true;
                            //         break;
                            //     }
                            // }
                            let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                            if (masterCategoryArr.includes(productCategoryTitle)) {
                                productCheckValid = true;
                            }
                            if (productCheckValid == true) {
                                offerCategoryProductArr.push({
                                    // "offerProductId": customerCartItemDetailsArr[i].productId,
                                    // "offerProductQty": Number(customerCartItemDetailsArr[i].itemQuantity),
                                    // "offerProductPrice": Number(customerCartItemDetailsArr[i].productPrice),

                                    "productId": customerCartItemDetailsArr[i].productId,
                                    "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                                    "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity),
                                })
                            }
                        }
                    }
                }
                if (offerCategoryProductArr.length > 0) {
                    offerItemidCheckValid = true;
                }

            }
        }
    }

    if (offerItemidCheckValid == true) {
        if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
            for (var i = 0; i < customerCartDetails.length; i++) {
                // let productCheckValid = false;
                let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
                let productTitle = customerCartDetails[i].product.title.toLowerCase();
                for (var j = 0; j < masterProductArr.length; j++) {
                    if (productTitle == masterProductArr[j]) {
                        // if (customerCartDetails[i].itemQuantity >= purchesProductQty) {
                        //     productCheckValid = true;
                        //     break;
                        // }

                        if (purchaseProductType == 'exclude') {
                            if (customerCartDetails[i].itemQuantity >= purchesProductQty) {
                                productCheckValid = false;
                                break;
                            }
                        } else {
                            if (customerCartDetails[i].itemQuantity >= purchesProductQty) {
                                productCheckValid = true;
                                break;
                            }
                        }
                    }
                }
                if (productCheckValid == true) {
                    cartOfferProductIdsArr.push(
                        customerCartDetails[i].productId
                    )
                    cartOfferProductQty += Number(customerCartDetails[i].itemQuantity);
                    cartOfferProductPrice += Number(customerCartDetails[i].itemQuantity) * Number(customerCartDetails[i].product.price);
                    cartProductDetailsArr.push({
                        "productId": Number(customerCartDetails[i].productId),
                        "productPrice": Number(customerCartDetails[i].product.price),
                        "productQuantity": Number(customerCartDetails[i].itemQuantity)
                    })
                }
            }
        } else {
            for (var i = 0; i < customerCartDetails.length; i++) {
                // let productCheckValid = false;
                let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
                // let productTitle = customerCartDetails[i].product.title.toLowerCase();
                // for (var j = 0; j < masterProductArr.length; j++) {
                //     if (productTitle == masterProductArr[j]) {
                //         // productCheckValid = true;
                //         productCheckValid = (purchaseProductType == 'exclude') ? false : true;
                //         break;
                //     }
                // }
                let productTitle = customerCartDetails[i].product.title.toLowerCase();
                if (masterProductArr.includes(productTitle)) {
                    productCheckValid = (purchaseProductType == 'exclude') ? false : true;
                }
                if (productCheckValid == true) {
                    cartOfferProductIdsArr.push(
                        customerCartDetails[i].productId
                    )
                    cartOfferProductQty += Number(customerCartDetails[i].itemQuantity);
                    cartOfferProductPrice += Number(customerCartDetails[i].itemQuantity) * Number(customerCartDetails[i].product.price);
                    cartProductDetailsArr.push({
                        "productId": Number(customerCartDetails[i].productId),
                        "productPrice": Number(customerCartDetails[i].product.price),
                        "productQuantity": Number(customerCartDetails[i].itemQuantity)
                    })
                }
            }
        }
    }
    return {
        cartOfferProductIdsArr: cartOfferProductIdsArr,
        cartOfferProductQty: cartOfferProductQty,
        cartOfferProductPrice: cartOfferProductPrice,
        cartProductDetailsArr: cartProductDetailsArr,
        offerCategoryProductArr: offerCategoryProductArr,
        offerItemDetailsArr: offerItemDetailsArr.length > 0 ? offerItemDetailsArr : offerCategoryProductArr,
    };
};

async function sameItemOfferCheckOld(purchesProductQty, customerCartDetails, masterProductArr, purchaseProductType, discountedItemType) {

    let cartOfferProductIdsArr = [];
    let cartOfferProductQty = 0;
    let cartOfferProductPrice = 0;
    let cartProductDetailsArr = [];

    if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
        let targetProduct = null;
        for (var i = 0; i < customerCartDetails.length; i++) {
            // let productCheckValid = false;
            let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
            let productTitle = customerCartDetails[i].product.title.toLowerCase();
            for (var j = 0; j < masterProductArr.length; j++) {
                if (productTitle == masterProductArr[j]) {
                    // if (customerCartDetails[i].itemQuantity >= (purchesProductQty + 1)) {
                    //     productCheckValid = true;
                    //     break;
                    // }

                    if (purchaseProductType == 'exclude') {
                        if (customerCartDetails[i].itemQuantity >= (purchesProductQty + 1)) {
                            productCheckValid = false;
                            break;
                        }
                    } else {
                        if (customerCartDetails[i].itemQuantity >= (purchesProductQty + 1)) {
                            productCheckValid = true;
                            break;
                        }
                    }
                }
            }
            if (productCheckValid == true) {
                if (discountedItemType == 'All') {
                    cartOfferProductIdsArr.push(
                        customerCartDetails[i].productId
                    )
                    cartOfferProductQty += Number(customerCartDetails[i].itemQuantity);
                    cartOfferProductPrice += Number(customerCartDetails[i].itemQuantity) * Number(customerCartDetails[i].product.price);
                    cartProductDetailsArr.push({
                        "productId": Number(customerCartDetails[i].productId),
                        "productPrice": Number(customerCartDetails[i].product.price),
                        "productQuantity": Number(customerCartDetails[i].itemQuantity)
                    })
                } else if (discountedItemType === 'Max' || discountedItemType === 'Min') {
                    const item = customerCartDetails[i];
                    if (!targetProduct) {
                        targetProduct = item;
                    } else {
                        const isBetter = discountedItemType === 'Max'
                            ? Number(item.product.price) > Number(targetProduct.product.price)
                            : Number(item.product.price) < Number(targetProduct.product.price);
                        if (isBetter) {
                            targetProduct = item;
                        } else {
                            targetProduct = null;
                        }
                    }
                    if (targetProduct) {
                        cartOfferProductIdsArr = [];
                        cartOfferProductQty = 0;
                        cartOfferProductPrice = 0;
                        cartProductDetailsArr = [];

                        let targetProductQty = Number(targetProduct.itemQuantity) >= 2 ? 2 : Number(targetProduct.itemQuantity);
                        cartOfferProductIdsArr.push(
                            targetProduct.productId
                        )
                        cartOfferProductQty += targetProductQty;
                        cartOfferProductPrice += targetProductQty * Number(targetProduct.product.price);
                        cartProductDetailsArr.push({
                            "productId": Number(targetProduct.productId),
                            "productPrice": Number(targetProduct.product.price),
                            "productQuantity": targetProductQty
                        })
                    }
                }
            }
        }

    } else {
        for (var i = 0; i < customerCartDetails.length; i++) {
            // let productCheckValid = false;
            let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
            // let productTitle = customerCartDetails[i].product.title.toLowerCase();
            // for (var j = 0; j < masterProductArr.length; j++) {
            //     if (productTitle == masterProductArr[j]) {
            //         if (customerCartDetails[i].itemQuantity >= 2) {
            //             // productCheckValid = true;
            //             productCheckValid = (purchaseProductType == 'exclude') ? false : true;
            //             break;
            //         }
            //     }
            // }

            let productTitle = customerCartDetails[i].product.title.toLowerCase();
            if (masterProductArr.includes(productTitle)) {
                if (customerCartDetails[i].itemQuantity >= 2) {
                    productCheckValid = (purchaseProductType == 'exclude') ? false : true;
                }
            }

            if (productCheckValid == true) {
                cartOfferProductIdsArr.push(
                    customerCartDetails[i].productId
                )
                cartOfferProductQty += Number(customerCartDetails[i].itemQuantity);
                cartOfferProductPrice += Number(customerCartDetails[i].itemQuantity) * Number(customerCartDetails[i].product.price);
                cartProductDetailsArr.push({
                    "productId": Number(customerCartDetails[i].productId),
                    "productPrice": Number(customerCartDetails[i].product.price),
                    "productQuantity": Number(customerCartDetails[i].itemQuantity)
                })
            }
        }
    }

    return { cartOfferProductIdsArr: cartOfferProductIdsArr, cartOfferProductQty: cartOfferProductQty, cartOfferProductPrice: cartOfferProductPrice, cartProductDetailsArr: cartProductDetailsArr };

};

async function sameItemOfferCheck(customerCartDetails, masterProductArr, purchaseProductType, discountedItemType) {

    let cartOfferProductIdsArr = [];
    let cartOfferProductQty = 0;
    let cartOfferProductPrice = 0;
    let cartProductDetailsArr = [];

    for (var i = 0; i < customerCartDetails.length; i++) {
        let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
        let productTitle = customerCartDetails[i].product.title.toLowerCase();
        if (masterProductArr.includes(productTitle)) {
            productCheckValid = (purchaseProductType == 'exclude') ? false : true;
        }
        if (productCheckValid == true) {
            cartOfferProductIdsArr.push(
                customerCartDetails[i].productId
            )
            cartOfferProductQty += Number(customerCartDetails[i].itemQuantity);
            cartOfferProductPrice += Number(customerCartDetails[i].itemQuantity) * Number(customerCartDetails[i].product.price);
            cartProductDetailsArr.push({
                "productId": Number(customerCartDetails[i].productId),
                "productPrice": Number(customerCartDetails[i].product.price),
                "productQuantity": Number(customerCartDetails[i].itemQuantity)
            })
        }
    }
    return { cartOfferProductIdsArr: cartOfferProductIdsArr, cartOfferProductQty: cartOfferProductQty, cartOfferProductPrice: cartOfferProductPrice, cartProductDetailsArr: cartProductDetailsArr };

};

async function itemBrandidsCheck(customerCartDetails, purchesProductQty, dealCode, sameitem, offerItemid, offerItemCategory, offerItemprice, maxDiscountValue, title, description) {

    let itemBrandidsCheckResult = [];
    let productCheckValid = false;
    let cartOfferProductIdsArr = [];
    let cartProductDetailsArr = [];
    let totalOffer = 0;
    let totalOfferCartProductQty = 0;
    let offerProductPrice = 0;
    let offerItemCartQty = 0;
    let offerItemidCheckValid = false;
    let offerProductId = null;

    if (sameitem != 'yes') {
        if (offerItemid && offerItemid != null && offerItemid != '') {
            let discountMasterProductsDetails = await models.masterProducts.findOne({ attributes: ["id", "slug", "title"], where: { id: offerItemid } });
            if (discountMasterProductsDetails) {
                for (var i = 0; i < customerCartDetails.length; i++) {
                    if (customerCartDetails[i].product.title.toLowerCase() == discountMasterProductsDetails.title.toLowerCase()) {
                        offerItemidCheckValid = true;
                        offerItemCartQty = Number(customerCartDetails[i].itemQuantity);
                        offerProductId = customerCartDetails[i].productId;
                        offerProductPrice = Number(customerCartDetails[i].product.price);
                        break;
                    }
                }
            }
        } else if (offerItemCategory && offerItemCategory != null && offerItemCategory != '') {
            let masterCategoryArr = [];
            const productCategoryidsArr = offerItemCategory ? offerItemCategory.split(",") : [];
            if (productCategoryidsArr.length > 0) {
                var masterCategoryList = await models.masterCategories.findAll({ attributes: ["id", "title"], where: { id: { [Op.in]: productCategoryidsArr } } });
                if (masterCategoryList.length > 0) {
                    for (var w = 0; w < masterCategoryList.length; w++) {
                        masterCategoryArr.push(
                            masterCategoryList[w].title.toLowerCase()
                        )
                    }
                }
            }
            if (masterCategoryArr.length > 0) {
                let customerCartItemDetailsArr = [];
                for (var c = 0; c < customerCartDetails.length; c++) {
                    var cartProductCategoryDetails = await models.productCategory.findOne({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { productId: customerCartDetails[c].productId, storeId: customerCartDetails[c].storeId } });
                    customerCartItemDetailsArr.push({
                        id: customerCartDetails[c].id,
                        storeId: customerCartDetails[c].storeId,
                        productId: customerCartDetails[c].productId,
                        itemQuantity: customerCartDetails[c].itemQuantity,
                        productTitle: customerCartDetails[c].product.title,
                        productPrice: customerCartDetails[c].product.price,
                        categoryId: cartProductCategoryDetails ? cartProductCategoryDetails.categoryId : null,
                        categoryTitle: cartProductCategoryDetails ? cartProductCategoryDetails.category.title : null,
                    });
                }
                if (customerCartItemDetailsArr.length > 0) {
                    for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
                        // let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                        // for (var j = 0; j < masterCategoryArr.length; j++) {
                        //     if (productCategoryTitle == masterCategoryArr[j]) {
                        //         offerItemidCheckValid = true;
                        //         offerItemCartQty = Number(customerCartItemDetailsArr[i].itemQuantity);
                        //         offerProductId = customerCartItemDetailsArr[i].productId;
                        //         offerProductPrice = Number(customerCartItemDetailsArr[i].product.price);
                        //         break;
                        //     }
                        // }

                        let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                        if (masterCategoryArr.includes(productCategoryTitle)) {
                            offerItemidCheckValid = true;
                            offerItemCartQty = Number(customerCartItemDetailsArr[i].itemQuantity);
                            offerProductId = customerCartItemDetailsArr[i].productId;
                            offerProductPrice = Number(customerCartItemDetailsArr[i].product.price);
                        }
                    }
                }
            }
        } else {
            offerItemidCheckValid = true;
            offerItemCartQty = 1;
            offerProductId = customerCartDetails[0].productId;
            offerProductPrice = Number(customerCartDetails[0].product.price);
        }

        if (offerItemidCheckValid == true) {
            if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                for (var i = 0; i < customerCartDetails.length; i++) {
                    if (customerCartDetails[i].itemQuantity >= purchesProductQty) {
                        productCheckValid = true;
                        cartOfferProductIdsArr.push(
                            customerCartDetails[i].productId
                        )
                        cartProductDetailsArr.push({
                            "productId": Number(customerCartDetails[i].productId),
                            "productPrice": Number(customerCartDetails[i].product.price),
                            "productQuantity": Number(customerCartDetails[i].itemQuantity)
                        })
                    }
                }
            } else {
                for (var i = 0; i < customerCartDetails.length; i++) {
                    offerItemCartQty = Number(customerCartDetails[i].itemQuantity);
                    cartOfferProductIdsArr.push(
                        customerCartDetails[i].productId
                    )
                    cartProductDetailsArr.push({
                        "productId": Number(customerCartDetails[i].productId),
                        "productPrice": Number(customerCartDetails[i].product.price),
                        "productQuantity": Number(customerCartDetails[i].itemQuantity)
                    })
                }
            }
        }
        if (cartOfferProductIdsArr.length > 0) {
            if (offerItemprice && offerItemprice != null && offerItemprice != '') {
                if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                    if (offerProductId && offerProductId != null) {
                        for (var p = 0; p < cartProductDetailsArr.length; p++) {
                            totalOfferCartProductQty += Number(cartProductDetailsArr[p].productQuantity);
                        }
                        let offerProductCalculatedQty = Math.floor(totalOfferCartProductQty / purchesProductQty);
                        if (offerProductCalculatedQty >= offerItemCartQty) {
                            offerProductCalculatedQty = offerItemCartQty;
                        }
                        totalOffer = (offerProductCalculatedQty * offerProductPrice) - (offerProductCalculatedQty * offerItemprice);
                    }
                } else {
                    if (offerProductId && offerProductId != null) {
                        for (var p = 0; p < cartProductDetailsArr.length; p++) {
                            totalOfferCartProductQty += Number(cartProductDetailsArr[p].productQuantity);
                        }
                        if (totalOfferCartProductQty >= offerItemCartQty) {
                            totalOfferCartProductQty = offerItemCartQty;
                        }
                        totalOffer = (totalOfferCartProductQty * offerProductPrice) - (totalOfferCartProductQty * offerItemprice);
                    }
                }

            } else {
                if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                    if (offerProductId && offerProductId != null) {
                        for (var p = 0; p < cartProductDetailsArr.length; p++) {
                            totalOfferCartProductQty += Number(cartProductDetailsArr[p].productQuantity);
                        }
                        let offerProductCalculatedQty = Math.floor(totalOfferCartProductQty / purchesProductQty);
                        if (offerProductCalculatedQty >= offerItemCartQty) {
                            offerProductCalculatedQty = offerItemCartQty;
                        }
                        totalOffer = (offerProductCalculatedQty * offerProductPrice);
                    }
                } else {
                    for (var p = 0; p < cartProductDetailsArr.length; p++) {
                        totalOfferCartProductQty += Number(cartProductDetailsArr[p].productQuantity);
                    }
                    if (totalOfferCartProductQty >= offerItemCartQty) {
                        totalOfferCartProductQty = 1;
                    }
                    totalOffer = (totalOfferCartProductQty * offerProductPrice);
                }
            }

            if (maxDiscountValue && maxDiscountValue != null && maxDiscountValue != '') {
                if (totalOffer >= maxDiscountValue) {
                    totalOffer = maxDiscountValue;
                }
            }

            let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: cartOfferProductIdsArr }, storeId: customerCartDetails[0].storeId } });

            itemBrandidsCheckResult.push({
                success: true,
                valid: true,
                dealCode: dealCode,
                discountValue: null,
                discountType: 'item',
                title: title,
                description: description,
                discountProductDetails: discountProductDetails,
                totalOffer: totalOffer,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                message: `Successfully get the offer with valid brand and product quantity`
            });
        } else {

            itemBrandidsCheckResult.push({
                success: true,
                valid: false,
                dealCode: dealCode,
                discountValue: null,
                discountType: 'item',
                discountProductDetails: [],
                totalOffer: 0,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                message: `Please add the required quantity to your cart to avail the offer.`
            });
        }

    } else {

        if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
            for (var i = 0; i < customerCartDetails.length; i++) {
                if (customerCartDetails[i].itemQuantity >= (purchesProductQty + 1)) {
                    productCheckValid = true;
                    cartOfferProductIdsArr.push(
                        customerCartDetails[i].productId
                    )
                    cartProductDetailsArr.push({
                        "productId": Number(customerCartDetails[i].productId),
                        "productPrice": Number(customerCartDetails[i].product.price),
                        "productQuantity": Number(customerCartDetails[i].itemQuantity)
                    })
                }
            }
        } else {
            for (var i = 0; i < customerCartDetails.length; i++) {
                if (customerCartDetails[i].itemQuantity >= 2) {
                    productCheckValid = true;
                    cartOfferProductIdsArr.push(
                        customerCartDetails[i].productId
                    )
                    cartProductDetailsArr.push({
                        "productId": Number(customerCartDetails[i].productId),
                        "productPrice": Number(customerCartDetails[i].product.price),
                        "productQuantity": Number(customerCartDetails[i].itemQuantity)
                    })
                }
            }
        }

        if (cartOfferProductIdsArr.length > 0) {
            if (offerItemprice && offerItemprice != null && offerItemprice != '') {
                if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                    if (cartProductDetailsArr.length) {
                        for (var p = 0; p < cartProductDetailsArr.length; p++) {
                            let productPriceIndividual = cartProductDetailsArr[p].productPrice;
                            let productPriceTotal = cartProductDetailsArr[p].productPrice * cartProductDetailsArr[p].productQuantity;
                            let dividence = Math.floor(cartProductDetailsArr[p].productQuantity / (purchesProductQty + 1));
                            let reminder = cartProductDetailsArr[p].productQuantity % (purchesProductQty + 1);
                            totalOffer += productPriceTotal - ((Number(offerItemprice) * dividence) + (productPriceIndividual * (dividence * purchesProductQty)) + (productPriceIndividual * reminder));
                        }
                    }
                } else {
                    if (cartProductDetailsArr.length) {
                        for (var p = 0; p < cartProductDetailsArr.length; p++) {
                            totalOffer += (cartProductDetailsArr[p].productPrice * cartProductDetailsArr[p].productQuantity) - (Number(offerItemprice) * cartProductDetailsArr[p].productQuantity);
                        }
                    }
                }
            } else {
                if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                    if (cartProductDetailsArr.length) {
                        for (var p = 0; p < cartProductDetailsArr.length; p++) {
                            totalOffer += cartProductDetailsArr[p].productPrice * Math.floor(cartProductDetailsArr[p].productQuantity / (purchesProductQty + 1));
                        }
                    }
                } else {
                    for (var p = 0; p < cartProductDetailsArr.length; p++) {
                        totalOffer += cartProductDetailsArr[p].productPrice * Math.floor(cartProductDetailsArr[p].productQuantity / 2);
                    }
                }
            }

            if (maxDiscountValue && maxDiscountValue != null && maxDiscountValue != '') {
                if (totalOffer >= maxDiscountValue) {
                    totalOffer = maxDiscountValue;
                }
            }
            let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: cartOfferProductIdsArr }, storeId: customerCartDetails[0].storeId } });
            itemBrandidsCheckResult.push({
                success: true,
                valid: true,
                dealCode: dealCode,
                discountValue: null,
                discountType: 'item',
                title: title,
                description: description,
                discountProductDetails: discountProductDetails,
                totalOffer: totalOffer,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                message: `Successfully get the offer with valid brand and product quantity`
            });
        } else {
            itemBrandidsCheckResult.push({
                success: true,
                valid: false,
                dealCode: dealCode,
                discountValue: null,
                discountType: 'item',
                discountProductDetails: [],
                totalOffer: 0,
                brandChecking: true,
                channelChecking: true,
                storeChecking: true,
                dateTimeChecking: true,
                message: `Please add the required quantity to your cart to avail the offer.`
            });
        }
    }
    return itemBrandidsCheckResult;
};

async function itemPurchesProductCategoryidsCheck(customerCartItemDetailsArr, purchesProductCategoryids, purchesProductQty, dealCode, sameitem, offerItemid, offerItemprice, maxDiscountValue, purchaseProductType, title, description, discountedItemType, tagOnApp, offerItemCategory, offerItemQty) {

    const productCategoryidsArr = purchesProductCategoryids ? purchesProductCategoryids.split(",") : [];
    let masterCategoryArr = [];
    if (productCategoryidsArr.length > 0) {
        var masterCategoryList = await models.masterCategories.findAll({ attributes: ["id", "title"], where: { id: { [Op.in]: productCategoryidsArr } } });

        if (masterCategoryList.length > 0) {
            for (var w = 0; w < masterCategoryList.length; w++) {
                masterCategoryArr.push(
                    masterCategoryList[w].title.toLowerCase()
                )
            }
        }
    }
    // let offerMinimumPerchesQtyCheck = false;
    let offerMinimumPerchesQtyCheck = (purchaseProductType == 'exclude') ? true : false;
    if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
        for (var il = 0; il < customerCartItemDetailsArr.length; il++) {
            let productCategoryTitle = customerCartItemDetailsArr[il].categoryTitle.toLowerCase();
            for (var jl = 0; jl < masterCategoryArr.length; jl++) {
                if (productCategoryTitle == masterCategoryArr[jl]) {
                    // if (customerCartItemDetailsArr[il].itemQuantity >= purchesProductQty) {
                    //     offerMinimumPerchesQtyCheck = true;
                    //     break;
                    // }

                    if (purchaseProductType == 'exclude') {
                        if (customerCartItemDetailsArr[il].itemQuantity >= purchesProductQty) {
                            offerMinimumPerchesQtyCheck = false;
                            break;
                        }
                    } else {
                        if (customerCartItemDetailsArr[il].itemQuantity >= purchesProductQty) {
                            offerMinimumPerchesQtyCheck = true;
                            break;
                        }
                    }
                } else {
                    if (customerCartItemDetailsArr[il].itemQuantity >= purchesProductQty) {
                        offerMinimumPerchesQtyCheck = true;
                        break;
                    }
                }
            }
            if (offerMinimumPerchesQtyCheck == true) {
                break;
            }
        }
    } else {
        offerMinimumPerchesQtyCheck = true;
    }
    let discountedProductListArr = [];
    
    if (offerMinimumPerchesQtyCheck == true) {
        if (sameitem != 'yes') {
            var differentItemForCategoryOfferCheckResponse = await differentItemForCategoryOfferCheck(purchesProductQty, customerCartItemDetailsArr, masterCategoryArr, offerItemid, purchaseProductType, offerItemCategory);
            let differentItemForCategoryOfferCheckResult = [];
            let totalOffer = 0;
            let totalOfferCartProductQty = 0;

            if (differentItemForCategoryOfferCheckResponse && differentItemForCategoryOfferCheckResponse != null && differentItemForCategoryOfferCheckResponse != '') {

                let offerValidOrNot = true;
                if (offerItemprice && offerItemprice != null && offerItemprice != '') {

                    if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                        if (differentItemForCategoryOfferCheckResponse.offerItemDetailsArr.length > 0) {
                            for (var p = 0; p < differentItemForCategoryOfferCheckResponse.cartProductDetailsArr.length; p++) {
                                totalOfferCartProductQty += Number(differentItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                            }
                            for (var y = 0; y < differentItemForCategoryOfferCheckResponse.offerItemDetailsArr.length; y++) {
                                let offerProductCalculatedQty = Math.floor(totalOfferCartProductQty / purchesProductQty);
                                if (offerProductCalculatedQty >= differentItemForCategoryOfferCheckResponse.offerItemDetailsArr[y].productQuantity) {
                                    offerProductCalculatedQty = differentItemForCategoryOfferCheckResponse.offerItemDetailsArr[y].productQuantity;
                                }
                                totalOffer = (offerProductCalculatedQty * differentItemForCategoryOfferCheckResponse.offerItemDetailsArr[y].productPrice) - (offerProductCalculatedQty * offerItemprice);
                            }
                            discountedProductListArr = differentItemForCategoryOfferCheckResponse.offerItemDetailsArr;
                        } else {
                            offerValidOrNot = false
                        }

                        // if (differentItemForCategoryOfferCheckResponse.offerProductId && differentItemForCategoryOfferCheckResponse.offerProductId != null) {
                        //     for (var p = 0; p < differentItemForCategoryOfferCheckResponse.cartProductDetailsArr.length; p++) {
                        //         totalOfferCartProductQty += Number(differentItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                        //     }
                        //     let offerProductCalculatedQty = Math.floor(totalOfferCartProductQty / purchesProductQty);
                        //     if (offerProductCalculatedQty >= differentItemForCategoryOfferCheckResponse.offerItemCartQty) {
                        //         offerProductCalculatedQty = differentItemForCategoryOfferCheckResponse.offerItemCartQty;
                        //     }
                        //     totalOffer = (offerProductCalculatedQty * differentItemForCategoryOfferCheckResponse.offerProductPrice) - (offerProductCalculatedQty * offerItemprice);
                        // } else {
                        //     offerValidOrNot = false
                        // }
                    } else {
                        if (differentItemForCategoryOfferCheckResponse.offerItemDetailsArr.length > 0) {
                            for (var p = 0; p < differentItemForCategoryOfferCheckResponse.cartProductDetailsArr.length; p++) {
                                totalOfferCartProductQty += Number(differentItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                            }
                            for (var y = 0; y < differentItemForCategoryOfferCheckResponse.offerItemDetailsArr.length; y++) {
                                if (totalOfferCartProductQty >= differentItemForCategoryOfferCheckResponse.offerItemDetailsArr[y].productQuantity) {
                                    totalOfferCartProductQty = differentItemForCategoryOfferCheckResponse.offerItemDetailsArr[y].productQuantity;
                                }
                                totalOffer = (totalOfferCartProductQty * differentItemForCategoryOfferCheckResponse.offerItemDetailsArr[y].productPrice) - (totalOfferCartProductQty * offerItemprice);
                            }
                            discountedProductListArr = differentItemForCategoryOfferCheckResponse.offerItemDetailsArr;
                        } else {
                            offerValidOrNot = false
                        }

                        // if (differentItemForCategoryOfferCheckResponse.offerProductId && differentItemForCategoryOfferCheckResponse.offerProductId != null) {
                        //     for (var p = 0; p < differentItemForCategoryOfferCheckResponse.cartProductDetailsArr.length; p++) {
                        //         totalOfferCartProductQty += Number(differentItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                        //     }
                        //     if (totalOfferCartProductQty >= differentItemForCategoryOfferCheckResponse.offerItemCartQty) {
                        //         totalOfferCartProductQty = differentItemForCategoryOfferCheckResponse.offerItemCartQty;
                        //     }
                        //     totalOffer = (totalOfferCartProductQty * differentItemForCategoryOfferCheckResponse.offerProductPrice) - (totalOfferCartProductQty * offerItemprice);
                        // } else {
                        //     offerValidOrNot = false
                        // }
                    }

                } else {

                    // if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {

                    //     if (differentItemForCategoryOfferCheckResponse.offerProductId && differentItemForCategoryOfferCheckResponse.offerProductId != null) {
                    //         for (var p = 0; p < differentItemForCategoryOfferCheckResponse.cartProductDetailsArr.length; p++) {
                    //             totalOfferCartProductQty += Number(differentItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                    //         }
                    //         let offerProductCalculatedQty = Math.floor(totalOfferCartProductQty / purchesProductQty);
                    //         if (offerProductCalculatedQty >= differentItemForCategoryOfferCheckResponse.offerItemCartQty) {
                    //             offerProductCalculatedQty = differentItemForCategoryOfferCheckResponse.offerItemCartQty;
                    //         }
                    //         totalOffer = (offerProductCalculatedQty * differentItemForCategoryOfferCheckResponse.offerProductPrice);
                    //     } else {
                    //         offerValidOrNot = false
                    //     }
                    // } else {
                    //     if (differentItemForCategoryOfferCheckResponse.offerProductId && differentItemForCategoryOfferCheckResponse.offerProductId != null) {
                    //         for (var p = 0; p < differentItemForCategoryOfferCheckResponse.cartProductDetailsArr.length; p++) {
                    //             totalOfferCartProductQty += Number(differentItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                    //         }
                    //         if (totalOfferCartProductQty >= differentItemForCategoryOfferCheckResponse.offerItemCartQty) {
                    //             totalOfferCartProductQty = differentItemForCategoryOfferCheckResponse.offerItemCartQty;
                    //         }
                    //         // totalOffer = (totalOfferCartProductQty * differentItemForCategoryOfferCheckResponse.offerProductPrice);
                    //         totalOffer = (differentItemForCategoryOfferCheckResponse.offerProductPrice);
                    //     } else {
                    //         offerValidOrNot = false
                    //     }

                    // }

                    if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {

                        if (differentItemForCategoryOfferCheckResponse.offerItemDetailsArr.length > 0) {
                            if (differentItemForCategoryOfferCheckResponse.cartProductDetailsArr.length > 0) {
                                for (var p = 0; p < differentItemForCategoryOfferCheckResponse.cartProductDetailsArr.length; p++) {
                                    if (differentItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productQuantity >= purchesProductQty) {
                                        if (differentItemForCategoryOfferCheckResponse.offerCategoryProductArr.length > 0) {
                                            totalOfferCartProductQty += Number(differentItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productQuantity);
                                        } else {
                                            totalOfferCartProductQty += Number(Math.floor(differentItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productQuantity / purchesProductQty));
                                        }
                                    }
                                }
                            }
                            if (differentItemForCategoryOfferCheckResponse.offerCategoryProductArr.length > 0) {
                                totalOfferCartProductQty = Number(Math.floor(totalOfferCartProductQty / purchesProductQty));
                            }
                            const combinedProducts = [];
                            for (const item of differentItemForCategoryOfferCheckResponse.offerItemDetailsArr) {
                                for (let j = 0; j < item.productQuantity; j++) {
                                    combinedProducts.push({
                                        productId: item.productId,
                                        productPrice: item.productPrice,
                                        productQuantity: item.productQuantity,
                                    });
                                }
                            }
                            if (discountedItemType == 'Max') {
                                combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                            } else {
                                combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                            }
                            const offerProductsListArr = [];
                            if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                                for (let i = 0; i < Number(offerItemQty); i++) {
                                    totalOffer += combinedProducts[i].productPrice;

                                    offerProductsListArr.push({
                                        productId: combinedProducts[i].productId,
                                        productPrice: combinedProducts[i].productPrice,
                                        productQuantity: combinedProducts[i].productQuantity
                                    });
                                }
                            } else {
                                for (let i = 0; i < Math.min(totalOfferCartProductQty, combinedProducts.length); i++) {
                                    totalOffer += combinedProducts[i].productPrice;

                                    offerProductsListArr.push({
                                        productId: combinedProducts[i].productId,
                                        productPrice: combinedProducts[i].productPrice,
                                        productQuantity: combinedProducts[i].productQuantity
                                    });
                                }
                            }

                            if (offerProductsListArr.length > 0) {
                                const uniqueProducts = Array.from(
                                    new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                                );
                                discountedProductListArr = uniqueProducts;
                            }
                        } else {
                            offerValidOrNot = false
                        }

                    } else {

                        if (differentItemForCategoryOfferCheckResponse.offerItemDetailsArr.length > 0) {
                            let totalCartQty = 0;
                            const combinedProducts = [];
                            for (const cartItem of differentItemForCategoryOfferCheckResponse.cartProductDetailsArr) {
                                for (let i = 0; i < cartItem.productQuantity; i++) {
                                    combinedProducts.push({
                                        productPrice: cartItem.productPrice
                                    });
                                }
                                totalCartQty += Number(cartItem.productQuantity);
                            }

                            let totalOfferItemQty = 0;
                            for (const item of differentItemForCategoryOfferCheckResponse.offerItemDetailsArr) {
                                for (let j = 0; j < item.productQuantity; j++) {
                                    combinedProducts.push({
                                        productId: item.productId,
                                        productPrice: item.productPrice,
                                        productQuantity: item.productQuantity,
                                    });
                                }
                                totalOfferItemQty += Number(item.productQuantity);
                            }

                            let minItemQty = Math.min(totalCartQty, totalOfferItemQty);
                            if (discountedItemType == 'Max') {
                                combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                            } else {
                                combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                            }
                            const offerProductsListArr = [];
                            if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                                for (let i = 0; i < Number(offerItemQty); i++) {
                                    totalOffer += combinedProducts[i].productPrice;

                                    offerProductsListArr.push({
                                        productId: combinedProducts[i].productId,
                                        productPrice: combinedProducts[i].productPrice,
                                        productQuantity: combinedProducts[i].productQuantity
                                    });
                                }
                            } else {
                                for (let i = 0; i < Math.min(minItemQty, combinedProducts.length); i++) {
                                    totalOffer += combinedProducts[i].productPrice;

                                    offerProductsListArr.push({
                                        productId: combinedProducts[i].productId,
                                        productPrice: combinedProducts[i].productPrice,
                                        productQuantity: combinedProducts[i].productQuantity
                                    });
                                }
                            }

                            if (offerProductsListArr.length > 0) {
                                const uniqueProducts = Array.from(
                                    new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                                );
                                discountedProductListArr = uniqueProducts;
                            }
                        } else {
                            offerValidOrNot = false
                        }
                    }


                }

                if (maxDiscountValue && maxDiscountValue != null && maxDiscountValue != '') {
                    if (totalOffer >= maxDiscountValue) {
                        totalOffer = maxDiscountValue;
                    }
                }

                let cartOfferProductIdList = [];
                if (discountedProductListArr.length > 0) {
                    for (let i = 0; i < discountedProductListArr.length; i++) {
                        cartOfferProductIdList.push(
                            discountedProductListArr[i].productId
                        )
                    }
                }

                // let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: differentItemForCategoryOfferCheckResponse.cartOfferProductIdsArr }, storeId: customerCartItemDetailsArr[0].storeId } });
                let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: cartOfferProductIdList } } });
                differentItemForCategoryOfferCheckResult.push({
                    success: true,
                    valid: offerValidOrNot,
                    dealCode: dealCode,
                    discountValue: totalOffer,
                    discountType: 'item',
                    title: title,
                    description: description,
                    discountProductDetails: discountProductDetails,
                    totalOffer: totalOffer,
                    brandChecking: true,
                    channelChecking: true,
                    storeChecking: true,
                    dateTimeChecking: true,
                    tagOnApp: tagOnApp,
                    message: offerValidOrNot == true ? `Successfully get the offer with Category` : `The offer for this category was not applied`
                });
            } else {
                differentItemForCategoryOfferCheckResult.push({
                    success: true,
                    valid: false,
                    dealCode: dealCode,
                    title: '',
                    description: '',
                    discountValue: null,
                    discountType: 'item',
                    discountProductDetails: [],
                    totalOffer: 0,
                    brandChecking: true,
                    channelChecking: true,
                    storeChecking: true,
                    dateTimeChecking: true,
                    tagOnApp: tagOnApp,
                    message: `Your cart does not contain items from the eligible offer category.`
                });
            }
            return differentItemForCategoryOfferCheckResult;

        } else {
            // if (purchesProductQty && purchesProductQty != '' && purchesProductQty != null) {
            //     var sameItemForCategoryOfferCheckResponse = await sameItemForCategoryOfferCheck(purchesProductQty, customerCartItemDetailsArr, masterCategoryArr, purchaseProductType, discountedItemType);
            // } else {
            var sameItemForCategoryOfferCheckResponse = await sameItemForCategoryOfferCheck(customerCartItemDetailsArr, masterCategoryArr, purchaseProductType, discountedItemType);
            // }

            let sameItemForCategoryOfferCheckResult = [];
            let totalOffer = 0;

            if (sameItemForCategoryOfferCheckResponse && sameItemForCategoryOfferCheckResponse.cartOfferProductIdsArr.length > 0) {

                if (offerItemprice && offerItemprice != null && offerItemprice != '') {
                    if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {
                        const combinedProducts = [];
                        for (const item of sameItemForCategoryOfferCheckResponse.cartProductDetailsArr) {
                            for (let j = 0; j < item.productQuantity; j++) {
                                combinedProducts.push({
                                    productId: item.productId,
                                    productPrice: item.productPrice,
                                    productQuantity: item.productQuantity,
                                });
                            }
                        }
                        if (discountedItemType == 'Max') {
                            combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                        } else {
                            combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                        }
                        let reminder = Math.floor(combinedProducts.length / (Number(purchesProductQty) + 1))
                        if (reminder >= 1) {
                            const offerProductsListArr = [];
                            if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                                for (var p = 0; p < Math.min(Number(offerItemQty), reminder); p++) {
                                    totalOffer += Number(combinedProducts[p].productPrice) - Number(offerItemprice);

                                    offerProductsListArr.push({
                                        productId: combinedProducts[p].productId,
                                        productPrice: combinedProducts[p].productPrice,
                                        productQuantity: combinedProducts[p].productQuantity
                                    });
                                }
                            } else {
                                for (var p = 0; p < reminder; p++) {
                                    totalOffer += Number(combinedProducts[p].productPrice) - Number(offerItemprice);

                                    offerProductsListArr.push({
                                        productId: combinedProducts[p].productId,
                                        productPrice: combinedProducts[p].productPrice,
                                        productQuantity: combinedProducts[p].productQuantity
                                    });
                                }
                            }

                            if (offerProductsListArr.length > 0) {
                                const uniqueProducts = Array.from(
                                    new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                                );
                                discountedProductListArr = uniqueProducts;
                            }
                        } else {
                            sameItemForCategoryOfferCheckResult.push({
                                success: true,
                                valid: false,
                                dealCode: dealCode,
                                discountValue: null,
                                discountType: 'item',
                                discountProductDetails: [],
                                offerItemprice: null,
                                totalOffer: 0,
                                brandChecking: true,
                                channelChecking: true,
                                storeChecking: true,
                                dateTimeChecking: true,
                                tagOnApp: tagOnApp,
                                message: `Please add the required quantity to your cart to avail the offer.`
                            });
                        }
                    } else {
                        const combinedProducts = [];
                        for (const item of sameItemForCategoryOfferCheckResponse.cartProductDetailsArr) {
                            for (let j = 0; j < item.productQuantity; j++) {
                                combinedProducts.push({
                                    productId: item.productId,
                                    productPrice: item.productPrice,
                                    productQuantity: item.productQuantity,
                                });
                            }
                        }
                        if (discountedItemType == 'Max') {
                            combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                        } else {
                            combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                        }
                        if (combinedProducts.length > 0) {
                            const offerProductsListArr = [];
                            if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                                for (var p = 0; p < Number(offerItemQty); p++) {
                                    totalOffer += Number(combinedProducts[p].productPrice) - Number(offerItemprice);

                                    offerProductsListArr.push({
                                        productId: combinedProducts[p].productId,
                                        productPrice: combinedProducts[p].productPrice,
                                        productQuantity: combinedProducts[p].productQuantity
                                    });
                                }
                            } else {
                                for (var p = 0; p < combinedProducts.length; p++) {
                                    totalOffer += Number(combinedProducts[p].productPrice) - Number(offerItemprice);

                                    offerProductsListArr.push({
                                        productId: combinedProducts[p].productId,
                                        productPrice: combinedProducts[p].productPrice,
                                        productQuantity: combinedProducts[p].productQuantity
                                    });
                                }
                            }

                            if (offerProductsListArr.length > 0) {
                                const uniqueProducts = Array.from(
                                    new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                                );
                                discountedProductListArr = uniqueProducts;
                            }
                        }
                    }
                } else {
                    if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {

                        const combinedProducts = [];
                        for (const item of sameItemForCategoryOfferCheckResponse.cartProductDetailsArr) {
                            for (let j = 0; j < item.productQuantity; j++) {
                                combinedProducts.push({
                                    productId: item.productId,
                                    productPrice: item.productPrice,
                                    productQuantity: item.productQuantity,
                                });
                            }
                        }
                        if (discountedItemType == 'Max') {
                            combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                        } else {
                            combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                        }

                        let reminder = Math.floor(combinedProducts.length / (Number(purchesProductQty) + 1))

                        // if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                        //     for (var p = 0; p < Number(offerItemQty); p++) {
                        //         totalOffer += combinedProducts[p].productPrice;
                        //     }
                        // } else {
                        // let reminder = Math.floor(combinedProducts.length / (Number(purchesProductQty) + 1))
                        if (reminder >= 1) {
                            const offerProductsListArr = [];
                            if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                                for (var p = 0; p < Math.min(Number(offerItemQty), reminder); p++) {
                                    totalOffer += combinedProducts[p].productPrice;

                                    offerProductsListArr.push({
                                        productId: combinedProducts[p].productId,
                                        productPrice: combinedProducts[p].productPrice,
                                        productQuantity: combinedProducts[p].productQuantity
                                    });
                                }
                            } else {
                                for (var p = 0; p < reminder; p++) {
                                    totalOffer += Number(combinedProducts[p].productPrice);

                                    offerProductsListArr.push({
                                        productId: combinedProducts[p].productId,
                                        productPrice: combinedProducts[p].productPrice,
                                        productQuantity: combinedProducts[p].productQuantity
                                    });
                                }
                            }

                            if (offerProductsListArr.length > 0) {
                                const uniqueProducts = Array.from(
                                    new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                                );
                                discountedProductListArr = uniqueProducts;
                            }
                        } else {
                            sameItemForCategoryOfferCheckResult.push({
                                success: true,
                                valid: false,
                                dealCode: dealCode,
                                discountValue: null,
                                discountType: 'item',
                                discountProductDetails: [],
                                offerItemprice: null,
                                totalOffer: 0,
                                brandChecking: true,
                                channelChecking: true,
                                storeChecking: true,
                                dateTimeChecking: true,
                                tagOnApp: tagOnApp,
                                message: `Please add the required quantity to your cart to avail the offer.`
                            });
                        }
                        // }




                        // if (sameItemForCategoryOfferCheckResponse.cartProductDetailsArr.length) {
                        //     for (var p = 0; p < sameItemForCategoryOfferCheckResponse.cartProductDetailsArr.length; p++) {
                        //         totalOffer += sameItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productPrice * Math.floor(sameItemForCategoryOfferCheckResponse.cartProductDetailsArr[p].productQuantity / (purchesProductQty + 1));
                        //     }
                        // }
                    } else {
                        const combinedProducts = [];
                        for (const item of sameItemForCategoryOfferCheckResponse.cartProductDetailsArr) {
                            for (let j = 0; j < item.productQuantity; j++) {
                                combinedProducts.push({
                                    productId: item.productId,
                                    productPrice: item.productPrice,
                                    productQuantity: item.productQuantity,
                                });
                            }
                        }
                        // const totalQuantity = sameItemForCategoryOfferCheckResponse.cartProductDetailsArr.reduce((sum, item) => sum + item.productQuantity, 0);
                        if (discountedItemType == 'Max') {
                            combinedProducts.sort((a, b) => b.productPrice - a.productPrice);
                        } else {
                            combinedProducts.sort((a, b) => a.productPrice - b.productPrice);
                        }
                        const offerProductsListArr = [];
                        if (offerItemQty && offerItemQty != null && offerItemQty != '') {
                            for (var p = 0; p < Number(offerItemQty); p++) {
                                totalOffer += combinedProducts[p].productPrice;

                                offerProductsListArr.push({
                                    productId: combinedProducts[p].productId,
                                    productPrice: combinedProducts[p].productPrice,
                                    productQuantity: combinedProducts[p].productQuantity
                                });
                            }
                        } else {
                            for (var p = 0; p < combinedProducts.length; p++) {
                                totalOffer += combinedProducts[p].productPrice;

                                offerProductsListArr.push({
                                    productId: combinedProducts[p].productId,
                                    productPrice: combinedProducts[p].productPrice,
                                    productQuantity: combinedProducts[p].productQuantity
                                });
                            }
                        }

                        if (offerProductsListArr.length > 0) {
                            const uniqueProducts = Array.from(
                                new Map(offerProductsListArr.map(item => [item.productId, item])).values()
                            );
                            discountedProductListArr = uniqueProducts;
                        }
                    }
                }
                if (maxDiscountValue && maxDiscountValue != null && maxDiscountValue != '') {
                    if (totalOffer >= maxDiscountValue) {
                        totalOffer = maxDiscountValue;
                    }
                }

                let cartOfferProductIdList = [];
                if (discountedProductListArr.length > 0) {
                    for (let i = 0; i < discountedProductListArr.length; i++) {
                        cartOfferProductIdList.push(
                            discountedProductListArr[i].productId
                        )
                    }
                }

                // let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: sameItemForCategoryOfferCheckResponse.cartOfferProductIdsArr }, storeId: customerCartItemDetailsArr[0].storeId } });
                let discountProductDetails = await models.products.findAll({ attributes: ["id", "slug", "title", "shortDescription", "price", "weight", "specialPrice", "vegOnly", "taxIds", "chargeIds", "imageUrl"], where: { id: { [Op.in]: cartOfferProductIdList } } });
                sameItemForCategoryOfferCheckResult.push({
                    success: true,
                    valid: true,
                    dealCode: dealCode,
                    discountValue: null,
                    discountType: 'item',
                    title: title,
                    description: description,
                    discountProductDetails: discountProductDetails,
                    totalOffer: totalOffer,
                    brandChecking: true,
                    channelChecking: true,
                    storeChecking: true,
                    dateTimeChecking: true,
                    tagOnApp: tagOnApp,
                    message: `Successfully get the offer with valid category and sameitem yes`
                });
            } else {
                sameItemForCategoryOfferCheckResult.push({
                    success: true,
                    valid: false,
                    dealCode: dealCode,
                    discountValue: null,
                    discountType: 'item',
                    discountProductDetails: [],
                    offerItemprice: null,
                    totalOffer: 0,
                    brandChecking: true,
                    channelChecking: true,
                    storeChecking: true,
                    dateTimeChecking: true,
                    tagOnApp: tagOnApp,
                    message: `Please add the required quantity to your cart to avail the offer.`
                });
            }
            return sameItemForCategoryOfferCheckResult;
        }
    } else {
        let purchesProductQtyOfferCheckResult = [];
        purchesProductQtyOfferCheckResult.push({
            success: true,
            valid: false,
            dealCode: dealCode,
            discountValue: null,
            discountType: 'item',
            discountProductDetails: [],
            offerItemprice: null,
            totalOffer: 0,
            brandChecking: true,
            channelChecking: true,
            storeChecking: true,
            dateTimeChecking: true,
            tagOnApp: tagOnApp,
            message: `Minimum cart amount not match for this coupon.`
        });
        return purchesProductQtyOfferCheckResult;
    }
};

async function differentItemForCategoryOfferCheck(purchesProductQty, customerCartItemDetailsArr, masterCategoryArr, offerItemid, purchaseProductType, offerItemCategory) {

    let cartOfferProductIdsArr = [];
    let cartOfferProductQty = 0;
    let cartOfferProductPrice = 0;
    let cartProductDetailsArr = [];
    let offerItemidCheckValid = false;
    let offerItemCartQty = 0;
    let offerProductId = null;
    let offerProductPrice = 0;
    let offerCategoryProductArr = []
    let offerItemDetailsArr = []

    if (offerItemid && offerItemid != null && offerItemid != '') {
        // let discountMasterProductsDetails = await models.masterProducts.findOne({ attributes: ["id", "slug", "title"], where: { id: offerItemid } });
        // if (discountMasterProductsDetails) {
        //     for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
        //         if (customerCartItemDetailsArr[i].productTitle == discountMasterProductsDetails.title) {
        //             offerItemidCheckValid = true;
        //             offerItemCartQty = Number(customerCartItemDetailsArr[i].itemQuantity);
        //             offerProductId = customerCartItemDetailsArr[i].productId;
        //             offerProductPrice = Number(customerCartItemDetailsArr[i].productPrice);
        //             break;
        //         }
        //     }
        // }

        const offerItemidsArr = offerItemid ? offerItemid.split(",") : [];
        let discountMasterProductsDetails = await models.masterProducts.findAll({ attributes: ["id", "slug", "title"], where: { id: { [Op.in]: offerItemidsArr } } });
        if (discountMasterProductsDetails.length > 0) {
            for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
                let productCheckValid = false;
                for (var j = 0; j < discountMasterProductsDetails.length; j++) {
                    if (customerCartItemDetailsArr[i].productTitle.toLowerCase() == discountMasterProductsDetails[j].title.toLowerCase()) {
                        productCheckValid = true;
                        break;
                    }
                }
                if (productCheckValid == true) {
                    offerItemDetailsArr.push({
                        "productId": customerCartItemDetailsArr[i].productId,
                        "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                        "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity)
                    })
                }
            }
        }

        if (offerItemDetailsArr.length > 0) {
            offerItemidCheckValid = true;
        }
        if (offerItemidCheckValid == true) {
            if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {

                for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
                    // let productCheckValid = false;
                    let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
                    let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                    for (var j = 0; j < masterCategoryArr.length; j++) {
                        if (productCategoryTitle == masterCategoryArr[j]) {
                            // if (customerCartItemDetailsArr[i].itemQuantity >= purchesProductQty) {
                            //     productCheckValid = true;
                            //     break;
                            // }

                            if (purchaseProductType == 'exclude') {
                                if (customerCartItemDetailsArr[i].itemQuantity >= purchesProductQty) {
                                    productCheckValid = false;
                                    break;
                                }
                            } else {
                                if (customerCartItemDetailsArr[i].itemQuantity >= purchesProductQty) {
                                    productCheckValid = true;
                                    break;
                                }
                            }
                        }
                    }
                    if (productCheckValid == true) {
                        cartOfferProductIdsArr.push(
                            customerCartItemDetailsArr[i].productId
                        )
                        cartOfferProductQty += Number(customerCartItemDetailsArr[i].itemQuantity);
                        cartOfferProductPrice += Number(customerCartItemDetailsArr[i].itemQuantity) * Number(customerCartItemDetailsArr[i].productPrice);
                        cartProductDetailsArr.push({
                            "productId": Number(customerCartItemDetailsArr[i].productId),
                            "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                            "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity)
                        })
                    }
                }

            } else {

                for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
                    // let productCheckValid = false;
                    let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
                    // let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                    // for (var j = 0; j < masterCategoryArr.length; j++) {
                    //     if (productCategoryTitle == masterCategoryArr[j]) {
                    //         // productCheckValid = true;
                    //         productCheckValid = (purchaseProductType == 'exclude') ? false : true;
                    //         break;
                    //     }
                    // }
                    let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                    if (masterCategoryArr.includes(productCategoryTitle)) {
                        productCheckValid = (purchaseProductType == 'exclude') ? false : true;
                    }
                    if (productCheckValid == true) {
                        cartOfferProductIdsArr.push(
                            customerCartItemDetailsArr[i].productId
                        )
                        cartOfferProductQty += Number(customerCartItemDetailsArr[i].itemQuantity);
                        cartOfferProductPrice += Number(customerCartItemDetailsArr[i].itemQuantity) * Number(customerCartItemDetailsArr[i].productPrice);
                        cartProductDetailsArr.push({
                            "productId": Number(customerCartItemDetailsArr[i].productId),
                            "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                            "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity)
                        })
                    }
                }

            }
        }
        return {
            cartOfferProductIdsArr: cartOfferProductIdsArr,
            cartOfferProductQty: cartOfferProductQty,
            cartOfferProductPrice: cartOfferProductPrice,
            cartProductDetailsArr: cartProductDetailsArr,

            // offerItemCartQty: Number(offerItemCartQty),
            // offerProductId: offerProductId,
            // offerProductPrice: Number(offerProductPrice),
            offerCategoryProductArr: offerCategoryProductArr,
            offerItemDetailsArr: offerItemDetailsArr,
        };
    } else {

        if (offerItemCategory && offerItemCategory != null && offerItemCategory != '') {

            const offerItemCategoryidsArr = offerItemCategory ? offerItemCategory.split(",") : [];
            let offerCategoryArr = [];
            if (offerItemCategoryidsArr.length > 0) {
                var masterCategoryList = await models.masterCategories.findAll({ attributes: ["id", "title"], where: { id: { [Op.in]: offerItemCategoryidsArr } } });

                if (masterCategoryList.length > 0) {
                    for (var w = 0; w < masterCategoryList.length; w++) {
                        offerCategoryArr.push(
                            masterCategoryList[w].title.toLowerCase()
                        )
                    }
                }
            }

            // let customerCartItemDetailsArr = [];
            // for (var c = 0; c < customerCartDetails.length; c++) {
            //     var cartProductCategoryDetails = await models.productCategory.findOne({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { productId: customerCartDetails[c].productId, storeId: customerCartDetails[c].storeId } });
            //     customerCartItemDetailsArr.push({
            //         id: customerCartDetails[c].id,
            //         storeId: customerCartDetails[c].storeId,
            //         productId: customerCartDetails[c].productId,
            //         itemQuantity: customerCartDetails[c].itemQuantity,
            //         productTitle: customerCartDetails[c].product.title,
            //         productPrice: customerCartDetails[c].product.price,
            //         categoryId: cartProductCategoryDetails ? cartProductCategoryDetails.categoryId : null,
            //         categoryTitle: cartProductCategoryDetails ? cartProductCategoryDetails.category.title : null,
            //     });
            // }

            if (customerCartItemDetailsArr.length > 0) {
                if (offerCategoryArr.length > 0) {
                    for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
                        let productCheckValid = false;
                        // let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                        // for (var j = 0; j < offerCategoryArr.length; j++) {
                        //     if (productCategoryTitle == offerCategoryArr[j]) {
                        //         productCheckValid = true;
                        //         break;
                        //     }
                        // }
                        let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                        if (offerCategoryArr.includes(productCategoryTitle)) {
                            productCheckValid = true;
                        }
                        if (productCheckValid == true) {
                            offerCategoryProductArr.push({
                                // "offerProductId": customerCartItemDetailsArr[i].productId,
                                // "offerProductQty": Number(customerCartItemDetailsArr[i].itemQuantity),
                                // "offerProductPrice": Number(customerCartItemDetailsArr[i].productPrice),

                                "productId": customerCartItemDetailsArr[i].productId,
                                "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                                "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity),
                            })
                        }
                    }
                }
            }
            if (offerCategoryProductArr.length > 0) {
                offerItemidCheckValid = true;
            }
            if (offerItemidCheckValid == true) {
                if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {

                    for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
                        let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
                        let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                        for (var j = 0; j < masterCategoryArr.length; j++) {
                            if (productCategoryTitle == masterCategoryArr[j]) {

                                if (purchaseProductType == 'exclude') {
                                    if (customerCartItemDetailsArr[i].itemQuantity >= purchesProductQty) {
                                        productCheckValid = false;
                                        break;
                                    }
                                } else {
                                    if (customerCartItemDetailsArr[i].itemQuantity >= purchesProductQty) {
                                        productCheckValid = true;
                                        break;
                                    }
                                }
                            }
                        }
                        if (productCheckValid == true) {
                            cartOfferProductIdsArr.push(
                                customerCartItemDetailsArr[i].productId
                            )
                            cartOfferProductQty += Number(customerCartItemDetailsArr[i].itemQuantity);
                            cartOfferProductPrice += Number(customerCartItemDetailsArr[i].itemQuantity) * Number(customerCartItemDetailsArr[i].productPrice);
                            cartProductDetailsArr.push({
                                "productId": Number(customerCartItemDetailsArr[i].productId),
                                "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                                "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity)
                            })
                        }
                    }

                } else {

                    for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
                        let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
                        // let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                        // for (var j = 0; j < masterCategoryArr.length; j++) {
                        //     if (productCategoryTitle == masterCategoryArr[j]) {
                        //         productCheckValid = (purchaseProductType == 'exclude') ? false : true;
                        //         break;
                        //     }
                        // }
                        let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                        if (masterCategoryArr.includes(productCategoryTitle)) {
                            productCheckValid = (purchaseProductType == 'exclude') ? false : true;
                        }
                        if (productCheckValid == true) {
                            cartOfferProductIdsArr.push(
                                customerCartItemDetailsArr[i].productId
                            )
                            cartOfferProductQty += Number(customerCartItemDetailsArr[i].itemQuantity);
                            cartOfferProductPrice += Number(customerCartItemDetailsArr[i].itemQuantity) * Number(customerCartItemDetailsArr[i].productPrice);
                            cartProductDetailsArr.push({
                                "productId": Number(customerCartItemDetailsArr[i].productId),
                                "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                                "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity)
                            })
                        }
                    }
                }
            }
            return {
                cartOfferProductIdsArr: cartOfferProductIdsArr,
                cartOfferProductQty: cartOfferProductQty,
                cartOfferProductPrice: cartOfferProductPrice,
                cartProductDetailsArr: cartProductDetailsArr,

                // offerItemCartQty: Number(offerItemCartQty),
                // offerProductId: offerProductId,
                // offerProductPrice: Number(offerProductPrice),
                offerCategoryProductArr: offerCategoryProductArr,
                offerItemDetailsArr: offerItemDetailsArr.length > 0 ? offerItemDetailsArr : offerCategoryProductArr,
            };

        } else {

            if (purchesProductQty && purchesProductQty != null && purchesProductQty != '') {

                for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
                    // let productCheckValid = false;
                    let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
                    let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                    for (var j = 0; j < masterCategoryArr.length; j++) {
                        if (productCategoryTitle == masterCategoryArr[j]) {
                            // if (customerCartItemDetailsArr[i].itemQuantity >= purchesProductQty) {
                            //     productCheckValid = true;
                            //     break;
                            // }

                            if (purchaseProductType == 'exclude') {
                                if (customerCartItemDetailsArr[i].itemQuantity >= purchesProductQty) {
                                    productCheckValid = false;
                                    break;
                                }
                            } else {
                                if (customerCartItemDetailsArr[i].itemQuantity >= purchesProductQty) {
                                    productCheckValid = true;
                                    break;
                                }
                            }
                        }
                    }
                    if (productCheckValid == true) {
                        cartOfferProductIdsArr.push(
                            customerCartItemDetailsArr[i].productId
                        )
                        cartOfferProductQty += Number(customerCartItemDetailsArr[i].itemQuantity);
                        cartOfferProductPrice += Number(customerCartItemDetailsArr[i].productPrice);
                        cartProductDetailsArr.push({
                            "productId": Number(customerCartItemDetailsArr[i].productId),
                            "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                            "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity)
                        })
                        break;
                    }
                }

            } else {

                for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
                    // let productCheckValid = false;
                    let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
                    // let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                    // for (var j = 0; j < masterCategoryArr.length; j++) {
                    //     if (productCategoryTitle == masterCategoryArr[j]) {
                    //         // productCheckValid = true;
                    //         productCheckValid = (purchaseProductType == 'exclude') ? false : true;
                    //         break;
                    //     }
                    // }
                    let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
                    if (masterCategoryArr.includes(productCategoryTitle)) {
                        productCheckValid = (purchaseProductType == 'exclude') ? false : true;
                    }
                    if (productCheckValid == true) {
                        cartOfferProductIdsArr.push(
                            customerCartItemDetailsArr[i].productId
                        )
                        cartOfferProductQty += Number(customerCartItemDetailsArr[i].itemQuantity);
                        cartOfferProductPrice += Number(customerCartItemDetailsArr[i].productPrice);
                        cartProductDetailsArr.push({
                            "productId": Number(customerCartItemDetailsArr[i].productId),
                            "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                            "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity)
                        })
                        break;
                    }
                }

            }
            return {
                cartOfferProductIdsArr: cartOfferProductIdsArr,
                cartOfferProductQty: cartOfferProductQty,
                cartOfferProductPrice: cartOfferProductPrice,
                cartProductDetailsArr: cartProductDetailsArr,

                offerItemCartQty: cartProductDetailsArr.length > 0 ? Number(cartProductDetailsArr[0].productQuantity) : 0,
                offerProductId: cartProductDetailsArr.length > 0 ? cartProductDetailsArr[0].productId : null,
                offerProductPrice: cartProductDetailsArr.length > 0 ? Number(cartProductDetailsArr[0].productPrice) : 0,
                offerCategoryProductArr: offerCategoryProductArr,
                offerItemDetailsArr: offerItemDetailsArr,
            };


        }

    }
};

async function sameItemForCategoryOfferCheckOld(purchesProductQty, customerCartItemDetailsArr, masterCategoryArr, purchaseProductType, discountedItemType) {
    let cartOfferProductIdsArr = [];
    let cartOfferProductQty = 0;
    let cartOfferProductPrice = 0;
    let cartProductDetailsArr = [];
    let targetProduct = null;

    for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
        // let productCheckValid = false;
        let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
        let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
        for (var j = 0; j < masterCategoryArr.length; j++) {
            if (productCategoryTitle == masterCategoryArr[j]) {
                // if (customerCartItemDetailsArr[i].itemQuantity >= (purchesProductQty + 1)) {
                //     productCheckValid = true;
                //     break;
                // }

                if (purchaseProductType == 'exclude') {
                    if (customerCartItemDetailsArr[i].itemQuantity >= (purchesProductQty + 1)) {
                        productCheckValid = false;
                        break;
                    }
                } else {
                    if (customerCartItemDetailsArr[i].itemQuantity >= (purchesProductQty + 1)) {
                        productCheckValid = true;
                        break;
                    }
                }
            }
        }
        if (productCheckValid == true) {
            if (discountedItemType == 'All') {
                cartOfferProductIdsArr.push(
                    customerCartItemDetailsArr[i].productId
                )
                cartOfferProductQty += Number(customerCartItemDetailsArr[i].itemQuantity);
                cartOfferProductPrice += Number(customerCartItemDetailsArr[i].itemQuantity) * Number(customerCartItemDetailsArr[i].productPrice);
                cartProductDetailsArr.push({
                    "productId": Number(customerCartItemDetailsArr[i].productId),
                    "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                    "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity)
                })
            } else if (discountedItemType === 'Max' || discountedItemType === 'Min') {
                const item = customerCartItemDetailsArr[i];
                if (!targetProduct) {
                    targetProduct = item;
                } else {
                    const isBetter = discountedItemType === 'Max'
                        ? Number(item.productPrice) > Number(targetProduct.productPrice)
                        : Number(item.productPrice) < Number(targetProduct.productPrice);
                    if (isBetter) {
                        targetProduct = item;
                    } else {
                        targetProduct = null;
                    }
                }
                if (targetProduct) {
                    cartOfferProductIdsArr = [];
                    cartOfferProductQty = 0;
                    cartOfferProductPrice = 0;
                    cartProductDetailsArr = [];

                    let targetProductQty = Number(targetProduct.itemQuantity) >= 2 ? 2 : Number(targetProduct.itemQuantity);
                    cartOfferProductIdsArr.push(
                        targetProduct.productId
                    )
                    cartOfferProductQty += targetProductQty;
                    cartOfferProductPrice += targetProductQty * Number(targetProduct.productPrice);
                    cartProductDetailsArr.push({
                        "productId": Number(targetProduct.productId),
                        "productPrice": Number(targetProduct.productPrice),
                        "productQuantity": targetProductQty
                    })
                }
            }
        }
    }

    return { cartOfferProductIdsArr: cartOfferProductIdsArr, cartOfferProductQty: cartOfferProductQty, cartOfferProductPrice: cartOfferProductPrice, cartProductDetailsArr: cartProductDetailsArr };

};

async function sameItemForCategoryOfferCheck(customerCartItemDetailsArr, masterCategoryArr, purchaseProductType, discountedItemType) {
    let cartOfferProductIdsArr = [];
    let cartOfferProductQty = 0;
    let cartOfferProductPrice = 0;
    let cartProductDetailsArr = [];

    for (var i = 0; i < customerCartItemDetailsArr.length; i++) {
        let productCheckValid = (purchaseProductType == 'exclude') ? true : false;
        let productCategoryTitle = customerCartItemDetailsArr[i].categoryTitle.toLowerCase();
        if (masterCategoryArr.includes(productCategoryTitle)) {
            productCheckValid = (purchaseProductType == 'exclude') ? false : true;
        }
        if (productCheckValid == true) {
            cartOfferProductIdsArr.push(
                customerCartItemDetailsArr[i].productId
            )
            cartOfferProductQty += Number(customerCartItemDetailsArr[i].itemQuantity);
            cartOfferProductPrice += Number(customerCartItemDetailsArr[i].itemQuantity) * Number(customerCartItemDetailsArr[i].productPrice);
            cartProductDetailsArr.push({
                "productId": Number(customerCartItemDetailsArr[i].productId),
                "productPrice": Number(customerCartItemDetailsArr[i].productPrice),
                "productQuantity": Number(customerCartItemDetailsArr[i].itemQuantity)
            })
        }
    }

    return { cartOfferProductIdsArr: cartOfferProductIdsArr, cartOfferProductQty: cartOfferProductQty, cartOfferProductPrice: cartOfferProductPrice, cartProductDetailsArr: cartProductDetailsArr };
}


module.exports = {
    dealCodeChecking
};

