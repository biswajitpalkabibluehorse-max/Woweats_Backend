/* jshint indent: 2 */
const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const company = require("./company")
const client = require("./client")

const stores = sequelize.define("stores", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  refId: {
    type: Sequelize.STRING(50),
    allowNull: true,
  },
  minDeliveryTime: {
    type: Sequelize.STRING(15),
    allowNull: true,
  },
  minPickupTime: {
    type: Sequelize.STRING(15),
    allowNull: true,
  },
  startHour: {
    type: Sequelize.STRING(10),
    allowNull: true,
  },
  endHour: {
    type: Sequelize.STRING(10),
    allowNull: true,
  },
  companyId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  clientId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  storeCode: {
    type: Sequelize.STRING(50),
    allowNull: true,
  },
  cCode: {
    type: Sequelize.STRING(50),
    allowNull: true,
  },
  slug: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  storeName: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  storeOwner: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  email: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  mobile: {
    type: Sequelize.STRING(15),
    allowNull: true,
  },
  siteURL: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  copyright: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  logo: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  fabIcon: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  version: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  location: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  zone: {
    type: Sequelize.STRING(60),
    allowNull: true,
  },
  storeType: {
    type: Sequelize.STRING(255),
    allowNull: false,
  },
  dineInStatus: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  city: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  landmark: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  state: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  country: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  pincode: {
    type: Sequelize.STRING(50),
    allowNull: true,
  },
  latitude: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  longitude: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  facebookLink: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  instagramLink: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  twitterLink: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  youtubeLink: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  otherLink: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  address: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  rating: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("Yes", "No", "Archive"),
    allowNull: true,
  },
  menuSyncSatus: {
    type: Sequelize.ENUM("Pending", "Inprogress", "Done"),
    allowNull: true,
  },
  isNewStore: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
  },
  openStore: {
    type: Sequelize.ENUM("Start", "Open", "Closed"),
    allowNull: true,
    defaultValue: 'Start'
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
    tableName: "stores",
    comment: "Stores Table",
  }
);

company.hasMany(stores, {
  foreignKey: "companyId",
  onDelete: "cascade",
});

stores.belongsTo(company, {
  foreignKey: "companyId",
  onDelete: "cascade",
});

client.hasMany(stores, {
  foreignKey: "clientId",
  onDelete: "cascade",
});

stores.belongsTo(client, {
  foreignKey: "clientId",
  onDelete: "cascade",
});

module.exports = stores;