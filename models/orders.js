const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const customers = require("./customers");

const orders = sequelize.define("orders", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  storeId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  orderNo: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  invoiceNo: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  customerId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  orderStatus: {
    type: Sequelize.STRING(32),
    allowNull: true,
  },
  paymentStatus: {
    type: Sequelize.STRING(32),
    allowNull: true,
  },
  shippingMethod: {
    type: Sequelize.STRING(32),
    allowNull: true,
  },
  shippingDescription: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  deliveryStatus: {
    type: Sequelize.STRING(32),
    allowNull: true,
  },
  paymentMethod: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  itemTotalDiscount: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  orderTotalDiscount: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  discountPercent: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  discountAmount: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  total: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  salesmanId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  tax: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  charge: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  baseGrandTotal: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  couponCode: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  couponCodeType: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  couponCodeValue: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  couponAmount: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  mloyalApplyPointId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  shippingAmount: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  grandTotal: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  walletAmount: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  amountPaid: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  customerName: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  customerEmail: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  customerMobile: {
    type: Sequelize.STRING(30),
    allowNull: true,
  },
  billingAddress: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  shippingAddress: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  shippingCity: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  shippingState: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  shippingPin: {
    type: Sequelize.STRING(20),
    allowNull: true,
  },
  shippingCountry: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  shippinglandmark: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  shippingLat: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  shippingLng: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  cancleReason: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  cancleMessage: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  giftMessage: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  orderType: {
    type: Sequelize.ENUM('Delivery', 'Dinein', 'Take-Away'),
    allowNull: true,
  },
  deliveryDate: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  deliveryType: {
    type: Sequelize.ENUM("Now", "Later"),
    allowNull: true,
  },
  deliveryTimeSlotId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  adminCancelRemarks: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  paymentTxnId: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  platform: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  instructions: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  restaurantName: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  assignedDeliveryPartner: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
    defaultValue: "No",
  },
  deliveryPartnerName: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  uniqueno: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  pickup_otp: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  return_otp: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  delivery_otp: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  cashbackAmount: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  paymentDateTime: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  razorpayPaymentId: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  razorpayOrderId: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  razorpaySignature: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  eazyPayTransactionNo: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  isCompleted: {
    type: Sequelize.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  isServiceableStore: {
    type: Sequelize.BOOLEAN,
    allowNull: true,
    defaultValue: true,
  },
  createdBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  createdAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  updatedBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  updatedAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
},
  {
    tableName: "orders",
    comment: "orders Table",
  }
);

stores.hasMany(orders, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

orders.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

customers.hasMany(orders, {
  foreignKey: "customerId",
  onDelete: "cascade",
});

orders.belongsTo(customers, {
  foreignKey: "customerId",
  onDelete: "cascade",
});

module.exports = orders;