const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const homePageOffer = require("./homePageOffer");

const offerDateConfig = sequelize.define("offerDateConfig", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  offerId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  sunday: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  monday: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  tuesday: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  wednesday: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  thursday: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  friday: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  saturday: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  startTime: {
    type: Sequelize.TIME(255),
    allowNull: true,
  },
  endTime: {
    type: Sequelize.TIME(255),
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
    tableName: "offerDateConfig",
    comment: "offerDateConfig Table",
  }
);

homePageOffer.hasMany(offerDateConfig, {
  foreignKey: "offerId",
  onDelete: "cascade",
});

offerDateConfig.belongsTo(homePageOffer, {
  foreignKey: "offerId",
  onDelete: "cascade",
});

module.exports = offerDateConfig;