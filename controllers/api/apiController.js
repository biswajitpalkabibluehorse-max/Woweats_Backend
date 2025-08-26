"using strict";
var models = require('../../models/index');
var jwt = require('jsonwebtoken');
var SECRET = process.env.SECRET;
var Sequelize = require("sequelize");
const sequelize = require("../../config/db.connection")
const moment = require('moment');
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });
const uploadImage = require("../../helpers/uploadImage");



const axios = require('axios');
const key = process.env.distanceApiKey;

const dealCodeMaster = require("../../helpers/dealCodeMaster");
const walletTransaction = require("../../helpers/walletTransaction");

const dashboard = async (req, res, next) => {
  var token = req.headers["token"];
  var storeId = req.headers.storeid;
  var today = js_yyyy_mm_dd_hh_mm_ss();
  try {
    sequelize
      .query(
        "SELECT COUNT(*) as totalData FROM `orders` WHERE `orders`.`storeId` = " + storeId + " and `orderStatus` !='Cancelled' AND `createdAt` >= '" +
        today +
        "' AND `createdAt` < ('" +
        today +
        "' + INTERVAL 1 DAY)",
        { type: Sequelize.QueryTypes.SELECT }
      ).then(function (order) {
        sequelize.query(
          "SELECT SUM(amountPaid) as todayTotalAmound FROM `orders` WHERE `orders`.`storeId` = " + storeId + " and  `orderStatus` !='Cancelled' AND `createdAt` >= '" +
          today +
          "' AND `createdAt` < ('" +
          today +
          "' + INTERVAL 1 DAY)",
          { type: Sequelize.QueryTypes.SELECT }
        ).then(function (todayTotalAmound) {
          sequelize.query(
            "SELECT SUM(amountPaid) as totalAmound FROM `orders` WHERE `orders`.`storeId` = " + storeId + " and  `orderStatus` !='Cancelled'",
            { type: Sequelize.QueryTypes.SELECT }
          ).then(function (totalAmound) {
            sequelize.query(
              "SELECT * FROM `orders` WHERE `orders`.`storeId` = " + storeId + " ORDER BY `orders`.`createdAt` DESC LIMIT 10",
              { type: Sequelize.QueryTypes.SELECT }
            ).then(function (newOrder) {
              sequelize.query(
                "SELECT COUNT(*) as numberOfProduct, name, price FROM orderItems WHERE `orderItems`.`storeId` = " + storeId + " LIMIT 10",
                { type: Sequelize.QueryTypes.SELECT }
              ).then(function (product) {
                res.status(200).send({
                  status: 200,
                  order: order,
                  todayTotalAmound: todayTotalAmound,
                  totalAmound: totalAmound,
                  newOrder: newOrder,
                  product: product,
                });
              });
            });
          });
        });
      });
  } catch (error) {
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const callbackRequest = async (req, res) => {
  const storeId = req.body.storeId;
  const id = req.body.id;
  const name = req.body.name;
  const phone = req.body.phone;
  const requestDate = req.body.requestDate;
  let token = req.headers["token"];

  jwt.verify(token, SECRET, async (err, decoded) => {
    if (err) {
      res.json("Invalid Token");
    } else {
      if (storeId && storeId != '' && storeId != null) {
        if (name && name != '' && name != null) {
          if (phone && phone != '' && phone != null) {
            if (!id) {
              await models.callbackRequest.create({
                storeId: storeId,
                name: name,
                phone: phone,
                requestDate: requestDate
              })
              return res.status(200).send({ data: { success: true, message: "Callback request successfully Created" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
            }
          } else {
            return res.status(200).send({ data: { success: false, message: "Phone is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
          }
        } else {
          return res.status(200).send({ data: { success: false, message: "Name is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
        }
      } else {
        return res.status(200).send({ data: { success: false, message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
      }
    }
  });
};

const placeSearch = async (req, res) => {
  const ch = req.body.ch || "";
  const sessionToken = req.body.sessionToken || "";
  const lat = req.body.lat || "";
  const lon = req.body.lon || "";
  console.log("wwwwwwwwwwooooooooppppppppppppppppp");

  if (ch && ch != "") {
    console.log("wwwwwwwwwwwwwwwwppppppppppppppppppppppppppp");

    console.log(`https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${ch}&location=${lat},${lon}&radius=500&language=en&components=country:in&key=${key}&sessionToken=${sessionToken}`);

    let response = await axios.get(`https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${ch}&location=${lat},${lon}&radius=500&language=en&components=country:in&key=${key}&sessionToken=${sessionToken}`);
    if (response.data != null) {
      return res.status(200).send({ success: true, details: response.data, errorNode: { errorCode: 0, errorMsg: "No Error" } });
    } else {
      res.status(400).send({ success: false, message: 'No data found', errorNode: { errorCode: 1, errorMsg: "No data found" } });
    }
  } else {
    res.status(400).send({ success: false, message: 'Ch is required', errorNode: { errorCode: 1, errorMsg: "Ch is required" } });
  }
};

const placeDetails = async (req, res) => {
  console.log("11111111111111111111111111111111111111");

  const placeId = req.body.placeId || "";
  const sessionToken = req.body.sessionToken || "";
  if (placeId && placeId != "") {
    let response = await axios.get(`https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${key}&sessionToken=${sessionToken}`);
    if (response.data != null) {
      if (response.data.result && response.data.result.geometry && response.data.result.geometry.location) {
        return res.status(200).send({ success: true, details: response.data.result.geometry.location, errorNode: { errorCode: 0, errorMsg: "No Error" } });
      } else {
        res.status(200).send({ success: false, message: 'No data found', errorNode: { errorCode: 1, errorMsg: "No data found" } });
      }
    } else {
      res.status(400).send({ success: false, message: 'No data found', errorNode: { errorCode: 1, errorMsg: "No data found" } });
    }
  } else {
    res.status(400).send({ success: false, message: 'placeId is required', errorNode: { errorCode: 1, errorMsg: "Ch is required" } });
  }
};

const latlongSearch = async (req, res) => {
  console.log("222222222222222222222222222222222222222");
  const fullAddress = req.body.fullAddress || "";
  const sessionToken = req.body.sessionToken || "";
  if (fullAddress && fullAddress != "") {
    let response = await axios.get(`https://maps.googleapis.com/maps/api/place/textsearch/json?query=+${fullAddress}+&key=${key}+&sessionToken=${sessionToken}`);
    if (response.data != null) {
      if (response.data.results != null && response.data.results != '' && response.data.results.length > 0) {
        return res.status(200).send({ success: true, details: response.data.results[0].geometry.location, errorNode: { errorCode: 0, errorMsg: "No Error" } });
      } else {
        res.status(400).send({ success: false, message: 'No data found', errorNode: { errorCode: 1, errorMsg: "No data found" } });
      }
    } else {
      res.status(400).send({ success: false, message: 'No data found', errorNode: { errorCode: 1, errorMsg: "No data found" } });
    }
  } else {
    res.status(400).send({ success: false, message: 'Full Address is required', errorNode: { errorCode: 1, errorMsg: "Full Address is required" } });
  }
};

const currentAddress = async (req, res) => {
  const lat = req.body.lat || "";
  const lon = req.body.lon || "";

  if (lat && lat != "" && lon && lon != "") {
    const cacheKey = `currentAddress_${lat}_${lon}`;
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      console.log("Serving from cache");
      return res.status(200).send(cachedData);
    }
    let response = await axios.get(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lon}&key=${key}`);
    if (response.data != null) {
      const response = {
        success: true,
        details: JSON.parse(JSON.stringify(response.data.results)),
        errorNode: {
          errorCode: 0,
          errorMsg: "No Error"
        }
      }
      cache.set(cacheKey, response);
      return res.status(200).send(response);
    } else {
      res.status(400).send({ success: false, message: 'No data found', errorNode: { errorCode: 1, errorMsg: "No data found" } });
    }
  } else {
    res.status(400).send({ success: false, message: 'Latitude and Longitude is required', errorNode: { errorCode: 1, errorMsg: "Ch is required" } });
  }
};

const testApi = async (req, res) => {
  const merchant_param1 = req.body.merchant_param1 || "";
  const storeId = req.body.storeId || "";
  if (response != null) {
    return res.status(200).send({ success: true, details: response, errorNode: { errorCode: 0, errorMsg: "No Error" } });
  } else {
    res.status(400).send({ success: false, message: 'No data found', errorNode: { errorCode: 1, errorMsg: "No data found" } });
  }
};

const test = async (req, res) => {
  // const reqs = req.body.reqs;
  // const ress = req.body.ress;
  // const platform = req.body.platform;
  // if (platform.toLowerCase() == 'android') {
  //   ccWorkingKey = ccAndroidWorkingKey
  // } else if (platform.toLowerCase() == 'ios') {
  //   ccWorkingKey = ccIosWorkingKey
  // }
  // ccavReqponse = ccavutil.decrypt(reqs, ccWorkingKey);
  // ccavResponse = ccavutil.decrypt(ress, ccWorkingKey);
  // return res.status(200).send({ success: true, req: JSON.stringify(ccavReqponse), response: JSON.stringify(ccavResponse), errorNode: { errorCode: 0, errorMsg: "No Error" } });

  const customerId = 1;
  const transactionType = 'debt';
  const transactionAmount = 30;
  const orderId = null;
  const transactionId = "123qwe";
  const reason = 'abc xyz';
  const points = 50;
  // var response = await walletTransaction.walletTransactionSubmit(customerId, transactionType, transactionAmount, orderId, transactionId, reason);
  // var response = await walletTransaction.walletPointsValidation(customerId, points);
  var response = await walletTransaction.walletTransactionHistory(customerId);
  return res.status(200).send({ success: true, response: response, errorNode: { errorCode: 0, errorMsg: "No Error" } });

};

const imageKit = async (req, res) => {
  const imageUrl = req.body.imageUrl || "";
  var uploadResponse = await uploadImage(imageUrl, 'wowmomo/products');
  if (uploadResponse.url != null) {
    return res.status(200).send({ success: true, url: uploadResponse.url, errorNode: { errorCode: 0, errorMsg: "No Error" } });
  }
};

const testDelivery = async (req, res) => {
  const orderId = req.body.orderId;

  let orderDetails = await models.orders.findAll({ where: { id: orderId }, order: [['id', 'DESC']] });
  if (orderDetails.length > 0) {
    for (var i = 0; i < orderDetails.length; i++) {
      try {
        console.log(`Task process for orderNo ${orderDetails[i].orderNo}`);
        var orderItemDetailsList = await models.orderItems.findAll({
          where: { orderId: orderDetails[i].id },
          include: [
            {
              model: models.products,
              attributes: ['id', 'slug', 'sku', 'title', 'shortDescription', 'price', 'bestSellers', 'newArrivals', 'specialPrice', 'imageUrl'],
            },
            {
              model: models.orderAddons,
              attributes: ["id", "addonsId", "productId", "price", "title", "vegOnly", "orderItemId", "rootProductId"]
            },
          ]
        });
        let productArr = [];
        if (orderItemDetailsList.length > 0) {
          for (var a = 0; a < orderItemDetailsList.length; a++) {
            productArr.push({
              "name": orderItemDetailsList[a].product.title,
              "sku": orderItemDetailsList[a].product.sku,
              "price": orderItemDetailsList[a].product.price,
              "image_url": orderItemDetailsList[a].product.imageUrl
            });

            if (orderItemDetailsList[a].orderAdons.length > 0) {
              for (var b = 0; b < orderItemDetailsList[a].orderAdons.length; b++) {
                let adonProductDetails = await models.products.findOne({ attributes: ['id', 'slug', 'sku', 'title', 'shortDescription', 'price', 'bestSellers', 'newArrivals', 'specialPrice', 'imageUrl'], where: { id: orderItemDetailsList[a].orderAdons[b].productId } });

                productArr.push({
                  "name": adonProductDetails ? adonProductDetails.title : null,
                  "sku": adonProductDetails ? adonProductDetails.sku : null,
                  "price": adonProductDetails ? adonProductDetails.price : null
                });
              }
            }
          }
        }

        let storeDetails = await models.stores.findOne({ where: { id: orderDetails[i].storeId } });
        let currentDate = moment(Date.now()).format('YYYY-MM-DD')

        const scheduleFromTime = await getTime(25);
        const scheduleToTime = await getTime(45);

        let data1 = {
          "channel": "Wowmomos",
          "sender_detail": {
            "address": {
              "address_line_1": storeDetails.address,
              "address_line_2": storeDetails.address,
              "label": "Sender label",
              "city": storeDetails.city,
              "state": storeDetails.state,
              "country": storeDetails.country,
              "pincode": "",
              "latitude": Number(storeDetails.longitude), // sender latitude
              "longitude": Number(storeDetails.latitude), // sender longitude
              "instructions_to_reach": "Use Sender GPS"
            },
            "name": storeDetails.storeName,
            "mobile": storeDetails.mobile,
            "email": storeDetails.email
          },
          "poc_detail": {
            "name": storeDetails.storeName,
            "mobile": storeDetails.mobile,
            "email": storeDetails.email
          },
          "trips": [
            {
              "receiver_detail": {
                "address": {
                  "address_line_1": orderDetails[i].shippingAddress,
                  "address_line_2": orderDetails[i].billingAddress,
                  "label": "204 Block 4",
                  "city": orderDetails[i].shippingCity,
                  "state": orderDetails[i].shippingState,
                  "country": orderDetails[i].shippingCountry,
                  "pincode": orderDetails[i].shippingPin,
                  "latitude": Number(orderDetails[i].shippingLat), // receiver latitude
                  "longitude": Number(orderDetails[i].shippingLng), // receiver longitude
                  "instructions_to_reach": "Receiver GPS"
                },
                "name": orderDetails[i].customerName,
                "mobile": orderDetails[i].customerMobile,
                "email": orderDetails[i].customerEmail
              },
              "packages": [
                {
                  "label": "package label",
                  "quantity": 1,
                  "dead_weight": 0,
                  "volumetric_weight": 450,
                  "length": 2,
                  "breadth": 2,
                  "height": 2
                },
                {
                  "label": "package label",
                  "quantity": 1,
                  "dead_weight": 0,
                  "volumetric_weight": 2000,
                  "length": 2,
                  "breadth": 2,
                  "height": 2
                }
              ],
              "source_order_id": orderDetails[i].orderNo,
              "reference_id": `ref_${orderDetails[i].id}`,
              "cod_amount": 0,
              "bill_amount": orderDetails[i].amountPaid,
              "products": productArr,
              "notes": [
                {
                  "name": "test key 1",
                  "value": "test value 1"
                },
                {
                  "name": "test key 2",
                  "value": "test value 2"
                }
              ],
              "delivery_date": currentDate,
              "delivery_slot": `${scheduleFromTime}-${scheduleToTime}`
            }
          ]
        }
        var config = {
          method: 'post',
          maxBodyLength: Infinity,
          url: 'https://uat-store.pidge.in/v1.0/store/channel/vendor/order',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer c3Rrbjo0OjcwOTpmMzQ1M2Y3MC1iOTA5LTExZWUtYTFiNC1hNWI5MjkyZjk3Mzk='
          },
          data: data1
        };
        await axios(config).then(async function (response) {
          if (response && response.data && response.data.data) {
            logger.Logger.logcreate(`Order Id: ${orderDetails[i].id} Response Data: Success`, "deliveryPartnerSuccess");
            await models.deliveryHistory.create({
              orderId: orderDetails[i].id,
              orderNo: orderDetails[i].orderNo,
              taskId: response.data.data[orderDetails[i].orderNo],
              deliveryStatus: JSON.stringify(response.data.data)
            }).then(async function (value) {
              await models.orders.update({ assignedDeliveryPartner: 'No', deliveryPartnerName: 'Pidge' }, { where: { id: orderDetails[i].id, orderNo: orderDetails[i].orderNo } });
              let status = 'Pending';
              await models.deliveryStatusHistory.create({
                taskId: value.taskId,
                currentStatus: status,
                createdAt: Date.now()
              })
            });
            return res.status(200).send({ success: true, data: JSON.stringify(response.data.data), errorNode: { errorCode: 0, errorMsg: "No Error" } });
          } else {
            return res.status(200).send({ success: false, data: {}, errorNode: { errorCode: 0, errorMsg: "No Error" } });
          }
        }).catch(function (error) {
        });
      } catch (error) {
      }
    }
  }
};

const dealCodeChecking = async (req, res) => {
  try {
    const dealCode = req.body.dealCode;
    const customerId = req.body.customerId;
    const cartTotalPrice = req.body.cartTotalPrice;
    var response = await dealCodeMaster.dealCodeChecking(dealCode, customerId, cartTotalPrice);
    return res.status(200).send({ data: { success: true, list: response, message: "Instant Cashback found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
  } catch (error) {
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

function js_yyyy_mm_dd_hh_mm_ss() {
  now = new Date();
  year = "" + now.getFullYear();
  month = "" + (now.getMonth() + 1);
  if (month.length == 1) {
    month = "0" + month;
  }
  day = "" + now.getDate();
  if (day.length == 1) {
    day = "0" + day;
  }
  hour = "" + now.getHours();
  if (hour.length == 1) {
    hour = "0" + hour;
  }
  minute = "" + now.getMinutes();
  if (minute.length == 1) {
    minute = "0" + minute;
  }
  second = "" + now.getSeconds();
  if (second.length == 1) {
    second = "0" + second;
  }
  return year + "-" + month + "-" + day + "  00:00:00";
};

async function getTime(intervalTime) {
  var currentTime = new Date();
  currentTime.setMinutes(currentTime.getMinutes() + intervalTime);
  // Format the time in HHMM format
  var hours = ('0' + currentTime.getHours()).slice(-2);
  var minutes = ('0' + currentTime.getMinutes()).slice(-2);
  var formattedTime = `${hours}:${minutes}`;
  return formattedTime;
};

module.exports = {
  dashboard,
  callbackRequest,
  placeSearch,
  placeDetails,
  latlongSearch,
  currentAddress,
  testApi,
  test,
  imageKit,
  testDelivery,
  dealCodeChecking
};