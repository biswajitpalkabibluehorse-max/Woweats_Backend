var models = require('../models');
const moment = require('moment');

async function cartCalculate(customerId) {

  var responce = {};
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


  let cartTotalPrice = 0;
  var storeId = '';

  if (cartItem.length > 0) {
    for (var j = 0; j < cartItem.length; j++) {
      let productPrice = 0;
      let itemPrice = 0;
      let cartItemSpecialPrice = '';
      let cartItemShippingCost = 0;
      let addonsprice = 0;
      if (cartItem[j].productId && cartItem[j].productId != null && cartItem[j].productId != '') {
        var productCategoryDetails = await models.productCategory.findOne({
          attributes: [
            "categoryId"
          ],
          where: {
            productId: cartItem[j].productId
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
        if (productCategoryDetails && productCategoryDetails.category && productCategoryDetails.category.title != "") {
          storeId = cartItem[j].storeId;
          if (cartItem[j].cartAddonsItems) {
            var addonitems = cartItem[j].cartAddonsItems;
            for (var cai = 0; cai < addonitems.length; cai++) {
              var oneAddon = addonitems[cai];
              var inaddons = oneAddon.addon;
              if (inaddons && inaddons.addongroup) {
                addonsprice = addonsprice + Math.abs(inaddons.productPrice);
              }
            }
          }

          var isAvailableSpecialPrice = false;
          var currentDateTime = moment(Date.now()).format("YYYY-MM-DD HH:mm:ss");
          if (cartItem[j].product.specialPrice && cartItem[j].product.specialPrice != null && cartItem[j].product.specialPrice != '' && cartItem[j].product.specialPrice > 0) {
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

          if (isAvailableSpecialPrice == true) {
            itemPrice = cartItem[j].product.specialPrice;
          } else {
            itemPrice = cartItem[j].product.price ? cartItem[j].product.price : 0;
          }
          productPrice = itemPrice;
          cartItemSpecialPrice = cartItem[j].product.specialPrice ? cartItem[j].product.specialPrice : null;
          if (cartItem[j].itemQuantity >= 1) {
            var productTotalPrice = (Math.abs(cartItem[j].itemQuantity) * Math.abs(itemPrice)) + (Math.abs(cartItem[j].itemQuantity) * Math.abs(addonsprice)) + cartItemShippingCost;
          }
          cartTotalPrice += productTotalPrice;

          let cartTotalItemDiscount = 0;
          let itemDiscountValue = await models.configuration.findOne({ where: { configurationType: 'Item Discount in percentage' } });
          var itemDiscounAamount = (itemDiscountValue && itemDiscountValue.value) ? Math.abs(itemDiscountValue.value) : 0;
          cartTotalItemDiscount = (cartTotalPrice * itemDiscounAamount) / 100;
          cartTotalPrice = cartTotalPrice - Number(cartTotalItemDiscount);
          var currentDate = moment(new Date()).format('YYYY-MM-DD');
          let customerPremiumCheck = await models.subscription.findOne({ where: { customerId: customerId } });
          if (customerPremiumCheck && customerPremiumCheck.status == 'Yes' && customerPremiumCheck.fromDate != '' && customerPremiumCheck.fromDate != null && customerPremiumCheck.toDate != '' && customerPremiumCheck.toDate != null) {
            if (moment(customerPremiumCheck.fromDate).format('YYYY-MM-DD') <= currentDate && moment(customerPremiumCheck.toDate).format('YYYY-MM-DD') >= currentDate) {
              var instantDiscountValue = 0;
              var chasbackCheck = await models.instantCashback.findAll({ attributes: ["id", "cashbackValue", "minPurchaseLimit", "maxPurchaseLimit"], where: { status: 'Yes' } });
              if (chasbackCheck && chasbackCheck.length > 0) {
                for (var q = 0; q < chasbackCheck.length; q++) {
                  if ((chasbackCheck[q].minPurchaseLimit != '' || chasbackCheck[q].minPurchaseLimit != null) && (chasbackCheck[q].maxPurchaseLimit != '' || chasbackCheck[q].maxPurchaseLimit != null)) {
                    if (cartTotalPrice >= Math.abs(chasbackCheck[q].minPurchaseLimit) && cartTotalPrice <= Math.abs(chasbackCheck[q].maxPurchaseLimit)) {
                      instantDiscountValue = (cartTotalPrice * Number(chasbackCheck[q].cashbackValue)) / 100;
                      cartTotalPrice = cartTotalPrice - instantDiscountValue;
                    }
                  } else if (chasbackCheck[q].minPurchaseLimit != '' && chasbackCheck[q].minPurchaseLimit != null && (chasbackCheck[q].maxPurchaseLimit == '' || chasbackCheck[q].maxPurchaseLimit == null)) {
                    if (Math.abs(chasbackCheck[q].minPurchaseLimit) <= cartTotalPrice) {
                      instantDiscountValue = (cartTotalPrice * Number(chasbackCheck[q].cashbackValue)) / 100;
                      cartTotalPrice = cartTotalPrice - instantDiscountValue;
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

  }
  return responce = { cartTotalPrice: cartTotalPrice, storeId: storeId };
}




module.exports = {
  cartCalculate: cartCalculate
};
