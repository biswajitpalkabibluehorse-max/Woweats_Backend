var models = require('../../models');
const mloyal = require("../../helpers/mloyal");
const cartHelper = require("../../helpers/cartHelper");
const log = require("../../helpers/logErrorData");
const dealCodeMaster = require("../../helpers/dealCodeMaster");
var Sequelize = require("sequelize");
const Op = Sequelize.Op
const sendOtpSms = require('../../helpers/sendOtpSms');
const moment = require('moment');
const fs = require('fs');
const fastcsv = require('fast-csv');
const path = require('path');

if (!global.alreadyRunning) {
  global.alreadyRunning = new Map();
}

const trnsInfo = async (req, res) => {
  const customerId = req.body.customerId;
  try {
    if (!customerId) {
      res.status(200).send({
        success: false,
        message: "customer Id is required",
        errorNode: {
          errorCode: 1,
          errorMsg: "Error"
        }
      });
    }
    var cusromerCartDetails = await models.customers.findOne({ attributes: ['mobile'], where: { id: customerId } });
    if (cusromerCartDetails && cusromerCartDetails.mobile) {
      mobile = cusromerCartDetails.mobile;
      const transInfo = await mloyal.mloyalCusTrnsInfoNew(mobile, customerId);
      return res.status(200).send({
        data: transInfo,
        errorNode: {
          errorCode: 0,
          errorMsg: "No Error"
        }
      });
    } else {
      res.status(200).send({
        success: false,
        message: "Customer or mobile number not exist",
        errorNode: {
          errorCode: 1, errorMsg: "Error"
        }
      });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/trnsInfo');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const trnsInfoNew = async (req, res) => {
  const customerId = req.body.customerId;
  try {
    if (!customerId) {
      res.status(200).send({
        success: false,
        message: "customer Id is required",
        errorNode: {
          errorCode: 1,
          errorMsg: "Error"
        }
      });
    }
    var cusromerCartDetails = await models.customers.findOne({ attributes: ['mobile'], where: { id: customerId } });
    if (cusromerCartDetails && cusromerCartDetails.mobile) {
      mobile = cusromerCartDetails.mobile;
      const transInfo = await mloyal.mloyalCusTrnsInfoNew(mobile, customerId);
      return res.status(200).send({
        data: transInfo,
        errorNode: {
          errorCode: 0,
          errorMsg: "No Error"
        }
      });
    } else {
      res.status(200).send({
        success: false,
        message: "Customer or mobile number not exist",
        errorNode: {
          errorCode: 1, errorMsg: "Error"
        }
      });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/trnsInfo');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const getWalletClosingBalance = async (req, res) => {
  const customerId = req.body.customerId;
  try {
    if (!customerId) {
      res.status(200).send({
        success: false,
        message: "customer Id is required",
        errorNode: {
          errorCode: 1,
          errorMsg: "Error"
        }
      });
    }
    var cusromerCartDetails = await models.customers.findOne({ attributes: ['mobile'], where: { id: customerId } });
    if (cusromerCartDetails && cusromerCartDetails.mobile) {
      mobile = cusromerCartDetails.mobile;
      const transInfo = await mloyal.loyalityClosingBalance(mobile);
      return res.status(200).send({
        data: transInfo,
        errorNode: {
          errorCode: 0,
          errorMsg: "No Error"
        }
      });
    } else {
      res.status(200).send({
        success: false,
        message: "Customer or mobile number not exist",
        errorNode: {
          errorCode: 1, errorMsg: "Error"
        }
      });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/trnsInfo');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const couponValidation = async (req, res, next) => {
  if (global.alreadyRunning && global.alreadyRunning.get(req.body.customerId)) {
    global.alreadyRunning.delete(req.body.customerId);
    return res.status(200).send({
      success: false,
      message: "You can’t use bonus wallet balance and a coupon together. Remove bonus wallet usage to apply a coupon.",
      errorNode: {
        errorCode: 0,
        errorMsg: "Error"
      }
    })
  }
  global.alreadyRunning.set(req.body.customerId, true);
  try {
    const customerId = req.body.customerId;
    const couponCode = req.body.couponCode;
    const storeCode = req.body.storeCode;
    const type = 0;
    if (customerId && customerId != "") {
      if (couponCode && couponCode != "") {
        const refNo = Math.floor(Math.random() * 899999 + 100000);
        var strRefrenceBillNo = `wm_store_ref_${refNo}`;
        var billAmount = 0;
        var useCoupon = false;
        var cartdata = await cartHelper.cartCalculate(customerId);

        const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, storeId: cartdata.storeId, status: "Not Executed" } });
        if (mloyalApplyPoints) {
          return res.status(200).send({
            success: false,
            message: "You can’t use bonus wallet balance and a coupon together. Remove bonus wallet usage to apply a coupon.",
            errorNode: {
              errorCode: 0,
              errorMsg: "Error"
            }
          });
        }
        let customerOrderDetails = await models.orders.count({
          where: {
            customerId: customerId,
            paymentStatus: 'Done',
            orderStatus: {
              [Op.ne]: 'Cancelled'
            }
          }
        });

        if (customerOrderDetails > 0) {
          useCoupon = true;
        } else if (!mloyalApplyPoints) {
          useCoupon = true;
        }
        if (useCoupon == true) {
          billAmount = cartdata.cartTotalPrice;
          let validateFrom = 'dealCode';
          let dealCode = couponCode;
          const currentDate = new Date();
          let brandVisitCouponDetails = await models.brandVisitCoupon.findOne({ where: { customerId: customerId, couponCode: couponCode, status: "Active", assignDate: { [Op.lte]: currentDate }, expDate: { [Op.gte]: currentDate } } });
          let couponDetails = await models.couponCode.findOne({ where: { couponCode: couponCode, status: "Active" } });
          if (brandVisitCouponDetails && brandVisitCouponDetails.assignDealCode) {
            dealCode = brandVisitCouponDetails.assignDealCode;
            validateFrom = 'brandVisitCoupon';
          } else if (couponDetails && couponDetails.dealCode) {
            dealCode = couponDetails.dealCode;
            validateFrom = 'staticCoupon';
          }
          var discountData = await dealCodeMaster.dealCodeChecking(dealCode, customerId, billAmount, true);
          if (discountData && discountData.length > 0 && discountData[0].success == true && discountData[0].valid == true) {
            var storeId = cartdata.storeId;
            const mloyalApply = await models.mloyalApply.findOne({ where: { storeId: Number(storeId), customerId: customerId, status: "Not Executed" } });
            if (mloyalApply) {
              await models.mloyalApply.update({
                storeId: storeId,
                customerId: customerId,
                strRefrenceBillNo: strRefrenceBillNo,
                storeCode: storeCode,
                coupon: couponCode,
                validateFrom: validateFrom,
                dealCode: dealCode,
                status: "Not Executed"
              }, { where: { id: mloyalApply.id } });
            } else {
              await models.mloyalApply.create({
                storeId: storeId,
                customerId: customerId,
                strRefrenceBillNo: strRefrenceBillNo,
                storeCode: storeCode,
                coupon: couponCode,
                validateFrom: validateFrom,
                dealCode: dealCode,
                status: "Not Executed"
              });
            }
            return res.status(200).send({
              success: true,
              message: 'Coupon applied successfully',
              errorNode: {
                errorCode: 0,
                errorMsg: "Error"
              }
            });
          } else if (discountData && discountData.length > 0 && discountData[0].success == true && discountData[0].valid == false) {
            return res.status(200).send({
              success: false,
              message: discountData[0].message,
              errorNode: {
                errorCode: 0,
                errorMsg: "Error"
              }
            });
          } else {
            return res.status(200).send({
              success: false,
              message: 'Invalid Coupon',
              errorNode: {
                errorCode: 0,
                errorMsg: "Error"
              }
            });
          }
        } else {
          return res.status(200).send({
            success: false,
            message: 'Discount limit reached!',
            errorNode: {
              errorCode: 0,
              errorMsg: "Error"
            }
          });
        }
      } else {
        res.status(200).send({
          success: false,
          message: "coupon Code is required",
          errorNode: {
            errorCode: 1,
            errorMsg: "Error"
          }
        });
      }
    } else {
      res.status(200).send({
        success: false,
        message:
          "Customer id is required",
        errorNode: {
          errorCode: 1,
          errorMsg: "Error"
        }
      });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/couponValidation');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  } finally {
    global.alreadyRunning.delete(req.body.customerId);
  }
};

const couponRemove = async (req, res, next) => {
  try {
    const customerId = req.body.customerId;
    if (customerId && customerId != "") {
      await models.mloyalApply.destroy({
        where: {
          customerId: customerId,
          status: "Not Executed"
        }
      });
      var cartItem = await models.carts.findAll({ where: { customerId: customerId, status: "Not Executed" } });
      if (cartItem && cartItem.length > 0) {
        await models.carts.update({
          isRemovedCoupon: true
        }, { where: { customerId: customerId, status: "Not Executed" } })
      }
      res.status(200).send({ success: true, message: "Coupon remove successfully", errorNode: { errorCode: 0, errorMsg: "" } });
    } else {
      res.status(200).send({ success: false, message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/couponRemove');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const pointsValidationNew = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    const points = req.body.points;
    const storeCode = req.body.storeCode;
    const storeId = req.body.storeId;
    const refNo = Math.floor(Math.random() * 899999 + 100000);
    var refBillNo = `wm_ref_${refNo}`;

    if (customerId && customerId != "") {
      if (storeCode && storeCode != "") {
        if (points || points != "") {
          var mobile = '';
          var cusromerCartDetails = await models.customers.findOne({ where: { id: customerId } });
          if (cusromerCartDetails && cusromerCartDetails.mobile) {
            const mloyalApplyCheck = await models.mloyalApply.findOne({ where: { customerId: customerId, storeId: storeId, status: "Not Executed" } });
            mobile = cusromerCartDetails.mobile;
            const transInfo = await mloyal.loyalityClosingBalance(mobile);
            if (transInfo && transInfo.status == true) {

              const redeemAbleBalance = mloyalApplyCheck ? Number(transInfo.LoyalityRechargeValue) : Number(transInfo.LoyalityPointsValue);

              if (points > redeemAbleBalance) {
                let message = mloyalApplyCheck ? `You can’t use the bonus wallet balance when a coupon is applied. You can use only the recharge balance (₹${redeemAbleBalance.toFixed(2)}).` : `Insufficient wallet balance. You can use up to ₹${redeemAbleBalance.toFixed(2)} from your wallet.`;
                return res.status(200).send({ success: false, message: message, errorNode: { errorCode: 1, errorMsg: "Error" } });
              }
              const poinpointvalidation = await mloyal.mloyalPointsValidationNew(mobile, points, storeCode);
              if (poinpointvalidation.status == true) {
                const mloyalApplyPointsCheck = await models.mloyalApplyPoints.findOne({ where: { storeId: storeId, customerId: customerId, status: "Not Executed" } });

                if (mloyalApplyPointsCheck) {
                  await models.mloyalApplyPoints.update({
                    storeId: storeId,
                    customerId: customerId,
                    storeCode: storeCode,
                    points: points,
                    refBillNo: refBillNo,
                    status: "Not Executed"
                  }, { where: { id: mloyalApplyPointsCheck.id } });
                } else {
                  await models.mloyalApplyPoints.create({
                    storeId: storeId,
                    customerId: customerId,
                    storeCode: storeCode,
                    points: points,
                    refBillNo: refBillNo,
                    status: "Not Executed"
                  });
                }
              }
              return res.status(200).send({ success: true, data: "", message: 'Wallet applied successfully.' });
            } else {
              return res.status(200).send({ success: false, message: "Customer not found in Mloyal", errorNode: { errorCode: 1, errorMsg: "Error" } });
            }
          } else {
            return res.status(200).send({ success: false, message: "Customer not found in Mloyal", errorNode: { errorCode: 1, errorMsg: "Error" } });
          }
        } else {
          return res.status(200).send({ success: false, message: "Points is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
        }
      } else {
        return res.status(200).send({ success: false, message: "Store Code is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
      }
    } else {
      return res.status(200).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/pointsValidation');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const pointsValidation = async (req, res) => {
  if (global.alreadyRunning && global.alreadyRunning.get(req.body.customerId)) {
    global.alreadyRunning.delete(req.body.customerId);
    return res.status(200).send({
      success: false,
      message: "You can’t use the bonus wallet balance when a coupon is applied.",
      errorNode: {
        errorCode: 0,
        errorMsg: "Error"
      }
    })
  }
  global.alreadyRunning.set(req.body.customerId, true);
  try {
    const customerId = req.body.customerId;
    const points = req.body.points;
    const storeCode = req.body.storeCode;
    const storeId = req.body.storeId;
    const refNo = Math.floor(Math.random() * 899999 + 100000);
    var refBillNo = `wm_ref_${refNo}`;

    if (customerId && customerId != "") {
      if (storeCode && storeCode != "") {
        if (points || points != "") {
          var mobile = '';
          var cusromerCartDetails = await models.customers.findOne({ where: { id: customerId } });
          if (cusromerCartDetails && cusromerCartDetails.mobile) {
            const mloyalApplyCheck = await models.mloyalApply.findOne({ where: { customerId: customerId, storeId: storeId, status: "Not Executed" } });
            mobile = cusromerCartDetails.mobile;
            const transInfo = await mloyal.loyalityClosingBalance(mobile);
            if (transInfo && transInfo.status == true) {
              let visitCount = 1;
              if (cusromerCartDetails && cusromerCartDetails.referredBy != '' && cusromerCartDetails.referredBy != null) {
                var refererDetails = await models.customers.findOne({ where: { id: cusromerCartDetails.referredBy } });
                if (refererDetails && (refererDetails.referralCode == 'TAAZATV' || refererDetails.id == 1)) {
                  let customerOrderDetails = await models.orders.count({
                    where: {
                      customerId: customerId,
                      paymentStatus: 'Done',
                      orderStatus: {
                        [Op.or]: ['Order Delivered', 'dispatched', 'completed']
                      }
                    }
                  });
                  visitCount = customerOrderDetails;
                }
              }
              let redeemAbleBalance = 0;
              if (mloyalApplyCheck) {
                redeemAbleBalance = Number((transInfo.LoyalityRechargeValue).toFixed(2));
              } else if (visitCount === 0) {
                redeemAbleBalance = 100;
              } else {
                redeemAbleBalance = Number((transInfo.LoyalityPointsValue).toFixed(2));
              }
              let applyPoints = 0;
              let message = "";
              if (points > redeemAbleBalance) {
                if (mloyalApplyCheck) {
                  message = `You can’t use the bonus wallet balance when a coupon is applied. You can use only the recharge balance (₹${redeemAbleBalance.toFixed(2)}).`;
                  applyPoints = redeemAbleBalance;
                } else if (visitCount === 0) {
                  message = `You can’t use the total bonus wallet balance in the first order. You can use only ₹${redeemAbleBalance.toFixed(2)}.`;
                  applyPoints = redeemAbleBalance;
                } else {
                  message = `Insufficient wallet balance`;
                }
              } else {
                applyPoints = points;
                message = 'Successfully Wallet Applied';
              }
              if (applyPoints <= 0) {
                return res.status(200).send({ success: false, message: message, errorNode: { errorCode: 1, errorMsg: "Error" } });
              }
              const poinpointvalidation = await mloyal.mloyalPointsValidationNew(mobile, applyPoints, storeCode);

              if (poinpointvalidation.status == true) {
                const mloyalApplyPointsCheck = await models.mloyalApplyPoints.findOne({ where: { storeId: storeId, customerId: customerId, status: "Not Executed" } });

                if (mloyalApplyPointsCheck) {
                  await models.mloyalApplyPoints.update({
                    storeId: storeId,
                    customerId: customerId,
                    storeCode: storeCode,
                    points: applyPoints,
                    refBillNo: refBillNo,
                    status: "Not Executed"
                  }, { where: { id: mloyalApplyPointsCheck.id } });
                } else {
                  await models.mloyalApplyPoints.create({
                    storeId: storeId,
                    customerId: customerId,
                    storeCode: storeCode,
                    points: applyPoints,
                    refBillNo: refBillNo,
                    status: "Not Executed"
                  });
                }
              }
              return res.status(200).send({ success: true, message: message });
            } else {
              return res.status(200).send({ success: false, message: "Customer not found in Mloyal", errorNode: { errorCode: 1, errorMsg: "Error" } });
            }
          } else {
            return res.status(200).send({ success: false, message: "Customer not found in Mloyal", errorNode: { errorCode: 1, errorMsg: "Error" } });
          }
        } else {
          return res.status(200).send({ success: false, message: "Points is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
        }
      } else {
        return res.status(200).send({ success: false, message: "Store Code is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
      }
    } else {
      return res.status(200).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/pointsValidation');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  } finally {
    global.alreadyRunning.delete(req.body.customerId);
  }
};

const pointsRedeem = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    const storeId = req.body.storeId;
    const points = req.body.points;
    const storeCode = req.body.storeCode;

    if (customerId && customerId != "") {
      if (points || points != "") {
        const refNo = Math.floor(Math.random() * 899999 + 100000);
        var refBillNo = `wm_ref_${refNo}`;
        var billAmount = 0;
        var mobile = '';
        var cusromerCartDetails = await models.customers.findOne({ where: { id: customerId } });
        if (cusromerCartDetails && cusromerCartDetails.mobile) {
          mobile = cusromerCartDetails.mobile;
          // const pointCheck = await mloyal.mloyalRedeemPointsNew(mobile, points, refBillNo, storeCode);

          if (pointCheck.status == true) {
            const mloyalApply = await models.mloyalApplyPoints.findOne({ where: { storeId: storeId, customerId: customerId, status: "Not Executed" } });
            if (mloyalApply) {
              await models.mloyalApplyPoints.update({
                storeId: storeId,
                customerId: customerId,
                storeCode: storeCode,
                points: points,
                refBillNo: refBillNo,
                status: "Not Executed"
              }, { where: { id: mloyalApply.id } });
            } else {
              await models.mloyalApplyPoints.create({
                storeId: storeId,
                customerId: customerId,
                storeCode: storeCode,
                points: points,
                refBillNo: refBillNo,
                status: "Not Executed"
              });
            }
            return res.status(200).send(pointCheck);
          } else {
            return res.status(200).send(pointCheck);
          }
        } else {
          res.status(200).send({ success: false, message: "Customer not found in Mloyal", errorNode: { errorCode: 1, errorMsg: "Error" } });
        }
      } else {
        res.status(200).send({ success: false, message: "Points is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
      }
    } else {
      res.status(200).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/pointsRedeem');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }

};

const pointsRedeemNew = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    const storeId = req.body.storeId;
    const points = req.body.points;
    const storeCode = req.body.storeCode;

    if (customerId && customerId != "") {
      if (points || points != "") {
        const refNo = Math.floor(Math.random() * 899999 + 100000);
        var refBillNo = `wm_ref_${refNo}`;
        var billAmount = 0;
        var mobile = '';
        var cusromerCartDetails = await models.customers.findOne({ where: { id: customerId } });
        if (cusromerCartDetails && cusromerCartDetails.mobile) {
          mobile = cusromerCartDetails.mobile;
          // const pointCheck = await mloyal.mloyalRedeemPointsNew(mobile, points, refBillNo, storeCode);

          if (pointCheck.status == true) {
            const mloyalApply = await models.mloyalApplyPoints.findOne({ where: { storeId: storeId, customerId: customerId, status: "Not Executed" } });
            if (mloyalApply) {
              await models.mloyalApplyPoints.update({
                storeId: storeId,
                customerId: customerId,
                storeCode: storeCode,
                points: points,
                refBillNo: refBillNo,
                status: "Not Executed"
              }, { where: { id: mloyalApply.id } });
            } else {
              await models.mloyalApplyPoints.create({
                storeId: storeId,
                customerId: customerId,
                storeCode: storeCode,
                points: points,
                refBillNo: refBillNo,
                status: "Not Executed"
              });
            }
            return res.status(200).send(pointCheck);
          } else {
            return res.status(200).send(pointCheck);
          }
        } else {
          res.status(200).send({ success: false, message: "Customer not found in Mloyal", errorNode: { errorCode: 1, errorMsg: "Error" } });
        }
      } else {
        res.status(200).send({ success: false, message: "Points is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
      }
    } else {
      res.status(200).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/pointsRedeem');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }

};

const revarsePoint = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    const storeId = req.body.storeId;

    if (customerId && customerId != "") {
      if (storeId || storeId != "") {
        var mobile = '';
        var customerCartDetails = await models.customers.findOne({ where: { id: customerId } });
        if (customerCartDetails && customerCartDetails.mobile) {
          mobile = customerCartDetails.mobile;
          var customerPointsDetails = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, storeId: storeId, status: 'Not Executed' } });
          if (customerPointsDetails) {
            await models.mloyalApplyPoints.update({
              status: "Removed"
            }, { where: { id: customerPointsDetails.id } }).then(async function (response) {
              return res.status(200).send({ success: true, message: "Wallet Successfully Removed" });
            });
          } else {
            res.status(200).send({ success: false, message: "Your another transaction is currently in progress.", errorNode: { errorCode: 1, errorMsg: "Error" } });
          }
        } else {
          res.status(200).send({ success: false, message: "Customer not found in Mloyal", errorNode: { errorCode: 1, errorMsg: "Error" } });
        }
      } else {
        res.status(200).send({ success: false, message: "Store Id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
      }
    } else {
      res.status(200).send({ success: false, message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/revarsePoint');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const revarsePointNew = async (req, res, next) => {
  try {
    const customerId = req.body.customerId;
    const storeId = req.body.storeId;


    if (customerId && customerId != "") {
      if (storeId || storeId != "") {
        var mobile = '';
        var customerCartDetails = await models.customers.findOne({ where: { id: customerId } });
        if (customerCartDetails && customerCartDetails.mobile) {
          mobile = customerCartDetails.mobile;
          var customerPointsDetails = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, storeId: storeId, status: 'Not Executed' } });
          if (customerPointsDetails) {
            await models.mloyalApplyPoints.update({
              status: "Removed"
            }, { where: { id: customerPointsDetails.id } }).then(async function (response) {
              return res.status(200).send({ success: true, data: "", message: "Removed" });
            });
          } else {
            res.status(200).send({ success: false, message: "Your another transaction is currently in progress.", errorNode: { errorCode: 1, errorMsg: "Error" } });
          }
        } else {
          res.status(200).send({ success: false, message: "Customer not found in Mloyal", errorNode: { errorCode: 1, errorMsg: "Error" } });
        }
      } else {
        res.status(200).send({ success: false, message: "Store Id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
      }
    } else {
      res.status(200).send({ success: false, message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/revarsePoint');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const passcodeVerification = async (req, res, next) => {
  try {
    const customerId = req.body.customerId;
    const passCode = req.body.passCode;
    const couponCode = req.body.couponCode;
    if (customerId && customerId != "") {
      if (passCode && passCode != "") {
        const type = 1;
        var strRefrenceBillNo = '';
        var billAmount = 0;
        var mobile = '';
        var cartdata = await cartHelper.cartCalculate(customerId);
        var storeId = cartdata.storeId;
        var storedetails = await models.stores.findOne({ attributes: ['refId'], where: { id: storeId } });
        billAmount = cartdata.cartTotalPrice;
        var cusromerCartDetails = await models.customers.findOne({ where: { id: customerId } });
        if (cusromerCartDetails && cusromerCartDetails.mobile) {
          mobile = cusromerCartDetails.mobile;
          var couponDetails = await models.mloyalApply.findOne({ where: { customerId: customerId, passcode: passCode, status: "Not Executed" } });

          if (couponDetails) {
            await models.mloyalApply.update({
              coupon: couponCode,
              offerName: transInfo.data.offer_name,
              value: Number(transInfo.data.coupon_value),
              valueType: transInfo.data.value_type
            }, { where: { id: couponDetails.id } }).then(async (value) => {
              var data1 = await models.mloyalApply.findOne({ where: { id: value.id } });
              res.status(200).send({ success: true, message: "Coupon applied", data: data1, errorNode: { errorCode: 0, errorMsg: "Error" } });
            });
          } else {
            res.status(200).send({ success: false, message: "Verification faild", data: [], errorNode: { errorCode: 1, errorMsg: "Error" } });
          }
        } else {
          res.status(200).send({ success: false, message: "Customer not found in Mloyal", errorNode: { errorCode: 1, errorMsg: "Error" } });
        }

      } else {
        res.status(200).send({ success: false, message: "Order Id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
      }
    } else {
      res.status(200).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/passcodeVerification');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const addPoints = async (req, res, next) => {
  try {
    const mobileNo = req.body.mobileNo;
    const storeCode = req.body.storeCode;
    const amount = req.body.amount;

    return res.status(200).send({ data: transInfo, errorNode: { errorCode: 0, errorMsg: "No Error" } });
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/addPoints');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }

};

const brandVisitInfo = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    if (customerId && customerId != "") {
      var cusromerCartDetails = await models.customers.findOne({ where: { id: customerId } });
      if (cusromerCartDetails && cusromerCartDetails.mobile) {
        mobile = cusromerCartDetails.mobile;
        let transInfo = await mloyal.mloyalCusBrandVisitInfoNew(mobile);
        let dataArr = [];
        if (transInfo && transInfo.status == true && transInfo.data.Table && transInfo.data.Table.length > 0) {
          let mloyalVisitCount = transInfo.data.Table[0].Total_Visit;
          let itemArr = [];
          let visitAway = 0;
          var offerDetails = await models.visitedOffer.findAll({ attributes: ['id', 'brandId', 'title', 'visitCount', 'description'], where: { status: 'Yes', brandId: 1 } });
          if (offerDetails && offerDetails.length > 0) {
            for (var k = 0; k < offerDetails.length; k++) {
              if (Number(mloyalVisitCount) != 0 && (offerDetails[k].visitCount <= Number(mloyalVisitCount))) {
                var customerBrandVisitCoupon = await models.brandVisitCoupon.findOne({ where: { customerId: customerId, visitCount: offerDetails[k].visitCount } });
                if (customerBrandVisitCoupon) {
                  itemArr.push({
                    "id": offerDetails[k].id,
                    "brandId": offerDetails[k].brandId,
                    "title": customerBrandVisitCoupon.title,
                    "visitCount": offerDetails[k].visitCount,
                    "description": customerBrandVisitCoupon.description,
                    "couponCode": customerBrandVisitCoupon.couponCode,
                    "isActiveOffer": true
                  });
                } else {
                  itemArr.push({
                    "id": offerDetails[k].id,
                    "brandId": offerDetails[k].brandId,
                    "title": offerDetails[k].title,
                    "visitCount": offerDetails[k].visitCount,
                    "description": offerDetails[k].description,
                    "isActiveOffer": true
                  });
                }
              } else {
                itemArr.push({
                  "id": offerDetails[k].id,
                  "brandId": offerDetails[k].brandId,
                  "title": offerDetails[k].title,
                  "visitCount": offerDetails[k].visitCount,
                  "description": offerDetails[k].description,
                  "isActiveOffer": false
                });
                if (visitAway == 0) {
                  visitAway = offerDetails[k].visitCount - Number(mloyalVisitCount);
                }
              }
            }
          }
          dataArr.push({
            "mloyalVisitCount": mloyalVisitCount,
            "massage": `You are ${visitAway} visits away`,
            "offerDetails": itemArr
          });
        } else {
          let itemArr = [];
          let visitAway = 0;
          dataArr.push({
            "mloyalVisitCount": 0,
            "massage": `You are ${visitAway} visits away`,
            "offerDetails": itemArr
          })
        }
        return res.status(200).send({
          data: dataArr,
          errorNode: {
            errorCode: 0,
            errorMsg: "No Error"
          }
        });
      } else {
        res.status(200).send({
          success: false,
          message: "Customer or mobile number not exist",
          errorNode: {
            errorCode: 1,
            errorMsg: "Error"
          }
        });
      }
    } else {
      res.status(200).send({
        success: false,
        message: "customer Id is required",
        errorNode: {
          errorCode: 1,
          errorMsg: "Error"
        }
      });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/brandVisitInfo');
    return res.status(500).send({
      success: false,
      message: "Internal server error",
      errorNode: {
        errorCode: 1,
        errorMsg: error.message
      }
    });
  }
};

const brandVisitInfoNew = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    if (customerId && customerId != "") {
      var cusromerCartDetails = await models.customers.findOne({ where: { id: customerId } });
      if (cusromerCartDetails && cusromerCartDetails.mobile) {
        mobile = cusromerCartDetails.mobile;
        let transInfo = await mloyal.mloyalCusBrandVisitInfoNew(mobile);
        let dataArr = [];
        if (transInfo && transInfo.status == true && transInfo.data.Table && transInfo.data.Table.length > 0) {
          let mloyalVisitCount = transInfo.data.Table[0].Total_Visit;
          let itemArr = [];
          let visitAway = 0;
          var offerDetails = await models.visitedOffer.findAll({ attributes: ['id', 'brandId', 'title', 'visitCount', 'description'], where: { status: 'Yes', brandId: 1 } });
          if (offerDetails && offerDetails.length > 0) {
            for (var k = 0; k < offerDetails.length; k++) {
              if (Number(mloyalVisitCount) != 0 && (offerDetails[k].visitCount <= Number(mloyalVisitCount))) {
                var customerBrandVisitCoupon = await models.brandVisitCoupon.findOne({ where: { customerId: customerId, visitCount: offerDetails[k].visitCount } });
                if (customerBrandVisitCoupon) {
                  itemArr.push({
                    "id": offerDetails[k].id,
                    "brandId": offerDetails[k].brandId,
                    "title": customerBrandVisitCoupon.title,
                    "visitCount": offerDetails[k].visitCount,
                    "description": customerBrandVisitCoupon.description,
                    "couponCode": customerBrandVisitCoupon.couponCode,
                    "isActiveOffer": true
                  });
                } else {
                  itemArr.push({
                    "id": offerDetails[k].id,
                    "brandId": offerDetails[k].brandId,
                    "title": offerDetails[k].title,
                    "visitCount": offerDetails[k].visitCount,
                    "description": offerDetails[k].description,
                    "isActiveOffer": true
                  });
                }
              } else {
                itemArr.push({
                  "id": offerDetails[k].id,
                  "brandId": offerDetails[k].brandId,
                  "title": offerDetails[k].title,
                  "visitCount": offerDetails[k].visitCount,
                  "description": offerDetails[k].description,
                  "isActiveOffer": false
                });
                if (visitAway == 0) {
                  visitAway = offerDetails[k].visitCount - Number(mloyalVisitCount);
                }
              }
            }
          }
          dataArr.push({
            "mloyalVisitCount": mloyalVisitCount,
            "massage": `You are ${visitAway} visits away`,
            "offerDetails": itemArr
          });
        } else {
          let itemArr = [];
          let visitAway = 0;
          dataArr.push({
            "mloyalVisitCount": 0,
            "massage": `You are ${visitAway} visits away`,
            "offerDetails": itemArr
          })
        }
        return res.status(200).send({
          data: dataArr,
          errorNode: {
            errorCode: 0,
            errorMsg: "No Error"
          }
        });
      } else {
        res.status(200).send({
          success: false,
          message: "Customer or mobile number not exist",
          errorNode: {
            errorCode: 1,
            errorMsg: "Error"
          }
        });
      }
    } else {
      res.status(200).send({
        success: false,
        message: "customer Id is required",
        errorNode: {
          errorCode: 1,
          errorMsg: "Error"
        }
      });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/brandVisitInfo');
    return res.status(500).send({
      success: false,
      message: "Internal server error",
      errorNode: {
        errorCode: 1,
        errorMsg: error.message
      }
    });
  }
};

const addCustomerVisitCount = async () => {
  try {
    var customerDetails = await models.customers.findAll({ attributes: ['id', 'mobile'], where: { status: 'Yes' } });
    if (customerDetails.length > 0) {
      for (var i = 0; i < customerDetails.length; i++) {
        if (customerDetails[i].mobile) {
          let transInfo = await mloyal.mloyalCusBrandVisitInfoNew(customerDetails[i].mobile);
          if (transInfo && transInfo.status == true && transInfo.data.Table && transInfo.data.Table.length > 0) {
            let visitCount = Number(transInfo.data.Table[0].Total_Visit);
            await models.customers.update({
              visitCount: visitCount
            }, { where: { id: customerDetails[i].id } });
          } else {
            await models.customers.update({
              visitCount: 0
            }, { where: { id: customerDetails[i].id } });
          }
        }
      }
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/brandVisitInfo');
  }
};

const assignVisitedCoupon = async (customerIds) => {
  try {
    var customerDetails = await models.customers.findAll({ attributes: ['id', 'mobile', 'visitCount'], where: { id: { [Op.in]: customerIds }, status: 'Yes', visitCount: { [Op.gte]: 5 } } });
    if (customerDetails.length > 0) {
      for (var i = 0; i < customerDetails.length; i++) {
        if (customerDetails[i].mobile && customerDetails[i].visitCount != null && customerDetails[i].visitCount > 0) {
          var brandVisitCouponDetails = await models.brandVisitCoupon.findAll({ attributes: ['id', 'visitCount'], where: { customerId: customerDetails[i].id } });
          let visitOfferCount = 0;
          let assignDealCode = '';
          if (brandVisitCouponDetails.length > 0) {
            let visitOfferArr = brandVisitCouponDetails.map(row => row.visitCount);
            if (customerDetails[i].visitCount >= 18) {
              if (!visitOfferArr.includes(18)) {
                visitOfferCount = 18;
                assignDealCode = 'WMEAT004';
              }
            } else if (customerDetails[i].visitCount >= 14) {
              if (!visitOfferArr.includes(14)) {
                visitOfferCount = 14;
                assignDealCode = 'WMEAT003';
              }
            } else if (customerDetails[i].visitCount >= 10) {
              if (!visitOfferArr.includes(10)) {
                visitOfferCount = 10;
                assignDealCode = 'WMEAT002';
              }
            } else if (customerDetails[i].visitCount >= 5) {
              if (!visitOfferArr.includes(5)) {
                visitOfferCount = 5;
                assignDealCode = 'WMEAT001';
              }
            }
          } else {
            if (customerDetails[i].visitCount >= 18) {
              visitOfferCount = 18;
              assignDealCode = 'WMEAT004';
            } else if (customerDetails[i].visitCount >= 14) {
              visitOfferCount = 14;
              assignDealCode = 'WMEAT003';
            } else if (customerDetails[i].visitCount >= 10) {
              visitOfferCount = 10;
              assignDealCode = 'WMEAT002';
            } else if (customerDetails[i].visitCount >= 5) {
              visitOfferCount = 5;
              assignDealCode = 'WMEAT001';
            }
          }
          if (visitOfferCount > 0 && assignDealCode != '') {
            let couponCode = await generateCouponCode('WM', 4, `BV${visitOfferCount}`)
            var currentDate = new Date();
            var expDate = moment(currentDate).add(30, 'days')
            await models.brandVisitCoupon.create({
              customerId: customerDetails[i].id,
              title: 'Get any dish free across all brands',
              description: 'Get any dish free across all brands',
              couponCode: couponCode,
              assignDealCode: assignDealCode,
              visitCount: visitOfferCount,
              assignDate: new Date(),
              expDate: expDate,
              status: 'Active'
            });
            let countryCode = '+91'
            if (visitOfferCount == 5) {
              let message = `Boom! You’ve just completed your 5th visit on Wow! Use code: ${couponCode}, Valid for 30days for a FREE dish across all brands on the Wow! Eats app. Questions? Ring us at 9836198361. T%26C* Download App : https://vm.ltd/WowEat/Wcipqf`
              sendOtpSms(countryCode, customerDetails[i].mobile, message);
            } else if (visitOfferCount == 10) {
              let message = `You did it! Your 10th visit on the Wow! is complete! Grab a FREE dish with code ${couponCode},Valid for 30days across all brands on the Wow! Eats app. For any queries, give us a call at 9836198361! T%26C* Download App : https://vm.ltd/WowEat/Wcipqf`
              sendOtpSms(countryCode, customerDetails[i].mobile, message);
            } else if (visitOfferCount == 14) {
              let message = `You’ve hit a milestone! 14th visit completed. Here's a special treat: a FREE dish with code ${couponCode}!,Valid for 30days on all brands via the Wow! Eats app. For assistance, call us at 9836198361! T%26C* Download App : https://vm.ltd/WowEat/Wcipqf`
              sendOtpSms(countryCode, customerDetails[i].mobile, message);
            } else if (visitOfferCount == 18) {
              let message = `You're on fire! You've just completed your 18th visit with Wow! Use the code ${couponCode} Valid for 30days for a FREE dish on us! Exclusively on the Wow! Eats app. Need help? Call us at 9836198361. Enjoy! T%26C* Download App : https://vm.ltd/WowEat/Wcipqf`
              sendOtpSms(countryCode, customerDetails[i].mobile, message);
            }
          }
        }
      }
    }
  } catch (error) {
    await log.errorInformationLog(error, 'mloyalController/brandVisitInfo');
  }
};

const mloyalPointUpdate = async (req, res) => {
  const limit = req.body.limit ? req.body.limit : 10;
  let customerDetails = await models.customers.findAll({
    attributes: ['id', 'mobile'],
    where: {
      useNewLoyality: 'Yes'
    },
    limit: limit,
    order: [['id', 'ASC']]
  });
  if (customerDetails && customerDetails.length > 0) {
    for (var k = 0; k < customerDetails.length; k++) {
      let customermloyalinfo = await mloyal.mloyalCusTrnsInfoNew(customerDetails[k].mobile, customerDetails[k].id);
      const loyaltyPointsValue = (customermloyalinfo && customermloyalinfo.status && customermloyalinfo.data) ? customermloyalinfo.data.customerdetails[0].LoyalityPointsValue : 0;
      if (customermloyalinfo && customermloyalinfo.status == true && customermloyalinfo.data) {
        await models.customers.update({
          mloyalClosingBalance: loyaltyPointsValue,
        }, { where: { id: customerDetails[k].id } });
      }
    }
  }
  return res.status(200).send({
    success: true,
    errorNode: {
      errorCode: 0,
      errorMsg: "No Error"
    }
  });
};

const updatePointsFromCSV = async (req, res) => {
  const platform = 'Mobile';
  const storeCode = 'MOB_001';
  try {
    const csvFilePath = path.join(__dirname, '../../public/customerData.csv');
    const csvData = await readCSV(csvFilePath);
    for (var i = 0; i < csvData.length; i++) {
      const customerId = Number(csvData[i].id);
      const mloyalClosingBalance = csvData[i].mloyalClosingBalance != 'NULL' ? Math.abs(csvData[i].mloyalClosingBalance) : 0
      var cusromerDetails = await models.customers.findOne({ where: { id: customerId } });
      if (cusromerDetails && cusromerDetails.fullName != '' && (cusromerDetails.useNewLoyality == null || cusromerDetails.useNewLoyality == 'No')) {
        await mloyal.mloyalCusRegistrationNew(cusromerDetails, storeCode, platform);
        const mloyalClosingBalanceTemp = (cusromerDetails.mloyalClosingBalance != null && cusromerDetails.mloyalClosingBalance > 0) ? cusromerDetails.mloyalClosingBalance : mloyalClosingBalance
        if (mloyalClosingBalanceTemp && mloyalClosingBalanceTemp != null && Number(mloyalClosingBalanceTemp) > 0) {
          let expiryDate = moment().add(30, 'days').format('YYYY-MM-DD');
          await mloyal.mloyalAddCustomerPointsNew(cusromerDetails.mobile, Math.abs(mloyalClosingBalanceTemp), storeCode, 'Previous Balance', null, expiryDate, 'Previous Balance');
        }
        await models.customers.update({
          useNewLoyality: 'Yes',
          mloyalClosingBalance: Math.abs(mloyalClosingBalanceTemp),
        }, { where: { id: cusromerDetails.id } });
      }
    };
    return res.status(200).send({
      success: true,
      errorNode: {
        errorCode: 0,
        errorMsg: "No Error"
      }
    });
  } catch (error) {
    console.error('Error reading the CSV file or updating the database:', error);
  }
};

const updatePointsFromCustomerData = async (req, res) => {
  const platform = 'Mobile';
  const storeCode = 'MOB_001';
  try {
    let customerDetails = await models.customers.findAll({
      where: {
        useNewLoyality: 'No',
        fullName: {
          [Op.ne]: ''
        }
      }
    });
    var assignPoints = 100;
    let expiryDate = null;
    let checkExpiry = await models.walletLifecycleConfig.findOne({ where: { transactionType: 'Welcome Bonus' } });
    if (checkExpiry && checkExpiry.expDays && checkExpiry.expDays > 0) {
      expiryDate = moment().add(checkExpiry.expDays, 'days').format('YYYY-MM-DD');
    }
    for (var i = 0; i < customerDetails.length; i++) {
      await mloyal.mloyalCusRegistrationNew(customerDetails[i], storeCode, platform);
      await mloyal.mloyalAddCustomerPointsNew(customerDetails[i].mobile, assignPoints, storeCode, 'Welcome Bonus', null, expiryDate, 'Welcome Bonus');
      await models.customers.update({
        useNewLoyality: 'Yes',
        mloyalClosingBalance: assignPoints,
      }, { where: { id: customerDetails[i].id } });
    };
    return res.status(200).send({
      success: true,
      errorNode: {
        errorCode: 0,
        errorMsg: "No Error"
      }
    });
  } catch (error) {
    console.error('Error reading the CSV file or updating the database:', error);
  }
};

const insertCustomerOrderData = async (req, res) => {
  const limit = req.body.limit ? req.body.limit : 10;
  try {
    let customerDetails = await models.customers.findAll({
      where: {
        useNewLoyality: 'Yes',
        visitCount: null
      },
      limit: limit
    });
    for (var i = 0; i < customerDetails.length; i++) {
      let orderDetails = await models.orders.findAll({
        where: {
          customerId: customerDetails[i].id,
          paymentStatus: 'Done',
          orderStatus: {
            [Op.ne]: 'Cancelled'
          }
        }
      });
      if (orderDetails.length > 0) {
        for (var k = 0; k < orderDetails.length; k++) {
          await mloyal.insertBillingDataActionNew(orderDetails[k].id, orderDetails[k].storeId, customerDetails[i].fullName, customerDetails[i].email, customerDetails[i].mobile);
        }
      }
      await models.customers.update({
        visitCount: orderDetails.length
      }, { where: { id: customerDetails[i].id } });
    };
    return res.status(200).send({
      success: true,
      errorNode: {
        errorCode: 0,
        errorMsg: "No Error"
      }
    });
  } catch (error) {
    console.error('Error reading the CSV file or updating the database:', error);
  }
};

const readCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const data = [];
    fs.createReadStream(filePath)
      .pipe(fastcsv.parse({ headers: true, skipEmptyLines: true }))
      .on('data', (row) => {
        data.push(row); // Collect the rows from the CSV
      })
      .on('end', () => {
        resolve(data); // Resolve with the parsed data
      })
      .on('error', (err) => {
        reject(err); // Reject on error
      });
  });
};

async function generateCouponCode(codePrefix, codeLength, codeSuffix) {
  let chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let generatedCode = '';
  for (let j = 0; j < codeLength; j++) {
    generatedCode += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  codeCodeData = codePrefix + generatedCode + codeSuffix;
  return codeCodeData;
};


module.exports = {
  trnsInfo,
  trnsInfoNew,
  getWalletClosingBalance,
  couponValidation,
  couponRemove,
  pointsValidation,
  pointsValidationNew,
  pointsRedeem,
  pointsRedeemNew,
  revarsePoint,
  revarsePointNew,
  passcodeVerification,
  addPoints,
  brandVisitInfo,
  brandVisitInfoNew,
  addCustomerVisitCount,
  assignVisitedCoupon,
  mloyalPointUpdate,
  updatePointsFromCSV,
  updatePointsFromCustomerData,
  insertCustomerOrderData
};