const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const couponCode = sequelize.define("couponCode", {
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
  title: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  couponCode: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  dealCode: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  description: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  brandids: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  discountType: {
    type: Sequelize.ENUM('fixed', 'percentage', 'item', 'value'),
    allowNull: true,
  },
  discountValue: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  sameitem: {
    type: Sequelize.ENUM('yes','no'),
    allowNull: true,
  },
  offerItemCategory: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  offerItemid: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  offerItemprice: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  offerFrom: {
    type: Sequelize.DATE(),
    allowNull: true,
  },
  offerTo: {
    type: Sequelize.DATE(),
    allowNull: true,
  },
  purchesProductCategoryids: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  purchesProductids: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },  
  purchesProductQty: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  maxDiscountValue: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  minCartvalue: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  couponType: {
    type: Sequelize.ENUM('noCoupon', 'specificCoupon'),
    allowNull: true,
  },
  usesPerCustomer: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },  
  visibility: {
    type: Sequelize.ENUM('Yes', 'No'),
    allowNull: true,
  },  
  status: {
    type: Sequelize.ENUM('Active', 'Inactive', 'Redeem'),
    allowNull: true,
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
    tableName: "couponCode",
    comment: "couponCode Table",
  }
);

module.exports = couponCode;