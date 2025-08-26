var models = require('../models');
const axios = require('axios');
const moment = require('moment');
const mloyalUerid = process.env.mloyalUerid;
const mloyalPwd = process.env.mloyalPwd;
const mloyalUrl = process.env.mloyalUrl;
const loyalityUrl = process.env.loyality_url;
const loyalityAuthKey = process.env.loyality_authKey;
var logger = require("../helpers/logEvents");
var Sequelize = require("sequelize");
const Op = Sequelize.Op;
const dealCodeCheck = require("../helpers/dealCodeMaster");
const cartHelper = require("../helpers/cartHelper");


async function mloyalCusRegistration(customer, storeCode) {
  const currentDate = new Date();

  const year = currentDate.getFullYear();
  const month = String(currentDate.getMonth() + 1).padStart(2, '0');
  const day = String(currentDate.getDate()).padStart(2, '0');
  let hours = currentDate.getHours();
  const minutes = String(currentDate.getMinutes()).padStart(2, '0');

  const formattedDate = `${year}-${month}-${day}`;
  const formattedTime = `${hours}:${minutes}`;

  const formattedDateTime = `${formattedDate} ${formattedTime}`;
  console.log('cccccccDate' + formattedDateTime);
  let data = JSON.stringify({
    "objClass": [
      {
        "store_code": storeCode,
        "registration_date": formattedDateTime,
        "customer_name": customer.name,
        "customer_mobile": customer.mobile,
        "customer_email": customer.email,
        "customer_city": customer.city,
        "customer_pin": customer.pin,
        "customer_dob": customer.dob,
        "customer_doa": customer.doa,
        "customer_gender": customer.gender,
      }
    ]
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'INSERT_CUSTOMER_REGISTRATION_ACTION',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };

  axios.request(config)
    .then((response) => {
      console.log('Register responce'); console.log(JSON.stringify(response.data));
      return true;
    })
    .catch((error) => {
      console.log('Register Error'); console.log(error);
      return false;
    });
};

async function mloyalCusRegistrationNew(customer, storeCode, platform) {
  let source = 'web'
  if (platform == 'Mobile') {
    source = 'android'
  }
  const currentDate = new Date();

  const year = currentDate.getFullYear();
  const month = String(currentDate.getMonth() + 1).padStart(2, '0');
  const day = String(currentDate.getDate()).padStart(2, '0');
  let hours = currentDate.getHours();
  const minutes = String(currentDate.getMinutes()).padStart(2, '0');

  const formattedDate = `${year}-${month}-${day}`;
  const formattedTime = `${hours}:${minutes}`;

  const formattedDateTime = `${formattedDate} ${formattedTime}`;
  let data = JSON.stringify({
    "store_code": storeCode,
    "registration_date": formattedDateTime,
    "customer_name": customer.fullName,
    "customer_mobile": customer.mobile,
    "customer_email": customer.email,
    "customer_city": "",
    "customer_pin": "",
    "customer_dob": customer.dob,
    "customer_doa": customer.doa,
    "customer_gender": customer.gender,
    "source": source
  });


  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/member/INSERT_CUSTOMER_REGISTRATION_ACTION',
    headers: {
      'AuthKey': loyalityAuthKey,
      'Content-Type': 'application/json'
    },
    data: JSON.parse(data)
  };

  await axios.request(config).then((response) => {
    if (response) {
      return true;
    }
  }).catch((error) => {
    return false;
  });
};

async function mloyalCusUpdate(customer) {
  let data = JSON.stringify({
    "objClass": {
      "store_code": "ONLINE",
      "customer_name": customer.name,
      "customer_email": customer.email,
      "customer_mobile": customer.mobile,
      "customer_doa": customer.doa,
      "customer_dob": customer.dob,
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'UPDATE_CUSTOMER_REGISTRATION',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };

  axios.request(config)
    .then((response) => {
      console.log(JSON.stringify(response.data));
      return true;
    })
    .catch((error) => {
      console.log(error);
      return false;
    });
};

async function mloyalCusTrnsInfo(cusMobile, customerId) {
  var responce = {};
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "objClass": {
      "customer_mobile": cusMobile
    }
  });
  console.log('mloyalUerid ' + mloyalUerid); console.log('mloyalPwd ' + mloyalPwd); console.log('mloyalUrl' + mloyalUrl);
  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'GET_CUSTOMER_TRANS_INFO',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };

  let dataResponse = await axios.request(config).then(async (response) => {
    console.log(response.data);
    let as = response.data
    if (typeof response.data.GET_CUSTOMER_TRANS_INFOResult.Success !== 'undefined' && response.data.GET_CUSTOMER_TRANS_INFOResult.Success === true) {
      as = JSON.parse(response.data.GET_CUSTOMER_TRANS_INFOResult.output.response);
      console.log(as.CUSTOMER_DETAILS);
      var customerdetails = as.CUSTOMER_DETAILS;
      var earnAndBurn = as.EARN_BURN_HISTORY;
      var couponHistory = as.COUPON_HISTORY;
      var bonusPointDetails = as.BONUSPOINT_DETAILS;
      var prepaidPoints = 0;
      var loyalityPointsValue = 0;
      var pointPerValue = 0;
      var earningPoints = 0;
      var burningPoints = 0;
      var purchaseAmount = 0;
      var mloyalTransactionHistory = [];
      for (var q = 0; q < customerdetails.length; q++) {
        var singlecus = customerdetails[q]; console.log(singlecus);
        prepaidPoints = prepaidPoints + singlecus.PrepaidPoints;
        loyalityPointsValue = loyalityPointsValue + singlecus.LoyalityPointsValue;
        pointPerValue = singlecus.Point_Per_Value;
        earningPoints = earningPoints + singlecus.EarningPoints;
        burningPoints = burningPoints + singlecus.BurningPoints;
        purchaseAmount = purchaseAmount + singlecus.PurchaseAmount;
      }
      if (earnAndBurn.length > 0) {
        for (var e = 0; e < earnAndBurn.length; e++) {
          var earnbarnndetails = earnAndBurn[e];//console.log(earnbarnndetails);
          mloyalTransactionHistory.push(earnbarnndetails);
        }
      }

      if (bonusPointDetails.length > 0) {
        for (var f = 0; f < bonusPointDetails.length; f++) {
          item = {
            "Detail": "Earning",
            "BillDate": moment(bonusPointDetails[f].earned_date).format('DD-MM-YYYY'),
            "Points": bonusPointDetails[f].bonus_points
          }
          mloyalTransactionHistory.push(item);
        }
      }

      status = true;
      let couponDetails = [];
      resdata = {
        customerdetails: customerdetails,
        mloyalTransactionHistory: mloyalTransactionHistory,
        couponHistory: couponDetails
      };
    }
    message = response.data.GET_CUSTOMER_TRANS_INFOResult.message;
    return ({
      status: status,
      data: resdata,
      message: message
    });
  }).catch((error) => {
    // console.log(error);
    status = false;
    message = 'There have an error';
    data = error;
  });
  return dataResponse;

};

async function mloyalCusTrnsInfoNew(cusMobile, customerId) {
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "customer_mobile": cusMobile
  });
  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/wallet/CUSTOMER_WALLET_TNS_HISTORY',
    headers: {
      'AuthKey': loyalityAuthKey,
      'Content-Type': 'application/json'
    },
    data: JSON.parse(data)
  };

  let dataResponse = await axios.request(config).then(async (response) => {
    if (response.data.data.success === true) {
      let responseData = response.data.data;
      var customerdetails = responseData.CUSTOMER_DETAILS;
      var mloyalTransactionHistory = responseData.EARN_BURN_HISTORY;
      status = true;
      // let transInfo = await mloyalCusBrandVisitInfoNew(cusMobile);
      // let visitCount = 0;
      // if (transInfo && transInfo.status == true && transInfo.data.Table && transInfo.data.Table.length > 0) {
      //   visitCount = transInfo.data.Table[0].Total_Visit;
      // }

      var cartdata = await cartHelper.cartCalculate(customerId);
      let couponDetails = await getCustomerActiveCouponList(customerId, 0, cartdata.cartTotalPrice);
      resdata = {
        customerdetails: customerdetails,
        mloyalTransactionHistory: mloyalTransactionHistory,
        couponHistory: couponDetails
      };
    }
    message = "Success";
    return ({
      status: status,
      data: resdata,
      message: message
    });
  }).catch((error) => {
    status = false;
    message = 'There have an error';
    data = error;
  });
  return dataResponse;
};

async function loyalityClosingBalance(cusMobile) {
  var resdata = {};
  var status = false;
  var LoyalityPointsValue = 0;
  var LoyalityRechargeValue = 0
  var message = '';
  let data = JSON.stringify({
    "customer_mobile": cusMobile
  });
  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/wallet/CUSTOMER_WALLET_CLOSING_BALANCE',
    headers: {
      'AuthKey': loyalityAuthKey,
      'Content-Type': 'application/json'
    },
    data: JSON.parse(data)
  };

  let dataResponse = await axios.request(config).then(async (response) => {
    if (response.data.data.success === true) {
      let responseData = response.data.data;
      LoyalityPointsValue = responseData.LoyalityPointsValue;
      LoyalityRechargeValue = responseData.LoyalityRechargeValue;
      status = true;
    }
    message = "Success";
    return ({
      status: status,
      LoyalityPointsValue: LoyalityPointsValue,
      LoyalityRechargeValue: LoyalityRechargeValue,
      message: message
    });
  }).catch((error) => {
    status = false;
    message = 'There have an error';
    data = error;
  });
  return dataResponse;
};

async function mloyalPointsValidation(mobile, points, store = 'MOB_001') {
  var responce = {};
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "objClass": {
      "customer_mobile": mobile,
      "customer_points": points,
      "store_code": store
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'GET_POINTS_VALIDATION_INFO',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };

  await axios.request(config)
    .then((response) => {
      console.log(JSON.stringify(response.data));
      if (typeof response.data.GET_POINTS_VALIDATION_INFOResult.Success !== 'undefined' && response.data.GET_POINTS_VALIDATION_INFOResult.Success === true) {
        status = true;
        var result = response.data.GET_POINTS_VALIDATION_INFOResult;
        resdata = {
          output: result.output
        }
      }
      message = response.data.GET_POINTS_VALIDATION_INFOResult.message;
    })
    .catch((error) => {
      status = false;
      message = 'There have an error';
      resdata = error;
    });
  return ({
    status: status,
    data: resdata,
    message: message
  });

};

async function mloyalPointsValidationNew(mobile, points) {
  var responce = {};
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "customer_mobile": mobile,
    "points": points,
    "customer_type": "App"
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/wallet/CUSTOMER_WALLET_POINT_VALIDATION',
    headers: {
      'AuthKey': loyalityAuthKey,
      'Content-Type': 'application/json'
    },
    data: JSON.parse(data)
  };
  await axios.request(config).then((response) => {
    if (response.data && response.data.data.success === true) {
      status = true;
      var result = response.data.data;
      resdata = {
        output: result
      }
    } else {
      resdata = {}
    }
    message = response.data.data.message;
  }).catch((error) => {
    status = false;
    message = 'There have an error';
    resdata = error;
  });
  return ({
    status: status,
    data: resdata,
    message: message
  });

};

async function mloyalRedeemPoints(mobile, points, passCode, refBillNo, store = "MOB_001") {
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "objClass": {
      "customer_mobile": mobile,
      "customer_points": points,
      "passcode": passCode,
      "ref_bill_no": refBillNo,
      "store_code": store
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'REDEEM_LOYALTY_POINTS_ACTION',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };

  await axios.request(config)
    .then((response) => {
      console.log(JSON.stringify(response.data));
      if (typeof response.data.REDEEM_LOYALTY_POINTS_ACTIONResult.Success !== 'undefined' && response.data.REDEEM_LOYALTY_POINTS_ACTIONResult.Success === true) {
        status = true;
        var result = response.data.REDEEM_LOYALTY_POINTS_ACTIONResult;
        resdata = result.output
      }
      message = response.data.REDEEM_LOYALTY_POINTS_ACTIONResult.message;
    })
    .catch((error) => {
      console.log(error);
      status = false;
      message = 'There have an error';
      resdata = error;
    });
  return ({
    status: status,
    data: resdata,
    message: message
  });
};

async function mloyalRedeemPointsNew(mobile, points, refBillNo, store = "MOB_001", orderId, isCouponApplied) {
  var resdata = {};
  var status = false;
  var message = '';
  let token = await generateLoyalityToken(mobile, points);
  let data = JSON.stringify({
    "customer_mobile": mobile,
    "customer_type": "App",
    "transaction_type": "debt",
    "transaction_amount": points,
    "order_id": orderId,
    "is_coupon_applied": isCouponApplied,
    "transaction_id": refBillNo,
    "reason": "Order Placed",
    "brand": "Wow! Momo",
    "store_code": store,
    "store_name": ""
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/wallet/INSERT_CUSTOMER_WALLET_TNS_ACTION',
    headers: {
      'AuthKey': token,
      'Content-Type': 'application/json'
    },
    data: JSON.parse(data)
  };

  await axios.request(config).then((response) => {
    if (response.data && response.data.data.success === true) {
      message = 'You have redeem';
      status = true;
      var result = response.data.data;
      resdata = {
        output: result
      }
    } else {
      resdata = {}
    }
  }).catch((error) => {
    status = false;
    message = 'There have an error';
    resdata = error;
  });
  return ({
    status: status,
    data: resdata,
    message: message
  });
};

async function mloyalReversPoints(mobile, points, redeemDate, refBillNo, store = 'MOB_001') {
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "objClass": {
      "customer_mobile": mobile,
      "redeem_points": points,
      "redeem_date": moment(redeemDate).format('YYYY-MM-DD HH:mm'),
      "ref_bill_no": refBillNo,
      "store_code": store
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'REVERSE_POINTS',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };

  console.log("ttttttttttttttttttttttttttttttt");
  console.log(JSON.stringify(config));
  await axios.request(config)
    .then((response) => {
      console.log(JSON.stringify(response.data));
      if (typeof response.data.REVERSE_POINTSResult.Success !== 'undefined' && response.data.REVERSE_POINTSResult.Success === true) {
        status = true;
        var result = response.data.REVERSE_POINTSResult;
        resdata = result.output
      }
      message = response.data.REVERSE_POINTSResult.message;
    })
  // .catch((error) => {
  //   status = false;
  //   message = 'There have an error';
  //   resdata = error;
  // });
  return ({
    status: status,
    data: resdata,
    message: message
  });

};

async function mloyalReversPointsNew(mobile, points, redeemDate, refBillNo, store = 'MOB_001') {
  var resdata = {};
  var status = false;
  var message = '';
  let token = await generateLoyalityToken(mobile, points);
  let data = JSON.stringify({
    "customer_mobile": mobile,
    "redeem_points": points,
    "redeem_date": moment(redeemDate).format('YYYY-MM-DD HH:mm'),
    "ref_bill_no": refBillNo,
    "store_code": store
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/wallet/REVERS_CUSTOMER_WALLET_POINTS',
    headers: {
      'AuthKey': token,
      'Content-Type': 'application/json'
    },
    data: JSON.parse(data)
  };

  await axios.request(config).then((response) => {
    if (response.data.data.success === true) {
      status = true;
      resdata = response.data.data;
    }
    message = `Rs.${points} successfully add in your wallet`;
  }).catch((error) => {
    status = false;
    message = 'There have an error';
    resdata = error;
  });
  return ({
    status: status,
    data: resdata,
    message: message
  });

};

async function mloyalPromoCouponValidation(mobile, discountValue, strRefrenceBillNo, passcode, billAmount, type = "0", store = "ONLINE") {
  var responce = {};
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "objClass": {
      "coupon_code": couponCode,
      "store_code": "ONLINE",
      "strRefrenceBillNo": strRefrenceBillNo,
      "type": type,
      "passcode": passcode,
      "customer_mobileno": mobile,
      "bill_amount": billAmount
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'GET_PROMOTIONAL_STATIC_UNIQUE_COUPON_VALIDATION_INFO',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };

  await axios.request(config)
    .then((response) => {
      console.log(JSON.stringify(response.data));
      if (typeof response.data.GET_PROMOTIONAL_STATIC_UNIQUE_COUPON_VALIDATION_INFOResult.Success !== 'undefined' && response.data.GET_PROMOTIONAL_STATIC_UNIQUE_COUPON_VALIDATION_INFOResult.Success === true) {
        console.log(response.data);
        status = true;
        var result = response.data.GET_PROMOTIONAL_STATIC_UNIQUE_COUPON_VALIDATION_INFOResult;
        resdata = {
          methodname: result.methodname,
          expired_on: result.output.expired_on,
          issued_on: result.output.issued_on,
          minimum_amt: result.output.minimum_amt,
          offer_name: result.output.offer_name,
          passcode: result.output.passcode,
          coupon_value: result.output.coupon_value,
          value_type: result.output.value_type,
          referenceNo: result.output.referenceNo,
          otp_applicable: result.output.otp_applicable
        };
      }
      message = response.data.GET_PROMOTIONAL_STATIC_UNIQUE_COUPON_VALIDATION_INFOResult.message;
    })
    .catch((error) => {
      status = false;
      message = 'There have an error';
      data = error;
    });
  return ({
    status: status,
    data: resdata,
    message: message
  });

};

async function mloyalCouponValidation(couponCode, strRefrenceBillNo, storeCode = "Mob_001", type = "0") {
  var responce = {};
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "objClass": {
      "coupon_code": couponCode,
      "store_code": storeCode,
      "strRefrenceBillNo": strRefrenceBillNo,
      "type": type
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'GET_PROMOTIONAL_COUPON_VALIDATION_INFO',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };
  await axios.request(config)
    .then((response) => {
      console.log(JSON.stringify(response.data));
      if (typeof response.data.GET_PROMOTIONAL_COUPON_VALIDATION_INFOResult.Success !== 'undefined' && response.data.GET_PROMOTIONAL_COUPON_VALIDATION_INFOResult.Success === true) {
        console.log(response.data);
        status = true;
        var result = response.data.GET_PROMOTIONAL_COUPON_VALIDATION_INFOResult;
        resdata = result.output;
      }
      message = response.data.GET_PROMOTIONAL_COUPON_VALIDATION_INFOResult.message;
    })
    .catch((error) => {
      status = false;
      message = 'There have an error';
      data = error;
    });
  return ({
    status: status,
    data: resdata,
    message: message
  });

};

async function mloyalCouponRedeemed(couponCode, strRefrenceBillNo, storeCode = "Mob_001", type = "1") {
  var responce = {};
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "objClass": {
      "coupon_code": couponCode,
      "store_code": storeCode,
      "strRefrenceBillNo": strRefrenceBillNo,
      "type": type
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'GET_PROMOTIONAL_COUPON_VALIDATION_INFO',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };
  await axios.request(config)
    .then((response) => {
      console.log(JSON.stringify(response.data));
      if (typeof response.data.GET_PROMOTIONAL_COUPON_VALIDATION_INFOResult.Success !== 'undefined' && response.data.GET_PROMOTIONAL_COUPON_VALIDATION_INFOResult.Success === true) {
        console.log(response.data);
        status = true;
        var result = response.data.GET_PROMOTIONAL_COUPON_VALIDATION_INFOResult;
        resdata = result.output;
      }
      message = response.data.GET_PROMOTIONAL_COUPON_VALIDATION_INFOResult.message;
    })
    .catch((error) => {
      status = false;
      message = 'There have an error';
      data = error;
    });
  return ({
    status: status,
    data: resdata,
    message: message
  });

};

async function mloyalPointsRevart(transactionId) {
  var responce = {};
  var resdata = {};
  var status = false;
  var message = '';

  let data = JSON.stringify({
    "objClass": {
      "transaction_id": $transactionId
    }
  });
  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'REVERSE_POINTS_BY_TRANSACTION_ID',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };
  await axios.request(config)
    .then((response) => {
      console.log(JSON.stringify(response.data));
    })
    .catch((error) => {
      console.log(error);
    });

};

async function mloyalCouponRevart(transactionId) {
  var status = false;
  let data = JSON.stringify({
    "objClass": {
      "transaction_id": transactionId
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'REVERSE_COUPON_BY_TRANSACTION_ID',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };

  axios.request(config)
    .then((response) => {
      console.log(JSON.stringify(response.data));

      if (typeof response.data.REVERSE_COUPON_BY_TRANSACTION_IDResult.Success !== 'undefined' && response.data.REVERSE_COUPON_BY_TRANSACTION_IDResult.Success === true) {
        status = true;
      }


    })
    .catch((error) => {
      console.log(error);
    });
  return status;
};

async function insertMloyalTrnsInfo(couponreedem, storeId, customerId, couponCode, orderId, amount, points = 0) {

  if (typeof couponreedem.data !== 'undefined') {

    await models.mloyalApply.update({
      status: "Executed"
    }, { where: { customerId: customerId } });
  }

};

async function insertBillingDataAction(orderId, storeId, customerName, customerEmail, customerPhone) {
  let orderDetails = await models.orders.findOne({
    where: {
      id: orderId,
      storeId: storeId
    },
    include: [
      {
        model: await models.stores,
        attributes: ["id", "refId", "clientId", "storeName", "storeType", "storeCode"],
        include: {
          model: await models.client,
          attributes: ["id", "name", "upApikey", "ubApiUrl"],
        },
      },
      {
        model: await models.orderItems,
        attributes: ["id", "orderId", "name", "description", "weight", "tax", "charge", "qty", "gst", "gstAmount", "shippingAmount", "addonsAmount", "originalPrice", "price", "totalPrice"],

      },
    ],

  });

  if (orderDetails) {
    if (orderDetails.store && orderDetails.store.client) {
      var clientName = orderDetails.store.client.name;
    }
    var itemDataArr = [];
    for (var i = 0; i < orderDetails.orderItems.length; i++) {
      item = {
        "item_serial_no": (i + 1).toString(),
        "item_barcode": orderDetails.orderItems[i].id.toString(),
        "item_code": orderDetails.orderItems[i].id.toString(),
        "item_name": orderDetails.orderItems[i].name,
        "item_rate": orderDetails.orderItems[i].originalPrice,
        "item_net_amount": orderDetails.orderItems[i].originalPrice,
        "item_gross_amount": orderDetails.orderItems[i].originalPrice,
        "item_quantity": orderDetails.orderItems[i].qty,
        "item_discount_per": "0",
        "item_discount": "0",
        "item_tax": "0",
        "item_service_tax": "0",
        "item_brand_code": "1",
        "item_brand_name": clientName,
        "item_category_code": "",
        "item_category_name": "",
        "item_group": "",
        "item_group_name": "",
        "item_color_code": "",
        "item_color_name": "",
        "item_size_code": "",
        "item_size_name": "",
        "item_sub_category_code": "",
        "item_sub_category_name": "",
        "item_status": "",
        "item_department_code": "",
        "item_department_name": "",
        "item_remarks1": "",
        "item_remarks2": "",
        "item_remarks3": "",
        "item_remarks4": "",
        "item_remarks5": ""
      }
      itemDataArr.push(item);
    }
    data = {
      "objClass":
        [{
          "store_code": orderDetails.store.storeCode,
          "bill_date": moment(orderDetails.createdAt).format('YYYY-MM-DD'),
          "bill_no": orderDetails.orderNo,
          "bill_grand_total": orderDetails.grandTotal,
          "bill_discount": orderDetails.couponAmount != null ? orderDetails.couponAmount : '0.0',
          "bill_tax": orderDetails.tax,
          "bill_transaction_type": "Sale",
          "bill_gross_amount": orderDetails.grandTotal,
          "bill_net_amount": orderDetails.grandTotal,
          "customer_fname": customerName,
          "customer_mobile": customerPhone,
          "customer_email": customerEmail,
          "voucher_code": orderDetails.couponCode,
          "voucher_value": orderDetails.couponAmount,
          "voucher_type": "",
          "bill_tender_type": 'Online',
          "customer_dob": "",
          "customer_doa": "",
          "bill_time": moment(orderDetails.createdAt).format('YYYY-MM-DD HH:mm:ss'),
          "bill_type": orderDetails.store.storeType,
          "bill_status": orderDetails.paymentStatus,
          "bill_transcation_no": orderDetails.orderNo,
          "bill_discount_per": "0",
          "bill_service_tax": "0",
          "bill_cancel_date": "",
          "bill_cancel_time": "",
          "bill_cancel_reason": "",
          "bill_cancel_amount": "",
          "bill_cancel_against": "",
          "bill_modify": "",
          "bill_modify_reason": "",
          "bill_modify_datetime": "",
          "bill_remarks1": "",
          "bill_remarks2": "",
          "bill_remarks3": "",
          "bill_remarks4": "",
          "bill_remarks5": "",
          "customer_code": "1",
          "customer_lname": customerName,
          "customer_gender": "Male",
          "customer_city": orderDetails.shippingCity,
          "customer_area": orderDetails.shippingPin,
          "customer_address": orderDetails.shippingAddress,
          "customer_state": orderDetails.shippingState,
          "customer_remarks1": "",
          "customer_remarks2": "",
          "customer_remarks3": "",
          "customer_remarks4": "",
          "customer_remarks5": "",
          "ext_param1": "",
          "ext_param2": "",
          "ext_param3": "",
          "ext_param4": "",
          "ext_param5": "",
          "bill_round_off_amount": "0.2",
          "output": itemDataArr
        }]
    }
  }
  //  return data;

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'INSERT_BILLING_DATA_ACTION',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };
  console.log("------------------------------");
  console.log(JSON.stringify(data));
  console.log("------------------------------");
  logger.Logger.mloyalInsertBillingData('Billing data insert for order No: ' + orderDetails.orderNo + JSON.stringify(config));


  await axios.request(config)
    .then((response) => {
      logger.Logger.mloyalBillingDataResponse('Billing data insert response for order No: ' + orderDetails.orderNo + JSON.stringify(response.data.INSERT_BILLING_DATA_ACTIONResult));
      console.log('INSERT_BILLING_DATA_ACTION responce'); console.log(response.data.INSERT_BILLING_DATA_ACTIONResult);

      if (response.data.INSERT_BILLING_DATA_ACTIONResult.Success) {
        models.orders.update({
          uniqueno: response.data.INSERT_BILLING_DATA_ACTIONResult.output.uniqueno
        }, { where: { id: orderDetails.id } })
      } else {
        models.orders.update({
          uniqueno: response.data.INSERT_BILLING_DATA_ACTIONResult.message
        }, { where: { id: orderDetails.id } })
      }
      return response.data;
    })
    .catch((error) => {
      console.log('INSERT_BILLING_DATA_ACTION Error'); console.log(error);
      return error;
    });
};

async function insertBillingDataActionNew(orderId, storeId, customerName, customerEmail, customerPhone) {
  let orderDetails = await models.orders.findOne({
    where: {
      id: orderId,
      storeId: storeId
    },
    include: [
      {
        model: await models.stores,
        attributes: ["id", "refId", "clientId", "storeName", "storeType", "storeCode"],
        include: {
          model: await models.client,
          attributes: ["id", "name", "upApikey", "ubApiUrl"],
        },
      },
      {
        model: await models.orderItems,
        attributes: ["id", "orderId", "name", "description", "weight", "tax", "charge", "qty", "gst", "gstAmount", "shippingAmount", "addonsAmount", "originalPrice", "price", "totalPrice"],

      },
    ],

  });
  //return orderDetails;

  if (orderDetails) {
    if (orderDetails.store && orderDetails.store.client) {
      var clientName = orderDetails.store.client.name;
    }
    var itemDataArr = [];
    for (var i = 0; i < orderDetails.orderItems.length; i++) {
      item = {
        "item_serial_no": (i + 1).toString(),
        "item_barcode": orderDetails.orderItems[i].id.toString(),
        "item_code": orderDetails.orderItems[i].id.toString(),
        "item_name": orderDetails.orderItems[i].name,
        "item_rate": orderDetails.orderItems[i].originalPrice,
        "item_net_amount": orderDetails.orderItems[i].originalPrice,
        "item_gross_amount": orderDetails.orderItems[i].originalPrice,
        "item_quantity": orderDetails.orderItems[i].qty,
        "item_brand_name": clientName,
      }
      itemDataArr.push(item);
    }
    data = {
      "order_id": orderDetails.id,
      "store_code": orderDetails.store.storeCode,
      "store_brand_code": '',
      "brand_name": '',
      "store_name": '',
      "bill_date": moment(orderDetails.createdAt).format('YYYY-MM-DD'),
      "bill_no": orderDetails.orderNo,
      "bill_grand_total": orderDetails.grandTotal,
      "bill_discount": orderDetails.couponAmount != null ? orderDetails.couponAmount : '0.0',
      "bill_tax": orderDetails.tax,
      "bill_transaction_type": "Sale",
      "bill_gross_amount": orderDetails.grandTotal,
      "bill_net_amount": orderDetails.grandTotal,
      "customer_name": customerName,
      "customer_mobile": customerPhone,
      "customer_email": customerEmail,
      "customer_city": orderDetails.shippingCity,
      "customer_area": orderDetails.shippingPin,
      "customer_address": orderDetails.shippingAddress,
      "customer_state": orderDetails.shippingState,
      "customer_gender": "Male",
      "voucher_code": orderDetails.couponCode,
      "voucher_value": orderDetails.couponAmount,
      "bill_time": moment(orderDetails.createdAt).format('YYYY-MM-DD HH:mm:ss'),
      "bill_type": orderDetails.store.storeType,
      "bill_status": orderDetails.paymentStatus,
      "bill_transcation_no": orderDetails.orderNo,
      "bill_cancel_date": '',
      "bill_cancel_time": '',
      "bill_cancel_reason": '',
      "bill_cancel_amount": '',
      "bill_remarks1": '',
      "customer_remarks1": '',
      "ext_param1": '',
      "source": 'android',
      "output": itemDataArr
    }
  }
  //  return data;
  let token = await generateLoyalityToken(customerPhone, orderDetails.grandTotal);
  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/billing/INSERT_BILLING_DATA_ACTION',
    headers: {
      'AuthKey': token,
      'Content-Type': 'application/json'
    },
    data: data
  };
  // logger.Logger.mloyalInsertBillingData('Billing data insert for order No: ' + orderDetails.orderNo + JSON.stringify(config));

  await axios.request(config).then((response) => {
    // logger.Logger.mloyalBillingDataResponse('Billing data insert response for order No: ' + orderDetails.orderNo + JSON.stringify(response.data.data));

    if (response.data.data.success === true) {
      models.orders.update({
        uniqueno: response.data.data.uniqueno
      }, { where: { id: orderDetails.id } })
    } else {
      models.orders.update({
        uniqueno: response.data.data.message
      }, { where: { id: orderDetails.id } })
    }
    return response.data.data;
  }).catch((error) => {
    return error;
  });
};

async function insertPrimeBillingDataAction(subscriptionId) {
  let subscriptionDetails = await models.subscription.findOne({
    where: {
      id: subscriptionId
    }
  });
  if (subscriptionDetails) {
    let customerDetails = await models.customers.findOne({
      attributes: [
        'id', 'fullName', 'email', 'mobile'
      ],
      where: {
        id: subscriptionDetails.customerId
      }
    });
    var itemDataArr = [];
    item = {
      "item_serial_no": "1",
      "item_barcode": "PRIMWOW",
      "item_code": "PRIMWOW",
      "item_name": "Premium member",
      "item_rate": subscriptionDetails.amount,
      "item_net_amount": subscriptionDetails.amount,
      "item_gross_amount": subscriptionDetails.amount,
      "item_quantity": "1",
      "item_discount_per": "0",
      "item_discount": "0",
      "item_tax": "0",
      "item_service_tax": "0",
      "item_brand_code": "1",
      "item_brand_name": "Wowmomo",
      "item_category_code": "",
      "item_category_name": "",
      "item_group": "",
      "item_group_name": "",
      "item_color_code": "",
      "item_color_name": "",
      "item_size_code": "",
      "item_size_name": "",
      "item_sub_category_code": "",
      "item_sub_category_name": "",
      "item_status": "",
      "item_department_code": "",
      "item_department_name": "",
      "item_remarks1": "",
      "item_remarks2": "",
      "item_remarks3": "",
      "item_remarks4": "",
      "item_remarks5": ""
    }
    itemDataArr.push(item);
    data = {
      "objClass":
        [{
          "store_code": "Mob_001",
          "bill_date": moment(subscriptionDetails.createdAt).format('YYYY-MM-DD'),
          "bill_no": subscriptionDetails.id,
          "bill_grand_total": subscriptionDetails.amount,
          "bill_discount": '0.0',
          "bill_tax": '0.0',
          "bill_transaction_type": "Sale",
          "bill_gross_amount": subscriptionDetails.amount,
          "bill_net_amount": subscriptionDetails.amount,
          "customer_fname": customerDetails.fullName,
          "customer_mobile": customerDetails.mobile,
          "customer_email": customerDetails.email ? customerDetails.email : "",
          "voucher_code": "",
          "voucher_value": "",
          "voucher_type": "",
          "bill_tender_type": 'Online',
          "customer_dob": "",
          "customer_doa": "",
          "bill_time": moment(subscriptionDetails.createdAt).format('YYYY-MM-DD HH:mm:ss'),
          "bill_type": "",
          "bill_status": "New",
          "bill_transcation_no": subscriptionDetails.id,
          "bill_discount_per": "0",
          "bill_service_tax": "0",
          "bill_cancel_date": "",
          "bill_cancel_time": "",
          "bill_cancel_reason": "",
          "bill_cancel_amount": "",
          "bill_cancel_against": "",
          "bill_modify": "",
          "bill_modify_reason": "",
          "bill_modify_datetime": "",
          "bill_remarks1": "",
          "bill_remarks2": "",
          "bill_remarks3": "",
          "bill_remarks4": "",
          "bill_remarks5": "",
          "customer_code": "1",
          "customer_lname": "",
          "customer_gender": "Male",
          "customer_city": "",
          "customer_area": "",
          "customer_address": "",
          "customer_state": "",
          "customer_remarks1": "",
          "customer_remarks2": "",
          "customer_remarks3": "",
          "customer_remarks4": "",
          "customer_remarks5": "",
          "ext_param1": "",
          "ext_param2": "",
          "ext_param3": "",
          "ext_param4": "",
          "ext_param5": "",
          "bill_round_off_amount": "0.2",
          "output": itemDataArr
        }]
    }
  }
  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'INSERT_BILLING_DATA_ACTION',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };
  logger.Logger.mloyalInsertBillingData('Billing data insert for order No: ' + subscriptionDetails.id + JSON.stringify(config));
  await axios.request(config).then((response) => {
    logger.Logger.mloyalBillingDataResponse('Billing data insert response for order No: ' + subscriptionDetails.id + JSON.stringify(response.data.INSERT_BILLING_DATA_ACTIONResult));
    console.log('INSERT_BILLING_DATA_ACTION responce'); console.log(response.data.INSERT_BILLING_DATA_ACTIONResult);
    return response.data;
  }).catch((error) => {
    console.log('INSERT_BILLING_DATA_ACTION Error'); console.log(error);
    return error;
  });
};

async function insertPrimeBillingDataActionNew(subscriptionId) {
  let subscriptionDetails = await models.subscription.findOne({
    where: {
      id: subscriptionId
    }
  });
  if (subscriptionDetails) {
    var customerDetails = await models.customers.findOne({
      attributes: [
        'id', 'fullName', 'email', 'mobile'
      ],
      where: {
        id: subscriptionDetails.customerId
      }
    });
    var itemDataArr = [];
    item = {
      "item_serial_no": "1",
      "item_barcode": "PRIMWOW",
      "item_code": "PRIMWOW",
      "item_name": "Premium member",
      "item_rate": subscriptionDetails.amount,
      "item_net_amount": subscriptionDetails.amount,
      "item_gross_amount": subscriptionDetails.amount,
      "item_quantity": "1",
      "item_brand_name": "Wowmomo",
    }
    itemDataArr.push(item);
    data = {
      "order_id": subscriptionId,
      "store_code": "Mob_001",
      "store_brand_code": '',
      "brand_name": '',
      "store_name": '',
      "bill_date": moment(subscriptionDetails.createdAt).format('YYYY-MM-DD'),
      "bill_no": subscriptionDetails.id,
      "bill_grand_total": subscriptionDetails.amount,
      "bill_discount": '0.0',
      "bill_tax": '0.0',
      "bill_transaction_type": "Sale",
      "bill_gross_amount": subscriptionDetails.amount,
      "bill_net_amount": subscriptionDetails.amount,
      "customer_name": customerDetails.fullName,
      "customer_mobile": customerDetails.mobile,
      "customer_email": customerDetails.email ? customerDetails.email : "",
      "customer_gender": "Male",
      "customer_city": "",
      "customer_area": "",
      "customer_address": "",
      "customer_state": "",
      "voucher_code": "",
      "voucher_value": "",
      "bill_time": moment(subscriptionDetails.createdAt).format('YYYY-MM-DD HH:mm:ss'),
      "bill_type": "",
      "bill_status": "New",
      "bill_transcation_no": subscriptionDetails.id,
      "bill_cancel_date": "",
      "bill_cancel_time": "",
      "bill_cancel_reason": "",
      "bill_cancel_amount": "",
      "bill_remarks1": "",
      "customer_city": "",
      "customer_area": "",
      "customer_address": "",
      "customer_state": "",
      "customer_remarks1": "",
      "ext_param1": "",
      "source": 'android',
      "output": itemDataArr
    }
  }
  let token = await generateLoyalityToken(customerDetails.mobile, subscriptionDetails.amount);
  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/billing/INSERT_BILLING_DATA_ACTION',
    headers: {
      'AuthKey': token,
      'Content-Type': 'application/json'
    },
    data: data
  };

  // logger.Logger.mloyalInsertBillingData('Billing data insert for order No: ' + subscriptionDetails.id + JSON.stringify(config));
  await axios.request(config).then((response) => {
    // logger.Logger.mloyalBillingDataResponse('Billing data insert response for order No: ' + subscriptionDetails.id + JSON.stringify(response.data.data));
    return response.data.data;
  }).catch((error) => {
    return error;
  });
};

async function cancelBilling(mobile, billNo) {
  var resdata = {};
  var status = false;
  var message = '';
  let token = await generateLoyalityToken(mobile, 100);
  let data = JSON.stringify({
    "bill_no": billNo,
    "customer_mobile": mobile
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/billing/CUSTOMER_BILLING_CANCEL',
    headers: {
      'AuthKey': token,
      'Content-Type': 'application/json'
    },
    data: data
  };

  await axios.request(config).then((response) => {
    if (response.data && response.data.data.success === true) {
      message = 'Transaction completed';
      status = true;
      resdata = {}
    } else {
      resdata = {}
    }
  }).catch((error) => {
    status = false;
    message = 'There have an error';
    resdata = error;
  });
  return ({
    status: status,
    data: resdata,
    message: message
  });
};

async function mloyalAddCustomerPoints(mobileNo, amount, storeCode, addedFrom) {
  let token = await generateToken(mobileNo, storeCode, amount);
  console.log("ddddddddddddddd");
  console.log(token);
  let data = JSON.stringify({
    "objClass": {
      "customer_mobile": mobileNo,
      "store_code": storeCode,
      "customer_points": amount
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'ADD_CUSTOMER_POINTS',
    headers: {
      'Authorization': token,
      'Content-Type': 'application/json'
    },
    data: data
  };
  var result = ''
  logger.Logger.mloyalAddPoints(`Wallet money add from : ${addedFrom} for customer mobile ${mobileNo} with request data - ${JSON.stringify(config)}`);

  await axios.request(config).then((response) => {
    console.log(JSON.stringify(response.data));
    result = response.data.ADD_CUSTOMER_POINTSResult;
  }).catch((error) => {
    console.log(error);
    result = error
  });
  logger.Logger.mloyalAddPointsResponse(`Wallet payment response for customer mobile : ${mobileNo} with response data - ${JSON.stringify(result)}`);
  return result;
};

async function mloyalAddCustomerPointsNew(mobileNo, amount, storeCode, addedFrom, orderId, expDate, transactionForType) {
  let token = await generateLoyalityToken(mobileNo, amount);
  let data = JSON.stringify({
    "customer_mobile": mobileNo,
    "transaction_type": "cr",
    "transaction_amount": amount,
    "transaction_for_type": transactionForType,
    "expiry_date": expDate,
    "order_id": orderId,
    "transaction_id": "",
    "reason": addedFrom,
    "brand": "Wow! Momo",
    "store_code": storeCode,
    "store_name": ""
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/wallet/INSERT_CUSTOMER_WALLET_TNS_ACTION',
    headers: {
      'AuthKey': token,
      'Content-Type': 'application/json'
    },
    data: JSON.parse(data)
  };

  var result = ''
  logger.Logger.mloyalAddPoints(`Wallet money add from : ${addedFrom} for customer mobile ${mobileNo} with request data - ${JSON.stringify(config)}`);
  await axios.request(config).then((response) => {
    result = response.data;
  })
  logger.Logger.mloyalAddPointsResponse(`Wallet payment response for customer mobile : ${mobileNo} with response data - ${JSON.stringify(result)}`);
  return result;
};

async function mloyalRemoveCustomerPointsNew(mobileNo, amount, storeCode, addedFrom, orderId, transactionForType) {
  let token = await generateLoyalityToken(mobileNo, amount);
  let data = JSON.stringify({
    "customer_mobile": mobileNo,
    "transaction_type": "debt",
    "transaction_amount": amount,
    "transaction_for_type": transactionForType,
    "expiry_date": null,
    "order_id": orderId,
    "transaction_id": "",
    "reason": addedFrom,
    "brand": "Wow! Momo",
    "store_code": storeCode,
    "store_name": ""
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/wallet/INSERT_CUSTOMER_WALLET_TNS_ACTION',
    headers: {
      'AuthKey': token,
      'Content-Type': 'application/json'
    },
    data: JSON.parse(data)
  };

  var result = ''
  logger.Logger.mloyalRemovePoints(`Wallet money Remove from : ${addedFrom} for customer mobile ${mobileNo} with request data - ${JSON.stringify(config)}`);
  await axios.request(config).then((response) => {
    result = response.data;
  })
  logger.Logger.mloyalRemovePointsResponse(`Wallet payment response for customer mobile : ${mobileNo} with response data - ${JSON.stringify(result)}`);
  return result;
};

async function mloyalAddCustomerTranstionPoints(mobileNo) {
  let data = JSON.stringify({
    "objClass": {
      "customer_mobile": mobileNo,
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'GET_CUSTOMER_TRANS_INFO',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };

  axios.request(config)
    .then((response) => {
      console.log(JSON.stringify(response.data));
      return response.data;
    })
    .catch((error) => {
      console.log(error);
      return [];
    });
};

async function mloyalCusBrandVisitInfo(cusMobile) {
  var responce = {};
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "objClass": {
      "mobile": cusMobile
    }
  });
  console.log('mloyalUerid ' + mloyalUerid); console.log('mloyalPwd ' + mloyalPwd); console.log('mloyalUrl' + mloyalUrl);
  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'GET_BRAND_VISIT_INFO',
    headers: {
      'userid': mloyalUerid,
      'pwd': mloyalPwd,
      'Content-Type': 'application/json'
    },
    data: data
  };

  let dataResponse = await axios.request(config).then(async (response) => {
    console.log(response.data);
    let as = response.data
    if (typeof response.data.GET_BRAND_VISIT_INFOResult.Success !== 'undefined' && response.data.GET_BRAND_VISIT_INFOResult.Success === true) {
      as = JSON.parse(response.data.GET_BRAND_VISIT_INFOResult.output.response);
      console.log(as.CUSTOMER_DETAILS);
      status = true;
    }
    message = response.data.GET_BRAND_VISIT_INFOResult.message;
    // let result = as.replace(/ /g, "");
    return ({
      status: status,
      data: as,
      message: message
    });
  }).catch((error) => {
    // console.log(error);
    status = false;
    message = 'There have an error';
    data = error;
  });
  return dataResponse;

};

async function mloyalCusBrandVisitInfoNew(cusMobile) {
  var responce = {};
  var resdata = {};
  var status = false;
  var message = '';
  let data = JSON.stringify({
    "customer_mobile": cusMobile
  });
  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/billing/CUSTOMER_BRAND_VISIT_INFO',
    headers: {
      'AuthKey': loyalityAuthKey,
      'Content-Type': 'application/json'
    },
    data: data
  };

  let dataResponse = await axios.request(config).then(async (response) => {
    if (response.data.data.success === true) {
      status = true;
      resdata = response.data.data.visitInfo;
      message = response.data.data.message;
    }
    return ({
      status: status,
      data: resdata,
      message: message
    });
  }).catch((error) => {
    status = false;
    message = 'There have an error';
    data = error;
  });
  return dataResponse;

};

async function generateToken(mobileNo, storeCode, points) {
  let data = JSON.stringify({
    "myRequest": {
      "customer_mobile": mobileNo,
      "store_code": storeCode,
      "customer_points": points
    }
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: mloyalUrl + 'GenerateToken',
    headers: {
      'AuthKey': 'XAZEN04W5N3V7HXDB5X6C7CTU6OKMWWOUSMC',
      'Content-Type': 'application/json'
    },
    data: data
  };
  let responseData = await axios.request(config).then((response) => {
    let data = JSON.parse(JSON.stringify(response.data))
    return data.GenerateTokenResult;
  }).catch((error) => {
    console.log(error);
    return error
  });
  return responseData;
};

async function generateLoyalityToken(mobileNo, points) {
  let data = JSON.stringify({
    "customer_mobile": mobileNo,
    "points": points
  });

  let config = {
    method: 'post',
    maxBodyLength: Infinity,
    url: loyalityUrl + '/token/generateToken',
    headers: {
      'AuthKey': loyalityAuthKey,
      'Content-Type': 'application/json'
    },
    data: JSON.parse(data)
  };
  let responseData = await axios.request(config).then((response) => {
    ;
    let data = response.data.token;
    return data;
  }).catch((error) => {
    return error
  });
  return responseData;
};

async function getCustomerActiveCouponList(customerId, visitCount, cartTotalPrice) {
  let couponDetails = [];
  const currentDate = moment(Date.now()).format('YYYY-MM-DD HH:mm:ss');
  // let initialCouponArray = ['WMEAT500', 'WMEAT1000', 'WMEAT1500', 'WMEAT2000', 'WMEAT2500']
  // if (visitCount < 5) {
  //   const dealcodeDet = await models.dealCode.findAll({
  //     attributes: ['offerFrom', 'offerTo', 'title', 'description', 'dealCode', 'discountType', 'discountValue'],
  //     where: {
  //       status: 'Yes',
  //       dealCode: {
  //         [Op.in]: initialCouponArray
  //       }
  //     }
  //   });
  //   couponDetails = dealcodeDet.map(deal => ({
  //     title: deal.title,
  //     description: deal.description,
  //     couponCode: deal.dealCode,
  //     discountType: deal.discountType,
  //     discountValue: deal.discountValue
  //   }));
  // } else {
  var customerBrandVisitCoupon = await models.brandVisitCoupon.findAll({ attributes: ['title', 'description', 'couponCode', 'createdAt', 'assignDealCode'], where: { customerId: customerId, status: 'Active', assignDate: { [Op.lte]: currentDate }, expDate: { [Op.gte]: currentDate } } });
  if (customerBrandVisitCoupon.length > 0) {
    for (var k = 0; k < customerBrandVisitCoupon.length; k++) {
      let checkdealCode = await models.dealCode.findOne({
        attributes: ['id', 'tagOnApp'],
        where: { status: 'Yes', dealCode: customerBrandVisitCoupon[k].assignDealCode }
      });
      if (checkdealCode) {
        couponDetails.push({
          "title": customerBrandVisitCoupon[k].title,
          "description": customerBrandVisitCoupon[k].description,
          "couponCode": customerBrandVisitCoupon[k].couponCode,
          "dealCode": customerBrandVisitCoupon[k].assignDealCode,
          "discountType": 'fixed',
          "discountValue": 0,
          "tagOnApp": checkdealCode.tagOnApp,
          "createdAt": moment(customerBrandVisitCoupon[k].createdAt).format('YYYY-MM-DD HH:mm:ss'),
          "autoApply": "No"
        })
      }
    }
  }
  var getGenericCoupon = await models.dealCode.findAll({ attributes: ['offerFrom', 'offerTo', 'brandids', 'title', 'description', 'dealCode', 'discountType', 'discountValue', 'channels', 'createdAt', 'autoApply', 'tagOnApp'], where: { generic: 'Yes', status: 'Yes' } });
  if (getGenericCoupon.length > 0) {
    for (var l = 0; l < getGenericCoupon.length; l++) {
      couponDetails.push({
        "title": getGenericCoupon[l].title,
        "description": getGenericCoupon[l].description,
        "couponCode": getGenericCoupon[l].dealCode,
        "dealCode": getGenericCoupon[l].dealCode,
        "discountType": getGenericCoupon[l].discountType,
        "discountValue": getGenericCoupon[l].discountValue,
        "tagOnApp": getGenericCoupon[l].tagOnApp,
        "createdAt": moment(getGenericCoupon[l].createdAt).format('YYYY-MM-DD HH:mm:ss'),
        "autoApply": getGenericCoupon[l].autoApply != null ? getGenericCoupon[l].autoApply : "No"
      })
    }
  }
  let checkAllDiscountCoupon = [];
  if (couponDetails.length > 0) {

    for (var k = 0; k < couponDetails.length; k++) {
      var couponCheck = await dealCodeCheck.dealCodeChecking(couponDetails[k].dealCode, customerId, cartTotalPrice, false)
      if (couponCheck[0].brandChecking == true && couponCheck[0].channelChecking == true && couponCheck[0].storeChecking == true && couponCheck[0].dateTimeChecking == true) {
        let totalOfferData = 0;
        if (couponCheck[0].valid == true) {
          totalOfferData = couponCheck[0].totalOffer;
        }
        checkAllDiscountCoupon.push({
          "title": couponDetails[k].title,
          "description": couponDetails[k].description,
          "couponCode": couponDetails[k].couponCode,
          "discountType": couponDetails[k].discountType,
          "discountValue": couponDetails[k].discountValue,
          "createdAt": moment(couponDetails[k].createdAt).format('YYYY-MM-DD HH:mm:ss'),
          "totalOffer": totalOfferData,
          "tagOnApp": couponDetails[k].tagOnApp,
          "autoApply": couponDetails[k].autoApply
        })
      }
    }
    checkAllDiscountCoupon.sort((a, b) => b.totalOffer - a.totalOffer);
    return checkAllDiscountCoupon;
  } else {
    return [];
  }

};

async function offerFromOfferToCheck(offerFrom, offerTo, currentDate) {
  let isAvaiableOffer = false;
  if (offerFrom != null && offerTo != null) {
    if (moment(offerFrom).format('YYYY-MM-DD HH:mm:ss') <= currentDate && moment(offerTo).format('YYYY-MM-DD HH:mm:ss') >= currentDate) {
      isAvaiableOffer = true
    }
  } else if (offerFrom == null && offerTo != null) {
    if (moment(offerTo).format('YYYY-MM-DD HH:mm:ss') >= currentDate) {
      isAvaiableOffer = true
    }
  } else if (offerFrom != null && offerTo == null) {
    if (moment(offerFrom).format('YYYY-MM-DD HH:mm:ss') <= currentDate) {
      isAvaiableOffer = true
    }
  } else if (offerFrom == null && offerTo == null) {
    isAvaiableOffer = true
  }
  return isAvaiableOffer;
};

async function mloyalCusActiveCouponDetails(cusMobile) {
  try {
    var responce = {};
    var resdata = {};
    var status = false;
    var message = '';
    let data = JSON.stringify({
      "objClass": {
        "customer_mobile": cusMobile
      }
    });
    console.log('mloyalUerid ' + mloyalUerid); console.log('mloyalPwd ' + mloyalPwd); console.log('mloyalUrl' + mloyalUrl);
    let config = {
      method: 'post',
      maxBodyLength: Infinity,
      url: mloyalUrl + 'GET_CUSTOMER_TRANS_INFO',
      headers: {
        'userid': mloyalUerid,
        'pwd': mloyalPwd,
        'Content-Type': 'application/json'
      },
      data: data
    };
    let dataResponse = await axios.request(config).then(async (response) => {
      let as = response.data;
      let couponDetails = [];

      if (typeof response.data.GET_CUSTOMER_TRANS_INFOResult.Success !== 'undefined' && response.data.GET_CUSTOMER_TRANS_INFOResult.Success === true) {
        as = JSON.parse(response.data.GET_CUSTOMER_TRANS_INFOResult.output.response);
        var customerdetails = as.CUSTOMER_DETAILS;
        var couponHistory = as.COUPON_HISTORY;
        status = true;
        if (couponHistory.length > 0) {
          for (var j = 0; j < couponHistory.length; j++) {
            if (couponHistory[j].Status == 'Active' && couponHistory[j].Offer_Description != "") {
              couponDetails.push(couponHistory[j]);
            }
          }
        }
      }
      message = response.data.GET_CUSTOMER_TRANS_INFOResult.message;
      return ({
        status: status,
        data: couponDetails,
        message: message
      });
    }).catch((error) => {
      status = false;
      message = 'There have an error';
      data = error;
    });

    return dataResponse;
  } catch (error) {
    console.error("Error:", error);
    return {
      status: false,
      data: null,
      message: "Internal Server Error"
    }
  }
};

function compareFn(a, b) {
  if (a.BillDate < b.BillDate) {
    return 1;
  } else if (a.BillDate > b.BillDate) {
    return -1;
  }
  // a must be equal to b
  return 0;
};

module.exports = {
  mloyalCusRegistration: mloyalCusRegistration,
  mloyalCusRegistrationNew: mloyalCusRegistrationNew,
  mloyalCusUpdate: mloyalCusUpdate,
  mloyalCusTrnsInfo: mloyalCusTrnsInfo,
  mloyalCusTrnsInfoNew: mloyalCusTrnsInfoNew,
  loyalityClosingBalance: loyalityClosingBalance,
  mloyalPointsValidation: mloyalPointsValidation,
  mloyalPointsValidationNew: mloyalPointsValidationNew,
  mloyalRedeemPoints: mloyalRedeemPoints,
  mloyalRedeemPointsNew: mloyalRedeemPointsNew,
  mloyalPromoCouponValidation: mloyalPromoCouponValidation,
  mloyalPointsRevart: mloyalPointsRevart,
  mloyalCouponRevart: mloyalCouponRevart,
  insertMloyalTrnsInfo: insertMloyalTrnsInfo,
  insertBillingDataAction: insertBillingDataAction,
  insertBillingDataActionNew: insertBillingDataActionNew,
  mloyalAddCustomerPoints: mloyalAddCustomerPoints,
  mloyalAddCustomerTranstionPoints: mloyalAddCustomerTranstionPoints,
  mloyalReversPoints: mloyalReversPoints,
  mloyalReversPointsNew: mloyalReversPointsNew,
  mloyalCouponValidation: mloyalCouponValidation,
  mloyalCusBrandVisitInfo: mloyalCusBrandVisitInfo,
  mloyalCusBrandVisitInfoNew: mloyalCusBrandVisitInfoNew,
  insertPrimeBillingDataAction: insertPrimeBillingDataAction,
  insertPrimeBillingDataActionNew: insertPrimeBillingDataActionNew,
  cancelBilling: cancelBilling,
  mloyalAddCustomerPointsNew: mloyalAddCustomerPointsNew,
  mloyalCusActiveCouponDetails: mloyalCusActiveCouponDetails,
  mloyalCouponRedeemed: mloyalCouponRedeemed,
  getCustomerActiveCouponList: getCustomerActiveCouponList,
  mloyalRemoveCustomerPointsNew: mloyalRemoveCustomerPointsNew
};
