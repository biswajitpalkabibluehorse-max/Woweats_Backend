var models = require('../models');
var logger = require("../helpers/logEvents");
const axios = require('axios');
var Sequelize = require("sequelize");
const Op = Sequelize.Op
const slugify = require("../helpers/slugify");
const compressImage = require('../helpers/compressImage');


async function pushOrderData(orderId, storeId) {

    console.log(storeId); console.log('orderId' + orderId);
    await models.orders.findOne({
        where: {
            id: orderId,
            storeId: storeId
        },
        include: [
            {
                model: models.stores,
                attributes: ["id", "refId", "clientId", "storeName"],
                include: {
                    model: models.client,
                    attributes: ["id", "upApikey", "ubApiUrl"],
                },
            },
        ],

    }).then(async function (orders) {
        if (orders) {
            if (typeof orders.store.client !== 'undefined' && orders.store.client) {
                var storedata = orders.store;
                var clientData = storedata.client;
                var ubPiperAuth = clientData.upApikey;
                var ubApiUrl = clientData.ubApiUrl;
                const deliveryOtp = generateRandom4DigitNumber();
                if (ubPiperAuth != '' && ubApiUrl != '') {
                    let customerAddress = {
                        "city": orders.shippingCity,
                        "country": orders.shippingCountry,
                        "instructions": 'pickup_otp:' + orders.pickup_otp + ',return_otp:' + orders.return_otp + ',delivery_otp:' + deliveryOtp + ',paymentGetway:' + orders.paymentMethod,
                        "landmark": orders.shippinglandmark,
                        "latitude": orders.shippingLat,
                        "longitude": orders.shippingLng,
                        "line_1": orders.shippingAddress,
                        "line_2": orders.billingAddress,
                        "pincode": orders.shippingPin
                    };

                    let customer = {
                        "name": orders.customerName ? orders.customerName : 'Wow Momo',
                        "email": orders.customerEmail,
                        "phone_number": orders.customerMobile,
                        "address": customerAddress
                    };

                    let totalCharges = 0;
                    let totalItemTax = 0;
                    let totalItemCharges = 0;
                    var paymentMethod = 'online';
                    var paystatus = 'paid';
                    var amountBalance = 0;
                    var paymentdoneAmount = Number(orders.grandTotal);
                    var totalDiscountAmount = Math.abs(orders.discountAmount);
                    if (orders.paymentMethod.toLowerCase() == 'cash on delivery') {
                        paymentMethod = 'cash';
                        paystatus = 'pending';
                        paymentdoneAmount = 0;
                        amountBalance = orders.grandTotal;
                    }

                    let charges = [];

                    let chargesall = await models.orderCharges.findAll({
                        where: { chargesOn: 'order', chargesAppliedId: orderId, storeId: storedata.id }
                    });
                    let ordercharges = 0;
                    for (var q = 0; q < chargesall.length; q++) {
                        let chargetaxes = [];
                        let onecharge = chargesall[q];
                        ordercharges = ordercharges + onecharge.value;
                        totalCharges = totalCharges + onecharge.value;
                        let chargesTaxces = await models.orderTaxes.findAll({
                            where: { taxAppliedOn: 'charges', taxAppliedId: onecharge.id, storeId: storedata.id }
                        });

                        for (var r = 0; r < chargesTaxces.length; r++) {
                            let onechargetax = chargesTaxces[r];
                            chargetaxes.push({
                                "liability_on": onechargetax.liabilityOn,
                                "title": onechargetax.title,
                                "value": Math.abs(onechargetax.value),
                                "percentage": onechargetax.percentage
                            });
                        }

                        charges.push({
                            "title": onecharge.title,
                            "value": Math.abs(onecharge.value),
                            "taxes": chargetaxes
                        });
                    }
                    let fulfillmentMode = 'pickup';

                    if (orders.orderType == 'Delivery') {
                        fulfillmentMode = 'delivery';
                    }
                    let useWalletBonusAmount = 0;
                    if (orders.mloyalApplyPointId && totalDiscountAmount > 0) {
                        let applyPointDetails = await models.mloyalApplyPoints.findOne({ where: { id: orders.mloyalApplyPointId } });
                        if (applyPointDetails && applyPointDetails.points) {
                            paymentdoneAmount += Number(applyPointDetails.points)
                        }
                    } else if (orders.mloyalApplyPointId) {
                        let applyPointDetails = await models.mloyalApplyPoints.findOne({ where: { id: orders.mloyalApplyPointId } });
                        if (applyPointDetails && applyPointDetails.points) {
                            useWalletBonusAmount = Number(applyPointDetails.points);
                        }
                    }
                    let orderTotalCharges = (Math.abs(ordercharges) + Math.abs(orders.charge));
                    let orderItemDetails = await getItemList(orderId, storeId, orderTotalCharges, useWalletBonusAmount, paymentdoneAmount);
                    let productsArr = orderItemDetails.productsArr
                    let totalSubtotal = 0;
                    let orderTotalTax = orders.tax;
                    if (productsArr.length > 0) {
                        totalSubtotal = productsArr.reduce((sum, item) => sum + item.subtotal, 0);
                        orderTotalCharges = orderItemDetails.orderTotalCharges;
                        orderTotalTax = Math.abs((orderItemDetails.totalItemTax).toFixed(2));
                        totalDiscountAmount = Math.abs((orderItemDetails.totalDiscount).toFixed(2))
                        paymentdoneAmount = orderItemDetails.finalPaymentAmount
                    }
                    let meta = {
                        "charges": charges,
                        "created": Math.floor(Date.parse(orders.createdAt) / 1000),
                        "current_status": "placed",
                        "discount_code": orders.couponCode,
                        "fulfillment_mode": fulfillmentMode,
                        "instructions": orders.instructions,
                        "is_edit": false,
                        "item_level_charges": Math.abs(totalItemCharges),
                        "item_level_discount": totalDiscountAmount,
                        "item_level_taxes": Math.abs(orderTotalTax),
                        "location_ref_id": storedata.refId,
                        "order_level_charges": Math.abs(orderTotalCharges.toFixed(2)),
                        "order_level_discount": 0,
                        "order_no": orders.orderNo,
                        "restaurant_name": storedata.storeName,
                        "sub_total": Math.abs((totalSubtotal).toFixed(2)),
                        "total": parseFloat(paymentdoneAmount.toFixed(2)),
                        "total_charges": Math.abs(orderTotalCharges.toFixed(2)),
                        "total_discount": totalDiscountAmount,
                        "total_taxes": Math.abs(orderTotalTax)
                    };


                    let discounts = [];
                    let payment = {
                        "amount_balance": Math.abs(amountBalance),
                        "amount_paid": parseFloat(paymentdoneAmount.toFixed(2)),
                        "mode": paymentMethod,
                        "status": paystatus
                    };
                    let orderdetails = {
                        "customer": customer,
                        "items": productsArr,
                        "meta": meta,
                        "discounts": discounts,
                        "payment": payment
                    };
                    let data = JSON.stringify(orderdetails, null, 2);
                    logger.Logger.orderPushData('Order Data Push ' + data);

                    let config = {
                        method: 'post',
                        maxBodyLength: Infinity,
                        url: ubApiUrl + 'woweats/order/',
                        headers: {
                            'Authorization': 'apikey ' + ubPiperAuth,
                            'Content-Type': 'application/json'
                        },
                        data: data
                    };

                    await axios.request(config).then((response) => {
                        console.log('api hit success details');
                        console.log(JSON.stringify(response.data));
                        logger.Logger.orderPushResponce(`Order Up push responce for order no : ${orders.orderNo} ` + JSON.stringify(response.data));
                        upLogSave('pushOrderData', orderId, orderdetails, response.data);
                    }).catch((error) => {
                        logger.Logger.orderPushResponce(`Order Up push responce for order no : ${orders.orderNo} ` + JSON.stringify(error));
                        upLogSave('pushOrderData', orderId, orderdetails, error);
                    });
                }
            }
        }
    });
};

async function pushOrderStatus(orderId, newStatus, reason) {
    if (orderId && orderId != "") {
        await models.orders.findOne({
            where: {
                id: orderId
            },
            include: [
                {
                    model: models.stores,
                    attributes: ["id", "refId", "clientId", "storeName"],
                    include: {
                        model: models.client,
                        attributes: ["id", "upApikey", "ubApiUrl"],
                    },
                },
            ],

        }).then(async function (orders) {
            if (orders) {
                if (typeof orders.store.client !== 'undefined' && orders.store.client) {
                    var storedata = orders.store;
                    var clientData = storedata.client;
                    var ubPiperAuth = clientData.upApikey;
                    var ubApiUrl = clientData.ubApiUrl;
                    if (ubPiperAuth != '' && ubApiUrl != '') {
                        let data = JSON.stringify({
                            "order_no": orders.orderNo,
                            "new_status": newStatus,
                            "reason": reason
                        });
                        logger.Logger.orderStatusPush('Order Status push ' + JSON.stringify(data));
                        let config = {
                            method: 'post',
                            maxBodyLength: Infinity,
                            url: ubApiUrl + 'woweats/order/status/',
                            headers: {
                                'Authorization': 'apikey ' + ubPiperAuth,
                                'Content-Type': 'application/json'
                            },
                            data: data
                        };

                        axios.request(config).then((response) => {
                            console.log(JSON.stringify(response.data));
                            upLogSave('orderStatusToUb', orders.id, config, response.data);
                            logger.Logger.orderStatusPush('Order Status responce ' + JSON.stringify(data));
                        }).catch((error) => {
                            console.log(error);
                            upLogSave('orderStatusToUb', orders.id, config, error);
                            logger.Logger.orderStatusPush('Order Status responce ' + JSON.stringify(error));
                        });

                    }
                }
            }
        });
    }

};

async function pushRiderData(orderId, data) {
    console.log('orderId' + orderId);
    await models.orders.findOne({
        where: {
            id: orderId
        },
        include: [
            {
                model: models.stores,
                attributes: ["id", "refId", "clientId", "storeName"],
                include: {
                    model: models.client,
                    attributes: ["id", "upApikey", "ubApiUrl"],
                },
            },
        ],
    }).then(async function (orders) {
        if (orders) {
            if (typeof orders.store.client !== 'undefined' && orders.store.client) {
                var storedata = orders.store;
                var clientData = storedata.client;
                var ubPiperAuth = clientData.upApikey;
                var ubApiUrl = clientData.ubApiUrl;
                if (ubPiperAuth != '' && ubApiUrl != '') {
                    let config = {
                        method: 'post',
                        maxBodyLength: Infinity,
                        url: ubApiUrl + 'generic/woweats/rider-status/',
                        headers: {
                            'Authorization': 'apikey ' + ubPiperAuth,
                            'Content-Type': 'application/json'
                        },
                        data: data
                    };
                    logger.Logger.riderDataPushToUrbanPiper('Rider data push request ' + JSON.stringify(config));

                    await axios.request(config).then((response) => {
                        console.log('api hit success details');
                        console.log(JSON.stringify(response.data));
                        logger.Logger.riderDataPushToUrbanPiper('Rider data push responce ' + JSON.stringify(response.data));
                        upLogSave('pushOrderData', orderId, response.data);
                        return true;
                    }).catch((error) => {
                        logger.Logger.riderDataPushToUrbanPiper('Rider data push responce ' + JSON.stringify(response.data));
                        upLogSave('pushOrderData', orderId, error);
                        return false;
                    });
                }
            }
        }
    });
};

// async function menuSync(storeRefIdArr = []) {
//     let data = [];
//     if (storeRefIdArr.length > 0) {
//         data = await models.ubPiperMenuSync.findAll({ where: { storeRefId: { [Op.in]: storeRefIdArr }, status: 'Pending' } });
//     } else {
//         data = await models.ubPiperMenuSync.findAll({ where: { status: 'Pending' } });
//     }
//     if (data.length > 0) {
//         for (var q = 0; q < data.length; q++) {
//             let storeCheck = await models.stores.findOne({ where: { id: data[q].storeId } });
//             if (storeCheck && storeCheck.status == 'Yes') {
//                 await models.ubPiperMenuSync.update({ status:'Inprogress'}, {where:{id: data[q].id} })
//                 const { order_bill_components, menu, timings, location, bill_components, callback_url } = JSON.parse(data[q].menu);
//                 const { categories } = menu;
//                 await removeAllData(data[q].storeId);
//                 if (bill_components) {
//                     const { charges, taxes } = bill_components;
//                     if (taxes) {
//                         await taxesCreateUpdate(taxes, data[q].storeId, data[q].storeRefId);
//                     }
//                     if (charges) {
//                         await chargesCreateUpdate(charges, data[q].storeId, data[q].storeRefId);
//                     }
//                 }
//                 for (var j = 0; j < categories.length; j++) {
//                     var category = categories[j];
//                     await categoryCreateUpdate(category, data[q].storeId, data[q].storeRefId, null);
//                 }
//                 await models.ubPiperMenuSync.update({
//                     status: 'Done'
//                 }, { where: { id: data[q].id } })
//             }
//         }
//         return;
//     }
//     return;
// };

function upLogSave(apitype, oid, request, responce) {
    models.urbanPiperLog.create({
        apilist: apitype,
        linkedId: oid,
        requestjson: JSON.stringify(request),
        responcejson: JSON.stringify(responce),
        responceMessage: '',
    })
    return true;
};

async function getAddonsList(underId) {
    let orderAddonssAll = await models.orderAddons.findAll({
        where: { orderItemId: underId }
    });
    let addons = [];
    for (var k = 0; k < orderAddonssAll.length; k++) {
        let addon = orderAddonssAll[k];
        addons.push({
            "price_per_unit": Math.abs(addon.price),
            "ref_id": addon.addonRefId,
            "title": addon.title,
        });
    }
    return addons;
};

async function getItemList(orderId, storeId, orderTotalCharges, walletPaymentAmount, paymentdoneAmount) {
    var orderItemDetails = await models.orderItems.findAll({
        where: { orderId: orderId, storeId: storeId }
    });

    let productsArr = [];
    let totalItemTax = 0;
    let totalCharges = 0;
    let totalDiscount = 0;
    let totalDiscountedItemTax = 0;
    let finalPaymentAmount = paymentdoneAmount;

    if (orderItemDetails.length > 0) {
        let isAvaiableSlabWiseDiscount = true;
        if (walletPaymentAmount > 0) {
            if (paymentdoneAmount <= orderTotalCharges) {
                isAvaiableSlabWiseDiscount = false
                finalPaymentAmount = orderTotalCharges;
            }
        }

        const totalProductPrice = await models.orderItems.findAll({ attributes: [[Sequelize.fn("SUM", Sequelize.col("totalPrice")), 'totalPrice']], where: { orderId: orderId }, raw: true });

        let productTotalPrice = parseFloat(totalProductPrice[0].totalPrice).toFixed(2);

        for (var i = 0; i < orderItemDetails.length; i++) {
            let item = orderItemDetails[i];
            let productDiscount = Number((item.originalPrice - item.price) * item.qty);

            let addons = await getAddonsList(item.id);
            let taxes = [];

            let charges = [];
            let chargesall = await models.orderCharges.findAll({
                where: { chargesOn: 'item', chargesAppliedId: item.id, storeId: storeId }
            });
            for (var q = 0; q < chargesall.length; q++) {
                let chargetaxes = [];
                let onecharge = chargesall[q];
                totalCharges = totalCharges + onecharge.value;
                let chargesTaxces = await models.orderTaxes.findAll({
                    where: { taxAppliedOn: 'charges', taxAppliedId: onecharge.id, storeId: storeId }
                });

                for (var r = 0; r < chargesTaxces.length; r++) {
                    let onechargetax = chargesTaxces[r];
                    chargetaxes.push({
                        "liability_on": onechargetax.liabilityOn,
                        "title": onechargetax.title,
                        "value": Math.abs(onechargetax.value),
                        "percentage": onechargetax.percentage
                    });
                }

                charges.push({
                    "title": onecharge.title,
                    "value": Math.abs(onecharge.value),
                    "taxes": chargetaxes
                });
            }
            let isSpecialTaxAvailable = false;
            let isAvailableFreeTax = false;
            let itemDiscountedPriceWithoutTax = item.totalPrice;
            if (walletPaymentAmount > 0) {
                if (isAvaiableSlabWiseDiscount == true) {
                    let remainingActualBalance = paymentdoneAmount - orderTotalCharges;
                    let itemDiscountedPrice = (Number(item.totalPrice) * Number(remainingActualBalance)) / Number(productTotalPrice);
                    itemDiscountedPriceWithoutTax = (20 * itemDiscountedPrice) / 21;
                    isSpecialTaxAvailable = true;
                    productDiscount = Number(item.totalPrice) - Number(itemDiscountedPriceWithoutTax);

                } else {
                    isAvailableFreeTax = true;
                    taxes = [];
                    totalItemTax = 0;
                    productDiscount = Number(item.totalPrice);
                }
            }
            if (isAvailableFreeTax == false) {
                if (isSpecialTaxAvailable == true) {
                    let checkProducts = await models.products.findOne({ attributes: ['id', 'taxIds'], where: { title: item.name, storeId: item.storeId } });

                    if (checkProducts && checkProducts.taxIds != '' && checkProducts.taxIds != null) {
                        let itemGst = await getTaxAmount(itemDiscountedPriceWithoutTax, checkProducts.taxIds);
                        taxes = itemGst.itemtax;
                        totalItemTax += Math.abs(itemGst.itemTotalTax);
                    }
                } else {
                    let itemtaxces = await models.orderTaxes.findAll({
                        where: { taxAppliedOn: 'item', taxAppliedId: item.id, storeId: storeId }
                    });
                    for (var p = 0; p < itemtaxces.length; p++) {
                        let itemtax = itemtaxces[p];
                        totalItemTax = totalItemTax + Number(itemtax.value);
                        taxes.push({
                            "liability_on": itemtax.liabilityOn,
                            "title": itemtax.title,
                            "value": Math.abs(itemtax.value),
                            "percentage": itemtax.percentage
                        });

                    }
                }
            }
            totalDiscount += Number(productDiscount);
            productsArr.push({
                "addons": addons,
                "variants": [],
                "taxes": taxes,
                "charges": charges,
                "title": item.name,
                "total": Number(item.totalPrice),
                "description": "",
                "discount": (productDiscount != null && productDiscount != '' && Number(productDiscount) > 0) ? Math.abs(productDiscount.toFixed(2)) : 0,
                "price_per_unit": Math.abs(item.originalPrice),
                "quantity": Math.abs(item.qty),
                "ref_id": item.productRefId,
                "subtotal": Math.abs(item.totalPrice)
            });
        }
    }


    return {
        productsArr,
        totalItemTax: totalDiscountedItemTax > 0 ? totalDiscountedItemTax : totalItemTax,
        orderTotalCharges,
        totalDiscount,
        finalPaymentAmount
    };

};

async function getTaxAmount(totalamount, taxId) {
    var taxids = taxId.split(',');
    var itemtax = [];
    var itemTotalTax = 0;
    for (j = 0; j < taxids.length; j++) {
        var taxdetails = await models.taxes.findOne({ attributes: ['title', 'description', 'value'], where: { refId: taxids[j] } });
        let taxAmount = (Math.abs(taxdetails.value) * Math.abs(totalamount)) / 100;
        itemtax.push({
            "liability_on": "aggregator",
            "title": taxdetails.title,
            "value": Math.abs(taxAmount.toFixed(3)),
            "percentage": taxdetails.value
        });
        itemTotalTax = itemTotalTax + ((Math.abs(taxdetails.value) * Math.abs(totalamount)) / 100);
    }
    return { 'itemTotalTax': itemTotalTax, 'itemtax': itemtax };
};

async function statusChange(storeId) {
    var categoryDetails = await models.categories.findAll({ attributes: ['id'], where: { storeId: storeId } });
    if (categoryDetails.length > 0) {
        for (var t = 0; t < categoryDetails.length; t++) {
            var productCategoryDetails = await models.productCategory.findAll({ attributes: ['id', 'productId'], where: { storeId: storeId, categoryId: categoryDetails[t].id } });
            if (productCategoryDetails.length > 0) {
                await models.products.update({
                    status: 'inactive'
                }, { where: { visibility: 'Catalog', storeId: storeId } }).then(async function (value) {
                    if (value) {
                        let addongroups = await models.addongroups.findAll({ attributes: ['id'], where: { storeId: storeId } });
                        if (addongroups.length > 0) {
                            for (var k = 0; k < addongroups.length; k++) {
                                var addons = await models.addons.findAll({ attributes: ['id', 'productId'], where: { aGroupsId: addongroups[k].id, storeId: storeId }, order: [['id', 'DESC']] });
                                var addonsProductIdsArray = [];
                                if (addons.length > 0) {
                                    addonsProductIdsArray = addons.map(addon => addon.productId);
                                }
                                if (addonsProductIdsArray.length > 0) {
                                    await models.products.update({
                                        status: 'inactive'
                                    }, { where: { visibility: 'Not Visible Individually', id: { [Op.in]: addonsProductIdsArray } } })
                                }
                            }
                        }
                    }
                });
            }
            await models.categories.update({
                status: 'No'
            }, { where: { id: categoryDetails[t].id } });
        }
        return true
    } else {
        return true
    }
};

async function removeAllData(storeId) {
    await models.productCategory.destroy({ where: { storeId: storeId } }),
        await models.categories.destroy({ where: { storeId: storeId } }),
        await models.addongroups.destroy({ where: { storeId: storeId } }),
        await models.addons.destroy({ where: { storeId: storeId } }),
        await models.taxes.destroy({ where: { storeId: storeId } }),
        await models.charges.destroy({ where: { storeId: storeId } }),
        await models.products.destroy({ where: { visibility: 'Not Visible Individually', storeId: storeId } }),
        await models.products.update({ status: 'inactive' }, { where: { visibility: 'Catalog', storeId: storeId } })
    return true;
}

async function taxesCreateUpdate(taxes, storeId, storeRefId) {
    for (var i = 0; i < taxes.length; i++) {
        const { title, description, value, ref_id } = taxes[i];
        await models.taxes.create({
            title: title,
            storeId: storeId,
            storeRefId: storeRefId,
            description: description ? description : null,
            value: value ? value : 0,
            refId: ref_id
        });
    }
    return true;
};

async function chargesCreateUpdate(charges, storeId, storeRefId) {
    for (var k = 0; k < charges.length; k++) {
        const { title, description, fulfillment_modes, value, ref_id, taxes, type } = charges[k];
        var fulfillmentModesString = '';
        if (fulfillment_modes) {
            fulfillmentModesString = fulfillment_modes.join();
        }
        var taxstring = '';
        if (taxes) {
            taxstring = taxes.join();
        }
        await models.charges.create({
            title: title,
            storeId: storeId,
            storeRefId: storeRefId,
            description: description ? description : null,
            value: value ? value : 0,
            refId: ref_id,
            fulfillmentModes: fulfillmentModesString,
            taxIds: taxstring,
            type: type.toLowerCase()
        });
    }
    return true;
};

async function categoryCreateUpdate(category, storeId, storeRefId, rootcategory = null) {
    const { subcategories, description, title, translations, items, timings, ref_id, sort_order, image_url } = category;
    const slugName = slugify(title);
    await models.categories.create({
        title: title,
        storeId: storeId,
        slug: slugName,
        description: description ? description : null,
        position: sort_order,
        refId: ref_id,
        imageUrl: image_url,
        parentCategoryId: rootcategory
    }).then(async function (value) {
        if (value) {
            if (subcategories) {
                for (var j = 0; j < subcategories.length; j++) {
                    var subcat = subcategories[j];
                    await categoryCreateUpdate(subcat, storeId, storeRefId, value.id);
                }
            }
            if (value && items.length > 0) {
                await productCreateUpdate(items, value.id, ref_id, storeId, storeRefId, 'Catalog');
            }
        }
    });
    return;
};

async function productCreateUpdate(items, catId, catRefId, storeId, storeRefId, visibility = 'Catalog') {
    let productexelist = [];
    for (var j = 0; j < items.length; j++) {
        let item = items[j];
        const { merchant_ref_id, description, title, translations, discounts, fulfillment_modes, tags, recommended, ref_id, variant_groups, category_ref_id, canonical_id, image_url, bill_components, food_type, in_stock, price, sub_category_ref_id, add_on_groups } = item;
        var product = await models.products.findOne({ attributes: ['id', 'storeId', 'refId', 'sku'], where: { storeId: storeId, refId: ref_id } });

        var taxstring = '';
        var chargestring = '';
        if (bill_components) {
            const { charges, taxes } = bill_components;
            if (taxes) {
                taxstring = taxes.join();
            }
            if (taxes) {
                chargestring = charges.join();
            }
        }
        const slugName = slugify(title);
        if (product && product.id != '' && product.id != null) {
            var isAddon = 'No';
            if (add_on_groups && add_on_groups.length > 0) {
                isAddon = 'Yes'
            }
            var vegOnly = 'No';
            if (food_type && food_type == 1) {
                vegOnly = 'Yes'
            }
            await models.products.update({
                storeId: storeId,
                storeRefId: storeRefId,
                merchantRefId: merchant_ref_id,
                title: title,
                status: 'active',
                description: description,
                foodType: food_type,
                categoryRefId: category_ref_id,
                subCategoryRefId: sub_category_ref_id,
                canonicalId: canonical_id,
                upImageUrl: image_url,
                vegOnly: vegOnly,
                inStock: in_stock,
                visibility: visibility,
                isAddon: isAddon,
                price: price,
                taxIds: taxstring,
                chargeIds: chargestring,
                status: 'active'
            }, { where: { storeId: storeId, refId: ref_id } }).then(async function (pcheck) {
                if (pcheck) {
                    productexelist.push(product);
                    if (catId) {
                        await productCategoryCreate(catId, product.id, storeId);
                    }
                    if (add_on_groups) {
                        await addOnGroupsCreateUpdate(add_on_groups, storeId, storeRefId, ref_id, product.id);
                    }
                } else {
                    req.flash("errors", "Something Worng! Please try again.");
                    return res.redirect("back");
                }
            });
        } else {
            var isAddon = 'No';
            if (add_on_groups && add_on_groups.length > 0) {
                isAddon = 'Yes'
            }
            var vegOnly = 'No';
            if (food_type && food_type == 1) {
                vegOnly = 'Yes'
            }
            await models.products.create({
                storeId: storeId,
                storeRefId: storeRefId,
                refId: ref_id,
                merchantRefId: merchant_ref_id,
                title: title,
                status: 'active',
                sku: slugName,
                slug: slugName,
                description: description,
                foodType: food_type,
                vegOnly: vegOnly,
                upImageUrl: image_url,
                categoryRefId: category_ref_id,
                subCategoryRefId: sub_category_ref_id,
                canonicalId: canonical_id,
                mobileImage: image_url,
                inStock: in_stock,//inventory
                visibility: visibility,
                isAddon: isAddon,
                price: price,
                taxIds: taxstring,
                chargeIds: chargestring
            }).then(async function (pcheck) {
                if (pcheck) {
                    var product = await models.products.findOne({ attributes: ['id', 'storeId', 'refId', 'sku'], where: { storeId: storeId, refId: ref_id } });
                    if (product) {
                        productexelist.push(product);
                        if (catId) {
                            await productCategoryCreate(catId, product.id, storeId);
                        }
                        if (add_on_groups) {
                            await addOnGroupsCreateUpdate(add_on_groups, storeId, storeRefId, ref_id, product.id);
                        }
                    }
                }
            });
        }
    }
    return productexelist;
};

async function variantGroupsCreateUpdate(variant_groups, storeId, storeRefId, productRefId, productId) {
    let vgroupnewlist = [];
    if (variant_groups) {
        for (var i = 0; i < variant_groups.length; i++) {
            const { variants, title, translations, ref_id } = variant_groups[i];
            if (ref_id) {
                var variantgroup = await models.variantgroups.findOne({ attributes: ['id', 'refId', 'productRefId', 'productId'], where: { storeId: storeId, refId: ref_id, productRefId: productRefId } });
                if (variantgroup) {
                    await models.variantgroups.update({
                        title: title,
                        storeId: storeId,
                        storeRefId: storeRefId,
                        refId: ref_id,
                        productRefId: productRefId,
                        productId: productId
                    }, { where: { refId: ref_id } })
                    if (variants) {
                        if (variantgroup && variants) {
                            addVarints(variants, variantgroup.id, ref_id, storeId, storeRefId);
                        }
                    }
                    vgroupnewlist.push(variantgroup);

                } else {
                    var variantgroup = await models.variantgroups.create({
                        title: title,
                        storeId: storeId,
                        storeRefId: storeRefId,
                        refId: ref_id,
                        productRefId: productRefId,
                        productId: productId
                    });
                    var variantgroup = await models.variantgroups.findOne({ attributes: ['id', 'refId', 'productRefId', 'productId'], where: { storeId: storeId, refId: ref_id, productRefId: productRefId } });
                    if (variantgroup) {
                        vgroupnewlist.push(variantgroup);
                        if (variants) {
                            addVarints(variants, variantgroup.id, ref_id, storeId, storeRefId);
                        }
                    }

                }
            }
        }
    }
    return vgroupnewlist;
};

async function addVarints(variants, vGroupId, vGroupRefId, storeId, storeRefId) {
    let listofproduct = await productCreateUpdate(variants, 0, 0, storeId, storeRefId, 'Not Visible Individually');
    if (listofproduct) {
        for (var i = 0; i < variants.length; i++) {

            const { price, title, translations, in_stock, food_type, ref_id, add_on_groups, variant_groups } = variants[i];
            var product = await models.products.findOne({ attributes: ['id', 'storeId', 'refId', 'sku'], where: { storeId: storeId, refId: ref_id } });
            if (product) {
                const childvGroupsids = [];
                if (variant_groups) {
                    const vGroupNewList = await variantGroupsCreateUpdate(variant_groups, storeId, storeRefId, product.refId, product.id);
                    if (vGroupNewList) {
                    }
                    for (var j = 0; j < variant_groups.length; j++) {

                        const { variants, title, translations, ref_id } = variant_groups[j];

                        var variantgroup = await models.variantgroups.findOne({ attributes: ['id', 'refId', 'productRefId', 'productId'], where: { storeId: storeId, refId: ref_id, productRefId: product.refId } });
                        if (variantgroup) {
                            childvGroupsids.push(variantgroup.id);
                        }
                    }
                }
                if (add_on_groups) {
                    await addOnGroupsCreateUpdate(add_on_groups, storeId, storeRefId, product.refId, product.id);
                }
            }
        }
        return true;
    }
    return true;
};

async function addOnGroupsCreateUpdate(add_on_groups, storeId, storeRefId, productRefId, productId) {
    let addonnewlist = [];
    if (productRefId && add_on_groups && add_on_groups.length > 0) {
        console.log('addon group send check data'); console.log(add_on_groups);
        for (var j = 0; j < add_on_groups.length; j++) {
            var add_on_group = add_on_groups[j];
            const { maximum_allowed, addons, title, translations, minimum_needed, ref_id } = add_on_group;
            if (ref_id) {
                await models.addongroups.create({
                    title: title,
                    storeId: storeId,
                    storeRefId: storeRefId,
                    refId: ref_id,
                    productRefId: productRefId,
                    productId: productId,
                    maximumAllowed: maximum_allowed,
                    minimumNeeded: minimum_needed
                });

                var addongroup = await models.addongroups.findOne({ attributes: ['id', 'refId', 'productRefId', 'productId'], where: { storeId: storeId, refId: ref_id, productId: productId } });
                if (addongroup) {
                    addonnewlist.push(addongroup);
                    if (addons) {
                        await addUpdateAddons(addons, addongroup.id, ref_id, storeId, storeRefId);
                    }
                }
            }
        }
    }
    return addonnewlist;
};

async function addUpdateAddonsOld(addons, aGroupId, aGroupRefId, storeId, storeRefId) {
    let productcreatedlist = await productCreateUpdateAddons(addons, 0, 0, storeId, storeRefId, 'Not Visible Individually');
    console.log(productcreatedlist);
    if (productcreatedlist) {
        for (var ad = 0; ad < addons.length; ad++) {
            var addon = addons[ad];
            console.log(addon);
            const { price, title, translations, in_stock, food_type, ref_id } = addon;
            var product = await models.products.findOne({ attributes: ['id', 'storeId', 'refId', 'sku'], where: { storeId: storeId, refId: ref_id } });
            if (product) {
                var addon = await models.addons.create({
                    productId: product.id,
                    productRefId: product.refId,
                    aGroupsId: aGroupId,
                    aGroupsRefId: aGroupRefId,
                    storeId: storeId,
                    storeRefId: storeRefId
                });
            }
        }
    }
};

async function addUpdateAddons(addons, aGroupId, aGroupRefId, storeId, storeRefId) {
    let productcreatedlist = await productCreateUpdateAddons(addons, 0, 0, storeId, storeRefId, 'Not Visible Individually');
    console.log(productcreatedlist);
    if (productcreatedlist) {
        for (var ad = 0; ad < addons.length; ad++) {
            var addon = addons[ad];
            console.log(addon);
            const { price, title, translations, in_stock, food_type, ref_id, } = addon;
            var product = await models.products.findOne({ attributes: ['id', 'storeId', 'refId', 'sku', 'title', 'price', 'status', 'inStock'], where: { storeId: storeId, refId: ref_id } });
            var vegOnly = 'No';
            if (food_type && food_type == 1) {
                vegOnly = 'Yes'
            }
            if (product) {
                var addon = await models.addons.create({
                    productId: product.id,
                    productRefId: ref_id,
                    aGroupsId: aGroupId,
                    aGroupsRefId: aGroupRefId,
                    storeId: storeId,
                    storeRefId: storeRefId,
                    productTitle: title,
                    productPrice: price,
                    // status: product.status,
                    status: 'active',
                    inStock: in_stock,
                    vegOnly: vegOnly,
                });
            }
        }
    }
};

async function productCreateUpdateAddons(items, catId, catRefId, storeId, storeRefId, visibility = 'Not Visible Individually') {
    let productexelist = [];
    for (var j = 0; j < items.length; j++) {
        let item = items[j];
        const { merchant_ref_id, description, title, translations, discounts, fulfillment_modes, tags, recommended, ref_id, variant_groups, category_ref_id, canonical_id, image_url, bill_components, food_type, in_stock, price, sub_category_ref_id, add_on_groups } = item;
        var taxstring = '';
        var chargestring = '';
        if (bill_components) {
            const { charges, taxes } = bill_components;
            if (taxes) {
                taxstring = taxes.join();
            }
            if (taxes) {
                chargestring = charges.join();
            }
        }
        const slugName = slugify(title);
        var isAddon = 'No';

        var vegOnly = 'No';
        if (food_type && food_type == 1) {
            vegOnly = 'Yes'
        }
        await models.products.create({
            storeId: storeId,
            storeRefId: storeRefId,
            refId: ref_id,
            merchantRefId: merchant_ref_id,
            title: title,
            status: 'active',
            sku: slugName,
            slug: slugName,
            description: description,
            foodType: food_type,
            vegOnly: vegOnly,
            categoryRefId: category_ref_id,
            subCategoryRefId: sub_category_ref_id,
            canonicalId: canonical_id,
            imageUrl: image_url,
            inStock: in_stock,//inventory
            visibility: visibility,
            isAddon: isAddon,
            price: price,
            taxIds: taxstring,
            chargeIds: chargestring
        }).then(async function (pcheck) {
            if (pcheck) {
                var product = await models.products.findOne({ attributes: ['id', 'storeId', 'refId', 'sku'], where: { storeId: storeId, refId: ref_id } });
                if (product) {
                    productexelist.push(product);
                }
            }
        });
    }
    return productexelist;
};

async function productCategoryCreate(catid, productId, storeId) {
    await models.productCategory.create({
        storeId: storeId,
        categoryId: catid,
        productId: productId
    });
};

async function upImageUpload(storeId) {
    try {
        if (storeId) {
            var productDetails = await models.products.findAll({
                attributes: [
                    [Sequelize.fn('DISTINCT', Sequelize.col('upImageUrl')), 'upImageUrl']
                ],
                where: {
                    status: 'active',
                    visibility: 'Catalog',
                    storeId: storeId
                }
            });
        } else {
            var productDetails = await models.products.findAll({
                attributes: [
                    [Sequelize.fn('DISTINCT', Sequelize.col('upImageUrl')), 'upImageUrl']
                ],
                where: {
                    status: 'active',
                    visibility: 'Catalog'
                }
            });
        }
        if (productDetails.length > 0) {
            for (i = 0; i < productDetails.length; i++) {
                let compressImageData = await compressImage.compressAndSaveImage(productDetails[i].upImageUrl);
                if (compressImageData) {
                    await models.products.update({
                        imageUrl: compressImageData
                    }, { where: { upImageUrl: productDetails[i].upImageUrl } });
                }
            }
        }
        return true;
    } catch (error) {
        console.error('Error in processing request:', error);
        return false;
    }
};

function generateRandom4DigitNumber() {
    const min = 1000; // Minimum 4-digit number
    const max = 9999; // Maximum 4-digit number
    return Math.floor(Math.random() * (max - min + 1)) + min;
};

module.exports = {
    pushOrderData: pushOrderData,
    pushOrderStatus: pushOrderStatus,
    pushRiderData: pushRiderData,
    // menuSync: menuSync,
    upImageUpload: upImageUpload
};
