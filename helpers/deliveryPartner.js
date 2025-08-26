const axios = require('axios');
const logger = require("../helpers/logEvents");
var models = require('../models');
const moment = require('moment');
const log = require("../helpers/logErrorData");
const adloggsUrl = process.env.adloggs_url;
const adloggsApiKey = process.env.adloggs_api_key;
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });

async function checkAvailablePartner(orderId) {
    const currentDate = moment();
    const startOfDay = currentDate.clone().startOf('day');
    const endOfDay = currentDate.endOf('day');
    const fromDateTime = startOfDay.format('YYYY-MM-DD HH:mm:ss');
    const toDateTime = endOfDay.format('YYYY-MM-DD HH:mm:ss');

    let orderDetails = await models.orders.findOne({ where: { id: orderId, assignedDeliveryPartner: 'No', ordertype: 'Delivery' } });
    if (orderDetails) {
        try {
            console.log(`Task process for orderNo ${orderDetails.orderNo}`);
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
                    var productDetails = await models.products.findOne({ attributes: ['sku', 'upImageUrl'], where: { storeId: orderItemDetailsList[a].storeId, title: orderItemDetailsList[a].name } });
                    if (productDetails && productDetails.upImageUrl) {
                        productArr.push({
                            "name": orderItemDetailsList[a].name,
                            "sku": productDetails.sku,
                            "price": orderItemDetailsList[a].price,
                            "image_url": productDetails.upImageUrl
                        });
                    } else {
                        productArr.push({
                            "name": orderItemDetailsList[a].name,
                            "sku": orderItemDetailsList[a].name,
                            "price": orderItemDetailsList[a].price,
                        });
                    }


                    if (orderItemDetailsList[a].orderAdons.length > 0) {
                        for (var b = 0; b < orderItemDetailsList[a].orderAdons.length; b++) {
                            productArr.push({
                                "name": orderItemDetailsList[a].orderAdons.title,
                                "sku": orderItemDetailsList[a].orderAdons.title,
                                "price": orderItemDetailsList[a].orderAdons.price
                            });
                        }
                    }
                }
            }
            let storeDetails = await models.stores.findOne({
                where: { id: orderDetails.storeId },
                include: [
                    {
                        model: models.client,
                        attributes: [
                            "id",
                            "name"
                        ],
                    },
                ]
            });
            let currentDate = moment(Date.now()).format('YYYY-MM-DD')

            const scheduleFromTime = await getTime(25);
            const scheduleToTime = await getTime(45);
            let data1 = {
                "channel": "WowMomo Mobile App",
                "sender_detail": {
                    "address": {
                        "address_line_1": `${storeDetails.client.name}, ${storeDetails.address}`,
                        "city": storeDetails.city,
                        "state": storeDetails.state,
                        "country": storeDetails.country,
                        "pincode": storeDetails.pincode,
                        "latitude": Number(storeDetails.latitude),
                        "longitude": Number(storeDetails.longitude)
                    },
                    "name": storeDetails.storeName,
                    "mobile": storeDetails.mobile
                },
                "poc_detail": {
                    "name": storeDetails.storeName,
                    "mobile": storeDetails.mobile
                },
                "trips": [
                    {
                        "receiver_detail": {
                            "address": {
                                "address_line_1": orderDetails.shippingAddress,
                                "city": orderDetails.shippingCity,
                                "state": orderDetails.shippingState != '' && orderDetails.shippingState != null ? orderDetails.shippingState : 'West Bengal',
                                "country": orderDetails.shippingCountry,
                                "pincode": orderDetails.shippingPin,
                                "latitude": Number(orderDetails.shippingLat),
                                "longitude": Number(orderDetails.shippingLng)
                            },
                            "name": orderDetails.customerName,
                            "mobile": orderDetails.customerMobile
                        },
                        "source_order_id": orderDetails.orderNo,
                        "reference_id": orderDetails.orderNo,
                        "cod_amount": 0,
                        "bill_amount": orderDetails.amountPaid,
                        "products": productArr,
                        "delivery_date": currentDate,
                        "delivery_slot": `${scheduleFromTime}-${scheduleToTime}`
                    }
                ]
            }
            console.log(`Process for order no ${orderDetails.orderNo}`);
            var config = {
                method: 'post',
                maxBodyLength: Infinity,
                url: 'https://api.pidge.in/v1.0/store/channel/vendor/order',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': await generatePidgeJWTKey()
                },
                data: data1
            };

            logger.Logger.pidgeDeliveryPartnerAssign(`Looking for delivery partner: ${orderDetails.orderNo}-------` + JSON.stringify(config));

            await axios(config).then(async function (response, error) {
                if (response && response.data && response.data.data) {
                    logger.Logger.logcreate(`Order Id: ${orderDetails.id} Response Data: Success`, "deliveryPartnerSuccess");
                    await models.deliveryHistory.create({
                        orderId: orderDetails.id,
                        orderNo: orderDetails.orderNo,
                        taskId: response.data.data[orderDetails.orderNo],
                        deliveryStatus: JSON.stringify(response.data.data)
                    }).then(async function (value) {
                        await models.orders.update({ assignedDeliveryPartner: 'Yes' }, { where: { id: orderDetails.id, orderNo: orderDetails.orderNo } });
                        await models.deliveryStatusHistory.create({
                            taskId: value.taskId,
                            currentStatus: 'Pending',
                            createdAt: Date.now()
                        })
                    });
                    return;
                } else {
                    return;
                }
            }).catch(function (error) {
                if (error.response) {
                    // Server responded with a status outside of the 2xx range
                    console.log("Error Response Data:", JSON.stringify(error.response.data));
                    console.log("Error Status Code:", error.response.status);
                    console.log("Error Headers:", JSON.stringify(error.response.headers));
                    logger.Logger.logcreate(`Error Response: Order Id: ${orderDetails.id} Response Data: ${JSON.stringify(error.response.data)}`, "deliveryPartnerError");
                }
            });
        } catch (error) {
            logger.Logger.logcreate(`Error: Order Id: ${orderDetails.id} Response Data: ${JSON.stringify(error)}`, "deliveryPartnerError");
            await log.errorInformationLog(error, 'deliveryPartner/checkAvailablePartner');
        }
    } else {
        return;
    }
}

async function cancelDeliveryPartner(taskId) {
    if (taskId && taskId != "") {
        try {
            config = {
                method: 'POST',
                url: `https://api.pidge.in/v1.0/store/channel/vendor/${taskId}/cancel`,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': await generatePidgeJWTKey(),
                }
            }
            let response = await axios(config);
            if (response && response.data && response.data.data) {
                return response.data.data.status;
            }
        } catch (error) {
            await log.errorInformationLog(error, 'deliveryPartner/cancelDeliveryPartner');
            console.log(`Error: ${JSON.stringify(error.response.data)}`);
            logger.Logger.logcreate(`Error: Order Id: Response Data: ${JSON.stringify(error.response.data)}`, "deliveryPartnerCancelError");
        }
    }
}

async function getQuote(storId, deliveryLat, deliveryLng, deliveryPin) {
    try {
        const randomNumber = generateRandom6DigitNumber();

        var storeDetails = await models.stores.findOne({ attributes: ['id', 'latitude', 'longitude', 'pincode'], where: { id: storId } });
        var data = JSON.stringify({
            "pickup": {
                "coordinates": {
                    "latitude": Number(storeDetails.latitude),
                    "longitude": Number(storeDetails.longitude)
                },
                "pincode": storeDetails.pincode
            },
            "drop": [
                {
                    "ref": `ref_${randomNumber}`,
                    "location": {
                        "coordinates": {
                            "latitude": Number(deliveryLat),
                            "longitude": Number(deliveryLng)
                        },
                        "pincode": deliveryPin
                    },
                    "attributes": {
                        "cod_amount": 0,
                        "weight": 500,
                        "volumetric_weight": 225
                    }
                }
            ]
        });
        var config = {
            method: 'post',
            maxBodyLength: Infinity,
            url: `https://api.pidge.in/v1.0/store/channel/vendor/quote`,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': await generatePidgeJWTKey()
            },
            data: data,
        };
        let responseData = await axios(config).then(async function (response) {
            if (response && response.data && response.data.data && response.data.data.items.length > 0) {
                const maxPrice = response.data.data.items
                    .filter(quote => quote.pickup_now && quote.network_name !== "porter")
                    .reduce((max, quote) => (quote.quote.price > max ? quote.quote.price : max), -Infinity);
                return maxPrice;

            } else {
                return 0;
            }
        });
        return responseData;
    } catch (error) {
        await log.errorInformationLog(error, 'deliveryPartner/unallocateRider');
        console.log(`Error: ${JSON.stringify(error.response.data)}`);
        logger.Logger.logcreate(`Error: Order Id: Response Data: ${JSON.stringify(error.response.data)}`, "deliveryPartnerCancelError");
    }
};

async function pidgeServiceAvailabilityCheck(storeId, destinationsLat, destinationsLng, pin) {
    try {
        const cacheKey = `pidgeServiceAvailabilityCheck_${storeId}_${destinationsLat}_${destinationsLng}_${pin}`;
        const cachedData = cache.get(cacheKey);
        if (cachedData) {
            console.log("Serving from cache");
            return cachedData;
        }
        const randomNumber = generateRandom6DigitNumber();

        let storeDetails = await models.stores.findOne({
            attributes: ['id', 'latitude', 'longitude', 'pincode'],
            where: { id: storeId }
        });
        if (!storeDetails) {
            console.log(`No store found with ID ${storeId}.`);
            return;
        }
        var data = JSON.stringify({
            "pickup": {
                "coordinates": {
                    "latitude": Number(storeDetails.latitude),
                    "longitude": Number(storeDetails.longitude)
                },
                "pincode": storeDetails.pincode
            },
            "drop": [
                {
                    "ref": `ref_${randomNumber}`,
                    "location": {
                        "coordinates": {
                            "latitude": Number(destinationsLat),
                            "longitude": Number(destinationsLng)
                        },
                        "pincode": pin
                    },
                    "attributes": {
                        "cod_amount": 0,
                        "weight": 500,
                        "volumetric_weight": 225
                    }
                }
            ]
        });
        var config = {
            method: 'post',
            maxBodyLength: Infinity,
            url: `https://api.pidge.in/v1.0/store/channel/vendor/quote`,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': await generatePidgeJWTKey()
            },
            data: data,
        };
        let responseData = await axios(config).then(async function (response) {
            if (response && response.data && response.data.data && response.data.data.items.length > 0) {
                const hasPickupNow = response.data.data.items.some(item => item.pickup_now === true);
                if (hasPickupNow) {
                    logger.Logger.logcreate(`Store Id: ${storeId} Response Data: ${JSON.stringify(response.data)}`, "PidgeServiceResponce");
                    return true;
                } else {
                    return false;
                }
            } else {
                return false;
            }
        });
        cache.set(cacheKey, responseData);
        return responseData;
    } catch (error) {
        await log.errorInformationLog(error, 'deliveryPartner/unallocateRider');
        console.log(`Error: ${JSON.stringify(error.response)}`);
        logger.Logger.logcreate(`Error: Order Id: Response Data: ${JSON.stringify(error.response)}`, "deliveryPartnerCancelError");
    }
};

async function unallocateRider(taskId) {
    if (taskId && taskId != "") {
        try {
            var config = {
                method: 'put',
                maxBodyLength: Infinity,
                url: `https://api.pidge.in/v1.0/store/channel/vendor/${taskId}/fulfillment/cancel`,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': await generatePidgeJWTKey()
                },
            };
            let response = await axios(config);
            if (response) {
                return true;
            } else {
                return false;
            }
        } catch (error) {
            await log.errorInformationLog(error, 'deliveryPartner/unallocateRider');
            console.log(`Error: ${JSON.stringify(error.response.data)}`);
            logger.Logger.logcreate(`Error: Order Id: Response Data: ${JSON.stringify(error.response.data)}`, "deliveryPartnerCancelError");
        }
    }
}

async function getOrderStatus(taskId) {
    if (taskId && taskId != "") {
        try {
            var config = {
                method: 'get',
                url: `https://api.pidge.in/v1.0/store/channel/vendor/order/${taskId}`,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': await generatePidgeJWTKey()
                },
            };
            let data1 = {};
            let response = await axios(config);
            if (response.data && response.data.data) {
                data1 = response.data.data
            }
            return data1;
        } catch (error) {
            await log.errorInformationLog(error, 'deliveryPartner/getOrderStatus');
            logger.Logger.logcreate(`Error: Order Id: Response Data: ${JSON.stringify(error.response.data)}`, "deliveryPartnerCancelError");
        }
    }
}

async function getTime(intervalTime) {
    var currentTime = new Date();
    currentTime.setMinutes(currentTime.getMinutes() + intervalTime);
    var hours = ('0' + currentTime.getHours()).slice(-2);
    var minutes = ('0' + currentTime.getMinutes()).slice(-2);
    var formattedTime = `${hours}:${minutes}`;
    return formattedTime;
}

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
    console.log("config-----" + JSON.stringify(config));
    let token = ""
    await axios(config).then(async function (response) {
        if (response.data) {
            token = response.data.data.token
        }
    });
    return token;
}

function generateRandom6DigitNumber() {
    return Math.floor(100000 + Math.random() * 900000);
}

async function checkAdloggsDeliveryPartner(orderId) {
    const currentDate = moment();
    const fromDateTime = currentDate.clone().startOf('day').format('YYYY-MM-DD HH:mm:ss');
    const toDateTime = currentDate.endOf('day').format('YYYY-MM-DD HH:mm:ss');
    let currentTime = moment();


    let orderDetails = await models.orders.findOne({ where: { id: orderId, assignedDeliveryPartner: 'No', ordertype: 'Delivery' } });

    if (!orderDetails) return;

    try {
        console.log(`Task process for orderNo ${orderDetails.orderNo}`);

        let orderItemDetailsList = await models.orderItems.findAll({
            where: { orderId: orderDetails.id },
            include: [
                {
                    model: models.orderAddons,
                    attributes: ["id", "addonsId", "price", "title", "vegOnly", "orderItemId", "rootProductId"]
                },
            ]
        });

        let productArr = [];
        for (let item of orderItemDetailsList) {
            var productDetails = await models.products.findOne({ attributes: ['sku', 'upImageUrl'], where: { storeId: item.storeId, title: item.name } });
            let product = {
                "name": item.name,
                "sku": productDetails ? productDetails.sku : item.name,
                "price": item.price,
                "image_url": (productDetails && productDetails.upImageUrl) ? productDetails.upImageUrl : undefined
            };
            productArr.push(product);

            if (item.orderAdons.length > 0) {
                for (let addon of item.orderAdons) {
                    productArr.push({
                        "name": addon.title,
                        "sku": addon.title,
                        "price": addon.price
                    });
                }
            }
        }

        let storeDetails = await models.stores.findOne({
            where: { id: orderDetails.storeId },
            include: [
                {
                    model: models.client,
                    attributes: [
                        "id",
                        "name"
                    ],
                },
            ]
        });
        let currentDate = moment(Date.now()).format('YYYY-MM-DD');
        let adjustedTime = currentTime.add(10, 'minutes').format('HH:mm');
        console.log(currentDate + ' ' + adjustedTime);
        let data1 = {
            "partner_order_id": orderDetails.orderNo,
            "pickup_contact_name": storeDetails.storeName,
            "pickup_contact_no": storeDetails.mobile,
            "pickup_address": `${storeDetails.client.name}, ${storeDetails.address}`,
            "pickup_address_details": {
                "city_name": storeDetails.city,
                "state_name": storeDetails.state,
                "country_name": storeDetails.country
            },
            "pickup_date_time": currentDate + ' ' + adjustedTime,
            "pickup_lat": Number(storeDetails.latitude),
            "pickup_long": Number(storeDetails.longitude),
            "delivery_contact_name": orderDetails.customerName,
            "delivery_contact_no": orderDetails.customerMobile,
            "delivery_address": orderDetails.shippingAddress,
            "delivery_address_details": {
                "city_name": orderDetails.shippingCity,
                "state_name": orderDetails.shippingState || 'West Bengal',
                "country_name": orderDetails.shippingCountry
            },
            "delivery_lat": Number(orderDetails.shippingLat),
            "delivery_long": Number(orderDetails.shippingLng),
            "utc_offset": orderDetails.amountPaid,
        };

        console.log(`Process for order no ${orderDetails.orderNo}`);
        console.log(JSON.stringify(data1));

        let config = {
            method: 'POST',
            maxBodyLength: Infinity,
            url: `https://${adloggsUrl}/aa/oporder/v1.2/create`,
            headers: {
                'apikey': adloggsApiKey,
                'Content-Type': 'application/json'
            },
            data: data1
        };

        console.log(JSON.stringify(config));
        logger.Logger.logcreate(`Looking for delivery partner: ${orderDetails.orderNo}-------` + JSON.stringify(config), "AdloggsDeliveryPartnerAssign");

        await axios(config).then(async function (response) {
            logger.Logger.logcreate(`Order Id: ${orderDetails.id} Response Data: ${JSON.stringify(response.data)}`, "AdloggsApiResponce");

            if (response && response.data && response.data.data.order_uuid) {
                logger.Logger.logcreate(`Order Id: ${orderDetails.id} Response Data: Success`, "AdloggsDeliveryPartnerSuccess");
                let deliveryHistory = await models.deliveryHistory.create({
                    orderId: orderDetails.id,
                    orderNo: orderDetails.orderNo,
                    taskId: response.data.data.order_uuid,
                    deliveryStatus: JSON.stringify(response.data)
                });
                console.log(JSON.stringify(deliveryHistory));
                await models.orders.update({ assignedDeliveryPartner: 'Yes' }, { where: { id: orderDetails.id, orderNo: orderDetails.orderNo } });
                await models.deliveryStatusHistory.create({
                    taskId: deliveryHistory.taskId,
                    currentStatus: 'Pending',
                    createdAt: Date.now()
                });
            } else {
                console.log('Unexpected response structure', response.data);
            }
        }).catch(function (error) {
            console.error('Error occurred during API call', error);
            logger.Logger.logcreate(`Error: Order Id: ${orderDetails.id} Response Data: ${JSON.stringify(error)}`, "adloggsDeliveryPartnerError");
        });

    } catch (error) {
        console.error('Error occurred in processing order', error);
        logger.Logger.logcreate(`Error: Order Id: ${orderDetails.id} Response Data: ${JSON.stringify(error)}`, "adloggsDeliveryPartnerError");
        await log.errorInformationLog(error, 'deliveryPartner/checkAvailablePartner');
    }
}


async function cancelAdloggsDeliveryPartner(taskId) {
    if (taskId && taskId != "") {
        try {
            let cancleData = {
                "order_uuid": taskId,
                "order_cancel_description": "Changed my mind"
            }
            config = {
                method: 'POST',
                url: `https://${adloggsUrl}/aa/oporder/v1.2/cancel`,
                headers: {
                    'apikey': adloggsApiKey,
                    'Content-Type': 'application/json'
                },
                data: cancleData
            }
            let response = await axios(config);
            if (response && response.data && response.data.data) {
                console.log(`Response: ${JSON.stringify(response.data)}`);
                return response.data.status;
            }
        } catch (error) {
            await log.errorInformationLog(error, 'deliveryPartner/cancelAdloggsDeliveryPartner');
            console.log(`Error: ${JSON.stringify(error.response.data)}`);
            logger.Logger.logcreate(`Error: Order Id: Response Data: ${JSON.stringify(error.response.data)}`, "deliveryPartnerCancelError");
        }
    }
}

async function adloggsShippingPriceCheck(id, type) {
    try {
        if (type == "order") {

            let orderDetails = await models.orders.findOne({
                where: { id: id, assignedDeliveryPartner: 'No', ordertype: 'Delivery' }
            });
            let storeDetails = await models.stores.findOne({
                where: { id: orderDetails.storeId }
            });

            if (!storeDetails) {
                console.log(`No store found with ID ${orderDetails.storeId}.`);
                return;
            }

            // Prepare data for the request
            const data2 = {
                "partner_order_id": orderDetails.orderNo,
                "pickup_lat": Number(storeDetails.latitude),
                "pickup_long": Number(storeDetails.longitude),
                "delivery_lat": Number(orderDetails.shippingLat),
                "delivery_long": Number(orderDetails.shippingLng),
                "utc_offset": orderDetails.amountPaid, // 330 for India
            };

            // Config for axios request
            const config = {
                method: 'POST',
                maxBodyLength: Infinity,
                url: `https://${adloggsUrl}/aa/oporder/v1.2/service/availability`,
                headers: {
                    'apikey': adloggsApiKey,
                    'Content-Type': 'application/json'
                },
                data: data2,
            };

            // Send the request and handle response
            let response = await axios(config);
            if (response && response.data && response.data.data) {
                logger.Logger.logcreate(`Order Id: ${orderDetails.id} Response Data: ${JSON.stringify(response.data)}`, "AdloggsServiceResponce");

                console.log(`Response: ${JSON.stringify(response.data.data.estimated_price)}`);
                return response.data.data.estimated_price;
            }
        } else if (type == "cart") {
            console.log("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx");

            let cartDetails = await models.carts.findOne({
                where: { id: id }
            });
            // console.log(cartDetails);

            let storeDetails = await models.stores.findOne({
                where: { id: cartDetails.storeId }
            });
            let customerDetails = await models.manageAddresses.findOne({
                where: { customerId: cartDetails.customerId, isPrimary: 'Yes' }
            })

            if (!storeDetails) {
                console.log(`No store found with ID ${cartDetails.storeId}.`);
                return;
            }

            // Prepare data for the request
            const data2 = {
                "partner_order_id": cartDetails.id,
                "pickup_lat": Number(storeDetails.latitude),
                "pickup_long": Number(storeDetails.longitude),
                "delivery_lat": Number(customerDetails.latitude),
                "delivery_long": Number(customerDetails.longitude),
            };



            const config = {
                method: 'POST',
                maxBodyLength: Infinity,
                url: `https://${adloggsUrl}/aa/oporder/v1.2/service/availability`,
                headers: {
                    'apikey': adloggsApiKey,
                    'Content-Type': 'application/json'
                },
                data: data2,
            };
            let response = await axios(config);
            if (response && response.data && response.data.data && response.data.data.service_available == true) {
                logger.Logger.logcreate(`Order Id: ${cartDetails.id} Response Data: ${JSON.stringify(response.data)}`, "AdloggsServiceResponce");

                console.log(`Response: ${JSON.stringify(response.data.data.estimated_price)}`);
                return response.data.data.estimated_price;
            } else {
                return 0;
            }

        }
    } catch (error) {
        await log.errorInformationLog(error, 'deliveryPartner/unallocateRider');

    }
}

async function adloggsServiceAvailabilityCheck(id, type) {
    try {
        if (type == "order") {

            let orderDetails = await models.orders.findOne({
                where: { id: id, assignedDeliveryPartner: 'No', ordertype: 'Delivery' }
            });
            let storeDetails = await models.stores.findOne({
                where: { id: orderDetails.storeId }
            });

            if (!storeDetails) {
                console.log(`No store found with ID ${orderDetails.storeId}.`);
                return;
            }

            // Prepare data for the request
            const data2 = {
                "partner_order_id": orderDetails.orderNo,
                "pickup_lat": Number(storeDetails.latitude),
                "pickup_long": Number(storeDetails.longitude),
                "delivery_lat": Number(orderDetails.shippingLat),
                "delivery_long": Number(orderDetails.shippingLng),
                "utc_offset": orderDetails.amountPaid, // 330 for India
            };

            // Config for axios request
            const config = {
                method: 'POST',
                maxBodyLength: Infinity,
                url: `https://${adloggsUrl}/aa/oporder/v1.2/service/availability`,
                headers: {
                    'apikey': adloggsApiKey,
                    'Content-Type': 'application/json'
                },
                data: data2,
            };

            // Send the request and handle response
            let response = await axios(config);
            if (response && response.data && response.data.data && response.data.data.service_available == true) {
                logger.Logger.logcreate(`Order Id: ${orderDetails.id} Response Data: ${JSON.stringify(response.data)}`, "AdloggsServiceResponce");

                console.log(`Response: ${JSON.stringify(response.data.data.estimated_price)}`);
                return true;
            } else {
                return false;
            }
        } else if (type == "cart") {
            console.log("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx");

            let cartDetails = await models.carts.findOne({
                where: { id: id }
            });
            // console.log(cartDetails);

            let storeDetails = await models.stores.findOne({
                where: { id: cartDetails.storeId }
            });
            let customerDetails = await models.manageAddresses.findOne({
                where: { customerId: cartDetails.customerId, isPrimary: 'Yes' }
            })

            if (!storeDetails) {
                console.log(`No store found with ID ${cartDetails.storeId}.`);
                return;
            }

            // Prepare data for the request
            const data2 = {
                "partner_order_id": cartDetails.id,
                "pickup_lat": Number(storeDetails.latitude),
                "pickup_long": Number(storeDetails.longitude),
                "delivery_lat": Number(customerDetails.latitude),
                "delivery_long": Number(customerDetails.longitude),
            };



            const config = {
                method: 'POST',
                maxBodyLength: Infinity,
                url: `https://${adloggsUrl}/aa/oporder/v1.2/service/availability`,
                headers: {
                    'apikey': adloggsApiKey,
                    'Content-Type': 'application/json'
                },
                data: data2,
            };
            let response = await axios(config);
            if (response && response.data && response.data.data && response.data.data.service_available == true) {
                logger.Logger.logcreate(`Order Id: ${cartDetails.id} Response Data: ${JSON.stringify(response.data)}`, "AdloggsServiceResponce");
                return true;
            } else {
                return false;
            }

        }
    } catch (error) {
        await log.errorInformationLog(error, 'deliveryPartner/unallocateRider');

    }
}

async function getAdloggsOrderStatus(taskId) {
    if (taskId && taskId != "") {
        try {
            let statusData = {
                "order_uuid": taskId
            }
            var config = {
                method: 'POST',
                url: `https://${adloggsUrl}/aa/oporder/getcurrentstatus`,
                headers: {
                    'apikey': adloggsApiKey,
                    'Content-Type': 'application/json'
                },
                data: statusData
            };
            let response = await axios(config);
            if (response && response.data && response.data.data) {
                console.log(`Response: ${JSON.stringify(response.data.data)}`);
                return response.data;
            }
        } catch (error) {
            await log.errorInformationLog(error, 'deliveryPartner/currentStatusAdloggsDeliveryPartner');
            console.log(`Error: ${JSON.stringify(error.response.data)}`);
            logger.Logger.logcreate(`Error: Order Id: Response Data: ${JSON.stringify(error.response.data)}`, "deliveryPartnerCurrentStatusError");
        }
    }
}

module.exports = {
    checkAvailablePartner: checkAvailablePartner,
    cancelDeliveryPartner: cancelDeliveryPartner,
    unallocateRider: unallocateRider,
    getOrderStatus: getOrderStatus,
    getQuote: getQuote,
    pidgeServiceAvailabilityCheck: pidgeServiceAvailabilityCheck,
    checkAdloggsDeliveryPartner: checkAdloggsDeliveryPartner,
    cancelAdloggsDeliveryPartner: cancelAdloggsDeliveryPartner,
    adloggsShippingPriceCheck: adloggsShippingPriceCheck,
    adloggsServiceAvailabilityCheck: adloggsServiceAvailabilityCheck,
    getAdloggsOrderStatus: getAdloggsOrderStatus
};