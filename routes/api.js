const express = require("express");
const router = express.Router();

const apiController = require("../controllers/api/apiController");
const authController = require("../controllers/api/authController");
const customerController = require("../controllers/api/customerController");
const categoriesController = require("../controllers/api/categoriesController");
const productsController = require("../controllers/api/productsController");
const cartsController = require("../controllers/api/cartsController");
const orderController = require("../controllers/api/orderController");
const brandController = require("../controllers/api/brandsController");
const homeController = require("../controllers/api/homeController");
const urbanStoreStatusController = require("../controllers/api/urbanStoreStatusController");
const urbanpiperController = require("../controllers/api/urbanpiperController");
const ubpInventoryController = require("../controllers/api/ubpInventoryController");
const urbanpiperOrderController = require("../controllers/api/urbanpiperOrderController");
const mloyalController = require("../controllers/api/mloyalController");
const onlinePayment = require("../controllers/api/onlinePayment");
const cmsController = require("../controllers/api/cmsController");
const reviewController = require("../controllers/api/reviewController");
const shadowfaxController = require("../controllers/api/shadowfaxController");
const walletTransectionController = require("../controllers/api/walletTransectionController");
const easypayController = require("../controllers/api/easypayController");
const notificationController = require("../controllers/api/notificationController");
const configController = require("../controllers/api/configController");
const moengageController = require("../controllers/api/moengageController");
const testController = require("../controllers/api/testController");
const cachedReferralController = require("../controllers/api/cachedReferralController");


//*** dashboard routes start ***/
router.get("/dashboard", apiController.dashboard);
//*** dashboard routes end ***/

router.post("/place-search", apiController.placeSearch);
router.post("/place-details", apiController.placeDetails);

//*** auth routes start ***/
/**
 * @swagger
 * /auth/login-with-otp:
 *  post:
 *      tags:
 *        - Auth
 *      summary: Auth User
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Auth object
 *          schema:
 *              type: object
 *              required:              
 *                  - mobile                 
 *                  - countryCode                 
 *              properties:
 *                  mobile:
 *                      type: string
 *                  countryCode:
 *                      type: string
 *      responses:
 *          200:
 *              description: User Details
 *       
*/
router.post("/auth/login-with-otp", authController.loginWithOtp);
/**
 * @swagger
 * /auth/verify-otp:
 *  post:
 *      tags:
 *        - Auth
 *      summary: Auth User
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Auth object
 *          schema:
 *              type: object
 *              required:              
 *                  - mobile
 *                  - otp 
 *              properties:
 *                  mobile:
 *                      type: string
 *                  otp:
 *                      type: string
 *      responses:
 *          200:
 *              description: User Details
 *       
*/
router.post("/auth/verify-otp", authController.verifyOtp);
/**
 * @swagger
 * /auth/re-send-otp:
 *  post:
 *      tags:
 *        - Auth
 *      summary: Auth User
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Auth object
 *          schema:
 *              type: object
 *              required:              
 *                  - mobile   
 *                  - countryCode              
 *              properties:
 *                  mobile:
 *                      type: string
 *                  countryCode:
 *                      type: string
 *      responses:
 *          200:
 *              description: User Details
 *       
*/
router.post("/auth/re-send-otp", authController.reSendOtp);
router.post("/auth/sign-up", authController.signUp);
router.post("/auth/logout", authController.logOut);
/**
 * @swagger
 * /auth/checkStoreDistance:
 *  post:
 *      tags:
 *        - Auth
 *      summary: Auth User
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Auth object
 *          schema:
 *              type: object
 *              required:
 *                  - brandId
 *                  - city
 *                  - originsLat
 *                  - originsLong
 *                  - type
 *                  - limit
 *                  - pageNumber
 *                  - searchText
 *              properties:
 *                  brandId:
 *                      type: integer
 *                  city:
 *                      type: string
 *                  originsLat:
 *                      type: string
 *                  originsLong:
 *                      type: string
 *                  type:
 *                      type: string
 *                  limit:
 *                      type: integer
 *                  pageNumber:
 *                      type: integer
 *                  searchText:
 *                      type: string
 *      responses:
 *          200:
 *              description: User Details
 *       
*/
router.post("/auth/checkStoreDistance", authController.checkStoreDistance);
router.post("/auth/storeListForAllBrand", authController.storeListForAllBrand);
/**
 * @swagger
 * /auth/productWiseStoreList:
 *  post:
 *      tags:
 *        - Auth
 *      summary: Auth User
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Auth object
 *          schema:
 *              type: object
 *              required:
 *                  - city
 *                  - originsLat
 *                  - originsLong
 *                  - productName
 *                  - limit
 *                  - pageNumber
 *              properties:
 *                  city:
 *                      type: string
 *                  originsLat:
 *                      type: string
 *                  originsLong:
 *                      type: string
 *                  productName:
 *                      type: string
 *                  limit:
 *                      type: integer
 *                  pageNumber:
 *                      type: integer
 *      responses:
 *          200:
 *              description: User Details
 *       
*/
router.post("/auth/productWiseStoreList", authController.productWiseStoreList);
/**
 * @swagger
 * /auth/categoryWiseStoreList:
 *  post:
 *      tags:
 *        - Auth
 *      summary: Auth User
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Auth object
 *          schema:
 *              type: object
 *              required:
 *                  - city
 *                  - originsLat
 *                  - originsLong
 *                  - categoryName
 *                  - limit
 *                  - pageNumber
 *              properties:
 *                  city:
 *                      type: string
 *                  originsLat:
 *                      type: string
 *                  originsLong:
 *                      type: string
 *                  categoryName:
 *                      type: string
 *                  limit:
 *                      type: integer
 *                  pageNumber:
 *                      type: integer
 *      responses:
 *          200:
 *              description: User Details
 *       
*/
router.post("/auth/categoryWiseStoreList", authController.categoryWiseStoreList);
/**
 * @swagger
 * /auth/globalSearch:
 *  post:
 *      tags:
 *        - Auth
 *      summary: Auth User
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Auth object
 *          schema:
 *              type: object
 *              required:
 *                  - state
 *                  - originsLat
 *                  - originsLong
 *                  - searchText
 *                  - limit
 *                  - pageNumber
 *              properties:
 *                  state:
 *                      type: string
 *                  originsLat:
 *                      type: string
 *                  originsLong:
 *                      type: string
 *                  searchText:
 *                      type: string
 *                  limit:
 *                      type: integer
 *                  pageNumber:
 *                      type: integer
 *      responses:
 *          200:
 *              description: User Details
 *       
*/
router.post("/auth/globalSearch", authController.globalSearch);
/**
 * @swagger
 * /auth/storeList:
 *  post:
 *      tags:
 *        - Auth
 *      summary: Auth User
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Auth object
 *          schema:
 *              type: object
 *              required:
 *                  - city
 *                  - originsLat
 *                  - originsLong
 *              properties:
 *                  city:
 *                      type: string
 *                  originsLat:
 *                      type: string
 *                  originsLong:
 *                      type: string
 *      responses:
 *          200:
 *              description: User Details
 *       
*/
router.post("/auth/storeList", authController.storeList);
/**
 * @swagger
 * /auth/productOrCategoryWiseStoreList:
 *  post:
 *      tags:
 *        - Auth
 *      summary: Auth User
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Auth object
 *          schema:
 *              type: object
 *              required:
 *                  - city
 *                  - originsLat
 *                  - originsLong
 *                  - type
 *                  - name
 *              properties:
 *                  city:
 *                      type: string
 *                  originsLat:
 *                      type: string
 *                  originsLong:
 *                      type: string
 *                  type:
 *                      type: string
 *                  name:
 *                      type: string
 *      responses:
 *          200:
 *              description: User Details
 *       
*/
router.post("/auth/productOrCategoryWiseStoreList", authController.productOrCategoryWiseStoreList);
router.post("/auth/bannerOfferStoreList", authController.bannerOfferStoreList);
router.post("/auth/customerTokenGenerate", authController.customerTokenGenerate);
router.post("/auth/storeDetails", authController.storeDetails);

//*** auth routes end ***/

//*** customer routes start ***/
/**
 * @swagger
 * /customer/customerAddressList:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - customerId
 *              properties:
 *                  customerId:
 *                      type: integer 
 *                      default: 1          
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/customer-address-list", customerController.customerAddressList);
/**
 * @swagger
 * /customer/customerAddressCreate:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required: 
 *                  - id         
 *                  - customerId
 *                  - address
 *                  - addressType
 *                  - latitude
 *                  - longitude
 *              properties:
 *                   id:
 *                      type: integer       
 *                   customerId:
 *                      type: integer
 *                   address:
 *                      type: string 
 *                   addressType:
 *                      type: string
 *                   latitude:
 *                      type: string
 *                   longitude:
 *                      type: string
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/customer-address-create-update", customerController.customerAddressCreateAndUpdate);
/**
 * @swagger
 * /customer/customerAddressPrime:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - customerId
 *                  - customerAddressId 
 *              properties: 
 *                  customerId:
 *                      type: integer 
 *                      default: 1 
 *                  customerAddressId:
 *                      type: integer 
 *                      default: 1         
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/customer-address-prime", customerController.customerAddressPrime);
/**
 * @swagger
 * /customer/customerDetails:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId 
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer 
 *                      default: 1   
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/customer-details", customerController.customerDetails);
/**
 * @swagger
 * /customer/customerEdit:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required: 
 *                  - id         
 *                  - storeId 
 *                  - fullName
 *                  - mobile
 *                  - weight
 *                  - height
 *                  - bmi
 *                  - gstn
 *              properties:
 *                   storeId:
 *                      type: integer        
 *                   id:
 *                      type: integer                           
 *                   fullName:
 *                      type: string    
 *                   mobile:
 *                      type: string    
 *                   weight:
 *                      type: string    
 *                   height:
 *                      type: string 
 *                   bmi:
 *                      type: string
 *                   gstn:
 *                      type: string               
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/customer-edit", customerController.customerEdit);
/**
 * @swagger
 * /customer/billingShippingAddressList:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:       
 *                  - storeId 
 *                  - customerId
 *                  - type
 *              properties:
 *                   storeId:
 *                      type: integer                         
 *                   customerId:
 *                      type: integer    
 *                   type:
 *                      type: string
 *                      enum: [shipping, billing, both]            
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/billing-sipping-address-list", customerController.billingShippingAddressList);
/**
 * @swagger
 * /customer/addressDelete:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:       
 *                  - customerId
 *                  - addressId
 *              properties:                         
 *                   customerId:
 *                      type: integer    
 *                   addressId:
 *                      type: integer
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/address-delete", customerController.customerAddressDelete);
/**
 * @swagger
 * /customer/accountView:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId 
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer 
 *                      default: 1   
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/account-view", customerController.customerAccountView);
/**
 * @swagger
 * /customer/accountUpdate:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId
 *                  - name 
 *                  - weight 
 *                  - height 
 *                  - bmi 
 *                  - gstn 
 *                  - gender 
 *                  - bloodGroup
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer 
 *                      default: 1   
 *                  name:
 *                      type: string
 *                  weight:
 *                      type: integer
 *                  height:
 *                      type: integer
 *                  bmi:
 *                      type: integer
 *                  gstn:
 *                      type: string
 *                  gender:
 *                      type: string
 *                  bloodGroup:
 *                      type: string
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/account-update", customerController.customerAccountUpdate);
/**
 * @swagger
 * /customer/customerProfile:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - customerId 
 *              properties: 
 *                  customerId:
 *                      type: integer 
 *                      default: 1   
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/profile", customerController.customerProfile);
/**
 * @swagger
 * /customer/distanceCheck:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - customerId 
 *                  - originsLat 
 *                  - originsLng 
 *              properties: 
 *                  customerId:
 *                      type: integer 
 *                      default: 1  
 *                  originsLat:
 *                      type: integer 
 *                  originsLng:
 *                      type: integer  
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/distanceCheck", customerController.customerDistanceCheck);
/**
 * @swagger
 * /customer/profileImageUpdate:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - customerId 
 *              properties: 
 *                  customerId:
 *                      type: integer 
 *                      default: 1   
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/profileImageUpdate", customerController.profileImageUpdate);
/**
 * @swagger
 * /customer/customerProfileUpdate:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - customerId 
 *                  - customerName 
 *                  - customerEmail
 *              properties: 
 *                  customerId:
 *                      type: integer 
 *                      default: 1  
 *                  customerName:
 *                      type: string 
 *                  customerEmail:
 *                      type: string  
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/customerProfileUpdate", customerController.customerProfileUpdate);
/**
 * @swagger
 * /customer/customerProfileUpdate:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - customerId 
 *              properties: 
 *                  customerId:
 *                      type: integer 
 *                      default: 1  
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
// router.post("/customer/get-customer-refreshToken", customerController.customerRefreshToken);
/**
 * @swagger
 * /customer/customerAccountDelete:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - customerId 
 *              properties: 
 *                  customerId:
 *                      type: integer 
 *                      default: 1  
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/delete-customer-account", customerController.customerAccountDelete);
router.post("/referral/transactions", customerController.referralTransactions);
/**
 * @swagger
 * /customer/add-customer-pushToken:
 *  post:
 *      tags:
 *        - Customer
 *      summary: Customer
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Customer object
 *          schema:
 *              type: object
 *              required:
 *                  - customerId 
 *                  - pushToken 
 *              properties: 
 *                  customerId:
 *                      type: integer 
 *                      default: 1   
 *                  pushToken:
 *                      type: string 
 *                      default: 1  
 *      responses:
 *          200:
 *              description: Customer Details
 *       
*/
router.post("/customer/add-customer-pushToken", customerController.addCustomerToken);
//*** customer routes end ***/

//*** product routes start ***/
/**
 * @swagger
 * /product/list:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - brandId
 *                  - customerId
 *                  - vegOnly
 *                  - nonVegOnly
 *                  - newlyLunch
 *                  - bestSeller
 *                  - limit
 *                  - pageNumber
 *              properties:
 *                  brandId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer
 *                  vegOnly:
 *                      type: string
 *                  nonVegOnly:
 *                      type: string
 *                  newlyLunch:
 *                      type: string  
 *                  bestSeller:
 *                      type: string
 *                  limit:
 *                      type: integer
 *                  pageNumber:
 *                      type: integer            
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/list", productsController.productList);

//*** product routes start ***/
/**
 * @swagger
 * /product/view:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - productId
 *                  - customerId
 *                  - limit
 *                  - pageNumber
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 100
 *                  productId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer   
 *                  limit:
 *                      type: integer         
 *                  pageNumber:
 *                      type: integer
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/view", productsController.productView);
router.post("/product/viewNew", productsController.productViewNew);

/**
 * @swagger
 * /product/relatedProducts:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - productId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                  productId:
 *                      type: integer      
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/related-products", productsController.relatedProductsDetails);
/**
 * @swagger
 * /product/search:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - brandId
 *                  - customerId
 *                  - name
 *                  - limit
 *                  - pageNumber
 *              properties:
 *                  brandId:
 *                      type: integer 
 *                      default: 1
 *                  customerId:
 *                      type: integer
 *                  name:
 *                      type: string
 *                  limit:
 *                      type: integer
 *                  pageNumber:
 *                      type: integer
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/search", productsController.productSearch);
/**
 * @swagger
 * /product/customerWishList:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1
 *                  customerId:
 *                      type: integer 
 *                      default: 1              
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/customerWishList", productsController.customerWishList);
/**
 * @swagger
 * /product/wishListAdd:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId
 *                  - productId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1
 *                  customerId:
 *                      type: integer 
 *                      default: 1 
 *                  productId:
 *                      type: integer 
 *                      default: 1            
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/wishListAdd", productsController.wishListAdd);
/**
 * @swagger
 * /product/wishListDelete:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - favId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1
 *                  favId:
 *                      type: integer 
 *                      default: 1         
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/wishListDelete", productsController.wishListDelete);
/**
 * @swagger
 * /product/categoryWiseProductList:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId
 *                  - vegOnly
 *                  - nonVegOnly
 *                  - searchText
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer
 *                  vegOnly:
 *                      type: string
 *                  nonVegOnly:
 *                      type: string    
 *                  searchText:
 *                      type: string         
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/categoryWiseProductList", productsController.categoryWiseProductList);
router.post("/product/categoryWiseProductListCopy", productsController.categoryWiseProductListCopy);
router.post("/product/getProductAddonsList", productsController.getProductAddonsList);
router.post("/product/getProductAddonsListNew", productsController.getProductAddonsListNew);

/**
 * @swagger
 * /product/list:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId
 *                  - vegOnly
 *                  - nonVegOnly
 *                  - newlyLunch
 *                  - bestSeller
 *                  - limit
 *                  - pageNumber
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer
 *                  vegOnly:
 *                      type: string
 *                  nonVegOnly:
 *                      type: string
 *                  newlyLunch:
 *                      type: string  
 *                  bestSeller:
 *                      type: string
 *                  limit:
 *                      type: integer
 *                  pageNumber:
 *                      type: integer            
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/storeWiseProductList", productsController.storeWiseProductList);
/**
 * @swagger
 * /product/search:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId
 *                  - name
 *                  - limit
 *                  - pageNumber
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1
 *                  customerId:
 *                      type: integer
 *                  name:
 *                      type: string
 *                  limit:
 *                      type: integer
 *                  pageNumber:
 *                      type: integer
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/storeWiseProductSearch", productsController.storeWiseProductSearch);
/**
 * @swagger
 * /product/details:
 *  post:
 *      tags:
 *        - Product
 *      summary: Product
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Product object
 *          schema:
 *              type: object
 *              required:
 *                  - productId
 *                  - customerId
 *                  - limit
 *                  - pageNumber
 *              properties:
 *                  productId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer   
 *                  limit:
 *                      type: integer         
 *                  pageNumber:
 *                      type: integer
 *      responses:
 *          200:
 *              description: Product Details
 *       
*/
router.post("/product/details", productsController.productDetails);
router.post("/product/detailsNew", productsController.productDetailsNew);


router.post("/product/recomendedProductList", productsController.recomendedProductList);
router.post("/product/newArrivalProductList", productsController.newArrivalProductList);
router.post("/product/bestSellingProductList", productsController.bestSellingProductList);
router.post("/product/filterProductList", productsController.filterProductList);
router.post("/product/comboProductList", productsController.comboProductList);
router.post("/product/updateSpecialPrice", productsController.updateSpecialPrice);
router.post("/product/singleMenuSync", productsController.singleMenuSync);
router.post("/product/itemCheckInStore", productsController.itemCheckInStore);
router.post("/product/getMenu", productsController.getMenu);
router.post("/product/checkCategories", productsController.checkCategories);
router.post("/mloyal/pointUpdate", mloyalController.mloyalPointUpdate);
router.post("/mloyal/updatePointsFromCSV", mloyalController.updatePointsFromCSV);
router.post("/mloyal/updatePointsFromCustomerData", mloyalController.updatePointsFromCustomerData);
router.post("/mloyal/insertCustomerOrderData", mloyalController.insertCustomerOrderData);


//*** product routes end ***/

//*** cart routes start ***/
/**
 * @swagger
 * /cart/productAddToCart:
 *  post:
 *      tags:
 *        - Cart
 *      summary: Cart
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Cart object
 *          schema:
 *              type: object
 *              required: 
 *                  - id         
 *                  - storeId
 *                  - customerId
 *                  - itemQuantity
 *                  - addonsArr
 *                  - limit
 *                  - pageNumber
 *              properties:
 *                   id:
 *                      type: integer
 *                   storeId:
 *                      type: integer        
 *                   customerId:
 *                      type: integer                           
 *                   itemQuantity:
 *                      type: integer
 *                   addonsArr:
 *                      type: array
 *                      items:
 *                          type: object
 *                          properties:
 *                              addonsId:
 *                                  type: integer
 *                                  default: 1 
 *                              addonsProductId:
 *                                  type: integer
 *                                  default: 1 
 *                   limit:
 *                      type: integer
 *                   pageNumber:
 *                      type: integer           
 *      responses:
 *          200:
 *              description: Cart Details
 *       
*/
router.post("/cart/productAddToCart", cartsController.productAddToCart);
router.post("/cart/productAddToCartNew", cartsController.productAddToCartNew);
/**
 * @swagger
 * /cart/multipleProductAddToCart:
 *  post:
 *      tags:
 *        - Cart
 *      summary: Cart
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Cart object
 *          schema:
 *              type: object
 *              required:       
 *                  - storeId
 *                  - customerId
 *                  - cartItem
 *              properties:
 *                   storeId:
 *                      type: integer        
 *                   customerId:
 *                      type: integer                           
 *                   cartItem:
 *                      type: array
 *                      items:
 *                          type: object
 *                          properties:
 *                              productId:
 *                                  type: integer
 *                                  default: 1 
 *                              itemQuantity:
 *                                  type: integer
 *                                  default: 1               
 *      responses:
 *          200:
 *              description: Cart Details
 *       
*/
router.post("/cart/multipleProductAddToCart", cartsController.multipleProductAddToCart);
/**
 * @swagger
 * /cart/itemDelete:
 *  post:
 *      tags:
 *        - Cart
 *      summary: Cart
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Cart object
 *          schema:
 *              type: object
 *              required: 
 *                  - id         
 *                  - storeId
 *                  - customerId
 *              properties:
 *                   id:
 *                      type: integer
 *                   storeId:
 *                      type: integer        
 *                   customerId:
 *                      type: integer                 
 *      responses:
 *          200:
 *              description: Cart Details
 *       
*/
router.post("/cart/itemDelete", cartsController.cartProductDelete);
router.post("/cart/itemDeleteNew", cartsController.cartItemDelete);
/**
 * @swagger
 * /cart/itemIncrement:
 *  post:
 *      tags:
 *        - Cart
 *      summary: Cart
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Cart object
 *          schema:
 *              type: object
 *              required: 
 *                  - id         
 *                  - storeId
 *                  - customerId
 *              properties:
 *                   id:
 *                      type: integer
 *                   storeId:
 *                      type: integer        
 *                   customerId:
 *                      type: integer                  
 *      responses:
 *          200:
 *              description: Cart Details
 *       
*/
router.post("/cart/itemIncrement", cartsController.cartItemIncrement);
/**
 * @swagger
 * /cart/itemDecrement:
 *  post:
 *      tags:
 *        - Cart
 *      summary: Cart
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Cart object
 *          schema:
 *              type: object
 *              required: 
 *                  - id         
 *                  - storeId
 *                  - customerId
 *              properties:
 *                   id:
 *                      type: integer
 *                   storeId:
 *                      type: integer        
 *                   customerId:
 *                      type: integer                  
 *      responses:
 *          200:
 *              description: Cart Details
 *       
*/
router.post("/cart/itemDecrement", cartsController.cartItemDecrement);
/**
 * @swagger
 * /cart/customerCartDelete:
 *  post:
 *      tags:
 *        - Cart
 *      summary: Cart
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Cart object
 *          schema:
 *              type: object
 *              required:      
 *                  - storeId
 *                  - customerId
 *              properties:
 *                   storeId:
 *                      type: integer        
 *                   customerId:
 *                      type: integer                
 *      responses:
 *          200:
 *              description: Cart Details
 *       
*/
router.post("/cart/customerCartDelete", cartsController.customerCartDelete);
/**
 * @swagger
 * /cart/itemListing:
 *  post:
 *      tags:
 *        - Cart
 *      summary: Cart
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Cart object
 *          schema:
 *              type: object
 *              required:    
 *                  - customerId
 *              properties:      
 *                   customerId:
 *                      type: integer                
 *      responses:
 *          200:
 *              description: Cart Details
 *       
*/
router.post("/cart/itemListing", cartsController.cartItemListing);
router.post("/cart/itemListingNew", cartsController.cartItemListingNew);
router.post("/cart/cartTypeChange", cartsController.cartTypeChange);


/**
 * @swagger
 * /cart/cartItemCount:
 *  post:
 *      tags:
 *        - Cart
 *      summary: Cart
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Cart object
 *          schema:
 *              type: object
 *              required:      
 *                  - storeId
 *                  - customerId
 *                  - cartItem
 *              properties:
 *                   storeId:
 *                      type: integer        
 *                   customerId:
 *                      type: integer 
 *                   cartItem:
 *                      type: integer                
 *      responses:
 *          200:
 *              description: Cart Details
 *       
*/
router.post("/cart/cartItemCount", cartsController.cartItemCount);
/**
 * @swagger
 * /cart/itemCheckInCart:
 *  post:
 *      tags:
 *        - Cart
 *      summary: Cart
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Cart object
 *          schema:
 *              type: object
 *              required:      
 *                  - customerId
 *                  - productId
 *              properties:    
 *                   customerId:
 *                      type: integer 
 *                   productId:
 *                      type: integer                
 *      responses:
 *          200:
 *              description: Cart Details
 *       
*/
router.post("/cart/itemCheckInCart", cartsController.itemCheckInCart);
/**
 * @swagger
 * /cart/storeItemCheckInCart:
 *  post:
 *      tags:
 *        - Cart
 *      summary: Cart
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Cart object
 *          schema:
 *              type: object
 *              required:      
 *                  - customerId
 *                  - storeId
 *              properties:    
 *                   customerId:
 *                      type: integer 
 *                   storeId:
 *                      type: integer                
 *      responses:
 *          200:
 *              description: Cart Details
 *       
*/
router.post("/cart/storeItemCheckInCart", cartsController.storeItemCheckInCart);
//*** cart routes end ***/

//*** category routes start ***/
/**
 * @swagger
 * /category/list:
 *  post:
 *      tags:
 *        - Category
 *      summary: Category
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Category object
 *          schema:
 *              type: object
 *              required:
 *                  - brandId
 *              properties:
 *                  brandId:
 *                      type: integer 
 *                      default: 1              
 *      responses:
 *          200:
 *              description: Category Details
 *       
*/
router.post("/category/list", categoriesController.categoryList);
/**
 * @swagger
 * /category/store-wise-list:
 *  post:
 *      tags:
 *        - Category
 *      summary: Category
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Category object
 *          schema:
 *              type: object
 *              required:
 *                  - brandId
 *              properties:
 *                  brandId:
 *                      type: integer 
 *                      default: 1              
 *      responses:
 *          200:
 *              description: Category Details
 *       
*/
router.post("/category/store-wise-list", categoriesController.storesCategoryList);
/**
 * @swagger
 * /category/view:
 *  post:
 *      tags:
 *        - Category
 *      summary: Category
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Category object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - categoryId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1   
 *                  categoryId:
 *                      type: integer 
 *                      default: 1           
 *      responses:
 *          200:
 *              description: Category Details
 *       
*/
router.post("/category/view", categoriesController.categoryView);
/**
 * @swagger
 * /category/addEdit:
 *  post:
 *      tags:
 *        - Category
 *      summary: Category
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Category object
 *          schema:
 *              type: object
 *              required: 
 *                  - storeId         
 *                  - categoryId 
 *                  - title
 *                  - parentCategoryId
 *                  - position
 *                  - description
 *                  - includeInHome
 *                  - includeInMenu        
 *                  - includeInFooter        
 *                  - metaTitle
 *                  - metaKey        
 *                  - metaDescription 
 *                  - url        
 *                  - status
 *                  - featured   
 *                  - image   
 *                  - imageExt                   
 *                  - createdBy
 *              properties:
 *                   storeId:
 *                      type: integer        
 *                   categoryId:
 *                      type: integer                           
 *                   title:
 *                      type: string    
 *                   parentCategoryId:
 *                      type: integer    
 *                   position:
 *                      type: integer    
 *                   description:
 *                      type: string 
 *                   includeInHome:
 *                      type: string  
 *                   includeInMenu:
 *                      type: string  
 *                   includeInFooter:
 *                      type: string  
 *                   metaTitle:
 *                      type: string   
 *                   metaKey:
 *                      type: string  
 *                   metaDescription:
 *                      type: string  
 *                   url:
 *                      type: string 
 *                   status:
 *                      type: string   
 *                   featured:
 *                      type: string  
 *                   image:
 *                      type: string 
 *                   imageExt:
 *                      type: string
 *                   createdBy:
 *                      type: integer                   
 *      responses:
 *          200:
 *              description: Category Details
 *       
*/
router.post("/category/addEdit", categoriesController.addEditCategory);
/**
 * @swagger
 * /category/delete:
 *  post:
 *      tags:
 *        - Category
 *      summary: Category
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Category object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - categoryId
 *                  - userId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1 
 *                  categoryId:
 *                      type: integer 
 *                      default: 1
 *                  userId:
 *                      type: integer 
 *                      default: 1             
 *      responses:
 *          200:
 *              description: Category Details
 *       
*/
router.post("/category/delete", categoriesController.categoryDelete);
/**
 * @swagger
 * /category/tree:
 *  post:
 *      tags:
 *        - Category
 *      summary: Category
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Category object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1              
 *      responses:
 *          200:
 *              description: Category Details
 *       
*/
router.post("/category/tree", categoriesController.categoryTree);
/**
 * @swagger
 * /category/list:
 *  post:
 *      tags:
 *        - Category
 *      summary: Category
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Category object
 *          schema:
 *              type: object
 *              required:
 *              properties:            
 *      responses:
 *          200:
 *              description: Category Details
 *       
*/
router.post("/category/masterCategoryList", categoriesController.masterCategoryList);

//*** category routes end ***/

//*** order routes start ***/
/**
 * @swagger
 * /order/add:
 *  post:
 *      tags:
 *        - Order
 *      summary: Order
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Order object
 *          schema:
 *              type: object
 *              required:
 *                  - customerId
 *                  - customerName
 *                  - customerAddressId
 *                  - paymentMode
 *                  - couponCode
 *                  - cookingInstruction
 *              properties:
 *                  customerId:
 *                      type: integer 
 *                      default: 1     
 *                  customerName:
 *                      type: string 
 *                  customerAddressId:
 *                      type: integer 
 *                      default: 1 
 *                  paymentMode:
 *                      type: string 
 *                      default: Cash on delivery  
 *                  couponCode:
 *                      type: string    
 *                  cookingInstruction:
 *                      type: string    
 *      responses:
 *          200:
 *              description: Order Details
 *       
*/
router.post("/order/add", orderController.addOrder);
router.post("/order/addNew", orderController.addOrderNew);
router.post("/customer/get-order-details", orderController.customerWiseOrderData);
router.post("/order/genarateRazorPayOrderId", orderController.genarateRazorPayOrderId);



router.post("/order/ccavnuePayment", onlinePayment.paymentReturn);
router.post("/order/ccavnuePaymentRetry", onlinePayment.ccavnuePaymentRetry);
router.post("/payment/amazonPay-payment-response", onlinePayment.amazonPayPaymentResponse);
router.post("/payment/amazonPay-qr-payment-response", onlinePayment.amazonPayQrPaymentResponse);
router.post("/payment/amazonPay-upi-payment-response", onlinePayment.amazonPayUpiPaymentResponse);
router.post("/payment/success-order-status", onlinePayment.successOrderStatus);
router.post("/payment/success-order-status-new", onlinePayment.successOrderStatusNew);
// router.post("/amazon/amazonPay-auth-token", onlinePayment.amazonPayAuthToken);
router.post("/amazon/amazonPay-transection", onlinePayment.amazonPayTransection);
// router.post("/amazon/amazonPay-web-auth-token", onlinePayment.amazonPayWebAuthToken);
router.post("/amazon/amazonPay-web-transection", onlinePayment.amazonPayWebTransection);
router.post("/amazon/add-wallet-money", onlinePayment.addWalletMoney);
router.post("/amazon/add-subscription-money", onlinePayment.subscriptionMoneyAdd);



/**
 * @swagger
 * /order/list:
 *  post:
 *      tags:
 *        - Order
 *      summary: Order
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Order object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer 
 *                      default: 1          
 *      responses:
 *          200:
 *              description: Order Details
 *       
*/
router.post("/order/list", orderController.orderList);
router.post("/order/listNew", orderController.orderListNew);

/**
 * @swagger
 * /order/cancel:
 *  post:
 *      tags:
 *        - Order
 *      summary: Order
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Order object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - orderId
 *                  - reason
 *                  - message
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1  
 *                  orderId:
 *                      type: integer 
 *                      default: 1  
 *                  reason:
 *                      type: string 
 *                      default: expected delivery time to late 
 *                  message:
 *                      type: string 
 *                      default: delivery time to late       
 *      responses:
 *          200:
 *              description: Order Details
 *       
*/
router.post("/order/cancel", orderController.cancelOrder);
/**
 * @swagger
 * /order/details:
 *  post:
 *      tags:
 *        - Order
 *      summary: Order
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Order object
 *          schema:
 *              type: object
 *              required:
 *                  - orderId
 *              properties:  
 *                  orderId:
 *                      type: integer 
 *                      default: 1      
 *      responses:
 *          200:
 *              description: Order Details
 *       
*/
router.post("/order/details", orderController.orderDetails);
router.post("/order/detailsNew", orderController.orderDetailsNew);
/**
 * @swagger
 * /order/reOrder:
 *  post:
 *      tags:
 *        - Order
 *      summary: Order
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Order object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - orderId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1  
 *                  orderId:
 *                      type: integer 
 *                      default: 1
 *      responses:
 *          200:
 *              description: Order Details
 *       
*/
router.post("/order/reOrder", orderController.appReOrder);
/**
 * @swagger
 * /order/preOrderDetails:
 *  post:
 *      tags:
 *        - Order
 *      summary: Order
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Order object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId
 *                  - couponCode
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer 
 *                      default: 1 
 *                  couponCode:
 *                      type: string  
 *      responses:
 *          200:
 *              description: Order Details
 *       
*/
router.post("/order/preOrderDetails", orderController.preOrderDetails);
/**
 * @swagger
 * /order/update-order-status:
 *  post:
 *      tags:
 *        - Order
 *      summary: Order
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Order object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - customerId
 *                  - couponCode
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1  
 *                  customerId:
 *                      type: integer 
 *                      default: 1 
 *                  couponCode:
 *                      type: string  
 *      responses:
 *          200:
 *              description: Order Details
 *       
*/
router.post("/order/update-order-status", orderController.updateOrderStatus);
router.post("/order/update-adloggs-order-status", orderController.updateAdloggsOrderStatus);
router.post("/order/repeted-order-list", orderController.repetedOrderList);
router.post("/order/track-order", orderController.trackOrder);
router.post("/order/track-order-test", orderController.trackOrderTest);
router.post("/order/retry-payment", orderController.orderRetryPayment);
router.post("/order/unallocate-delivery-partner", orderController.unallocateDeliveryPartner);
router.post("/order/get-pidge-status", orderController.getPidgeOrderStatus);
router.post("/order/get-order-status", orderController.getOrderStatus);
router.post("/order/getCustomerOtp", orderController.getCustomerOtp);
router.post("/order/deliveryPartnerAssign", orderController.deliveryPartnerAssign);

//*** order routes end ***/

//*** brand routes start ***/

/**
 * @swagger
 * /brands/list:
 *  post:
 *      tags:
 *        - Brand
 *      summary: Brand
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Brand object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1        
 *      responses:
 *          200:
 *              description: Brand Details
 *       
*/
router.post("/brands/list", brandController.brandList);
//*** brand routes end ***/

//*** home routes start ***/

/**
 * @swagger
 * /home/bannerList:
 *  post:
 *      tags:
 *        - Home
 *      summary: Home
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Home object
 *          schema:
 *              type: object
 *              required:
 *                  - brandId
 *              properties:
 *                  brandId:
 *                      type: integer 
 *                      default: 1
 *      responses:
 *          200:
 *              description: Home Details
 *       
*/
router.post("/home/bannerList", homeController.bannerList);
router.post("/home/bannerListNew", homeController.bannerListNew);

/**
 * @swagger
 * /home/homePageOfferList:
 *  post:
 *      tags:
 *        - Home
 *      summary: Home
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Home object
 *          schema:
 *              type: object
 *              required:
 *                  - brandId
 *              properties:
 *                  brandId:
 *                      type: integer 
 *                      default: 1
 *      responses:
 *          200:
 *              description: Home Details
 *       
*/
router.post("/home/OfferList", homeController.homePageOfferList);
/**
 * @swagger
 * /home/searchNameSuggestion:
 *  post:
 *      tags:
 *        - Home
 *      summary: Home
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Home object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - searchText
 *                  - type
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1
 *                  searchText:
 *                      type: string
 *                  type:
 *                      type: string
 *      responses:
 *          200:
 *              description: Home Details
 *       
*/
router.post("/home/searchNameSuggestion", homeController.searchNameSuggestion);
/**
 * @swagger
 * /home/brandList:
 *  post:
 *      tags:
 *        - Home
 *      summary: Home
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Home object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1
 *      responses:
 *          200:
 *              description: Home Details
 *       
*/
router.post("/home/brandList", homeController.brandList);
/**
 * @swagger
 * /home/corporateList:
 *  post:
 *      tags:
 *        - Home
 *      summary: Home
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Home object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1
 *      responses:
 *          200:
 *              description: Home Details
 *       
*/
router.post("/home/corporateList", homeController.corporateList);
/**
 * @swagger
 * /review/customerReviewAdd:
 *  post:
 *      tags:
 *        - Review
 *      summary: Review
 *      consumes:
 *          - application/json
 *      parameters:
 *        - in: body
 *          name: body
 *          description: Review object
 *          schema:
 *              type: object
 *              required:
 *                  - storeId
 *                  - orderId
 *                  - itemId
 *                  - customerId
 *                  - reviewTitle
 *                  - reviewText
 *                  - ratings
 *              properties:
 *                  storeId:
 *                      type: integer 
 *                      default: 1
 *                  orderId:
 *                      type: integer 
 *                      default: 1
 *                  itemId:
 *                      type: integer 
 *                      default: 1
 *                  customerId:
 *                      type: integer 
 *                      default: 1
 *                  reviewTitle:
 *                      type: string
 *                  reviewText:
 *                      type: string
 *                  ratings:
 *                      type: string
 *      responses:
 *          200:
 *              description: Review Details
 *       
*/
router.post("/review/customerReviewAdd", reviewController.customerReviewAdd);
router.post("/home/testimonialList", homeController.testimonialList);
router.post("/home/eventsList", homeController.eventsList);
router.post("/home/crateSupport", homeController.createSupport);
router.post("/home/instantCashbackList", homeController.instantCashbackList);
router.post("/home/referAndEarnList", homeController.referAndEarnList);
router.post("/home/highestEarnAmountList", homeController.highestEarnAmountList);
router.post("/home/getLoaderImage", homeController.getLoaderImage);
router.post("/home/getAppOffer", homeController.getAppOffer);
router.post("/home/visitedCoupon", homeController.visitedCoupon);
router.post("/home/referAndEarnAmount", homeController.referAndEarnAmount);

//*** home routes end ***/
router.post("/location/status", urbanStoreStatusController.storeStatus);
router.post("/store/StoreDetails", urbanStoreStatusController.storeDetails);
router.post("/menu/upload", urbanpiperController.urbanpiperMenuUpload);
router.post("/item/inventory", ubpInventoryController.inventoryUpdate);

router.post("/orderpush/urbanpiper", urbanpiperOrderController.pushOrder);
router.post("/order/status", urbanpiperOrderController.orderStatusUpdate);
router.post("/order/ubstatus", urbanpiperOrderController.ubOrderStatusUpdate);
router.post("/mloyal/trnsInfo", mloyalController.trnsInfo);
router.post("/mloyal/trnsInfoNew", mloyalController.trnsInfoNew);
router.post("/mloyal/getWalletClosingBalance", mloyalController.getWalletClosingBalance);
router.post("/mloyal/couponValidation", mloyalController.couponValidation);
router.post("/mloyal/couponRemove", mloyalController.couponRemove);
router.post("/mloyal/pointsValidation", mloyalController.pointsValidation);
router.post("/mloyal/pointsValidationNew", mloyalController.pointsValidationNew);
router.post("/mloyal/pointsRedeem", mloyalController.pointsRedeem);
router.post("/mloyal/pointsRedeemNew", mloyalController.pointsRedeemNew);
router.post("/mloyal/pointReverse", mloyalController.revarsePoint);
router.post("/mloyal/revarsePointNew", mloyalController.revarsePointNew);
router.post("/mloyal/passcode-verification", mloyalController.passcodeVerification);
router.post("/mloyal/addPoints", mloyalController.addPoints);
router.post("/mloyal/brandVisitInfo", mloyalController.brandVisitInfo);
router.post("/mloyal/brandVisitInfoNew", mloyalController.brandVisitInfoNew);
router.post("/mloyal/pointUpdate", mloyalController.mloyalPointUpdate);
router.post("/mloyal/addCustomerVisitCount", mloyalController.addCustomerVisitCount);


router.post("/callbackRequest", apiController.callbackRequest);
router.post("/cms/privacyPolicyList", cmsController.privacyPolicyList);
router.post("/cms/termsAndConditionList", cmsController.termsAndConditionList);
router.post("/cms/disclaimerList", cmsController.disclaimerList);
router.post("/cms/cancelationPolicyList", cmsController.cancelationPolicyList);
router.post("/cms/faqList", cmsController.faqList);
router.post("/cms/deliveryTermsAndConditionList", cmsController.deliveryTermsAndConditionList);
router.post("/latlong-search", apiController.latlongSearch);
router.post("/current-address", apiController.currentAddress);
router.post("/testApi", apiController.testApi);
router.post("/cms/cmsDetails", cmsController.cmsDetails);
router.post("/shadowfax/store-serviceability", shadowfaxController.storeserviceability);
router.post("/shadowfax/cancel", shadowfaxController.shadowfaxCancel);
router.post("/order/update-shadowfax-order-status", orderController.updateShadowfaxOrderStatus);
router.post("/wallet/add", orderController.walateAdd);
router.post("/subscription/add", orderController.addSubscription);

router.post("/order/check", orderController.orderCheck);

router.post("/wallet/transection-details", walletTransectionController.getWalletTransectionDetails);
router.post("/wallet/add-transection", walletTransectionController.addWalletTransection);

router.post("/test", apiController.test);
router.post("/imageKit", apiController.imageKit);
router.post("/testDelivery", apiController.testDelivery);
router.post("/easypay/payments/status", easypayController.paymentStatus);
router.post("/easypay/checkStoreEligibility", easypayController.checkStoreEligibility);
router.post("/notification/list", notificationController.notificationList);
router.post("/notification/count", notificationController.notificationCount);
router.post("/notification/status-change", notificationController.activeInactiveNotification);
router.post("/config/integration-status-check", configController.integrationStatusCheck);
router.post("/config/get-config-value", configController.getConfigValue);
router.post("/config/get-version-details", configController.getCurrentAppVerson);


router.post("/dealCodeChecking", apiController.dealCodeChecking);

router.post("/moengage/add-token", moengageController.generateMoengageToken);
router.post("/moengage/send-push", moengageController.sendPush);
router.post("/order/count", orderController.checkTodayOrderCount);

//*** test routes start ***/
router.post("/test/update-master-data", testController.updateMasterData);
router.post("/test/update-bestSelling-product", testController.updateBestSellingProduct);
router.post("/test/refund", testController.refundOrderAmount);
router.post("/test/refund-razorPay-amount", testController.refundRazorPayAmount);
router.post("/test/pending-menu-sync", testController.pendingMenuSync);
router.post("/test/getVisitCount", testController.getVisitCount);
router.post("/test/customerAddWallet", testController.customerWalletAdd);
router.post("/test/sendReport", testController.sendReportEmail);
router.post("/test/addCustomerReferralCode", testController.addCustomerReferralCode);
router.post("/test/referalCashback", testController.referalCashback);
//*** test routes start ***/

/******* cached Referral ********/
router.post("/cached-referral-create", cachedReferralController.create);
router.post("/cached-referral-fetch", cachedReferralController.fetch);

router.post("/auth/globalSearchNew", authController.globalSearchNew);
router.post("/auth/globalCategorySearch", authController.globalCategorySearch);

module.exports = router;
