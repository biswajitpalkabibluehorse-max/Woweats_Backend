const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const vendor = sequelize.define("vendor", {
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
  name: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  brandName: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  email: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  phoneNo: {
    type: Sequelize.STRING(20),
    allowNull: true,
  },
  password: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  image: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  logo: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  address1: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  address2: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  state: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  city: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  pin: {
    type: Sequelize.STRING(20),
    allowNull: true,
  },
  companyName: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  gstNo: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  fssaiDocument: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  panCard: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  tanDocument: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  gstCertificate: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  canceledCheck: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("approved", "unapproved", "rejected"),
    allowNull: true,
    defaultValue: "unapproved",
  },
  isActive: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
    defaultValue: "Yes",
  },
  remark: {
    type: Sequelize.TEXT(),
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
    tableName: "vendor",
    comment: "Vendor Table",
  }
);

stores.hasMany(vendor, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

vendor.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});
module.exports = vendor;