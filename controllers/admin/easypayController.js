const express = require('express');
let ccRedirectFront = process.env.ccRedirectFront;

const easyPayResponce = async (req, res, next) => {
    res.redirect(ccRedirectFront + '?status=Failure' + '&orderNumber=' + responceallparems.order_id + '&orderId=' + responceallparems.merchant_param1 + '&amount=' + Math.abs(responceallparems.amount) + '&paymentType=HDFC&paymentFor=order');
};

module.exports ={
    easyPayResponce
}