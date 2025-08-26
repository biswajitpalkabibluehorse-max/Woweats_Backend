const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const vendor = require("./vendor");

const brands = sequelize.define("brands", {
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
  vendorId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  title: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  slug: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  image: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  shortDescriptions: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  descriptions: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  address: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  phone: {
    type: Sequelize.STRING(15),
    allowNull: true,
  },
  email: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  isoName: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
    defaultValue: "Yes",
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
    tableName: "brands",
    comment: "Brands Table",
  }
);

stores.hasMany(brands)

stores.hasMany(brands, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

brands.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

vendor.hasMany(brands, {
  foreignKey: "vendorId",
  onDelete: "cascade",
});

brands.belongsTo(vendor, {
  foreignKey: "vendorId",
  onDelete: "cascade",
});


module.exports = brands;