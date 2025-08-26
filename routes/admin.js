var express = require('express');
var router = express.Router();
const models = require('../models/index');
const expressValidator = require('express-validator');
const checkAuthentication = require("../routes/middleware/admin.middleware")
const multer = require("multer");
const upload = multer();

const dashboardController = require('../controllers/admin/dashboardController');
const categoryController = require('../controllers/admin/categoryController');
const bannerController = require("../controllers/admin/bannerController");
const productsController = require('../controllers/admin/productsController');
const brandsController = require('../controllers/admin/brandsController');
const storeController = require('../controllers/admin/storeController');
const customerController = require('../controllers/admin/customerController');
const masterCategoryController = require('../controllers/admin/masterCategoryController');
const productorderController = require('../controllers/admin/productorderController');
const paymentController = require('../controllers/admin/paymentController');
const recomendedProductController = require('../controllers/admin/recomendedProductController');
const cmsController = require('../controllers/admin/cmsController');
const faqController = require('../controllers/admin/faqController');
const easypayController = require('../controllers/admin/easypayController');
const settingController = require('../controllers/admin/settingController');
const dealCodeController = require('../controllers/admin/dealCodeController');
const qrController = require('../controllers/admin/qrController');
const notificationController = require('../controllers/admin/notificationController');
const integrationController = require('../controllers/admin/integrationController');
const masterProductsController = require('../controllers/admin/masterProductsController');
const masterAddonsProductController = require('../controllers/admin/masterAddonsProductController');
const homePageOfferController = require("../controllers/admin/homePageOfferController");
const contactUsController = require("../controllers/admin/contactUsController");
const visitedOfferController = require("../controllers/admin/visitedOfferController");
const instantCashbackController = require("../controllers/admin/instantCashbackController");
const comboDealController = require("../controllers/admin/comboDealController");
const versionController = require('../controllers/admin/versionController');
const couponRedemController = require('../controllers/admin/couponRedemController');
const referAndEarnController = require('../controllers/admin/referAndEarnController');
const couponCodeController = require('../controllers/admin/couponCodeController');
const brandVisitCouponController = require('../controllers/admin/brandVisitCoupon');
const splashScreenController = require('../controllers/admin/splashScreenController');
const appLoaderController = require('../controllers/admin/appLoaderController');
const appOfferController = require('../controllers/admin/appOfferController');
const userController = require('../controllers/admin/userController');
const roleManagmentController = require('../controllers/admin/rolesController');
const dineinOrderController = require('../controllers/admin/dineinOrderController');
const customerRegController = require('../controllers/admin/customerRegController');
const menuSyncController = require('../controllers/admin/menuSyncController');
const reportController = require('../controllers/admin/reportController');
const walletLifecycleConfigController = require('../controllers/admin/walletLifecycleConfigController');
const packagingChargesController = require('../controllers/admin/packagingChargesController');
const productsTagController = require('../controllers/admin/productsTagController');

/* var expressValidator = require('express-validator');
router.use(expressValidator()) */
function middleHandler(req, res, next) {

  models.admins.findOne({ where: { email: req.session.user.email } }).then(async function (user) {
    if (user) {

      res.locals.username = user ? user.username : "";
      res.locals.email = user ? user.email : "";
      res.locals.phone = user ? user.phone : "";
      res.locals.storeId = user ? user.storeId : "";
      res.locals.usercreatedBy = user ? user.id : "";
      res.locals.userimage = user ? user.image : "";

      res.locals.permissions = req.session.permissions;
      res.locals.rolePermissions = JSON.stringify(req.session.rolePermissions);
      res.locals.role = req.session.role;
      res.locals.store = req.session.store;
      res.locals.reportingIds = req.session.reportingIds;
      next();
    } else {
      // req.logout();
      req.session.destroy();
      res.redirect('/auth/signin');
    }
  });
}

//**** logout routes start ****//
router.get("/logout", function (req, res) {
  // req.logout();
  req.session.destroy();
  return res.redirect("/auth/signin");
});
//**** logout routes end ****//

router.get('/dashboard', checkAuthentication, middleHandler, dashboardController.dashboard);

//**** banner routes start ****//
router.get('/banner/list/:page', checkAuthentication, middleHandler, bannerController.list);
router.get('/banner/view/:id?', checkAuthentication, middleHandler, bannerController.view);
router.get('/banner/getCategories/:data?', checkAuthentication, middleHandler, bannerController.getCategories);
router.get('/banner/getProducts/:data?', checkAuthentication, middleHandler, bannerController.getProducts);
router.post('/banner/addOrUpdate', checkAuthentication, middleHandler, bannerController.addOrUpdate);
router.post("/banner/delete", checkAuthentication, middleHandler, bannerController.deleteBanner);
//**** banner routes end ****//

//**** homePageOffer routes start ****//
router.get('/homePageOffer/list/:page', checkAuthentication, middleHandler, homePageOfferController.list);
router.get('/homePageOffer/view/:id?', checkAuthentication, middleHandler, homePageOfferController.view);
router.get('/homePageOffer/getCategories/:data?', checkAuthentication, middleHandler, homePageOfferController.getCategories);
router.get('/homePageOffer/getProducts/:data?', checkAuthentication, middleHandler, homePageOfferController.getProducts);
router.post('/homePageOffer/addOrUpdate', checkAuthentication, middleHandler, homePageOfferController.addOrUpdate);
router.post("/homePageOffer/delete", checkAuthentication, middleHandler, homePageOfferController.deleteOffer);
//**** homePageOffer routes end ****//

//**** visitedOffer routes start ****//
router.get('/visitedOffer/list/:page', checkAuthentication, middleHandler, visitedOfferController.list);
router.get('/visitedOffer/view/:id?', checkAuthentication, middleHandler, visitedOfferController.view);
router.post('/visitedOffer/addOrUpdate', checkAuthentication, middleHandler, visitedOfferController.addOrUpdate);
router.post("/visitedOffer/delete", checkAuthentication, middleHandler, visitedOfferController.deleteVisitedOffer);
//**** visitedOffer routes end ****//

//**** products routes start ****//
router.get("/products", checkAuthentication, middleHandler, productsController.productList);
// router.get("/products/addedit/:id?", checkAuthentication, middleHandler, productsController.addeditProduct);
router.get("/products/addedit/:id?", checkAuthentication, middleHandler, productsController.view);
router.post("/products/addedit/:id?", checkAuthentication, middleHandler, productsController.addOrUpdate);
router.post("/products/add/addGenInfo", checkAuthentication, middleHandler, productsController.addGenInfo);
router.post("/products/add/addFile", checkAuthentication, middleHandler, productsController.addFile);
router.post("/products/add/addContentInfo", checkAuthentication, middleHandler, productsController.addContentInfo);
router.post("/products/add/addSeoInfo", checkAuthentication, middleHandler, productsController.addSeoInfo);
router.post("/products/add/addAttribute", checkAuthentication, middleHandler, productsController.addAttrInfo);
router.get("/products/removeImages/:productId?/:imgId?", checkAuthentication, middleHandler, productsController.removeImages);
router.post("/products/add/addRelPro", checkAuthentication, middleHandler, productsController.addRelPro);
router.post("/products/add/addUpSellPro", checkAuthentication, middleHandler, productsController.addUpSellPro);
router.post("/products/add/addCrossSellsPro", checkAuthentication, middleHandler, productsController.addCrossSellsPro);
router.post("/products/add/addAddonPro", checkAuthentication, middleHandler, productsController.addAddonPro);
router.post("/products/add/configProduct", checkAuthentication, middleHandler, productsController.configProduct);
router.get("/products/delete/configProduct/:productId?/:confId?", checkAuthentication, middleHandler, productsController.deleteConfigProduct);
router.post('/products/delete', checkAuthentication, middleHandler, productsController.deleteProduct);
router.post('/products/add/custom', checkAuthentication, middleHandler, productsController.addcustomeOption);
router.get('/products/deleteCustomeOption/:optionId?', checkAuthentication, middleHandler, productsController.deleteCustomeOption);
router.get("/products/StatusChange/:id?/:data?", checkAuthentication, middleHandler, productsController.productStatusChange);
router.post("/products/add/addBusinessInfo", checkAuthentication, middleHandler, productsController.addBusinessInfo);
router.get("/products/downloadCsv", checkAuthentication, middleHandler, productsController.downloadCsvData);
router.get("/products/checkSku/:productSku?/:updatedProId?", checkAuthentication, middleHandler, productsController.productSkuCheck);
router.get("/addonsProduct", checkAuthentication, middleHandler, productsController.addonsProductList);
router.post("/product-upload/add", checkAuthentication, middleHandler, productsController.uploadProductData);
//**** products routes end ****//

//*** category routes start ***/
router.get("/category/list/:page", checkAuthentication, middleHandler, categoryController.list);
router.get("/category/view/:id?", checkAuthentication, middleHandler, categoryController.view);
router.post("/category/addOrUpdate", checkAuthentication, middleHandler, categoryController.addOrUpdate);
router.get("/category/delete/:id?", checkAuthentication, middleHandler, categoryController.deleteCategory);
//*** category routes end***/

//*** brands routes start ***/
router.get("/brands/list/:page", checkAuthentication, middleHandler, brandsController.list);
router.get("/brands/view/:id?", checkAuthentication, middleHandler, brandsController.view);
router.post("/brands/addOrUpdate", checkAuthentication, middleHandler, brandsController.addOrUpdate);
router.post("/brands/delete", checkAuthentication, middleHandler, brandsController.deleteBrands);
//*** brands routes end***/

//**** Store routes start ****//
router.get("/store/list/:page", checkAuthentication, middleHandler, storeController.list);
router.get("/store/view/:id?", checkAuthentication, middleHandler, storeController.view);
router.post("/store/addOrUpdate", checkAuthentication, middleHandler, storeController.addOrUpdate);
router.post("/store/delete", checkAuthentication, middleHandler, storeController.deleteStore);
router.get("/store/exportCsv/:page", checkAuthentication, middleHandler, storeController.downloadCsvData);
router.post("/store-upload/add", checkAuthentication, middleHandler, storeController.uploadStoreData);
router.get("/store/storeMenuSync/:refId?", checkAuthentication, middleHandler, storeController.storeMenuSync);
//**** Store routes end ****//

//**** customer routes start ****//
router.get("/customer/list/:page", checkAuthentication, middleHandler, customerController.list);
router.get("/customer/customerDetails/:id?", checkAuthentication, middleHandler, customerController.customerDetails);
router.get("/customer/view/:id?", checkAuthentication, middleHandler, customerController.view);
router.post("/customer/addOrUpdate", checkAuthentication, middleHandler, customerController.addOrUpdate);
router.post("/customer/addMloyalPoints", checkAuthentication, middleHandler, customerController.addMloyalPoints);
router.get("/customer/pointhistory/:id?", checkAuthentication, middleHandler, customerController.pointhistory);
router.get("/customer/switchToWowLoyality/:id?", checkAuthentication, middleHandler, customerController.switchToWowLoyality);
router.get("/customer/customerAjaxList/:page", checkAuthentication, middleHandler, customerController.customerAjaxList);
router.get("/customer/exportCsv/:page", checkAuthentication, middleHandler, customerController.downloadCsvData);
router.post("/customer/removeMloyalPoints", checkAuthentication, middleHandler, customerController.removeMloyalPoints);
//**** customer routes end ****//

//*** master category routes start ***/
router.get("/masterCategory/list/:page", checkAuthentication, middleHandler, masterCategoryController.list);
router.get("/masterCategory/view/:id?", checkAuthentication, middleHandler, masterCategoryController.view);
router.post("/masterCategory/addOrUpdate", checkAuthentication, middleHandler, masterCategoryController.addOrUpdate);
router.post("/masterCategory/delete", checkAuthentication, middleHandler, masterCategoryController.deleteMasterCategory);
//*** master category routes end***/

//**** ProductOrder routes start ****//
router.get("/productorders/list/:page", checkAuthentication, middleHandler, productorderController.list);
router.post("/productorders/orderdetails", checkAuthentication, middleHandler, productorderController.view);
router.get("/productorders/vieworderdetails/:id?", checkAuthentication, middleHandler, productorderController.vieworderdetails);
router.get("/productorders/viewstatusdetails/:orderId?/:orderNo?", checkAuthentication, middleHandler, productorderController.viewstatusdetails);
router.post("/productorders/updateStatus", checkAuthentication, middleHandler, productorderController.updateStatus);
router.get("/productorders/createInvoice/:id?", checkAuthentication, middleHandler, productorderController.createInvoice);
router.post("/productorders/updatePaymentStatus", checkAuthentication, middleHandler, productorderController.updatePaymentStatus);
router.get("/productorders/orderListAjax/:page", checkAuthentication, middleHandler, productorderController.orderListAjax);
router.post("/productorders/cancelOrder", checkAuthentication, middleHandler, productorderController.cancelOrder);
router.post("/productorders/pushOrderToRider", checkAuthentication, middleHandler, productorderController.pushOrderToRider);
router.get("/productorders/exportCsv/:page", checkAuthentication, middleHandler, productorderController.downloadCsvData);
router.post("/productorders/refundOrderAmount", checkAuthentication, middleHandler, productorderController.refundOrderAmount);
router.get("/productorders/insertBillingData/:orderId?", checkAuthentication, middleHandler, productorderController.insertBillingData);
router.get("/productorders/getCustomerAddress", checkAuthentication, middleHandler, productorderController.getCustomerAddress);
router.post("/productorders/updateAddress", checkAuthentication, middleHandler, productorderController.updateAddress);
//**** ProductOrder routes end ****//

router.post("/paymentResponce", paymentController.paymentResponce);
router.post("/walletPaymentResponce", paymentController.walletPaymentResponce);
router.post("/easyPayResponce", easypayController.easyPayResponce);
router.post("/razorpay/paymentResponse", paymentController.razorpayPaymentResponse);

router.get("/amazonPay-payment-request/:platform?", paymentController.payment);
router.get("/amazonPay-auth-token", paymentController.amazonPayAuthToken);
router.post("/payment/amazonPay-payment", paymentController.amazonPayCharge);
router.get("/payment/amazonPay-payment-page", paymentController.amazonPayPaymentPage);
router.post("/payment/amazonPay-balance-check", paymentController.amazonPayBalanceCheck);
router.get("/amazonPay-qr-payment-request/:orderId?/:payAmount?", paymentController.amazonPayQrPayment);

router.get("/qrPaymentResponce", qrController.qrPaymentResponce);
router.get("/payment/amazonPay-payment-response", paymentController.amazonPayPaymentResponse);


//**** Recomemded Product routes start ****//
router.get("/recomendedProduct/list/:page", checkAuthentication, middleHandler, recomendedProductController.list);
router.get("/recomendedProduct/view/:id?", checkAuthentication, middleHandler, recomendedProductController.view);
router.post("/recomendedProduct/addOrUpdate", checkAuthentication, middleHandler, recomendedProductController.addOrUpdate);
router.post("/recomendedProduct/delete", checkAuthentication, middleHandler, recomendedProductController.deleteProduct);
//**** Recomemded Product routes end ****//

//**** page routes start ****//
router.get("/cms/list/:page", checkAuthentication, middleHandler, cmsController.list);
router.get("/cms/view/:id?", checkAuthentication, middleHandler, cmsController.view);
router.post("/cms/addOrUpdate", checkAuthentication, middleHandler, cmsController.addOrUpdate);
router.post("/cms/delete", checkAuthentication, middleHandler, cmsController.deleteCms);
//**** page routes end ****//

//*** faq routes start ***/
router.get("/faq/list/:page", checkAuthentication, middleHandler, faqController.list);
router.get("/faq/view/:id?", checkAuthentication, middleHandler, faqController.view);
router.post("/faq/addOrUpdate", checkAuthentication, middleHandler, faqController.addOrUpdate);
router.post("/faq/delete", checkAuthentication, middleHandler, faqController.deleteFaq);

//*** faq routes end***/

//*** setting routes start ***/
router.get("/setting/list/:page", checkAuthentication, middleHandler, settingController.list);
router.post("/setting/details", checkAuthentication, middleHandler, settingController.view);
router.post("/setting/updateDetails", checkAuthentication, middleHandler, settingController.updateDetails);
// router.post("/setting/addOrUpdate", checkAuthentication, middleHandler, settingController.addOrUpdate); 
//*** setting routes end***/

//*** version routes start ***/
router.get("/version/list/:page", checkAuthentication, middleHandler, versionController.list);
router.post("/version/details", checkAuthentication, middleHandler, versionController.view);
router.post("/version/updateDetails", checkAuthentication, middleHandler, versionController.updateDetails);
//*** version routes end***/

//*** dealCode routes start ***/
router.get("/dealCode/list/:page", checkAuthentication, middleHandler, dealCodeController.list);
router.get("/dealCode/view/:id?", checkAuthentication, middleHandler, dealCodeController.view);
router.post("/dealCode/addOrUpdate", checkAuthentication, middleHandler, dealCodeController.addOrUpdate);
router.post("/dealCode/delete", checkAuthentication, middleHandler, dealCodeController.deleteDealCode);
router.get("/dealCode/getCategories/:data?", checkAuthentication, middleHandler, dealCodeController.getCategories);
router.get("/dealCode/getProducts/:data?", checkAuthentication, middleHandler, dealCodeController.getProducts);
router.get("/dealCode/getProductsByBrand/:data?", checkAuthentication, middleHandler, dealCodeController.getProductsByBrand);
//*** dealCode routes end***/

//*** notification routes start ***/
router.get("/notification/list/:page", checkAuthentication, middleHandler, notificationController.list);
router.get("/notification/view/:id?", checkAuthentication, middleHandler, notificationController.view);
router.post("/notification/addOrUpdate", checkAuthentication, middleHandler, notificationController.addOrUpdate);
//*** notification routes end***/

//*** integration routes start ***/
router.get("/integration/list/:page", checkAuthentication, middleHandler, integrationController.list);
router.get("/integration/statusChange/:id?/:data?", checkAuthentication, middleHandler, integrationController.statusChange);
//*** integration routes end***/

//**** masterProduct routes start ****//
router.get("/masterProduct", checkAuthentication, middleHandler, masterProductsController.productList);
router.get("/masterProduct/details/:id?", checkAuthentication, middleHandler, masterProductsController.view);
router.post("/masterProduct/details/:id?", checkAuthentication, middleHandler, masterProductsController.addOrUpdate);
//**** masterProduct routes end ****//

//**** masterAddonsProduct routes start ****//
router.get("/masterAddonsProduct", checkAuthentication, middleHandler, masterAddonsProductController.productList);
router.get("/masterAddonsProduct/details/:id?", checkAuthentication, middleHandler, masterAddonsProductController.view);
router.post("/masterAddonsProduct/details/:id?", checkAuthentication, middleHandler, masterAddonsProductController.addOrUpdate);
//**** masterAddonsProduct routes end ****//

//**** contactUs routes start ****//
router.get("/contactUs/list/:page", checkAuthentication, middleHandler, contactUsController.list);
//**** contactUs routes end ****//

//**** instantCashback routes start ****//
router.get('/instantCashback/list/:page', checkAuthentication, middleHandler, instantCashbackController.list);
router.get('/instantCashback/view/:id?', checkAuthentication, middleHandler, instantCashbackController.view);
router.post('/instantCashback/addOrUpdate', checkAuthentication, middleHandler, instantCashbackController.addOrUpdate);
router.post("/instantCashback/delete", checkAuthentication, middleHandler, instantCashbackController.deleteCashback);
//**** instantCashback routes end ****//

//*** combo deal routes start ***/
router.get("/comboDeal/list/:page", checkAuthentication, middleHandler, comboDealController.list);
router.get("/comboDeal/view/:id?", checkAuthentication, middleHandler, comboDealController.view);
router.post("/comboDeal/addOrUpdate", checkAuthentication, middleHandler, comboDealController.addOrUpdate);
router.post("/comboDeal/delete", checkAuthentication, middleHandler, comboDealController.deleteComboDeal);
router.get("/comboDeal/removeImages/:comboDealId?/:imgId?", checkAuthentication, middleHandler, comboDealController.removeImages);
//*** combo deal routes end***/

//*** coupon redem routes start ***/
router.get('/couponRedem/list/:page', checkAuthentication, middleHandler, couponRedemController.list);
//*** coupon redem routes end ***/

//**** referAndEarn routes start ****//
router.get('/referAndEarn/list/:page', checkAuthentication, middleHandler, referAndEarnController.list);
router.get('/referAndEarn/view/:id?', checkAuthentication, middleHandler, referAndEarnController.view);
router.post('/referAndEarn/addOrUpdate', checkAuthentication, middleHandler, referAndEarnController.addOrUpdate);
router.post("/referAndEarn/delete", checkAuthentication, middleHandler, referAndEarnController.deleteReferData);
//**** referAndEarn routes end ****//

//**** couponCode routes start ****//
router.get('/couponCode/list/:page', checkAuthentication, middleHandler, couponCodeController.list);
router.get('/couponCode/view/:id?', checkAuthentication, middleHandler, couponCodeController.view);
router.post('/couponCode/addOrUpdate', checkAuthentication, middleHandler, couponCodeController.addOrUpdate);
router.post("/couponCode/delete", checkAuthentication, middleHandler, couponCodeController.deleteCouponCode);
router.get("/couponCode/getCategories/:data?", checkAuthentication, middleHandler, couponCodeController.getCategories);
router.get("/couponCode/getProducts/:data?", checkAuthentication, middleHandler, couponCodeController.getProducts);
router.get("/couponCode/getProductsByBrand/:data?", checkAuthentication, middleHandler, couponCodeController.getProductsByBrand);
//**** couponCode routes end ****//

router.get('/brandVisitCoupon/list/:page', checkAuthentication, middleHandler, brandVisitCouponController.list);

//**** splashScreen routes start ****//
router.get('/splashScreen/list/:page', checkAuthentication, middleHandler, splashScreenController.list);
router.get('/splashScreen/view/:id?', checkAuthentication, middleHandler, splashScreenController.view);
router.post('/splashScreen/addOrUpdate', checkAuthentication, middleHandler, splashScreenController.addOrUpdate);
router.post("/splashScreen/delete", checkAuthentication, middleHandler, splashScreenController.deleteSplashScreen);
//**** splashScreen routes end ****//

//**** appLoader routes start ****//
router.get('/appLoader/list/:page', checkAuthentication, middleHandler, appLoaderController.list);
router.get('/appLoader/view/:id?', checkAuthentication, middleHandler, appLoaderController.view);
router.post('/appLoader/addOrUpdate', checkAuthentication, middleHandler, appLoaderController.addOrUpdate);
router.post("/appLoader/delete", checkAuthentication, middleHandler, appLoaderController.deleteAppLoader);
//**** appLoader routes end ****//

//**** appOffer routes start ****//
router.get('/appOffer/list/:page', checkAuthentication, middleHandler, appOfferController.list);
router.get('/appOffer/view/:id?', checkAuthentication, middleHandler, appOfferController.view);
router.post('/appOffer/addOrUpdate', checkAuthentication, middleHandler, appOfferController.addOrUpdate);
router.post("/appOffer/delete", checkAuthentication, middleHandler, appOfferController.deleteAppOffer);
//**** appOffer routes end ****//

//**** User routes start ****//
router.get("/user/list/:page", checkAuthentication, middleHandler, userController.list);
router.get("/user/view/:id?", checkAuthentication, middleHandler, userController.view);
router.post("/user/addOrUpdate", checkAuthentication, middleHandler, userController.addOrUpdate);
router.post("/user/delete", checkAuthentication, middleHandler, userController.deleteUser);
//**** User routes end ****//

router.get("/role/list", checkAuthentication, middleHandler, roleManagmentController.roleList);
router.post("/role/addOrUpdate", checkAuthentication, middleHandler, roleManagmentController.addOrUpdate);
router.get("/role/modulesPermission/:roleId?", checkAuthentication, middleHandler, roleManagmentController.roleWisePermissionList);
router.post("/role/updatePermission", checkAuthentication, middleHandler, upload.none(), roleManagmentController.updatePermission);
router.post("/role/getPermissionsByRole", checkAuthentication, middleHandler, roleManagmentController.getPermissionsByRole);

router.get("/dineinOrder/list/:page", checkAuthentication, middleHandler, dineinOrderController.list);
router.get("/dineinOrder/exportCsv/:page", checkAuthentication, middleHandler, dineinOrderController.downloadCsvData);

router.get("/customerReg/list/:page", checkAuthentication, middleHandler, customerRegController.list);
router.get("/customerReg/exportCsv/:page", checkAuthentication, middleHandler, customerRegController.downloadCsvData);

router.get("/menuSync/list/:page", checkAuthentication, middleHandler, menuSyncController.list);
router.post("/menuSync/syncMenu", checkAuthentication, middleHandler, menuSyncController.syncMenu);

router.get("/repeatedCustomer/list/:page", checkAuthentication, middleHandler, reportController.repeatedCustomerOrdersWithData);
router.get("/repeatedCustomer/downloadCsv", checkAuthentication, middleHandler, reportController.downloadCsvData);

//*** setting routes start ***/
router.get("/wallet-lifecycle-config/list/:page", checkAuthentication, middleHandler, walletLifecycleConfigController.list);
router.post("/wallet-lifecycle-config/updateDetails", checkAuthentication, middleHandler, walletLifecycleConfigController.updateDetails);
//*** setting routes end***/

//*** packaging charges config routes start ***/
router.get("/packagingCharges/list/:page", checkAuthentication, middleHandler, packagingChargesController.list);
router.post("/packagingCharges/details", checkAuthentication, middleHandler, packagingChargesController.view);
router.post("/packagingCharges/updateDetails", checkAuthentication, middleHandler, packagingChargesController.updateDetails);
//*** packaging charges config routes end***/

//*** products tag routes start ***/
router.get("/productsTag/list/:page", checkAuthentication, middleHandler, productsTagController.list);
router.get("/productsTag/view/:id?", checkAuthentication, middleHandler, productsTagController.view);
router.get("/productsTag/getCategories/:data?", checkAuthentication, middleHandler, productsTagController.getCategories);
router.get("/productsTag/getProducts/:data?", checkAuthentication, middleHandler, productsTagController.getProducts);
router.post("/productsTag/addOrUpdate", checkAuthentication, middleHandler, productsTagController.addOrUpdate);
router.post("/productsTag/delete", checkAuthentication, middleHandler, productsTagController.deleteProTag);
//*** products tag routes end***/

module.exports = router;
