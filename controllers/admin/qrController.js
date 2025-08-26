const express = require('express');
let ccRedirectFront = process.env.ccRedirectFront;
const log = require("../../helpers/logErrorData");

const qrPaymentResponce = async (req, res, next) => {
  try {
    if (req.body) {
      let data = JSON.parse(req.body);
      if (data && data.Message) {
        var data2 = JSON.parse(data.Message);
        if (data2 && data2.status && data2.status.status == 'SUCCESS') {
          res.redirect(ccRedirectFront + '?status=' + 'Success' + '&orderNumber=' + data2.sellerOrderId + '&orderId=' + data2.sellerOrderId + '&amount=' + Math.abs(data2.orderTotalAmount) + '&paymentType=QRPAYMENT&paymentFor=order');
        }
      }
    }
  } catch {
    await log.errorInformationLog(error, 'qrController/qrPaymentResponce');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

module.exports = {
  qrPaymentResponce
};