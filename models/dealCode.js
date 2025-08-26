const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const dealCode = sequelize.define("dealCode", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  title: {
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
  tagOnApp: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  brandids: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  storeRefIds: {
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
    type: Sequelize.ENUM('yes', 'no'),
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
  offerItemQty: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  offerBasedOn: {
    type: Sequelize.ENUM('dateWise', 'daysWise'),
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
  days: {
    type: Sequelize.JSON,
    defaultValue: {
      sunday: false,
      monday: false,
      tuesday: false,
      wednesday: false,
      thursday: false,
      friday: false,
      saturday: false,
    },
    allowNull: true,
  },
  startTime: {
    type: Sequelize.TIME(),
    allowNull: true,
  },
  endTime: {
    type: Sequelize.TIME(),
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
  usesFrequency: {
    type: Sequelize.ENUM('lifeTime', 'perDay'),
    allowNull: true,
  },
  visibility: {
    type: Sequelize.ENUM('Yes', 'No'),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM('Yes', 'No'),
    allowNull: true,
  },
  generic: {
    type: Sequelize.ENUM('Yes', 'No'),
    allowNull: true,
  },
  autoApply: {
    type: Sequelize.ENUM('Yes', 'No'),
    allowNull: true,
  },
  purchaseProductType: {
    type: Sequelize.ENUM('include', 'exclude'),
    allowNull: true,
    defaultValue: "include",
  },
  channels: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  createdBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  discountedItemType: {
    type: Sequelize.STRING(255),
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
    tableName: "dealCode",
    comment: "dealCode Table",
  }
);

module.exports = dealCode;

