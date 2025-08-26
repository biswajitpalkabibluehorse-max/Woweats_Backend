var models = require('../../models');
const easyPay = require("../../helpers/easyPay");


const paymentStatus = async function (req, res, next) {
  const orderId = req.body.orderId;
  const storeId = req.body.storeId;
  const paymentId = req.body.pId;

  if (orderId && orderId != "") {
    var forPaymentDetails = await easyPay.easyPayPaymentStatus(storeId, orderId, paymentId);
    console.log(JSON.stringify(forPaymentDetails));
    return res.status(200).send({ data: forPaymentDetails, errorNode: { errorCode: 0, errorMsg: "No Error" } });
  } else {
    res.status(200).send({ success: false, message: "orderId Id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
  }

};

const checkStoreEligibility = async function (req, res, next) {
  const customerId = req.body.customerId;

  if (customerId && customerId != "") {
    const cartItemCheck = await models.carts.findOne({
      attributes: ['id', 'storeId'], where: { customerId: customerId, status: "Not Executed" },
      include: [
        {
          model: models.stores,
          attributes: ["id", "storeCode"]
        }
      ]
    });

    if (cartItemCheck && cartItemCheck.store && cartItemCheck.store.storeCode != null) {
      const easyDinnerStoreCheck = await models.easyDinnerStore.findOne({ where: { storeCode: cartItemCheck.store.storeCode } });

      if (easyDinnerStoreCheck) {
        res.status(200).send({ success: true, storeEligibile: true, errorNode: { errorCode: 0, errorMsg: "" } });
      } else {
        res.status(200).send({ success: true, storeEligibile: false, errorNode: { errorCode: 0, errorMsg: "" } });
      }
    } else {
      res.status(200).send({ success: false, storeEligibile: false, message: "Cart is empty", errorNode: { errorCode: 1, errorMsg: "Cart is empty" } });
    }
  } else {
    res.status(200).send({ success: false, message: "Customer Id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
  }
};

module.exports = {
  paymentStatus,
  checkStoreEligibility
};
