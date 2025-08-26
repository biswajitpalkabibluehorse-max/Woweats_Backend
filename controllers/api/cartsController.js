var models = require("../../models");
var Sequelize = require("sequelize");
const Op = Sequelize.Op;
const storeDistancehp = require("../../helpers/storeDistance");
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
const log = require("../../helpers/logErrorData");
const moment = require('moment');
const mloyal = require("../../helpers/mloyal");
const dealCodeMaster = require("../../helpers/dealCodeMaster");
const moengageNotification = require('../../helpers/moengageNotification');
var validation = require("../../helpers/validation");
const path = require('path');
const fs = require("fs");
const { format } = require('date-fns');


function yyyy_mm_dd() {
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
  return year + "-" + month + "-" + day;
};

const productAddToCart = async (req, res) => {
  try {
    const storeId = req.body.storeId;
    const customerId = req.body.customerId;
    const id = req.body.id;
    const itemQuantity = req.body.itemQuantity;
    const type = (req.body.type && req.body.type != '' && req.body.type != null) ? req.body.type : 'Delivery';
    const configId = req.body.configId ? req.body.configId : null;
    const addonsArr = req.body.addonsProduct ? req.body.addonsProduct : [];
    const platform = req.body.platform ? req.body.platform : '';
    if (storeId && storeId != "") {
      if (customerId && customerId != "") {
        if (id && id != "") {
          if (itemQuantity && itemQuantity != "") {
            var cartItemCheck = await models.carts.findAll({
              where: { customerId: customerId },
            });

            if (cartItemCheck.length > 0) {
              var mobile = '';
              var customerCartDetails = await models.customers.findOne({ where: { id: customerId } });
              if (customerCartDetails && customerCartDetails.mobile) {
                mobile = customerCartDetails.mobile;
              }
              const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, status: "Not Executed" } });
              if (mloyalApply) {
                await models.mloyalApply.update({
                  status: "Removed"
                }, { where: { id: mloyalApply.id } });
              }
              const mloyalApplyPoint = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, status: "Not Executed" } });
              if (mloyalApplyPoint) {
                await models.mloyalApplyPoints.update({
                  status: "Removed"
                }, { where: { id: mloyalApplyPoint.id } });
              }
              var deleteCartItem = await models.carts.destroy({
                where: {
                  customerId: customerId,
                  storeId: { [Op.ne]: storeId },
                  status: "Not Executed"
                }
              });
              await models.carts.update({
                orderType: type
              }, { where: { customerId: customerId, storeId: storeId, status: "Not Executed" } });
            }
            var addonsIdsArr = [];
            if (addonsArr.length > 0) {
              for (var ad = 0; ad < addonsArr.length; ad++) {
                addonsIdsArr.push(addonsArr[ad].addonsId)
              }
            }
            const cartItemAdd = await models.carts.findAll({ where: { storeId: storeId, customerId: customerId, productId: id, status: "Not Executed" } });
            let productLists = [];
            for (let data of cartItemAdd) {
              productLists = await models.products.findAll({ where: { id: data.productId } })
            }
            let categoryList = [];
            for (let cat of productLists) {
              categoryList = await models.categories.findAll({ where: { refId: cat.categoryRefId } })
            }
            var founditemid = 0;
            var founditemQty = 0;
            if (cartItemAdd.length > 0) {
              for (var i = 0; i < cartItemAdd.length; i++) {
                var addonids = [];
                var item = cartItemAdd[i];
                const cartAddonsItems = await models.cartAddonsItem.findAll({
                  attributes: ['addonsId'],
                  where: {
                    storeId: storeId,
                    rootProductId: id,
                    cartId: item.id,
                    customerId: customerId,
                    status: "Not Executed"
                  }
                });

                for (var k = 0; k < cartAddonsItems.length; k++) {
                  addonids.push(cartAddonsItems[k].addonsId)
                }
                var allfound = 0;
                if (addonids.length == addonsIdsArr.length) {
                  allfound = 1;
                  for (var m = 0; m < addonsIdsArr.length; m++) {
                    if (addonids.indexOf(addonsIdsArr[m]) === -1) {
                      allfound = 0;
                    }
                  }
                }
                if (allfound == 1) {
                  founditemid = item.id;
                  founditemQty = item.itemQuantity;
                  break;
                }
              }
            }
            if (founditemid == 0) {
              await models.carts.create({
                storeId: storeId,
                customerId: customerId,
                productId: id,
                itemQuantity: itemQuantity,
                configProductId: configId,
                orderType: type,
                status: "Not Executed"
              }).then(async function (cart) {
                if (addonsArr.length > 0) {
                  for (var i = 0; i < addonsArr.length; i++) {
                    await models.cartAddonsItem.create({
                      storeId: storeId,
                      cartId: cart.id,
                      customerId: customerId,
                      addonsId: addonsArr[i].addonsId,
                      productId: null,
                      rootProductId: id,
                      status: "Not Executed"
                    })
                  }
                }

                // const kulfiItem = await models.products.findOne({ where: { title: 'Stick Kulfi Kesar Pista Regular', storeId } });

                // if (kulfiItem) {
                //   const existingKulfiItem = await models.carts.findOne({
                //     where: { customerId, storeId, status: "Not Executed" },
                //     include: [{ model: models.products, where: { title: 'Stick Kulfi Kesar Pista Regular' } }]
                //   });

                //   if (!existingKulfiItem) {
                //     const kulfiProduct = await models.products.findOne({ where: { title: 'Stick Kulfi Kesar Pista Regular', storeId } });

                //     if (kulfiProduct) {
                //       await models.carts.create({
                //         storeId: storeId,
                //         customerId: customerId,
                //         productId: kulfiProduct.id,
                //         itemQuantity: 1,
                //         orderType: type,
                //         status: "Not Executed"
                //       });
                //     }
                //   }
                // }

                const timestamp = Math.floor(new Date().getTime() / 1000.0);
                const action = 'Add_To_Cart';
                const attributes = {
                  category: 'categoryList.id',
                  category_id: 'categoryList.title',
                  product_id: 'productLists.id',
                  product_name: 'productLists.name',
                  product_original_price: 'productLists.price',
                  product_discounted_price: 'productLists.specialPrice',
                  product_url: '',
                  Brand: 'Wow! Eats'
                };
                const platformForMoengage = 'Android';
                const appVersion = '1.2.3';
                const currentTime = timestamp;
                const userTimezoneOffset = 1800;
                await moengageNotification.sendEventData(customerId, action, attributes, platformForMoengage, appVersion, currentTime, userTimezoneOffset)
                return res.status(200).send({ success: true, message: "Item added in the cart Successfully", errorNode: { errorCode: 0, errorMsg: "No Error" } });
              }).catch(async function (error) {
                return res.status(200).send({ success: false, message: "something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
              });
            } else {
              await models.carts.update({
                itemQuantity: founditemQty * 1 + 1,
              }, { where: { id: founditemid } }).then(async function (cart) {
                if (cart) {
                  res.status(200).send({ success: true, message: "Item added in the cart Successfully", errorNode: { errorCode: 0, errorMsg: "No Error" } });
                } else {
                  return res.status(200).send({ success: false, message: "something went wrong", errorNode: { errorCode: 1, errorMsg: "something went wrong" } });
                }
              }).catch(async function (error) {
                return res.status(200).send({ success: false, message: "something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
              });
            }
          } else {
            return res.status(200).send({ success: false, message: "Product quentity is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
          }
        } else {
          return res.status(200).send({ success: false, message: "Id is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
        }
      } else {
        return res.status(200).send({ success: false, message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
      }
    } else {
      res.status(200).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/productAddToCart');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const productAddToCartNew = async (req, res) => {
  try {
    const storeId = req.body.storeId;
    const customerId = req.body.customerId;
    const id = req.body.id;
    const itemQuantity = req.body.itemQuantity;
    const type = (req.body.type && req.body.type != '' && req.body.type != null) ? req.body.type : 'Delivery';
    const configId = req.body.configId ? req.body.configId : null;
    const addonsArr = req.body.addonsProduct ? req.body.addonsProduct : [];
    const platform = req.body.platform ? req.body.platform : '';
    if (storeId && storeId != "") {
      if (customerId && customerId != "") {
        if (id && id != "") {
          if (itemQuantity && itemQuantity != "") {
            var cartItemCheck = await models.carts.findAll({
              where: { customerId: customerId },
            });

            if (cartItemCheck.length > 0) {
              var mobile = '';
              var customerCartDetails = await models.customers.findOne({ where: { id: customerId } });
              if (customerCartDetails && customerCartDetails.mobile) {
                mobile = customerCartDetails.mobile;
              }
              const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, status: "Not Executed" } });
              if (mloyalApply) {
                await models.mloyalApply.update({
                  status: "Removed"
                }, { where: { id: mloyalApply.id } });
              }
              const mloyalApplyPoint = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, status: "Not Executed" } });
              if (mloyalApplyPoint) {
                await models.mloyalApplyPoints.update({
                  status: "Removed"
                }, { where: { id: mloyalApplyPoint.id } });
              }
              var deleteCartItem = await models.carts.destroy({
                where: {
                  customerId: customerId,
                  [Op.or]: [
                    { storeId: { [Op.ne]: storeId } },
                    { orderType: { [Op.ne]: type } }
                  ],
                  status: "Not Executed"
                }
              });
            }
            var addonsIdsArr = [];
            if (addonsArr.length > 0) {
              for (var ad = 0; ad < addonsArr.length; ad++) {
                addonsIdsArr.push(addonsArr[ad].addonsId)
              }
            }
            const cartItemAdd = await models.carts.findAll({ where: { storeId: storeId, customerId: customerId, productId: id, status: "Not Executed" } });
            let productLists = [];
            for (let data of cartItemAdd) {
              productLists = await models.products.findAll({ where: { id: data.productId } })
            }
            let categoryList = [];
            for (let cat of productLists) {
              categoryList = await models.categories.findAll({ where: { refId: cat.categoryRefId } })
            }
            var founditemid = 0;
            var founditemQty = 0;
            if (cartItemAdd.length > 0) {
              for (var i = 0; i < cartItemAdd.length; i++) {
                var addonids = [];
                var item = cartItemAdd[i];
                const cartAddonsItems = await models.cartAddonsItem.findAll({
                  attributes: ['addonsId'],
                  where: {
                    storeId: storeId,
                    rootProductId: id,
                    cartId: item.id,
                    customerId: customerId,
                    status: "Not Executed"
                  }
                });

                for (var k = 0; k < cartAddonsItems.length; k++) {
                  addonids.push(cartAddonsItems[k].addonsId)
                }
                var allfound = 0;
                if (addonids.length == addonsIdsArr.length) {
                  allfound = 1;
                  for (var m = 0; m < addonsIdsArr.length; m++) {
                    if (addonids.indexOf(addonsIdsArr[m]) === -1) {
                      allfound = 0;
                    }
                  }
                }
                if (allfound == 1) {
                  founditemid = item.id;
                  founditemQty = item.itemQuantity;
                  break;
                }
              }
            }
            if (founditemid == 0) {
              await models.carts.create({
                storeId: storeId,
                customerId: customerId,
                productId: id,
                itemQuantity: itemQuantity,
                configProductId: configId,
                orderType: type,
                status: "Not Executed"
              }).then(async function (cart) {
                if (addonsArr.length > 0) {
                  for (var i = 0; i < addonsArr.length; i++) {
                    await models.cartAddonsItem.create({
                      storeId: storeId,
                      cartId: cart.id,
                      customerId: customerId,
                      addonsId: addonsArr[i].addonsId,
                      productId: null,
                      rootProductId: id,
                      status: "Not Executed"
                    })
                  }
                }

                // const kulfiItem = await models.products.findOne({ where: { title: 'Stick Kulfi Kesar Pista Regular', storeId } });

                // if (kulfiItem) {
                //   const existingKulfiItem = await models.carts.findOne({
                //     where: { customerId, storeId, status: "Not Executed" },
                //     include: [{ model: models.products, where: { title: 'Stick Kulfi Kesar Pista Regular' } }]
                //   });

                //   if (!existingKulfiItem) {
                //     const kulfiProduct = await models.products.findOne({ where: { title: 'Stick Kulfi Kesar Pista Regular', storeId } });

                //     if (kulfiProduct) {
                //       await models.carts.create({
                //         storeId: storeId,
                //         customerId: customerId,
                //         productId: kulfiProduct.id,
                //         itemQuantity: 1,
                //         orderType: type,
                //         status: "Not Executed"
                //       });
                //     }
                //   }
                // }

                const timestamp = Math.floor(new Date().getTime() / 1000.0);
                const action = 'Add_To_Cart';
                const attributes = {
                  category: 'categoryList.id',
                  category_id: 'categoryList.title',
                  product_id: 'productLists.id',
                  product_name: 'productLists.name',
                  product_original_price: 'productLists.price',
                  product_discounted_price: 'productLists.specialPrice',
                  product_url: '',
                  Brand: 'Wow! Eats'
                };
                const platformForMoengage = 'Android';
                const appVersion = '1.2.3';
                const currentTime = timestamp;
                const userTimezoneOffset = 1800;
                await moengageNotification.sendEventData(customerId, action, attributes, platformForMoengage, appVersion, currentTime, userTimezoneOffset)
                return res.status(200).send({ success: true, message: "Item added in the cart Successfully", errorNode: { errorCode: 0, errorMsg: "No Error" } });
              }).catch(async function (error) {
                return res.status(200).send({ success: false, message: "something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
              });
            } else {
              await models.carts.update({
                itemQuantity: founditemQty * 1 + 1,
              }, { where: { id: founditemid } }).then(async function (cart) {
                if (cart) {
                  res.status(200).send({ success: true, message: "Item added in the cart Successfully", errorNode: { errorCode: 0, errorMsg: "No Error" } });
                } else {
                  return res.status(200).send({ success: false, message: "something went wrong", errorNode: { errorCode: 1, errorMsg: "something went wrong" } });
                }
              }).catch(async function (error) {
                return res.status(200).send({ success: false, message: "something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
              });
            }
          } else {
            return res.status(200).send({ success: false, message: "Product quentity is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
          }
        } else {
          return res.status(200).send({ success: false, message: "Id is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
        }
      } else {
        return res.status(200).send({ success: false, message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
      }
    } else {
      res.status(200).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/productAddToCart');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const multipleProductAddToCart = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    const storeId = req.body.storeId;
    const cartItem = req.body.items ? req.body.items : [];
    const platform = req.body.platform ? req.body.platform : '';

    if (storeId && storeId != "") {
      if (customerId && customerId != "") {
        if (cartItem.length > 0) {
          cartItem.forEach(async function (element) {
            if (element.id && element.id != "" && element.itemQuantity && element.itemQuantity != "" && element.type && element.type != "") {

              let proId = element.id;
              let servId = null
              if (element.type && element.type == "service") {
                servId = element.id;
                proId = null;
              }

              var checkExistItem = await models.carts.findOne({ where: { storeId: storeId, customerId: customerId, productId: proId, serviceId: servId, status: "Not Executed" } });
              if (!checkExistItem) {
                models.carts.create({
                  storeId: storeId,
                  customerId: customerId,
                  productId: proId,
                  serviceId: servId,
                  itemQuantity: element.itemQuantity,
                  configProductId: element.configId,
                  status: "Not Executed"
                });
              } else {
                models.carts.update({
                  itemQuantity: checkExistItem.itemQuantity + element.itemQuantity,
                  status: "Not Executed"
                }, { where: { id: checkExistItem.id } });
              }
            }
          }, this);

          res.status(200).send({ success: true, message: "Items successfully added in your cart", errorNode: { errorCode: 0, errorMsg: "No Error" } });
        } else {
          return res.status(400).send({ success: false, message: "No item found for add to cart", errorNode: { errorCode: 1, errorMsg: "No Error" } });
        }
      } else {
        return res.status(401).send({ success: false, message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
      }
    } else {
      res.status(401).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/multipleProductAddToCart');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const cartProductDelete = async (req, res) => {
  try {
    const storeId = req.body.storeId;
    const customerId = req.body.customerId;
    const id = req.body.id;
    const platform = req.body.platform ? req.body.platform : '';
    let token = req.headers["token"];

    jwt.verify(token, SECRET, async (err, decoded) => {
      if (err) {
        res.json("Invalid Token");
      } else {
        if (storeId && storeId != "") {
          if (customerId && customerId != "") {
            var mobile = '';
            var customerDetails = await models.customers.findOne({ where: { id: customerId } });
            if (customerDetails && customerDetails.mobile) {
              mobile = customerDetails.mobile;
            }
            const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, status: "Not Executed" } });
            if (mloyalApply) {
              await models.mloyalApply.update({
                status: "Removed"
              }, { where: { id: mloyalApply.id } })
            }
            const mloyalApplyPoint = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, status: "Not Executed" } });
            if (mloyalApplyPoint) {
              await models.mloyalApplyPoints.update({
                status: "Removed"
              }, { where: { id: mloyalApplyPoint.id } });
            }
            if (id && id != "") {
              const cartItemCheck = await models.carts.findOne({ where: { storeId: storeId, productId: id, customerId: customerId, status: "Not Executed" } });
              if (cartItemCheck) {
                await models.carts.update({
                  status: "Removed"
                }, { where: { storeId: storeId, id: cartItemCheck.id } })
                  .then(async function (value) {
                    res.status(200).send({ success: true, message: "Items successfully removed in your cart", errorNode: { errorCode: 0, errorMsg: "No Error" } });
                  })
                  .catch(async function (error) {
                    return res.status(200).send({ success: false, message: "something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
                  });
              } else {
                return res.status(200).send({ success: false, message: "No product found", errorNode: { errorCode: 1, errorMsg: "No Error" } });
              }
            } else {
              return res.status(200).send({ success: false, message: "Id is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
            }
          } else {
            return res.status(200).send({ success: false, message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
          }
        } else {
          res.status(200).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
        }
      }
    });
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/cartProductDelete');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const cartItemDelete = async (req, res) => {
  try {
    const storeId = req.body.storeId;
    const customerId = req.body.customerId;
    const cartId = req.body.cartId;
    if (storeId && storeId != "") {
      if (customerId && customerId != "") {
        var mobile = '';
        var customerDetails = await models.customers.findOne({ where: { id: customerId } });
        if (customerDetails && customerDetails.mobile) {
          mobile = customerDetails.mobile;
        }
        const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, status: "Not Executed" } });
        if (mloyalApply) {
          await models.mloyalApply.update({
            status: "Removed"
          }, { where: { id: mloyalApply.id } })
        }
        const mloyalApplyPoint = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, status: "Not Executed" } });
        if (mloyalApplyPoint) {
          await models.mloyalApplyPoints.update({
            status: "Removed"
          }, { where: { id: mloyalApplyPoint.id } });
        }
        if (cartId && cartId != "") {
          const cartItemCheck = await models.carts.findOne({ where: { id: cartId, customerId: customerId, status: "Not Executed" } });
          if (cartItemCheck) {
            await models.carts.update({
              status: "Removed"
            }, { where: { storeId: storeId, id: cartItemCheck.id } })
              .then(async function (value) {
                res.status(200).send({ success: true, message: "Items successfully removed in your cart", errorNode: { errorCode: 0, errorMsg: "No Error" } });
              })
              .catch(async function (error) {
                return res.status(200).send({ success: false, message: "something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
              });
          } else {
            return res.status(200).send({ success: false, message: "No product found", errorNode: { errorCode: 1, errorMsg: "No Error" } });
          }
        } else {
          return res.status(200).send({ success: false, message: "Id is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
        }
      } else {
        return res.status(200).send({ success: false, message: "Customer id is required", errorNode: { errorCode: 1, errorMsg: "No Error" } });
      }
    } else {
      res.status(200).send({ success: false, message: "Store id is required", errorNode: { errorCode: 1, errorMsg: "Error" } });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/cartProductDelete');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const cartItemIncrement = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    const id = req.body.id;
    const platform = req.body.platform ? req.body.platform : '';
    const type = req.body.type ? req.body.type : "";
    const orderType = req.body.orderType || "";
    let token = req.headers["token"];

    jwt.verify(token, SECRET, async (err, decoded) => {
      if (err) {
        res.json("Invalid Token");
      } else {
        if (customerId && customerId != "") {
          const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, status: "Not Executed" } });
          if (mloyalApply) {
            await models.mloyalApply.update({
              status: "Removed"
            }, { where: { id: mloyalApply.id } });
          }
          const mloyalApplyPoint = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, status: "Not Executed" } });
          if (mloyalApplyPoint) {
            await models.mloyalApplyPoints.update({
              status: "Removed"
            }, { where: { id: mloyalApplyPoint.id } });
          }
          if (id && id != "" && type && type != "") {
            if (type == 'product') {
              var cartItemCheck = await models.carts.findOne({ attributes: ["id", "itemQuantity", "orderType"], where: { productId: id, status: "Not Executed", customerId: customerId }, order: [["id", "DESC"]] });
            } else if (type == 'cart') {
              var cartItemCheck = await models.carts.findOne({ attributes: ["id", "itemQuantity", "orderType"], where: { id: id, status: "Not Executed", customerId: customerId } });
            }
            if (cartItemCheck) {
              await models.carts.update({
                itemQuantity: cartItemCheck.itemQuantity * 1 + 1,
                orderType: (orderType != "" && cartItemCheck.orderType != orderType) ? orderType : cartItemCheck.orderType
              }, { where: { id: cartItemCheck.id } }).then(async function (cart) {
                if (cart) {
                  return res.status(200).send({
                    success: true,
                    message: "Product quantity successfully incremented",
                    errorNode: {
                      errorCode: 0,
                      errorMsg: "No Error"
                    }
                  });
                } else {
                  return res.status(200).send({
                    success: false,
                    message: "something went wrong",
                    errorNode: {
                      errorCode: 1,
                      errorMsg: "something went wrong"
                    }
                  });
                }
              }).catch(async function (error) {
                return res.status(200).send({
                  success: false,
                  message: "something went wrong",
                  errorNode: {
                    errorCode: 1,
                    errorMsg: error
                  }
                });
              });
            } else {
              res.status(200).send({
                success: false,
                message: "No item found",
                errorNode: {
                  errorCode: 1,
                  errorMsg: "No item found"
                }
              });
            }
          } else {
            return res.status(200).send({
              success: false,
              message: "Id and type is required",
              errorNode: {
                errorCode: 1,
                errorMsg: "Id and type is required"
              }
            });
          }
        } else {
          return res.status(200).send({
            success: false,
            message: "Customer id is required",
            errorNode: {
              errorCode: 1,
              errorMsg: "Customer id is required"
            }
          });
        }
      }
    });
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/cartItemIncrement');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const cartItemDecrement = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    const id = req.body.id;
    const platform = req.body.platform ? req.body.platform : '';
    const type = req.body.type ? req.body.type : "";
    const orderType = req.body.orderType || "";
    let token = req.headers["token"];

    jwt.verify(token, SECRET, async (err, decoded) => {
      if (err) {
        res.json("Invalid Token");
      } else {
        if (customerId && customerId != "") {
          const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, status: "Not Executed" } });
          if (mloyalApply) {
            await models.mloyalApply.update({
              status: "Removed"
            }, { where: { id: mloyalApply.id } })
          }
          var mobile = '';
          var customerCartDetails = await models.customers.findOne({ where: { id: customerId } });
          if (customerCartDetails && customerCartDetails.mobile) {
            mobile = customerCartDetails.mobile;
          }
          const mloyalApplyPoint = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, status: "Not Executed" } });
          if (mloyalApplyPoint) {
            await models.mloyalApplyPoints.update({
              status: "Removed"
            }, { where: { id: mloyalApplyPoint.id } });
          }
          if (id && id != "" && type && type != "") {
            if (type == 'product') {
              var cartItemCheck = await models.carts.findOne({ attributes: ["id", "itemQuantity", "orderType"], where: { productId: id, status: "Not Executed", customerId: customerId } });
            } else if (type == 'cart') {
              var cartItemCheck = await models.carts.findOne({ attributes: ["id", "itemQuantity", "orderType"], where: { id: id, status: "Not Executed", customerId: customerId } });
            }
            if (cartItemCheck) {
              if (cartItemCheck.itemQuantity > 1) {
                await models.carts.update({
                  itemQuantity: cartItemCheck.itemQuantity - 1,
                  orderType: (orderType != "" && cartItemCheck.orderType != orderType) ? orderType : cartItemCheck.orderType
                }, { where: { id: cartItemCheck.id } }).then(async function (cart) {

                  if (cart) {
                    return res.status(200).send({
                      success: true,
                      message: "Product quantity successfully decrement",
                      errorNode: {
                        errorCode: 0,
                        errorMsg: "No Error"
                      }
                    });
                  } else {
                    return res.status(200).send({
                      success: false,
                      message: "something went wrong",
                      errorNode: {
                        errorCode: 1,
                        errorMsg: "something went wrong"
                      }
                    });
                  }
                }).catch(async function (error) {
                  return res.status(200).send({
                    success: false,
                    message: "something went wrong",
                    errorNode: {
                      errorCode: 1,
                      errorMsg: error
                    }
                  });
                });
              } else {
                await models.carts.update({
                  status: "Removed"
                }, { where: { id: cartItemCheck.id } }).then(async function (value) {
                  if (value) {
                    res.status(200).send({
                      success: true,
                      message: "Items successfully removed in your cart",
                      errorNode: {
                        errorCode: 0,
                        errorMsg: "No Error"
                      }
                    });
                  }
                }).catch(async function (error) {
                  return res.status(200).send({
                    success: false,
                    message: "something went wrong",
                    errorNode: {
                      errorCode: 1,
                      errorMsg: error
                    }
                  });
                });
              }
            } else {
              res.status(200).send({
                success: false,
                message: "No item found",
                errorNode: {
                  errorCode: 1,
                  errorMsg: "No item found"
                }
              });
            }
          } else {
            return res.status(200).send({
              success: false,
              message: "Id and type is required",
              errorNode: {
                errorCode: 1,
                errorMsg: "Id and type is required"
              }
            });
          }
        } else {
          return res.status(200).send({
            success: false,
            message: "Customer id is required",
            errorNode: {
              errorCode: 1,
              errorMsg: "Customer id is required"
            }
          });
        }
      }
    });
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/cartItemDecrement');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const customerCartDelete = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    const platform = req.body.platform ? req.body.platform : '';
    let token = req.headers["token"];

    jwt.verify(token, SECRET, async (err, decoded) => {
      if (err) {
        res.json("Invalid Token");
      } else {
        if (customerId && customerId != "") {
          var mobile = '';
          var customerCartDetails = await models.customers.findOne({ where: { id: customerId } });
          if (customerCartDetails && customerCartDetails.mobile) {
            mobile = customerCartDetails.mobile;
          }
          var cartItemCheck = await models.carts.findAll({
            where: { customerId: customerId },
          });
          let productLists = [];
          for (let data of cartItemCheck) {
            productLists = await models.products.findAll({ where: { id: data.productId } })
          }
          let categoryLists = [];
          for (let cat of productLists) {
            categoryLists = await models.categories.findAll({ where: { refId: cat.categoryRefId } })
          }

          const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, status: "Not Executed" } });
          if (mloyalApply) {
            await models.mloyalApply.update({
              status: "Removed"
            }, { where: { id: mloyalApply.id } });
          }
          if (cartItemCheck.length > 0) {
            const mloyalApplyPoint = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, status: "Not Executed" } });
            if (mloyalApplyPoint) {
              await models.mloyalApplyPoints.update({
                status: "Removed"
              }, { where: { id: mloyalApplyPoint.id } });
            }
            await models.carts.update({
              status: "Removed"
            }, { where: { customerId: customerId } }).then(async function (value) {
              if (value) {
                const timestamp = Math.floor(new Date().getTime() / 1000.0);
                const action = 'Removed_From_Cart';
                const attributes = {
                  category: 'categoryLists.title',
                  category_id: 'categoryLists.id',
                  product_id: 'cartItemCheck.productId',
                  product_name: 'productLists.title',
                  product_url: '',
                  product_price: 'productLists.price',
                  Brand: 'Wow! Eats'
                };
                const platformForMoengage = 'Android';
                const appVersion = '1.2.3';
                const currentTime = timestamp;
                const userTimezoneOffset = 1800;
                await moengageNotification.sendEventData(customerId, action, attributes, platformForMoengage, appVersion, currentTime, userTimezoneOffset)
                res.status(200).send({
                  success: true,
                  message: "Your carts item successfully removed",
                  errorNode: { errorCode: 0, errorMsg: "No Error" },
                });
              } else {
                return res.status(200).send({
                  success: false, message: "something went wrong",
                  errorNode: { errorCode: 1, errorMsg: "error" },
                });
              }
            })
              .catch(async function (error) {
                return res.status(200).send({
                  success: false, message: "something went wrong",
                  errorNode: { errorCode: 1, errorMsg: error },
                });
              });
          } else {
            res.status(200).send({
              success: false,
              message: "No item found",
              errorNode: { errorCode: 1, errorMsg: "Error" },
            });
          }
        } else {
          return res.status(200).send({
            success: false,
            message: "Customer id is required",
            errorNode: { errorCode: 1, errorMsg: "Error" },
          });
        }
      }
    });
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/customerCartDelete');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const cartTypeChange = async (req, res) => {
  try {
    const { customerId, orderType } = req.body;

    if (!customerId) {
      return res.status(400).send({
        success: false,
        message: "Customer id is required",
        errorNode: { errorCode: 1, errorMsg: "Customer id is required" },
      });
    }
    if (!orderType) {
      return res.status(400).send({
        success: false,
        message: "Order type is required",
        errorNode: { errorCode: 1, errorMsg: "Customer id is required" },
      });
    }

    const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, status: "Not Executed" } });
    if (mloyalApply) {
      await models.mloyalApply.update({
        status: "Removed"
      }, { where: { id: mloyalApply.id } });
    }
    const mloyalApplyPoint = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, status: "Not Executed" } });
    if (mloyalApplyPoint) {
      await models.mloyalApplyPoints.update({
        status: "Removed"
      }, { where: { id: mloyalApplyPoint.id } });
    }
    // Fetch cart items where status is 'Not Executed'
    const cartItems = await models.carts.findOne({
      where: { customerId, status: "Not Executed" }
    });

    if (cartItems) {
      if (cartItems.orderType == orderType) {
        return res.status(200).send({
          success: true,
          isServiceable: true,
          message: "Already in same order type",
          errorNode: { errorCode: 1, errorMsg: "Your cart is empty" },
        });
      } else {
        const storeCheck = await models.stores.findOne({
          where: { id: cartItems.storeId, status: "Yes" }
        });
        if (storeCheck && storeCheck.storeType) {
          var myArray = (storeCheck.storeType != '' && storeCheck.storeType != null) ? storeCheck.storeType.split(",") : [];
          if (myArray.includes(orderType)) {
            await models.carts.update({
              orderType: orderType
            }, { where: { customerId: customerId, status: "Not Executed" } });
            return res.status(200).send({
              success: true,
              isServiceable: true,
              message: "Update successfully",
              errorNode: { errorCode: 0, errorMsg: "No Error" },
            });
          } else {
            return res.status(200).send({
              success: true,
              isServiceable: false,
              message: "This order type is not available",
              errorNode: { errorCode: 1, errorMsg: "This order type is not available" },
            });
          }
        }
      }
    } else {
      return res.status(200).send({
        success: true,
        isServiceable: true,
        message: "Your cart is empty",
        errorNode: { errorCode: 1, errorMsg: "Your cart is empty" },
      });
    }
  } catch (error) {
    return res.status(500).send({
      success: false,
      message: "Internal server error",
      errorNode: { errorCode: 1, errorMsg: error.message }
    });
  }
};

const cartItemListingNew = async (req, res) => {
  const customerId = req.body.customerId;
  const latitude = req.body.latitude;
  const longitude = req.body.longitude;

  const encryptedAppVersion = req.headers['appversion'];
  const encryptedDeviceId = req.headers['deviceid'];
  const encryptedDeviceName = req.headers['devicename'];
  const encryptedIp = req.headers['ip'];
  const encryptedPlatform = req.headers['platform'];

  try {
    let list = [];
    let cartTotalPrice = 0;
    let cartOriginalPrice = 0;
    let cartTotalSpecialPrice = 0;
    let isNearestStore = true;
    let isServiceableStore = true;
    let message = '';

    if (!encryptedAppVersion && !encryptedDeviceId && !encryptedDeviceName && !encryptedIp && !encryptedPlatform) {
      return res.status(400).send({
        success: false,
        details: "",
        errorNode: { errorCode: 4, errorMsg: "Some headers are missing" }
      });
    }

    const checkHeaders = await validation.headerData(encryptedAppVersion, encryptedDeviceId, encryptedDeviceName, encryptedIp, encryptedPlatform)
    if (checkHeaders.success) {
      checkHeaders.data.Latitude = latitude;
      checkHeaders.data.Longitude = longitude;
      checkHeaders.data.Event = 'Checkout';
    } else {
      return res.status(200).send({
        success: false,
        details: "",
        errorNode: { errorCode: 1, errorMsg: "Wrong headers" }
      });
    }

    saveHeaderData(customerId, checkHeaders.data);

    if (customerId && customerId != "") {
      var cartItem = await models.carts.findAll({
        where: { customerId: customerId, status: "Not Executed" },
        include: [
          {
            model: models.products
          },
          {
            model: models.cartAddonsItem,
            attributes: ["id"],
            include: [
              {
                model: models.addons,
                attributes: ["id", "aGroupsId", "storeId", "productTitle", "productPrice", "vegOnly"],
                include: {
                  model: models.addongroups,
                  attributes: ["id", "title", "maximumAllowed", "minimumNeeded", "storeId"],
                },
              },
            ],
          },
        ],
      });

      if (cartItem.length > 0) {
        const storeId = cartItem[0].storeId;
        const ordertype = cartItem[0].orderType;
        let cartCouponRemoveCheck = await models.carts.findOne({
          where: { customerId: customerId, status: "Not Executed", isRemovedCoupon: true },
        });
        const isRemovedCoupon = cartCouponRemoveCheck ? true : false;
        var storeDetails = await models.stores.findOne({
          where: { id: storeId }
        });
        let openStore = true;

        if (storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
          if (storeDetails.status == 'Yes') {
            let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
            if (checkStoreTime && checkStoreTime == true) {
              openStore = true;
            } else {
              openStore = false;
            }
          } else {
            openStore = false;
          }
        }
        if (openStore == true) {
          if (ordertype == 'Dinein') {
            if (latitude && longitude) {
              let currentLocationDistance = await checkStoreData(latitude, longitude, storeId);
              if (currentLocationDistance && currentLocationDistance.dataValues.distance > 0) {
                const netDistance = currentLocationDistance.dataValues.distance;
                const storeDistance = netDistance > 0 ? Number(netDistance.toFixed(2)) : 0;
                let distanceInMeter = storeDistance * 1000

                if (distanceInMeter > 50) {
                  let roundedDistance = Math.floor(distanceInMeter);
                  isNearestStore = false;
                  message = roundedDistance >= 1000 ? `Your nearest dine in store is located approximately ${storeDistance} km away. Would you still like to dine in at this store?` : `Your nearest dine in store is located approximately ${roundedDistance} meters away. Would you still like to dine in at this store?`
                }
                if (storeDistance > 8) {
                  isServiceableStore = false;
                }
              }
            }
          } else if (ordertype == 'Take-Away') {
            if (latitude && longitude) {
              let currentLocationDistance = await checkStoreData(latitude, longitude, storeId);
              if (currentLocationDistance && currentLocationDistance.dataValues.distance > 0) {
                const netDistance = currentLocationDistance.dataValues.distance;
                const storeDistance = netDistance > 0 ? Number(netDistance.toFixed(2)) : 0;

                if (storeDistance > 8) {
                  isServiceableStore = false;
                }
              }
            }
          }
          var customerAddress = await models.manageAddresses.findOne({ where: { customerId: customerId, isPrimary: 'Yes' } });

          let totalGst = 0;
          var packagingChargesForPrimeCustomer = 0;
          var totalChargesForPremiumCustomer = 0;
          var getInstentCashback = false;
          var freeShippingChargesAvilable = false;
          let deliveryServiceAvailable = false;
          let deliveryPartnerName = '';
          const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, storeId: storeId, status: "Not Executed" } });
          const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, storeId: storeId, status: "Not Executed" } });
          let customerPremiumCheck = await models.subscription.findOne({ where: { customerId: customerId } });
          if (customerPremiumCheck && customerPremiumCheck.status == 'Yes' && customerPremiumCheck.fromDate != '' && customerPremiumCheck.fromDate != null && customerPremiumCheck.toDate != '' && customerPremiumCheck.toDate != null) {
            let packagingChargesDiscountForPermiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Packaging charges discount for premium customer" } });
            let noOfFreeDeliveryForPremiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "No of free delivery for premium customer" } });
            let freeDeliveryDurationForPremiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Free delivery duration for premium customer" } });

            let packagingChargesDiscount = (packagingChargesDiscountForPermiumCustomer && packagingChargesDiscountForPermiumCustomer.value != '' && packagingChargesDiscountForPermiumCustomer.value != null) ? packagingChargesDiscountForPermiumCustomer.value : 50;
            let noOfFreeDelivery = (noOfFreeDeliveryForPremiumCustomer && noOfFreeDeliveryForPremiumCustomer.value != '' && noOfFreeDeliveryForPremiumCustomer.value != null) ? noOfFreeDeliveryForPremiumCustomer.value : 5;
            let freeDeliveryDuration = (freeDeliveryDurationForPremiumCustomer && freeDeliveryDurationForPremiumCustomer.value != '' && freeDeliveryDurationForPremiumCustomer.value != null) ? freeDeliveryDurationForPremiumCustomer.value : 90;
            var currentDate = moment(new Date()).format('YYYY-MM-DD');
            let freeDeliveryStartDate = moment(customerPremiumCheck.fromDate).format('YYYY-MM-DD');
            let freeDeliveryEndDate = moment(customerPremiumCheck.toDate).format('YYYY-MM-DD');
            let freeDeliveryDurationPhase = 365 / Number(freeDeliveryDuration);

            if (moment(customerPremiumCheck.fromDate).format('YYYY-MM-DD') <= currentDate && moment(customerPremiumCheck.toDate).format('YYYY-MM-DD') >= currentDate) {
              packagingChargesForPrimeCustomer = Math.abs(packagingChargesDiscount);
              getInstentCashback = true;
            }

            if (freeDeliveryDurationPhase > 0) {
              for (var d = 0; d < freeDeliveryDurationPhase; d++) {
                let maxDate = moment(freeDeliveryStartDate).add(freeDeliveryDuration, 'days').format('YYYY-MM-DD')
                maxDate > freeDeliveryEndDate ? maxDate = freeDeliveryEndDate : maxDate = maxDate;
                if (freeDeliveryStartDate <= currentDate && maxDate >= currentDate) {
                  let customerOrderCount = await models.orders.count({
                    where: {
                      customerId: customerId,
                      paymentStatus: 'Done',
                      orderType: 'Delivery',
                      orderStatus: 'Order Delivered',
                      createdAt: {
                        [Sequelize.Op.gte]: freeDeliveryStartDate,
                        [Sequelize.Op.lte]: maxDate
                      }
                    }
                  });
                  if (customerOrderCount < noOfFreeDelivery) {
                    freeShippingChargesAvilable = true;
                  }
                  break;
                }
                freeDeliveryStartDate = moment(maxDate).add(1, 'days').format('YYYY-MM-DD');
              }
            }
          };
          let totalItemCharges = 0;
          for (var j = 0; j < cartItem.length; j++) {
            if (cartItem[j].product.id) {
              let productPrice = 0;
              let itemPrice = 0;
              let cartItemTitle = '';
              let cartItemSlug = '';
              let cartItemSize = '';
              let cartItemWeight = '';
              let cartItemImage = '';
              let cartItemShortDescription = '';
              let cartItemSpecialPrice = '';
              let cartItemId = '';
              let cartItemType = '';
              let cartItemShippingCost = 0;
              let cartItemThumbnailImages = req.app.locals.baseurl + "admin/products/no_image.jpg";
              let isConfigurable = false;
              let configurableDetails = null;
              let isVeg = null;
              let addons = [];
              let addonsprice = 0;
              let itemGst = [];
              let itemCharges = [];
              let totalItemGst = 0;


              if (cartItem[j].productId && cartItem[j].productId != null && cartItem[j].productId != '') {
                var productCategoryDetails = await models.productCategory.findOne({
                  attributes: [
                    "categoryId"
                  ],
                  where: {
                    productId: cartItem[j].product.id
                  },
                  include: [
                    {
                      model: models.categories,
                      attributes: [
                        "id",
                        "title"
                      ],
                    }
                  ]
                });
                if (cartItem[j].cartAddonsItems) {
                  var addonitems = cartItem[j].cartAddonsItems;
                  for (var cai = 0; cai < addonitems.length; cai++) {
                    var oneAddon = addonitems[cai];
                    var inaddons = oneAddon.addon;
                    if (inaddons && inaddons.addongroup) {
                      var addongroup = inaddons.addongroup;
                      addonsprice = addonsprice + Math.abs(inaddons.productPrice);
                      addons.push({
                        cartAddonItemId: oneAddon.id,
                        productId: inaddons.id,
                        title: inaddons.productTitle,
                        price: inaddons.productPrice,
                        vegOnly: inaddons.vegOnly,
                        addonsGroupid: addongroup.id,
                        addonstitle: addongroup.title,
                        maximumAllowed: addongroup.maximumAllowed,
                        minimumNeeded: addongroup.minimumNeeded,
                        addonId: oneAddon.id
                      });
                    }
                  }
                }
                var selectdAdGroup = [];
                var gpIds = [];

                for (var ads = 0; ads < addons.length; ads++) {
                  var addlist = [];
                  var adGId = addons[ads].addonsGroupid;
                  if (gpIds.indexOf(adGId) === -1) {
                    gpIds.push(adGId);
                    for (var bds = 0; bds < addons.length; bds++) {
                      if (addons[bds].addonsGroupid == adGId) {
                        addlist.push({
                          cartAddonItemId: addons[bds].cartAddonItemId,
                          productId: addons[bds].productId,
                          title: addons[bds].title,
                          price: addons[bds].price,
                          vegOnly: addons[bds].vegOnly,
                          addonId: addons[bds].addonId
                        });
                      }
                    }
                    selectdAdGroup.push({
                      addonsGroupid: addons[ads].addonsGroupid,
                      addonstitle: addons[ads].addonstitle,
                      maximumAllowed: addons[ads].maximumAllowed,
                      minimumNeeded: addons[ads].minimumNeeded,
                      addonList: addlist
                    });
                  }

                }
                var isAvailableSpecialPrice = false;
                var currentDateTime = moment(Date.now()).format("YYYY-MM-DD HH:mm:ss");
                if (cartItem[j].product.specialPrice && cartItem[j].product.specialPrice != null && cartItem[j].product.specialPrice != '' && cartItem[j].product.specialPrice > 0) {
                  if (cartItem[j].product.specialPriceFor != '' && cartItem[j].product.specialPriceFor != null) {
                    let specialPriceForArr = cartItem[j].product.specialPriceFor.split(',').map(item => item.trim());
                    if (specialPriceForArr.includes(ordertype)) {
                      if (cartItem[j].product.specialPriceFrom != null && cartItem[j].product.specialPriceTo != null) {
                        if (moment(cartItem[j].product.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDateTime && moment(cartItem[j].product.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDateTime) {
                          isAvailableSpecialPrice = true;
                        }
                      } else if (cartItem[j].product.specialPriceFrom != null && cartItem[j].product.specialPriceTo == null) {
                        if (moment(cartItem[j].product.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDateTime) {
                          isAvailableSpecialPrice = true;
                        }
                      } else if (cartItem[j].product.specialPriceFrom == null && cartItem[j].product.specialPriceTo != null) {
                        if (moment(cartItem[j].product.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDateTime) {
                          isAvailableSpecialPrice = true;
                        }
                      } else if (cartItem[j].product.specialPriceFrom == null && cartItem[j].product.specialPriceTo == null) {
                        isAvailableSpecialPrice = true;
                      }
                    }
                  }
                }

                if (isAvailableSpecialPrice == true) {
                  itemPrice = cartItem[j].product.specialPrice;
                } else {
                  itemPrice = cartItem[j].product.price ? cartItem[j].product.price : 0;
                }
                productPrice = itemPrice;
                cartItemSpecialPrice = cartItem[j].product.specialPrice ? cartItem[j].product.specialPrice : null;
                let productImages = await models.products.findOne({ attributes: ["id", "imageUrl", "upImageUrl"], where: { id: cartItem[j].productId } });
                if (productImages && productImages.upImageUrl && productImages.upImageUrl != "" && productImages.upImageUrl != null) {
                  cartItemThumbnailImages = productImages.upImageUrl;
                }

                cartItemTitle = cartItem[j].product.title ? cartItem[j].product.title : null;
                cartItemSlug = cartItem[j].product.slug ? cartItem[j].product.slug : null;
                cartItemWeight = cartItem[j].product.weight ? cartItem[j].product.weight : null;
                cartItemImage = (cartItem[j].product && cartItem[j].product.upImageUrl != '' && cartItem[j].product.upImageUrl != null) ? cartItem[j].product.upImageUrl : null;
                cartItemShortDescription = cartItem[j].product.shortDescription ? cartItem[j].product.shortDescription : 0;
                cartItemId = cartItem[j].productId ? cartItem[j].productId : null;
                cartItemType = 'product';
                isVeg = cartItem[j].product.vegOnly ? cartItem[j].product.vegOnly : null;
              }
              var productTotalPrice = 0;
              var productOriginalPrice = 0;
              var productSpecialPrice = 0;
              var onlyproductPice = 0;
              if (cartItem[j].itemQuantity >= 1) {
                productTotalPrice = (Math.abs(cartItem[j].itemQuantity) * Math.abs(itemPrice)) + (Math.abs(cartItem[j].itemQuantity) * Math.abs(addonsprice));
                productOriginalPrice = (Math.abs(cartItem[j].itemQuantity) * Math.abs(productPrice)) + (Math.abs(cartItem[j].itemQuantity) * Math.abs(addonsprice));
                productSpecialPrice = (Math.abs(cartItem[j].itemQuantity) * Math.abs(cartItemSpecialPrice));
              }
              if (cartItem[j].product.taxIds != '' && cartItem[j].product.taxIds != null) {
                itemGst = await getTaxAmount(productTotalPrice, cartItem[j].product.taxIds);
                totalGst = totalGst + Math.abs(itemGst.itemTotalTax);
                totalItemGst = totalItemGst + Math.abs(itemGst.itemTotalTax);
              }

              onlyproductPice = productTotalPrice
              productTotalPrice = productTotalPrice + totalItemGst;
              productTotalPrice = parseFloat(productTotalPrice.toFixed(2));
              cartTotalPrice += productTotalPrice;
              cartOriginalPrice += productOriginalPrice;
              cartTotalSpecialPrice += productSpecialPrice;

              list.push({
                cartId: cartItem[j].id,
                customerId: cartItem[j].customerId,
                storeId: cartItem[j].storeId,
                itemQuantity: cartItem[j].itemQuantity,
                status: cartItem[j].status,
                id: cartItemId,
                title: cartItemTitle,
                slug: cartItemSlug,
                weight: cartItemWeight,
                image: cartItemImage,
                shortDescription: cartItemShortDescription,
                specialPrice: cartItemSpecialPrice,
                price: Math.trunc(Number(productPrice)),
                thumbnailImages: cartItemThumbnailImages,
                productTotalPrice: productTotalPrice,
                withoutCharges: productOriginalPrice,
                type: cartItemType,
                isConfigurable: isConfigurable,
                configurableDetails: configurableDetails,
                isVeg: isVeg,
                addons: selectdAdGroup,
                tax: itemGst,
                charges: itemCharges
              });
            } else {
              await models.carts.destroy({
                where: {
                  customerId: customerId,
                  productId: cartItem[j].productId,
                  status: "Not Executed"
                }
              });
            }
          }
          var customerDetails = await models.customers.findOne({ attributes: ["id", "useNewLoyality", "mobile"], where: { id: customerId } });
          let cartPointsDiscount = 0;//cartOriginalPrice - cartTotalPrice;
          if (mloyalApplyPoints && mloyalApplyPoints.points > 0) {
            if (mloyalApply) {
              const transInfo = await mloyal.loyalityClosingBalance(customerDetails.mobile);
              if (transInfo && transInfo.status == true) {
                const redeemAbleBalance = Number(transInfo.LoyalityRechargeValue);
                if (redeemAbleBalance > 0) {
                  if (mloyalApplyPoints.points > redeemAbleBalance) {
                    await models.mloyalApplyPoints.update({
                      points: redeemAbleBalance,
                    }, { where: { id: mloyalApplyPoints.id } });
                    cartPointsDiscount = Math.abs(redeemAbleBalance);
                    cartTotalPrice = cartTotalPrice - cartPointsDiscount;
                  } else {
                    cartPointsDiscount = Math.abs(mloyalApplyPoints.points);
                    cartTotalPrice = cartTotalPrice - cartPointsDiscount;
                  }
                } else {
                  await models.mloyalApplyPoints.update({
                    status: 'Removed',
                  }, { where: { id: mloyalApplyPoints.id } });
                }
              }
            } else {
              const pointvalidation = await mloyal.mloyalPointsValidationNew(customerDetails.mobile, mloyalApplyPoints.points, mloyalApplyPoints.storeCode);
              if (pointvalidation.status == true) {
                cartPointsDiscount = Math.abs(mloyalApplyPoints.points);
                cartTotalPrice = cartTotalPrice - cartPointsDiscount;
              }
            }
          }
          var cartTotalShippingPrice = 0;
          let storedatabygo = '';
          var brandDetails = await models.client.findOne({ attributes: ["id", "name", "foodPreparationTime"], where: { id: storeDetails.clientId } });
          if (ordertype == 'Delivery' && customerAddress && customerAddress.latitude != '' && customerAddress.latitude != null && customerAddress.longitude != '' && customerAddress.longitude != null) {
            storedatabygo = await storeDistancehp.checkStoreDistance(storeId, customerAddress.latitude, customerAddress.longitude);
            if (storedatabygo && storedatabygo.distance && storedatabygo.distance > 0) {
              let storeDistance = storedatabygo.distance;
              let deliveryChargesInKm = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Maximum delivery distance(In Km)" } });
              let deliveryChargesInKmValue = (deliveryChargesInKm && deliveryChargesInKm.value != '' && deliveryChargesInKm.value != null) ? deliveryChargesInKm.value : 6;
              if (storeDistance < deliveryChargesInKmValue) {
                if (Number(cartOriginalPrice) < 500) {
                  let deliveryCharge = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery charges" } });
                  let deliveryChargeAmount = (deliveryCharge && deliveryCharge.value != '' && deliveryCharge.value != '') ? deliveryCharge.value : 39;
                  cartTotalShippingPrice = Number(deliveryChargeAmount);
                }
              }
              deliveryPartnerName = 'Pidge';
            }
          } else {
            let foodPreparationTime = (brandDetails && brandDetails.foodPreparationTime != '' && brandDetails.foodPreparationTime != '') ? brandDetails.foodPreparationTime : 20;
            storedatabygo = {
              "distance": null,
              "duration": `${foodPreparationTime} min`,
              "openStore": openStore,
              "details": storeDetails
            }
          }
          let deliveryCharges = freeShippingChargesAvilable == true ? 0 : cartTotalShippingPrice;
          let deliveryChargesDiscount = freeShippingChargesAvilable == true ? cartTotalShippingPrice : 0;
          let cartOriginalPriceForPrime = 0;
          let cartTotalItemDiscount = 0;
          let cartOriginalDiscountedPrice = 0;
          let itemDiscountValue = await models.configuration.findOne({ where: { configurationType: 'Item Discount in percentage' } });
          var itemDiscounAamount = (itemDiscountValue && itemDiscountValue.value) ? Math.abs(itemDiscountValue.value) : 0;
          cartTotalItemDiscount = (cartOriginalPrice * itemDiscounAamount) / 100;
          cartOriginalDiscountedPrice = cartOriginalPrice - Number(cartTotalItemDiscount);
          cartOriginalPriceForPrime = cartOriginalDiscountedPrice;
          cartTotalPrice = cartTotalPrice - Number(cartTotalItemDiscount);
          if (getInstentCashback == true) {
            let itemDiscountValueForPrime = await models.configuration.findOne({ where: { configurationType: 'Item discount for premium customer in percentage' } });
            var itemDiscounAamountForPrime = (itemDiscountValueForPrime && itemDiscountValueForPrime.value) ? Math.abs(itemDiscountValueForPrime.value) : 0;
            if (itemDiscounAamountForPrime > 0) {
              var instantDiscountValue = (cartOriginalDiscountedPrice * Number(itemDiscounAamountForPrime)) / 100;
              cartTotalItemDiscount += instantDiscountValue
              cartOriginalPriceForPrime = cartOriginalDiscountedPrice - instantDiscountValue;
              cartTotalPrice = cartTotalPrice - instantDiscountValue;
            }
          }
          var cartDiscount = 0;
          var discountType = '';
          var discountCoupon = '';
          // let cartFinalPrice = cartOriginalPriceForPrime > 0 ? cartOriginalPriceForPrime : cartOriginalPrice;
          let cartFinalPrice = cartOriginalPrice;
          var useCoupon = false;
          let transInfo = await mloyal.mloyalCusBrandVisitInfoNew(customerDetails.mobile);
          let visitCount = 0;
          if (transInfo && transInfo.status == true && transInfo.data.Table && transInfo.data.Table.length > 0) {
            visitCount = transInfo.data.Table[0].Total_Visit;
          }

          if (visitCount > 0) {
            useCoupon = true;
          } else if (!mloyalApplyPoints) {
            useCoupon = true;
          }
          let isAppliedCoupon = false;
          let discountCouponTitle = null;
          let discountCouponDescription = null;
          let discountCouponDiscountValue = null;
          let tagOnApp = null;
          if (useCoupon == true) {
            if (mloyalApply && cartFinalPrice > 0) {
              var discountData = await dealCodeMaster.dealCodeChecking(mloyalApply.dealCode, customerId, cartFinalPrice, true);
              if (discountData && discountData.length > 0 && discountData[0].success == true && discountData[0].valid == true) {
                isAppliedCoupon = true;
                cartDiscount = Math.abs(discountData[0].totalOffer);
                cartTotalPrice = cartTotalPrice - cartDiscount;
                discountCoupon = mloyalApply.coupon;
                discountType = discountData[0].discountType;
                discountCouponTitle = discountData[0].title;
                discountCouponDescription = discountData[0].description;
                discountCouponDiscountValue = discountData[0].discountValue;
                tagOnApp = discountData[0].tagOnApp;
              }
            } else if (customerDetails && customerDetails.useNewLoyality == 'Yes') {
              if (visitCount > 0 && isRemovedCoupon == false) {
                var couponDetails = await mloyal.getCustomerActiveCouponList(customerId, 0, cartFinalPrice);
                if (couponDetails.length > 0) {
                  for (var q = 0; q < couponDetails.length; q++) {
                    if (couponDetails[q].autoApply == 'Yes') {
                      let isValidateCoupon = await couponValidation(customerId, couponDetails[q].couponCode, 'Mob_001', cartFinalPrice, storeId);
                      if (isValidateCoupon && isValidateCoupon.success == true) {
                        isAppliedCoupon = false;
                        cartDiscount = isValidateCoupon.discountAmount;
                        cartTotalPrice = cartTotalPrice - cartDiscount;
                        discountCoupon = couponDetails[q].couponCode;
                        tagOnApp = couponDetails[q].tagOnApp;
                        discountType = isValidateCoupon.discountType;
                        discountCouponTitle = isValidateCoupon.couponTitle;
                        discountCouponDescription = isValidateCoupon.couponDescription;
                        discountCouponDiscountValue = isValidateCoupon.couponDiscountValue;
                        break;
                      }
                    }
                  }
                }
              }
            }
          }
          // let packageCharge = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Packaging charges amount in percentage" } });
          // let packingChargeAmount = (packageCharge && packageCharge.value != '' && packageCharge.value != '') ? packageCharge.value : 10;
          // packagingAmount = Number(packingChargeAmount);
          // if (ordertype == 'Delivery') {
          //   itemCharges = (Math.abs(cartFinalPrice) * Math.abs(packagingAmount)) / 100;
          //   totalCharges = totalCharges + Math.abs(itemCharges);
          //   totalItemCharges = totalItemCharges + Math.abs(itemCharges);
          // } else if (ordertype == 'Dinein') {
          //   totalCharges = 0;
          //   totalItemCharges = 0;
          // } else if (ordertype == 'Take-Away') {
          //   totalCharges = 10;
          //   totalItemCharges = 10;
          // }
          let totalCharges = await checkPackageCharge(ordertype, storeDetails.storeCode, brandDetails.id, Math.abs(cartFinalPrice));
          totalItemCharges = totalCharges;
          let discountChargesAmount = 0;
          if (packagingChargesForPrimeCustomer != 0) {
            discountChargesAmount = totalItemCharges * (Math.abs(packagingChargesForPrimeCustomer) / 100);
            totalItemCharges = totalItemCharges - discountChargesAmount;
            totalChargesForPremiumCustomer = totalChargesForPremiumCustomer + Math.abs(totalItemCharges);
          }

          var packingCharges = totalCharges;
          cartTotalPrice = cartTotalPrice + Math.abs(totalChargesForPremiumCustomer > 0 ? totalChargesForPremiumCustomer : totalItemCharges)
          totalCharges = totalCharges + deliveryCharges;
          cartTotalPrice = cartTotalPrice + deliveryCharges;

          let useMloyalWallet = false;
          if (mloyalApplyPoints) {
            useMloyalWallet = true;
          } else if (visitCount > 0) {
            useMloyalWallet = true;
          } else if (isAppliedCoupon == false) {
            if (parseFloat(cartTotalPrice.toFixed(2)) > 200) {
              useMloyalWallet = true;
            }
          }
          let totalDiscountAmount = (deliveryChargesDiscount + cartTotalItemDiscount + cartDiscount + discountChargesAmount);
          let serviceAvailableForSelectdAddress = false;
          if (ordertype == 'Delivery') {
            let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum delivery distance' } });
            let maxDeliveryDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 7;
            if (storedatabygo && storedatabygo.distance && Number(storedatabygo.distance.toFixed(2)) <= Number(maxDeliveryDistance)) {
              serviceAvailableForSelectdAddress = true;
            } else {
              serviceAvailableForSelectdAddress = false
            }
          } else {
            serviceAvailableForSelectdAddress = true;
          }
          const response = {
            success: true,
            isNearestStore,
            isServiceableStore,
            message,
            brandId: brandDetails ? brandDetails.id : null,
            brandName: brandDetails ? brandDetails.name : null,
            details: list,
            ordertype: ordertype,
            cartTotalPrice: cartTotalPrice > 0 ? parseFloat(cartTotalPrice.toFixed(2)) : 0.00,
            tax: totalGst,
            packingCharges: packingCharges,
            packingChargesForPrime: totalChargesForPremiumCustomer,
            cartTotalShippingPrice: cartTotalShippingPrice,
            cartTotalShippingPriceForPrime: deliveryCharges,
            charges: totalCharges,
            cartItemCount: cartItem.length,
            cartOriginalPrice: cartOriginalPrice,
            cartOriginalPriceForPrime: (cartOriginalPrice == cartOriginalPriceForPrime) ? 0 : cartOriginalPriceForPrime,
            CartDiscount: Math.abs(cartDiscount),
            getInstentCashback: true,
            useMloyalWallet: useMloyalWallet,
            cartTotalItemDiscount: cartTotalItemDiscount,
            cartPointsDiscount: Math.abs(cartPointsDiscount),
            discountCoupon: discountCoupon,
            tagOnApp: tagOnApp,
            isAppliedCoupon: isAppliedCoupon,
            discountType: discountType,
            couponTitle: discountCouponTitle,
            couponDescription: discountCouponDescription,
            couponDiscountValue: discountCouponDiscountValue,
            cartTotalSpecialPrice: cartTotalSpecialPrice,
            totalDiscountAmount: totalDiscountAmount,
            storeDetails: storedatabygo,
            storeRating: storeDetails ? storeDetails.rating : "4.5",
            customerSelectedAddress: customerAddress ? customerAddress : null,
            serviceAvailableForSelectdAddress: serviceAvailableForSelectdAddress,
            deliveryPartnerName: deliveryPartnerName,
            errorNode: {
              errorCode: 0,
              errorMsg: "No Error"
            }
          }
          res.status(200).send(response)
        } else {
          await models.carts.destroy({
            where: {
              customerId: customerId,
              status: "Not Executed"
            }
          });
          res.status(200).send({
            success: true,
            details: [],
            cartTotalPrice: 0,
            tax: 0,
            charges: 0,
            cartItemCount: 0,
            cartTotalShippingPrice: 0,
            cartOriginalPrice: 0,
            CartDiscount: 0,
            cartTotalSpecialPrice: 0,
            message: "Store is temporarily closed",
            errorNode: {
              errorCode: 1,
              errorMsg: "Store is temporarily closed"
            }
          });
        }
      } else {
        res.status(200).send({
          success: true,
          details: [],
          cartTotalPrice: 0,
          tax: 0,
          charges: 0,
          cartItemCount: 0,
          cartTotalShippingPrice: 0,
          cartOriginalPrice: 0,
          CartDiscount: 0,
          cartTotalSpecialPrice: 0,
          message: "Your cart is empty",
          errorNode: {
            errorCode: 1,
            errorMsg: "Your cart is empty"
          }
        });
      }
    } else {
      return res.status(200).send({
        success: false,
        message: "Customer id is required",
        errorNode: {
          errorCode: 1,
          errorMsg: "Error"
        }
      });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/cartItemListing');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const cartItemListing = async (req, res) => {
  const customerId = req.body.customerId;
  const latitude = req.body.latitude;
  const longitude = req.body.longitude;

  const encryptedAppVersion = req.headers['appversion'];
  const encryptedDeviceId = req.headers['deviceid'];
  const encryptedDeviceName = req.headers['devicename'];
  const encryptedIp = req.headers['ip'];
  const encryptedPlatform = req.headers['platform'];
  try {
    if (!customerId) {
      return res.status(200).send({
        success: false,
        message: "Customer id is required",
        errorNode: {
          errorCode: 1,
          errorMsg: "Customer id is required"
        }
      });
    }
    if (!encryptedAppVersion && !encryptedDeviceId && !encryptedDeviceName && !encryptedIp && !encryptedPlatform) {
      return res.status(400).send({
        success: false,
        details: "",
        errorNode: { errorCode: 4, errorMsg: "Some headers are missing" }
      });
    }

    const checkHeaders = await validation.headerData(encryptedAppVersion, encryptedDeviceId, encryptedDeviceName, encryptedIp, encryptedPlatform)
    if (checkHeaders.success) {
      checkHeaders.data.Latitude = latitude;
      checkHeaders.data.Longitude = longitude;
      checkHeaders.data.Event = 'Checkout';
    } else {
      return res.status(200).send({
        success: false,
        details: "",
        errorNode: { errorCode: 1, errorMsg: "Wrong headers" }
      });
    }

    saveHeaderData(customerId, checkHeaders.data);
    var cartItem = await models.carts.findAll({
      where: { customerId: customerId, status: "Not Executed" },
      include: [
        {
          model: models.products
        },
        {
          model: models.cartAddonsItem,
          attributes: ["id"],
          include: [
            {
              model: models.addons,
              attributes: ["id", "aGroupsId", "storeId", "productTitle", "productPrice", "vegOnly"],
              include: {
                model: models.addongroups,
                attributes: ["id", "title", "maximumAllowed", "minimumNeeded", "storeId"],
              },
            },
          ],
        },
      ],
    });

    if (cartItem.length == 0) {
      res.status(200).send({
        success: true,
        details: [],
        cartTotalPrice: 0,
        tax: 0,
        charges: 0,
        cartItemCount: 0,
        cartTotalShippingPrice: 0,
        cartOriginalPrice: 0,
        CartDiscount: 0,
        cartTotalSpecialPrice: 0,
        message: "Your cart is empty",
        errorNode: {
          errorCode: 1,
          errorMsg: "Your cart is empty"
        }
      });
    }

    let cartCouponRemoveCheck = await models.carts.findOne({
      where: { customerId: customerId, status: "Not Executed", isRemovedCoupon: true },
    });
    const isRemovedCoupon = cartCouponRemoveCheck ? true : false;
    const storeId = cartItem[0].storeId;
    const ordertype = cartItem[0].orderType;

    let list = [];
    let cartTotalPrice = 0;
    let cartOriginalPrice = 0;
    let cartTotalSpecialPrice = 0;
    var packagingChargesForPrimeCustomer = 0;
    var totalChargesForPremiumCustomer = 0;
    let totalItemCharges = 0;
    let openStore = true;
    let isNearestStore = true;
    let isServiceableStore = true;
    var getInstentCashback = false;
    var freeShippingChargesAvilable = false;
    let message = '';
    let deliveryPartnerName = '';

    var storeDetails = await models.stores.findOne({
      where: { id: storeId, status: 'Yes' }
    });
    if (!storeDetails) {
      res.status(200).send({
        success: true,
        details: [],
        cartTotalPrice: 0,
        tax: 0,
        charges: 0,
        cartItemCount: 0,
        cartTotalShippingPrice: 0,
        cartOriginalPrice: 0,
        CartDiscount: 0,
        cartTotalSpecialPrice: 0,
        message: "Store not found or inactive",
        errorNode: {
          errorCode: 1,
          errorMsg: "Store not found or inactive"
        }
      });
    }
    if (storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
      let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
      if (checkStoreTime && checkStoreTime == true) {
        openStore = true;
      } else {
        openStore = false;
      }
    }
    if (openStore == false) {
      await models.carts.destroy({
        where: {
          customerId: customerId,
          status: "Not Executed"
        }
      });
      res.status(200).send({
        success: true,
        details: [],
        cartTotalPrice: 0,
        tax: 0,
        charges: 0,
        cartItemCount: 0,
        cartTotalShippingPrice: 0,
        cartOriginalPrice: 0,
        CartDiscount: 0,
        cartTotalSpecialPrice: 0,
        message: "Store is temporarily closed",
        errorNode: {
          errorCode: 1,
          errorMsg: "Store is temporarily closed"
        }
      });
    }
    if (ordertype == 'Dinein') {
      if (latitude && longitude) {
        let currentLocationDistance = await checkStoreData(latitude, longitude, storeId);
        if (currentLocationDistance && currentLocationDistance.dataValues.distance > 0) {
          const netDistance = currentLocationDistance.dataValues.distance;
          const storeDistance = netDistance > 0 ? Number(netDistance.toFixed(2)) : 0;
          let distanceInMeter = storeDistance * 1000

          if (distanceInMeter > 50) {
            let roundedDistance = Math.floor(distanceInMeter);
            isNearestStore = false;
            message = roundedDistance >= 1000 ? `Your nearest dine in store is located approximately ${storeDistance} km away. Would you still like to dine in at this store?` : `Your nearest dine in store is located approximately ${roundedDistance} meters away. Would you still like to dine in at this store?`
          }
          if (storeDistance > 8) {
            isServiceableStore = false;
          }
        }
      }
    } else if (ordertype == 'Take-Away') {
      if (latitude && longitude) {
        let currentLocationDistance = await checkStoreData(latitude, longitude, storeId);
        if (currentLocationDistance && currentLocationDistance.dataValues.distance > 0) {
          const netDistance = currentLocationDistance.dataValues.distance;
          const storeDistance = netDistance > 0 ? Number(netDistance.toFixed(2)) : 0;

          if (storeDistance > 8) {
            isServiceableStore = false;
          }
        }
      }
    }
    var customerDetails = await models.customers.findOne({ attributes: ["id", "useNewLoyality", "mobile"], where: { id: customerId } });
    var customerAddress = await models.manageAddresses.findOne({ where: { customerId: customerId, isPrimary: 'Yes' } });


    const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, storeId: storeId, status: "Not Executed" } });
    const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, storeId: storeId, status: "Not Executed" } });

    let customerPremiumCheck = await models.subscription.findOne({ where: { customerId: customerId } });
    if (customerPremiumCheck && customerPremiumCheck.status == 'Yes' && customerPremiumCheck.fromDate != '' && customerPremiumCheck.fromDate != null && customerPremiumCheck.toDate != '' && customerPremiumCheck.toDate != null) {
      var currentDate = moment(new Date()).format('YYYY-MM-DD');
      if (moment(customerPremiumCheck.fromDate).format('YYYY-MM-DD') <= currentDate && moment(customerPremiumCheck.toDate).format('YYYY-MM-DD') >= currentDate) {
        let packagingChargesDiscountForPermiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Packaging charges discount for premium customer" } });
        let noOfFreeDeliveryForPremiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "No of free delivery for premium customer" } });
        let freeDeliveryDurationForPremiumCustomer = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Free delivery duration for premium customer" } });

        let packagingChargesDiscount = (packagingChargesDiscountForPermiumCustomer && packagingChargesDiscountForPermiumCustomer.value != '' && packagingChargesDiscountForPermiumCustomer.value != null) ? packagingChargesDiscountForPermiumCustomer.value : 50;
        let noOfFreeDelivery = (noOfFreeDeliveryForPremiumCustomer && noOfFreeDeliveryForPremiumCustomer.value != '' && noOfFreeDeliveryForPremiumCustomer.value != null) ? noOfFreeDeliveryForPremiumCustomer.value : 5;
        let freeDeliveryDuration = (freeDeliveryDurationForPremiumCustomer && freeDeliveryDurationForPremiumCustomer.value != '' && freeDeliveryDurationForPremiumCustomer.value != null) ? freeDeliveryDurationForPremiumCustomer.value : 90;
        let freeDeliveryStartDate = moment(customerPremiumCheck.fromDate).format('YYYY-MM-DD');
        let freeDeliveryEndDate = moment(customerPremiumCheck.toDate).format('YYYY-MM-DD');
        let freeDeliveryDurationPhase = 365 / Number(freeDeliveryDuration);

        packagingChargesForPrimeCustomer = Math.abs(packagingChargesDiscount);
        getInstentCashback = true;

        if (freeDeliveryDurationPhase > 0) {
          for (var d = 0; d < freeDeliveryDurationPhase; d++) {
            let maxDate = moment(freeDeliveryStartDate).add(freeDeliveryDuration, 'days').format('YYYY-MM-DD')
            maxDate > freeDeliveryEndDate ? maxDate = freeDeliveryEndDate : maxDate = maxDate;
            if (freeDeliveryStartDate <= currentDate && maxDate >= currentDate) {
              let customerOrderCount = await models.orders.count({
                where: {
                  customerId: customerId,
                  paymentStatus: 'Done',
                  orderType: 'Delivery',
                  orderStatus: 'Order Delivered',
                  createdAt: {
                    [Sequelize.Op.gte]: freeDeliveryStartDate,
                    [Sequelize.Op.lte]: maxDate
                  }
                }
              });
              if (customerOrderCount < noOfFreeDelivery) {
                freeShippingChargesAvilable = true;
              }
              break;
            }
            freeDeliveryStartDate = moment(maxDate).add(1, 'days').format('YYYY-MM-DD');
          }
        }
      }
    };

    let cartOriginalPriceForPrime = 0;
    let cartTotalItemDiscount = 0;
    let cartOriginalDiscountedPrice = 0;
    let customerCartDetailsArr = [];

    let itemDiscountValue = await models.configuration.findOne({ where: { configurationType: 'Item Discount in percentage' } });
    let itemDiscountValueForPrime = await models.configuration.findOne({ where: { configurationType: 'Item discount for premium customer in percentage' } });

    for (var j = 0; j < cartItem.length; j++) {
      if (cartItem[j].product.id) {
        let productPrice = 0;
        let itemPrice = 0;
        let cartItemTitle = '';
        let cartItemSlug = '';
        let cartItemWeight = '';
        let cartItemImage = '';
        let cartItemShortDescription = '';
        let cartItemSpecialPrice = '';
        let cartItemId = '';
        let cartItemType = '';
        let cartItemThumbnailImages = req.app.locals.baseurl + "admin/products/no_image.jpg";
        let isConfigurable = false;
        let configurableDetails = null;
        let isVeg = null;
        let addons = [];
        let addonsprice = 0;
        let itemGst = [];
        let itemCharges = [];
        let totalItemGst = 0;
        let selectdAdGroup = [];
        var onlyProductPrice = 0;

        if (cartItem[j].productId && cartItem[j].productId != null && cartItem[j].productId != '') {
          if (cartItem[j].cartAddonsItems) {
            let addonCheck = await cartItemAddonCheck(cartItem[j].cartAddonsItems);
            if (addonCheck && addonCheck.isAddonAvailable == true) {
              addonsprice = addonCheck.addonsPrice;
              selectdAdGroup = addonCheck.selectedAdGroup;
            }
          }

          let isAvailableSpecialPrice = false;
          if (cartItem[j].product.specialPrice && cartItem[j].product.specialPrice != null && cartItem[j].product.specialPrice != '' && cartItem[j].product.specialPrice > 0) {
            isAvailableSpecialPrice = await cartItemSpecialPriceCheck(cartItem[j].product.specialPrice, cartItem[j].product.specialPriceFor, cartItem[j].product.specialPriceFrom, cartItem[j].product.specialPriceTo, ordertype);
          }

          if (isAvailableSpecialPrice == true) {
            itemPrice = cartItem[j].product.specialPrice;
          } else {
            itemPrice = cartItem[j].product.price ? cartItem[j].product.price : 0;
          }
          productPrice = itemPrice;
          cartItemSpecialPrice = cartItem[j].product.specialPrice ? cartItem[j].product.specialPrice : null;

          let productImages = await models.products.findOne({ attributes: ["id", "imageUrl", "upImageUrl"], where: { id: cartItem[j].productId } });
          if (productImages && productImages.upImageUrl && productImages.upImageUrl != "" && productImages.upImageUrl != null) {
            cartItemThumbnailImages = productImages.upImageUrl;
          }

          cartItemTitle = cartItem[j].product.title ? cartItem[j].product.title : null;
          cartItemSlug = cartItem[j].product.slug ? cartItem[j].product.slug : null;
          cartItemWeight = cartItem[j].product.weight ? cartItem[j].product.weight : null;
          cartItemImage = (cartItem[j].product && cartItem[j].product.upImageUrl != '' && cartItem[j].product.upImageUrl != null) ? cartItem[j].product.upImageUrl : null;
          cartItemShortDescription = cartItem[j].product.shortDescription ? cartItem[j].product.shortDescription : 0;
          cartItemId = cartItem[j].productId ? cartItem[j].productId : null;
          cartItemType = 'product';
          isVeg = cartItem[j].product.vegOnly ? cartItem[j].product.vegOnly : null;
        }
        var productTotalPrice = 0;
        var productOriginalPrice = 0;
        var productSpecialPrice = 0;
        if (cartItem[j].itemQuantity >= 1) {
          productTotalPrice = (Math.abs(cartItem[j].itemQuantity) * Math.abs(itemPrice)) + (Math.abs(cartItem[j].itemQuantity) * Math.abs(addonsprice));
          productOriginalPrice = (Math.abs(cartItem[j].itemQuantity) * Math.abs(productPrice)) + (Math.abs(cartItem[j].itemQuantity) * Math.abs(addonsprice));
          productSpecialPrice = (Math.abs(cartItem[j].itemQuantity) * Math.abs(cartItemSpecialPrice));
        }

        let itemDiscounAamount = (itemDiscountValue && itemDiscountValue.value) ? Math.abs(itemDiscountValue.value) : 0;
        let productItemDiscount = ((Math.abs(cartItem[j].itemQuantity) * Math.abs(productPrice)) * Number(itemDiscounAamount)) / 100;
        let productPriceAfterInstantDiscount = (Math.abs(cartItem[j].itemQuantity) * Math.abs(productPrice)) - Number(productItemDiscount);


        if (getInstentCashback == true) {
          var itemDiscounAamountForPrime = (itemDiscountValueForPrime && itemDiscountValueForPrime.value) ? Math.abs(itemDiscountValueForPrime.value) : 0;
          if (itemDiscounAamountForPrime > 0) {
            var instantDiscountValue = (productPriceAfterInstantDiscount * Number(itemDiscounAamountForPrime)) / 100;
            productPriceAfterInstantDiscount = productPriceAfterInstantDiscount - instantDiscountValue;
          }
        }
        cartOriginalPrice += productOriginalPrice;
        cartTotalSpecialPrice += productSpecialPrice;
        cartTotalPrice += Number(productPriceAfterInstantDiscount) + (addonsprice * cartItem[j].itemQuantity);
        onlyProductPrice += Number(productPriceAfterInstantDiscount);

        customerCartDetailsArr.push({
          "id": cartItem[j].id,
          "storeId": cartItem[j].storeId,
          "productId": cartItem[j].productId,
          "itemQuantity": cartItem[j].itemQuantity,
          "orderType": cartItem[j].orderType,
          "customerId": cartItem[j].customerId,
          "status": cartItem[j].status,
          "cartItemId": cartItemId,
          "title": cartItemTitle,
          "slug": cartItemSlug,
          "weight": cartItemWeight,
          "image": cartItemImage,
          "shortDescription": cartItemShortDescription,
          "specialPrice": cartItemSpecialPrice,
          "price": Math.trunc(Number(productPrice)),
          "thumbnailImages": cartItemThumbnailImages,
          "productTotalPrice": parseFloat(productTotalPrice.toFixed(2)),
          "withoutCharges": productOriginalPrice,
          "type": cartItemType,
          "isConfigurable": isConfigurable,
          "configurableDetails": configurableDetails,
          "isVeg": isVeg,
          "addons": selectdAdGroup,
          "tax": itemGst,
          "charges": itemCharges,
          "product": {
            "id": cartItem[j].product.id,
            "title": cartItem[j].product.title,
            "slug": cartItem[j].product.slug,
            "taxIds": cartItem[j].product.taxIds,
            "originalPrice": itemPrice,
            "price": productPriceAfterInstantDiscount / cartItem[j].itemQuantity,
            "addonPrice": addonsprice / cartItem[j].itemQuantity,
          }
        });

      } else {
        await models.carts.destroy({
          where: {
            customerId: customerId,
            productId: cartItem[j].productId,
            status: "Not Executed"
          }
        });
      }
    }
    let isAppliedCoupon = false;
    let discountCouponTitle = null;
    let discountCouponDescription = null;
    let discountCouponDiscountValue = null;
    let tagOnApp = null;
    var cartCouponDiscount = 0;
    var discountType = '';
    var discountCoupon = '';
    let cartFinalPrice = cartOriginalPrice;
    let dealcodeDiscountedProductArr = [];
    let discountedProductArr = [];
    let cartTotalPriceData = 0;
    var visitCount = 0;
    var totalGst = 0;

    if (customerCartDetailsArr.length > 0) {

      var useCoupon = false;
      let transInfo = await mloyal.mloyalCusBrandVisitInfoNew(customerDetails.mobile);
      if (transInfo && transInfo.status == true && transInfo.data.Table && transInfo.data.Table.length > 0) {
        visitCount = transInfo.data.Table[0].Total_Visit;
      }

      if (visitCount > 0) {
        useCoupon = true;
      } else if (!mloyalApplyPoints) {
        useCoupon = true;
      }

      if (useCoupon == true) {
        if (mloyalApply && cartFinalPrice > 0) {
          var discountData = await dealCodeMaster.dealCodeChecking(mloyalApply.dealCode, customerId, onlyProductPrice, true, customerCartDetailsArr);
          if (discountData && discountData.length > 0 && discountData[0].success == true && discountData[0].valid == true) {
            isAppliedCoupon = true;
            cartCouponDiscount = Math.abs(discountData[0].totalOffer);
            cartTotalPrice = cartTotalPrice - cartCouponDiscount;
            discountCoupon = mloyalApply.coupon;
            discountType = discountData[0].discountType;
            discountCouponTitle = discountData[0].title;
            discountCouponDescription = discountData[0].description;
            discountCouponDiscountValue = discountData[0].discountValue;
            tagOnApp = discountData[0].tagOnApp;
            dealcodeDiscountedProductArr = discountData[0].discountProductDetails;
          }
        } else if (customerDetails && customerDetails.useNewLoyality == 'Yes') {
          if (visitCount > 0 && isRemovedCoupon == false) {
            var couponDetails = await mloyal.getCustomerActiveCouponList(customerId, 0, onlyProductPrice);
            if (couponDetails.length > 0) {
              for (var q = 0; q < couponDetails.length; q++) {
                if (couponDetails[q].autoApply == 'Yes') {
                  let isValidateCoupon = await couponValidation(customerId, couponDetails[q].couponCode, 'Mob_001', onlyProductPrice, storeId);
                  if (isValidateCoupon && isValidateCoupon.success == true) {
                    isAppliedCoupon = false;
                    cartCouponDiscount = isValidateCoupon.discountAmount;
                    cartTotalPrice = cartTotalPrice - cartCouponDiscount;
                    discountCoupon = couponDetails[q].couponCode;
                    tagOnApp = couponDetails[q].tagOnApp;
                    discountType = isValidateCoupon.discountType;
                    discountCouponTitle = isValidateCoupon.couponTitle;
                    discountCouponDescription = isValidateCoupon.couponDescription;
                    discountCouponDiscountValue = isValidateCoupon.couponDiscountValue;
                    dealcodeDiscountedProductArr = isValidateCoupon.discountProductDetails;
                    break;
                  }
                }
              }
            }
          }
        }
        if (cartCouponDiscount > 0) {
          if (dealcodeDiscountedProductArr.length > 0) {
            for (var r = 0; r < customerCartDetailsArr.length; r++) {
              for (var s = 0; s < dealcodeDiscountedProductArr.length; s++) {
                if (customerCartDetailsArr[r].productId == dealcodeDiscountedProductArr[s].id) {
                  discountedProductArr.push({
                    "id": customerCartDetailsArr[r].productId,
                    "itemQuantity": customerCartDetailsArr[r].itemQuantity,
                    "productPrice": customerCartDetailsArr[r].product.price,
                  });
                  break;
                }
              }
            }

          }

        }

      }

      // if (cartItem[j].product.taxIds != '' && cartItem[j].product.taxIds != null) {
      //   itemGst = await getTaxAmount(productTotalPrice, cartItem[j].product.taxIds);
      //   totalGst = totalGst + Math.abs(itemGst.itemTotalTax);
      //   totalItemGst = totalItemGst + Math.abs(itemGst.itemTotalTax);
      // }

      let sumOfDiscountedProductPrice = 0;
      if (discountedProductArr.length > 0) {
        sumOfDiscountedProductPrice = discountedProductArr.map(item => Number(item.productPrice) * Number(item.itemQuantity)).reduce((sum, current) => sum + current, 0);
      }
      let itemGst = [];
      let totalItemGst = 0;
      for (var c = 0; c < customerCartDetailsArr.length; c++) {

        let productCalPriceAfterDiscount = customerCartDetailsArr[c].product.price;
        for (var r = 0; r < discountedProductArr.length; r++) {
          if (customerCartDetailsArr[c].product.id == discountedProductArr[r].id) {
            let productCalPrice = Number(discountedProductArr[r].productPrice);
            let productCalQty = Number(discountedProductArr[r].itemQuantity);
            let productDiscount = 0;
            if (parseFloat(cartCouponDiscount).toFixed(2) > 0) {
              productDiscount = parseFloat(cartCouponDiscount * (productCalPrice * productCalQty) / sumOfDiscountedProductPrice).toFixed(2);
            }
            productCalPriceAfterDiscount = (parseFloat(productCalPrice) - parseFloat(productDiscount / productCalQty)).toFixed(2);
            break;
          }
        }

        let productActualPriceData = productCalPriceAfterDiscount * customerCartDetailsArr[c].itemQuantity;
        if (customerCartDetailsArr[c].product.taxIds != '' && customerCartDetailsArr[c].product.taxIds != null) {
          itemGst = await getTaxAmount(productActualPriceData, customerCartDetailsArr[c].product.taxIds);
          totalGst += Math.abs(itemGst.itemTotalTax);
          totalItemGst = Math.abs(itemGst.itemTotalTax);
        }

        let productTotalPriceData = productActualPriceData + (Number(customerCartDetailsArr[c].itemQuantity) * Number(customerCartDetailsArr[c].product.addonPrice)) + totalItemGst;


        list.push({
          cartId: customerCartDetailsArr[c].id,
          customerId: customerCartDetailsArr[c].customerId,
          storeId: customerCartDetailsArr[c].storeId,
          itemQuantity: customerCartDetailsArr[c].itemQuantity,
          status: customerCartDetailsArr[c].status,
          id: customerCartDetailsArr[c].cartItemId,
          title: customerCartDetailsArr[c].title,
          slug: customerCartDetailsArr[c].slug,
          weight: customerCartDetailsArr[c].weight,
          image: customerCartDetailsArr[c].image,
          shortDescription: customerCartDetailsArr[c].shortDescription,
          specialPrice: customerCartDetailsArr[c].specialPrice,
          price: Math.trunc(Number(customerCartDetailsArr[c].price)),
          thumbnailImages: customerCartDetailsArr[c].thumbnailImages,
          productTotalPrice: parseFloat(productTotalPriceData.toFixed(2)),
          withoutCharges: customerCartDetailsArr[c].withoutCharges,
          type: customerCartDetailsArr[c].type,
          isConfigurable: customerCartDetailsArr[c].isConfigurable,
          configurableDetails: customerCartDetailsArr[c].configurableDetails,
          isVeg: customerCartDetailsArr[c].isVeg,
          addons: customerCartDetailsArr[c].addons,
          tax: itemGst,
          charges: customerCartDetailsArr[c].charges
        });

        cartTotalPriceData += Number(productTotalPriceData);

      }
    }
    if (cartTotalPriceData > 0) {
      cartTotalPrice = cartTotalPriceData;
    }
    let cartPointsDiscount = 0;//cartOriginalPrice - cartTotalPrice;
    if (mloyalApplyPoints && mloyalApplyPoints.points > 0) {
      if (mloyalApply) {
        const transInfo = await mloyal.loyalityClosingBalance(customerDetails.mobile);
        if (transInfo && transInfo.status == true) {
          const redeemAbleBalance = Number(transInfo.LoyalityRechargeValue);
          if (redeemAbleBalance > 0) {
            if (mloyalApplyPoints.points > redeemAbleBalance) {
              await models.mloyalApplyPoints.update({
                points: redeemAbleBalance,
              }, { where: { id: mloyalApplyPoints.id } });
              cartPointsDiscount = Math.abs(redeemAbleBalance);
              cartTotalPrice = cartTotalPrice - cartPointsDiscount;
            } else {
              cartPointsDiscount = Math.abs(mloyalApplyPoints.points);
              cartTotalPrice = cartTotalPrice - cartPointsDiscount;
            }
          } else {
            await models.mloyalApplyPoints.update({
              status: 'Removed',
            }, { where: { id: mloyalApplyPoints.id } });
          }
        }
      } else {
        const pointvalidation = await mloyal.mloyalPointsValidationNew(customerDetails.mobile, mloyalApplyPoints.points, mloyalApplyPoints.storeCode);
        if (pointvalidation.status == true) {
          cartPointsDiscount = Math.abs(mloyalApplyPoints.points);
          cartTotalPrice = cartTotalPrice - cartPointsDiscount;
        }
      }
    }
    var cartTotalShippingPrice = 0;
    let storedatabygo = '';
    var brandDetails = await models.client.findOne({ attributes: ["id", "name", "foodPreparationTime"], where: { id: storeDetails.clientId } });
    if (ordertype == 'Delivery' && customerAddress && customerAddress.latitude != '' && customerAddress.latitude != null && customerAddress.longitude != '' && customerAddress.longitude != null) {
      storedatabygo = await storeDistancehp.checkStoreDistance(storeId, customerAddress.latitude, customerAddress.longitude);
      if (storedatabygo && storedatabygo.distance && storedatabygo.distance > 0) {
        let storeDistance = storedatabygo.distance;
        let deliveryChargesInKm = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Maximum delivery distance(In Km)" } });
        let deliveryChargesInKmValue = (deliveryChargesInKm && deliveryChargesInKm.value != '' && deliveryChargesInKm.value != null) ? deliveryChargesInKm.value : 6;
        if (storeDistance < deliveryChargesInKmValue) {
          if (Number(cartOriginalPrice) < 500) {
            let deliveryCharge = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery charges" } });
            let deliveryChargeAmount = (deliveryCharge && deliveryCharge.value != '' && deliveryCharge.value != '') ? deliveryCharge.value : 39;
            cartTotalShippingPrice = Number(deliveryChargeAmount);
          }
        }
        deliveryPartnerName = 'Pidge';
      }
    } else {
      let foodPreparationTime = (brandDetails && brandDetails.foodPreparationTime != '' && brandDetails.foodPreparationTime != '') ? brandDetails.foodPreparationTime : 20;
      storedatabygo = {
        "distance": null,
        "duration": `${foodPreparationTime} min`,
        "openStore": openStore,
        "details": storeDetails
      }
    }
    let deliveryCharges = freeShippingChargesAvilable == true ? 0 : cartTotalShippingPrice;
    let deliveryChargesDiscount = freeShippingChargesAvilable == true ? cartTotalShippingPrice : 0;

    // // let cartOriginalPriceForPrime = 0;
    // // let cartTotalItemDiscount = 0;
    // // let cartOriginalDiscountedPrice = 0;
    // let itemDiscountValue = await models.configuration.findOne({ where: { configurationType: 'Item Discount in percentage' } });
    // var itemDiscounAamount = (itemDiscountValue && itemDiscountValue.value) ? Math.abs(itemDiscountValue.value) : 0;
    // cartTotalItemDiscount = (cartOriginalPrice * itemDiscounAamount) / 100;
    // cartOriginalDiscountedPrice = cartOriginalPrice - Number(cartTotalItemDiscount);
    // cartOriginalPriceForPrime = cartOriginalDiscountedPrice;
    // cartTotalPrice = cartTotalPrice - Number(cartTotalItemDiscount);
    // if (getInstentCashback == true) {
    //   let itemDiscountValueForPrime = await models.configuration.findOne({ where: { configurationType: 'Item discount for premium customer in percentage' } });
    //   var itemDiscounAamountForPrime = (itemDiscountValueForPrime && itemDiscountValueForPrime.value) ? Math.abs(itemDiscountValueForPrime.value) : 0;
    //   if (itemDiscounAamountForPrime > 0) {
    //     var instantDiscountValue = (cartOriginalDiscountedPrice * Number(itemDiscounAamountForPrime)) / 100;
    //     cartTotalItemDiscount += instantDiscountValue
    //     cartOriginalPriceForPrime = cartOriginalDiscountedPrice - instantDiscountValue;
    //     cartTotalPrice = cartTotalPrice - instantDiscountValue;
    //   }
    // }

    // let packageCharge = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Packaging charges amount in percentage" } });
    // let packingChargeAmount = (packageCharge && packageCharge.value != '' && packageCharge.value != '') ? packageCharge.value : 10;
    // packagingAmount = Number(packingChargeAmount);
    // if (ordertype == 'Delivery') {
    //   itemCharges = (Math.abs(cartFinalPrice) * Math.abs(packagingAmount)) / 100;
    //   totalCharges = totalCharges + Math.abs(itemCharges);
    //   totalItemCharges = totalItemCharges + Math.abs(itemCharges);
    // } else if (ordertype == 'Dinein') {
    //   totalCharges = 0;
    //   totalItemCharges = 0;
    // } else if (ordertype == 'Take-Away') {
    //   totalCharges = 10;
    //   totalItemCharges = 10;
    // }
    let totalCharges = await checkPackageCharge(ordertype, storeDetails.storeCode, brandDetails.id, Math.abs(cartFinalPrice));
    totalItemCharges = totalCharges;
    let discountChargesAmount = 0;
    if (packagingChargesForPrimeCustomer != 0) {
      discountChargesAmount = totalItemCharges * (Math.abs(packagingChargesForPrimeCustomer) / 100);
      totalItemCharges = totalItemCharges - discountChargesAmount;
      totalChargesForPremiumCustomer = totalChargesForPremiumCustomer + Math.abs(totalItemCharges);
    }

    var packingCharges = totalCharges;
    cartTotalPrice = cartTotalPrice + Math.abs(totalChargesForPremiumCustomer > 0 ? totalChargesForPremiumCustomer : totalItemCharges)
    totalCharges = totalCharges + deliveryCharges;
    cartTotalPrice = cartTotalPrice + deliveryCharges;

    let useMloyalWallet = false;
    if (mloyalApplyPoints) {
      useMloyalWallet = true;
    } else if (visitCount > 0) {
      useMloyalWallet = true;
    } else if (isAppliedCoupon == false) {
      if (parseFloat(cartTotalPrice.toFixed(2)) > 200) {
        useMloyalWallet = true;
      }
    }
    let totalDiscountAmount = (deliveryChargesDiscount + cartTotalItemDiscount + cartCouponDiscount + discountChargesAmount);
    let serviceAvailableForSelectdAddress = false;
    if (ordertype == 'Delivery') {
      let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum delivery distance' } });
      let maxDeliveryDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 7;
      if (storedatabygo && storedatabygo.distance && Number(storedatabygo.distance.toFixed(2)) <= Number(maxDeliveryDistance)) {
        serviceAvailableForSelectdAddress = true;
      } else {
        serviceAvailableForSelectdAddress = false
      }
    } else {
      serviceAvailableForSelectdAddress = true;
    }
    const response = {
      success: true,
      isNearestStore,
      isServiceableStore,
      message,
      brandId: brandDetails ? brandDetails.id : null,
      brandName: brandDetails ? brandDetails.name : null,
      details: list,
      ordertype: ordertype,
      cartTotalPrice: cartTotalPrice > 0 ? parseFloat(cartTotalPrice.toFixed(2)) : 0.00,
      tax: totalGst,
      packingCharges: packingCharges,
      packingChargesForPrime: totalChargesForPremiumCustomer,
      cartTotalShippingPrice: cartTotalShippingPrice,
      cartTotalShippingPriceForPrime: deliveryCharges,
      charges: totalCharges,
      cartItemCount: cartItem.length,
      cartOriginalPrice: cartOriginalPrice,
      cartOriginalPriceForPrime: (cartOriginalPrice == cartOriginalPriceForPrime) ? 0 : cartOriginalPriceForPrime,
      CartDiscount: Math.abs(cartCouponDiscount),
      getInstentCashback: true,
      useMloyalWallet: useMloyalWallet,
      cartTotalItemDiscount: cartTotalItemDiscount,
      cartPointsDiscount: Math.abs(cartPointsDiscount),
      discountCoupon: discountCoupon,
      tagOnApp: tagOnApp,
      isAppliedCoupon: isAppliedCoupon,
      discountType: discountType,
      couponTitle: discountCouponTitle,
      couponDescription: discountCouponDescription,
      couponDiscountValue: discountCouponDiscountValue,
      cartTotalSpecialPrice: cartTotalSpecialPrice,
      totalDiscountAmount: totalDiscountAmount,
      storeDetails: storedatabygo,
      storeRating: storeDetails ? storeDetails.rating : "4.5",
      customerSelectedAddress: customerAddress ? customerAddress : null,
      serviceAvailableForSelectdAddress: serviceAvailableForSelectdAddress,
      deliveryPartnerName: deliveryPartnerName,
      errorNode: {
        errorCode: 0,
        errorMsg: "No Error"
      }
    }
    res.status(200).send(response)
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/cartItemListing');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

async function cartItemAddonCheck(addonitems) {

  let addons = [];
  let addonsprice = 0;

  for (var cai = 0; cai < addonitems.length; cai++) {
    var oneAddon = addonitems[cai];
    var inaddons = oneAddon.addon;
    if (inaddons && inaddons.addongroup) {
      var addongroup = inaddons.addongroup;
      addonsprice = addonsprice + Math.abs(inaddons.productPrice);
      addons.push({
        cartAddonItemId: oneAddon.id,
        productId: inaddons.id,
        title: inaddons.productTitle,
        price: inaddons.productPrice,
        vegOnly: inaddons.vegOnly,
        addonsGroupid: addongroup.id,
        addonstitle: addongroup.title,
        maximumAllowed: addongroup.maximumAllowed,
        minimumNeeded: addongroup.minimumNeeded,
        addonId: oneAddon.id
      });
    }
  }
  var selectdAdGroup = [];
  var gpIds = [];

  if (addons.length > 0) {
    for (var ads = 0; ads < addons.length; ads++) {
      var addlist = [];
      var adGId = addons[ads].addonsGroupid;
      if (gpIds.indexOf(adGId) === -1) {
        gpIds.push(adGId);
        for (var bds = 0; bds < addons.length; bds++) {
          if (addons[bds].addonsGroupid == adGId) {
            addlist.push({
              cartAddonItemId: addons[bds].cartAddonItemId,
              productId: addons[bds].productId,
              title: addons[bds].title,
              price: addons[bds].price,
              vegOnly: addons[bds].vegOnly,
              addonId: addons[bds].addonId
            });
          }
        }
        selectdAdGroup.push({
          addonsGroupid: addons[ads].addonsGroupid,
          addonstitle: addons[ads].addonstitle,
          maximumAllowed: addons[ads].maximumAllowed,
          minimumNeeded: addons[ads].minimumNeeded,
          addonList: addlist
        });
      }
    }
  }
  return {
    isAddonAvailable: addons.length > 0 ? true : false,
    addonsPrice: addonsprice,
    selectedAdGroup: selectdAdGroup
  };
}

async function cartItemSpecialPriceCheck(specialPrice, specialPriceFor, specialPriceFrom, specialPriceTo, ordertype) {
  var isAvailableSpecialPrice = false;
  var currentDateTime = moment(Date.now()).format("YYYY-MM-DD HH:mm:ss");
  if (specialPrice && specialPrice != null && specialPrice != '' && specialPrice > 0) {

    if (specialPriceFor != '' && specialPriceFor != null) {
      let specialPriceForArr = specialPriceFor.split(',').map(item => item.trim());
      if (specialPriceForArr.includes(ordertype)) {
        if (specialPriceFrom != null && specialPriceTo != null) {
          if (moment(specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDateTime && moment(specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDateTime) {
            isAvailableSpecialPrice = true;
          }
        } else if (specialPriceFrom != null && specialPriceTo == null) {
          if (moment(specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDateTime) {
            isAvailableSpecialPrice = true;
          }
        } else if (specialPriceFrom == null && specialPriceTo != null) {
          if (moment(specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDateTime) {
            isAvailableSpecialPrice = true;
          }
        } else if (specialPriceFrom == null && specialPriceTo == null) {
          isAvailableSpecialPrice = true;
        }
      }
    }
  }
  return isAvailableSpecialPrice;
}

const cartItemCount = async (req, res) => {
  const { customerId } = req.body;

  if (!customerId) {
    return res.status(400).send({
      success: false,
      message: "Customer id is required",
      errorNode: { errorCode: 1, errorMsg: "Customer id is required" },
    });
  }

  try {
    const cartItems = await models.carts.findAll({
      attributes: ['itemQuantity', 'storeId'],
      where: { customerId, status: "Not Executed" },
      raw: true
    });

    if (!cartItems.length) {
      return res.status(200).send({
        success: false,
        message: "Your cart is empty",
        cartItemCount: 0,
        storeChanelArr: [],
        errorNode: { errorCode: 0, errorMsg: "Your cart is empty" },
      });
    }

    const totalQuantity = cartItems.reduce((sum, item) => sum + Number(item.itemQuantity || 0), 0);
    const storeId = cartItems[0].storeId;

    const storeDetails = await models.stores.findOne({
      attributes: ['storeType'],
      where: { id: storeId },
      raw: true
    });

    const storeChanelArr = storeDetails?.storeType ? storeDetails.storeType.split(',') : [];

    return res.status(200).send({
      success: true,
      cartItemCount: totalQuantity,
      storeChanelArr,
      errorNode: { errorCode: 0, errorMsg: "No Error" },
    });
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/cartItemCount');
    return res.status(500).send({
      success: false,
      message: "Internal server error",
      errorNode: { errorCode: 1, errorMsg: error.message },
    });
  }
};

const itemCheckInCart = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    const productId = req.body.productId;
    const platform = req.body.platform ? req.body.platform : '';
    if (customerId && customerId != "" && productId && productId != "") {
      let isInCart = false;
      let customerCartCheck = await models.carts.findOne({ attributes: ['id', 'productId'], where: { customerId: customerId, productId: productId, status: "Not Executed" } });
      if (customerCartCheck) {
        isInCart = true;
      }
      res.status(200).send({
        success: true,
        isInCart: isInCart,
        errorNode: { errorCode: 0, errorMsg: "No Error" },
      });
    } else {
      return res.status(200).send({
        success: false, message: "Customer Id and Product Id required",
        errorNode: { errorCode: 1, errorMsg: "Customer id and Product Id required" },
      });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/itemCheckInCart');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

const storeItemCheckInCart = async (req, res) => {
  try {
    const customerId = req.body.customerId;
    const storeId = req.body.storeId;
    const platform = req.body.platform ? req.body.platform : '';
    if (storeId && storeId != "" && customerId && customerId != "") {
      let storeItemIsInCart = false;
      let storeDetails = "";
      let customerCartCheck = await models.carts.findOne({ attributes: ['id', 'storeId', 'productId'], where: { storeId: { [Op.ne]: storeId }, customerId: customerId, status: "Not Executed" } });
      if (customerCartCheck) {
        storeDetails = await models.stores.findOne({ attributes: ['id', 'storeName'], where: { id: customerCartCheck.storeId } });
        storeItemIsInCart = true;
      }
      res.status(200).send({
        success: true,
        storeItemIsInCart: storeItemIsInCart,
        storeName: storeDetails ? storeDetails.storeName : null,
        errorNode: { errorCode: 0, errorMsg: "No Error" },
      });
    } else {
      return res.status(200).send({
        success: false, message: "Store Id and customerId Id required",
        errorNode: { errorCode: 1, errorMsg: "Store id and customerId Id required" },
      });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'cartController/storeItemCheckInCart');
    return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
  }
};

async function couponValidation(customerId, couponCode, storeCode, billAmount, storeId) {
  let data = {};
  const refNo = Math.floor(Math.random() * 899999 + 100000);
  const currentDate = new Date();
  var strRefrenceBillNo = `wm_store_ref_${refNo}`;
  let validateFrom = 'dealCode';
  let dealCode = couponCode;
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
    const mloyalApply = await models.mloyalApply.findOne({ where: { storeId: storeId, customerId: customerId, status: "Not Executed" } });
    if (mloyalApply) {
      await models.mloyalApply.update({
        storeId: storeId,
        customerId: customerId,
        strRefrenceBillNo: strRefrenceBillNo,
        storeCode: storeCode,
        coupon: couponCode,
        validateFrom: validateFrom == '' ? null : validateFrom,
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
        validateFrom: validateFrom == '' ? null : validateFrom,
        dealCode: dealCode,
        status: "Not Executed"
      });
    }
    data = {
      success: true,
      discountAmount: Math.abs(discountData[0].totalOffer),
      couponTitle: discountData[0].title,
      couponDiscountValue: discountData[0].discountValue,
      couponDescription: discountData[0].description,
      discountType: discountData[0].discountType
    }
  } else if (discountData && discountData.length > 0 && discountData[0].success == true && discountData[0].valid == false) {
    data = {
      success: false,
      discountAmount: 0,
      discountType: ''
    }
  } else {
    data = {
      success: false,
      discountAmount: 0,
      discountType: ''
    }
  }
  return data;
};

async function getTaxAmount(totalamount, taxId) {
  var taxids = taxId.split(',');
  var itemtax = [];
  var itemTotalTax = 0;
  for (j = 0; j < taxids.length; j++) {
    var taxdetails = await models.taxes.findOne({ attributes: ['title', 'description', 'value'], where: { refId: taxids[j] } });
    itemtax.push({
      title: taxdetails.title,
      description: taxdetails.description,
      value: taxdetails.value,
      taxAmount: (Math.abs(taxdetails.value) * Math.abs(totalamount)) / 100
    });
    itemTotalTax = itemTotalTax + ((Math.abs(taxdetails.value) * Math.abs(totalamount)) / 100);
  }
  return { 'itemTotalTax': itemTotalTax, 'itemtax': itemtax };
};

async function getChargesAount(totalamount, charges, qty) {
  var allcharges = charges.split(',');
  var itemCharges = [];
  var itemTotalChaarges = 0;
  for (j = 0; j < allcharges.length; j++) {
    var chargedetails = await models.charges.findOne({ attributes: ['title', 'description', 'value', 'type'], where: { refId: allcharges[j] } });
    if (chargedetails.type == 'percentage') {
      var amount = (Math.abs(chargedetails.value) * Math.abs(totalamount)) / 100;
    } else {
      var amount = chargedetails.value * qty;
    }

    itemCharges.push({
      title: chargedetails.title,
      description: chargedetails.description,
      value: chargedetails.value,
      chargeAmount: amount,
      type: chargedetails.type
    });
    itemTotalChaarges = itemTotalChaarges + amount;
  }
  return { 'itemTotalChaarges': itemTotalChaarges, 'itemCharges': itemCharges };
};

async function isStoreOpen(openHour, closeHour) {
  const startHour = openHour;   // Start hour in 24-hour format (11 AM)
  const endHour = closeHour;      // End hour in 24-hour format (1 AM next day)

  const currentHour = moment(Date.now()).format('HH:MM:SS');

  if (startHour < endHour) {
    if (currentHour >= startHour && currentHour < endHour) {
      return true;
    } else {
      return false;
    }
  } else {
    if (currentHour >= startHour || currentHour < endHour) {
      return true;
    } else {
      return false;
    }
  }
};

async function checkStoreData(latitude, longitude, storeId) {
  var availableStore = await models.stores.findOne({
    attributes: [
      "id",
      [
        Sequelize.literal(`
                    (6371 * acos(
                        cos(radians(${latitude})) * 
                        cos(radians(CAST(latitude AS DECIMAL(10, 8)))) * 
                        cos(radians(CAST(\longitude\ AS DECIMAL(10, 8))) - radians(${longitude})) + 
                        sin(radians(${latitude})) * 
                        sin(radians(CAST(latitude AS DECIMAL(10, 8))))
                    ))
                `),
        'distance',
      ],
    ],
    where: {
      status: 'Yes', id: storeId
    }
  });
  return availableStore;
};

async function checkPackageCharge(storeType, storeCode, brandId, cartFinalPrice) {
  const packageCharge = await models.packagingChargesConfig.findOne({ where: { title: `${storeType} Packaging charges` } });
  let packagingAmount = 0;
  if (packageCharge && packageCharge.value != '' && packageCharge.value != null) {
    if (packageCharge.storeCode && packageCharge.storeCode != '' && packageCharge.storeCode != null) {
      let storeCodeArr = packageCharge.storeCode.split(',');
      if (packageCharge.selectStoreType == 'include') {
        if (storeCodeArr.includes(storeCode)) {
          if (packageCharge.configurationType == 'percentage') {
            packagingAmount = (Number(packageCharge.value) * cartFinalPrice) / 100;
          } else {
            packagingAmount = Number(packageCharge.value);
          }
        } else {
          packagingAmount = 0;
        }
      } else if (packageCharge.selectStoreType == 'exclude') {
        if (storeCodeArr.includes(storeCode)) {
          packagingAmount = 0;
        } else {
          if (packageCharge.configurationType == 'percentage') {
            packagingAmount = (Number(packageCharge.value) * cartFinalPrice) / 100;
          } else {
            packagingAmount = Number(packageCharge.value);
          }
        }
      }
    } else if (packageCharge.brandId && packageCharge.brandId != '' && packageCharge.brandId != null) {
      let brandIds = packageCharge.brandId.split(',');
      if (brandIds.includes(String(brandId))) {
        if (packageCharge.configurationType == 'percentage') {
          packagingAmount = (Number(packageCharge.value) * cartFinalPrice) / 100;
        } else {
          packagingAmount = Number(packageCharge.value);
        }
      }
    }
  }
  return packagingAmount;
};

const saveHeaderData = (customerId, headerData) => {
  const folderPath = path.join(__dirname, '../../public', 'logs', 'HeaderData', String(customerId));
  const logFilePath = path.join(folderPath, 'headers.log');

  // Ensure the directory exists
  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }

  // Create log message
  const timestamp = format(new Date(), 'yyyy-MM-dd HH:mm:ss');
  const message = `${timestamp} : ${JSON.stringify(headerData)}\n`;

  // Write or append to the file
  fs.appendFile(logFilePath, message, (error) => {
    if (error) {
      console.error('Error writing header log:', error);
    } else {
      console.log('Header log written successfully.');
    }
  });
};

module.exports = {
  productAddToCart,
  productAddToCartNew,
  multipleProductAddToCart,
  cartProductDelete,
  cartItemDelete,
  cartItemIncrement,
  cartItemDecrement,
  customerCartDelete,
  cartTypeChange,
  cartItemListing,
  cartItemListingNew,
  cartItemCount,
  itemCheckInCart,
  storeItemCheckInCart
};