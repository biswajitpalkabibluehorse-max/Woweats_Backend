var models = require('../../models');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const axios = require('axios');
const moment = require('moment');
const logger = require("../../helpers/logEvents");
const { log } = require('winston');

const storeserviceability = async (req, res, next) => {
    var isCheckStoreserviceabilityCount = await checkStoreserviceability();
    if (isCheckStoreserviceabilityCount == 0) {
        await storesOrders();
    }
};

const shadowfaxCancel = async (req, res, next) => {
    var sfxOrderId = req.body.sfx_order_id;
    let data1 = {
        "reason": "Seller missing items",
        "user": "Rider"
    }
    config = {
        method: 'PUT',
        url: 'https://hlbackend.staging.shadowfax.in/api/v2/orders/' + sfxOrderId + '/cancel/',
        headers: {
            'Authorization': 'Token 9a7b6def1292ca177f708922fe5d8e8db627d19e',
            'Accept-Language': 'en_US',
            'Content-Type': 'application/json'
        }
    }

    let response = await axios(config);

    return res.status(200).send({ success: true, response: JSON.stringify(response.data), message: "Update Successfully", errorNode: { errorCode: 0, errorMsg: "Update Successfully" } });



};

const checkAvailablePartner = async (req, res, next) => {
    // Get the current date and time
    const currentDate = moment();

    // Set the start and end of the current date
    const startOfDay = currentDate.clone().startOf('day'); // 00:00:00
    const endOfDay = currentDate.endOf('day');     // 23:59:59

    // Format the moments to match the database format
    const fromDateTime = startOfDay.format('YYYY-MM-DD HH:mm:ss');
    const toDateTime = endOfDay.format('YYYY-MM-DD HH:mm:ss');

    let orderDetails = await models.orders.findAll({ where: { assignedDeliveryPartner: 'No', paymentStatus: 'Done', ordertype: 'Delivery', createdAt: { [Op.between]: [fromDateTime, toDateTime] } }, order: [['id', 'DESC']] });
    if (orderDetails.length > 0) {
        for (var i = 0; i < orderDetails.length; i++) {
            try {

                console.log(`Task process for orderNo ${orderDetails[i].orderNo}`);
                let storeDetails = await models.stores.findOne({ where: { id: orderDetails[i].storeId } });
                const uniqueNo = Math.floor(100000 + Math.random() * 900000);
                const scheduleTime = (Math.floor(new Date().getTime() / 1000)) + 2500;
                let data1 = {
                    "request_id": `b115d54b-c044-4387-a629-${orderDetails[i].orderNo}${uniqueNo}`,
                    "reference_id": `9357d296-c366-4409-872d-${orderDetails[i].orderNo}${uniqueNo}`,
                    "pickup_details": [
                        {
                            "reference_id": `pick_ref_${uniqueNo}`,
                            "special_instructions": "fragile items, handle with great care",
                            "address": {
                                "apartment_address": "004",
                                "street_address_1": storeDetails.address,
                                "street_address_2": storeDetails.address,
                                "landmark": storeDetails.landmark,
                                "city": storeDetails.city,
                                "state": storeDetails.state,
                                "pincode": storeDetails.pincode,
                                "country": storeDetails.country,
                                "lng": Number(storeDetails.longitude),
                                "lat": Number(storeDetails.latitude),
                                "contact_details": {
                                    "name": storeDetails.storeName,
                                    "phone_number": storeDetails.mobile
                                }
                            },
                            "otp_required": true
                        }
                    ],
                    "optimised_route": true,
                    "drop_details": [
                        {
                            "reference_id": `drop_ref_${uniqueNo}`,
                            "special_instructions": orderDetails[i].instructions == null ? '' : orderDetails[i].instructions,
                            "address": {
                                "apartment_address": "204 Block 4",
                                "street_address_1": orderDetails[i].shippingAddress,
                                "street_address_2": orderDetails[i].billingAddress,
                                "landmark": orderDetails[i].shippingLandmark,
                                "city": orderDetails[i].shippingCity,
                                "state": orderDetails[i].shippingState,
                                "pincode": orderDetails[i].shippingPin,
                                "country": orderDetails[i].shippingCountry,
                                "lat": Number(orderDetails[i].shippingLat),
                                "lng": Number(orderDetails[i].shippingLng),
                                "contact_details": {
                                    "name": orderDetails[i].customerName,
                                    "phone_number": orderDetails[i].customerMobile
                                }
                            },
                            "otp_required": true
                        }
                    ],
                    "payment_method": "DUNZO_CREDIT",
                    "delivery_type": "SCHEDULED",
                    "schedule_time": Number(scheduleTime)
                }
                config = {
                    method: 'POST',
                    url: 'https://api.dunzo.in/api/v2/tasks',
                    data: data1,
                    headers: {
                        'client-id': '807703a8-3c2a-41e9-8bb5-4dd97714cceb',
                        'Authorization': await generateJWTKey(),
                        'Accept-Language': 'en_US',
                        'Content-Type': 'application/json'
                    }
                }
                let response = await axios(config);
                if (response.data.task_id) {
                    logger.Logger.logcreate(`Order Id: ${orderDetails[i].id} Response Data: Success`, "deliveryPartnerSuccess");
                    await models.deliveryHistory.create({
                        orderId: orderDetails[i].id,
                        orderNo: orderDetails[i].orderNo,
                        taskId: response.data.task_id,
                        deliveryStatus: JSON.stringify(response.data)
                    }).then(async function (value) {
                        await models.orders.update({ assignedDeliveryPartner: 'Yes', deliveryPartnerName: 'Dunzo' }, { where: { id: orderDetails[i].id, orderNo: orderDetails[i].orderNo } });
                        if (response.data.state == 'created') {
                            let status = 'Acknowledged';
                            await models.deliveryStatusHistory.create({
                                taskId: value.taskId,
                                currentStatus: status,
                                createdAt: Date.now()
                            })
                        }
                    });
                } else {
                }
            } catch (error) {
                console.log(`Error: ${JSON.stringify(error.response.data)}`);
                logger.Logger.logcreate(`Error: Order Id: ${orderDetails[i].id} Response Data: ${JSON.stringify(error.response.data)}`, "deliveryPartnerError");
            }
        }
    }
};

async function checkStoreserviceability() {
    try {
        var data = {
            "store_code": "wowmomo_001",
            "COID": "order_2345",
            "paid": "false",
            "stage_of_check": "pre_order",
            "drop_latitude": 12.9379319,
            "drop_longitude": 77.6244159,
            "order_value": 250
        }

        config = {
            method: 'PUT',
            url: ' https://hlbackend.staging.shadowfax.in/api/v2/store_serviceability/',
            data: data,
            headers: { 'Authorization': 'Token 9a7b6def1292ca177f708922fe5d8e8db627d19e' }
        }

        let response = await axios(config);
        return response.data.available_rider_count;


    } catch (error) {
        return 0;
    }

};

async function storesOrders() {

    // Get the current date and time
    const currentDate = moment();

    // Set the start and end of the current date
    const startOfDay = currentDate.clone().startOf('day'); // 00:00:00
    const endOfDay = currentDate.endOf('day');     // 23:59:59

    // Format the moments to match the database format
    const fromDateTime = startOfDay.format('YYYY-MM-DD HH:mm:ss');
    const toDateTime = endOfDay.format('YYYY-MM-DD HH:mm:ss');

    let orderDetails = await models.orders.findAll({ where: { assignedDeliveryPartner: 'No', paymentStatus: 'Done', ordertype: 'Delivery', createdAt: { [Op.between]: [fromDateTime, toDateTime] } }, order: [['id', 'DESC']] });

    if (orderDetails.length > 0) {
        for (var i = 0; i < orderDetails.length; i++) {
            try {
                const pickupOtp = generateRandom4DigitNumber();
                const returnOtp = generateRandom4DigitNumber();
                const deliveryOtp = generateRandom4DigitNumber();
                models.orders.update({
                    pickup_otp: pickupOtp,
                    return_otp: returnOtp,
                    delivery_otp: deliveryOtp
                }, { where: { id: orderDetails[i].id } });


                let storeDetails = await models.stores.findOne({ where: { id: orderDetails[i].storeId } });
                let orderItemsDetails = await models.orderItems.findAll({ where: { orderId: orderDetails[i].id } });
                var itemDataArr = [];

                for (var j = 0; j < orderItemsDetails.length; j++) {
                    productData = {
                        "id": orderItemsDetails[j].productId,
                        "weight": 0.5,
                        "quantity": orderItemsDetails[j].qty,
                        "name": orderItemsDetails[j].name,
                        "price": orderItemsDetails[j].originalPrice
                    };

                    itemDataArr.push(productData);
                }

                orderData = {
                    "pickup_contact_number": storeDetails.mobile,
                    "store_code": "wowmomo_001",
                    "order_details": {
                        "scheduled_time": orderDetails[i].createdAt,
                        "order_value": orderDetails[i].amountPaid,
                        "paid": false,
                        "client_order_id": orderDetails[i].orderNo,
                        "store_manager_number": storeDetails.mobile,
                        "delivery_geofence_radius": 500,
                        "delivery_instruction": {
                            "drop_instruction_text": "Don’t call me. Please come to the first floor and ring the  doorbell.",
                            "take_drop_off_picture": true,
                            "drop_off_picture_mandatory": true
                        }
                    },
                    "customer_details": {
                        "address_line_1": "106 charms solitaire, ahinsa khand-2",
                        "city": "Ghaziabad",
                        "contact_number": "9986321214",
                        "address_line_2": "Makanpur",
                        "name": "Aakriti ",
                        "latitude": 12.9379319,
                        "longitude": 77.6244159,
                    },
                    "misc": {
                        "type": "slotted",
                        "pickup_otp": pickupOtp,
                        "return_otp": returnOtp,
                        "delivery_otp": deliveryOtp,
                        "promised_delivery_time": orderDetails[i].createdAt,
                        "weight": 15
                    },
                    "product_details": itemDataArr
                };

                config = {
                    method: 'POST',
                    url: ' https://hlbackend.staging.shadowfax.in/api/v2/stores/orders/',
                    data: orderData,
                    headers: { 'Authorization': 'Token 9a7b6def1292ca177f708922fe5d8e8db627d19e' }
                }

                let response = await axios(config);
                if (response.data.message == "Success") {
                    await models.deliveryHistory.create({
                        orderId: orderDetails[i].id,
                        orderNo: orderDetails[i].orderNo,
                        taskId: response.data.data.sfx_order_id,
                        deliveryStatus: JSON.stringify(response.data)
                    }).then(async function (value) {
                        await models.orders.update({ assignedDeliveryPartner: 'Yes', deliveryPartnerName: 'ShadowFax' }, { where: { id: orderDetails[i].id, orderNo: orderDetails[i].orderNo } });
                        if (response.data.data.status == 'ACCEPTED') {
                            let status = 'Acknowledged';
                            await models.deliveryStatusHistory.create({
                                taskId: value.taskId,
                                currentStatus: status,
                                createdAt: Date.now()
                            })
                        }
                    });
                } else {

                }
            } catch (error) {
                console.log(`Error123: ${JSON.stringify(error)}`);
            }
        }
    }

};

function generateRandom4DigitNumber() {
    const min = 1000; // Minimum 4-digit number
    const max = 9999; // Maximum 4-digit number
    return Math.floor(Math.random() * (max - min + 1)) + min;
};

async function generateJWTKey() {
    const result = await axios.get("https://api.dunzo.in/api/v1/token",
        {
            headers: {
                'client-id': '807703a8-3c2a-41e9-8bb5-4dd97714cceb',
                'client-secret': '5c6726e6-4e26-11ee-8016-ba22b5eb1a2a',
                'Accept-Language': 'en_US',
                'Content-Type': 'application/json'
            }
        });
    var token = result.data.token;
    return token;
};

module.exports = {
    storeserviceability,
    shadowfaxCancel,
    checkAvailablePartner
};