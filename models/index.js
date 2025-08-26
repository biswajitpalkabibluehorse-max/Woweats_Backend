const stores = require("./stores");
const admins = require("./admins");
const roleHasPermissions = require("./roleHasPermissions");
const permissions = require("./permissions");
const categories = require("./categories");
const brands = require("./brands");
const products = require("./products");
const productImages = require("./productImages");
const productCategory = require("./productCategory");
const inventory = require("./inventory");
const relatedProduct = require("./relatedProduct");
const tags = require("./tags");
const country = require("./country");
const productTags = require("./productTags");
const hsnCodes = require("./hsnCodes");
const vendor = require("./vendor");
const panelist = require("./panelist");
const corporate = require("./corporate");
const customers = require("./customers");
const customerAddresses = require("./customerAddresses");
const eventOrganizer = require("./eventOrganizer");
const eventCategory = require("./eventCategory");
const events = require("./events");
const roles = require("./roles");
const serviceCategory = require("./serviceCategory");
const service = require("./service");
const servicePrice = require("./servicePrice");
const cartPriceRule = require("./cartPriceRule");
const carts = require("./cart");
const orders = require("./orders");
const orderItems = require("./orderItems");
const orderStatusHistory = require("./orderStatusHistory");
const orderStatus = require("./orderStatus");
const cartPriceRuleAttributes = require("./cartPriceRuleAttributes");
const catalogPriceRule = require("./catalogPriceRule");
const catalogPriceRuleAttributes = require("./catalogPriceRuleAttributes");
const modulee = require("./module");
const moduleItem = require("./moduleItem");
const dynamicSection = require("./dynamicSection");
const callbackRequest = require("./callbackRequest");
const favouriteProduct = require("./favouriteProduct");
const company = require("./company");
const client = require("./client");
const banner = require("./banner");
const customerReview = require("./customerReview");
const blogCategory = require("./blogCategory");
const blogAuthor = require("./blogAuthor");
const blogs = require("./blogs");
const blogSelectedCategory = require("./blogSelectedCategory")
const contactUs = require("./contactUs");
const vendorEnquiry = require("./vendorEnquiry");
const testimonials = require("./testimonials");
const taxes = require("./taxes");
const charges = require("./charges");
const variantgroups = require("./variantgroups");
const addongroups = require("./addongroups");
const addons = require("./addons");
const orderAddons = require("./orderAddons");
const orderTaxes = require("./orderTaxes");
const orderCharges = require("./orderCharges");
const manageAddresses = require("./manageAddresses");
const urbanPiperLog = require("./urbanPiperLog");
const deliveryHistory = require("./deliveryHistory");
const deliveryStatusHistory = require("./deliveryStatusHistory");
const cartAddonsItem = require("./cartAddonsItem");
const mloyalApply = require("./mloyalApply");
const masterCategories = require("./masterCategories");
const faq = require("./faq")
const paymentDetails = require("./paymentDetails");
const recomendedProduct = require("./recomendedProduct");
const cms = require("./cms");
const wallets = require("./wallets");
const walletTransection = require("./walletTransection");
const paymentTransaction = require("./paymentTransaction");
const configuration = require("./configuration");
const dealCode = require("./dealCode");
const easyDinnerStore = require("./easyDinnerStore");
const notification = require("./notification");
const integration = require("./integration");
const masterProducts = require("./masterProducts");
const masterProductCategory = require("./masterProductCategory");
const masterAddonGroups = require("./masterAddonGroups");
const masterAddons = require("./masterAddons");
const homePageOffer = require("./homePageOffer");
const mloyalApplyPoints = require("./mloyalApplyPoints");
const visitedOffer = require("./visitedOffer");
const subscription = require("./subscription");
const subscriptionPaymentDetails = require("./subscriptionPaymentDetails");
const instantCashback = require("./instantCashback");
const comboDeal = require("./comboDeal");
const comboDealImages = require("./comboDealImages");
// const ubPiperMenuSync = require("./ubPiperMenuSync");
const stategst = require("./stategst");
const version = require("./version");
const referAndEarn = require("./referAndEarn");
const couponCode = require("./couponCode");
const brandVisitCoupon = require("./brandVisitCoupon");
const storeNew = require("./storeNew");
const splashScreen = require("./splashScreen");
const appLoader = require("./appLoader");
const appOffer = require("./appOffer");
const modules = require("./modules");
const rolePermission = require("./rolePermission");
const permissionAttribute = require("./permissionAttribute");
const referrals = require("./referrals");
const walletLifecycleConfig = require("./walletLifecycleConfig");
const offerDateConfig = require("./offerDateConfig");
const dailyBasisOrderReport = require("./dailyBasisOrderReport");
const cachedReferral = require("./cachedReferral");
const storeWiseOrderSummary = require("./storeWiseOrderSummary");
const packagingChargesConfig = require("./packagingChargesConfig");
const productsTag = require("./productsTag");





module.exports = {
    stores, admins, roleHasPermissions,
    permissions,
    categories, brands, products, productImages, productCategory,
    inventory, relatedProduct, vendor, panelist, corporate, roles, tags,
    country, productTags, hsnCodes, serviceCategory, customers,
    customerAddresses, eventOrganizer, eventCategory, events, service,
    servicePrice, carts, orders, orderItems, orderStatusHistory, cartPriceRule,
    orderStatus, cartPriceRuleAttributes, catalogPriceRule, catalogPriceRuleAttributes, modulee, moduleItem,
    dynamicSection, callbackRequest, favouriteProduct, company, client, banner,
    blogCategory, blogAuthor, blogs, blogSelectedCategory, customerReview, contactUs, vendorEnquiry, testimonials, taxes,
    charges, variantgroups,
    addongroups, addons, orderAddons,
    orderTaxes, orderCharges, manageAddresses, urbanPiperLog,
    deliveryHistory, deliveryStatusHistory, cartAddonsItem, mloyalApply, masterCategories, faq, paymentDetails,
    recomendedProduct, cms, wallets, walletTransection, paymentTransaction, configuration, dealCode, easyDinnerStore,
    notification, integration, masterProducts, masterProductCategory, masterAddonGroups, masterAddons, homePageOffer,
    mloyalApplyPoints, visitedOffer, subscription, subscriptionPaymentDetails, instantCashback, comboDeal, comboDealImages,
    stategst, version, referAndEarn, couponCode, brandVisitCoupon, storeNew, splashScreen, appLoader, appOffer, modules, rolePermission, permissionAttribute, referrals, walletLifecycleConfig, offerDateConfig, dailyBasisOrderReport,
    cachedReferral, storeWiseOrderSummary, packagingChargesConfig, productsTag
}
