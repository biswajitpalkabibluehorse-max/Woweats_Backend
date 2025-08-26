const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const customers = require("./customers");

const contactUs = sequelize.define("contactUs", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  customerId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  name: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  email: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  mobile: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  issueType: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  issue: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("Pending", 'Done'),
    allowNull: false,
    defaultValue: "Pending",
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
    tableName: "contactUs",
    comment: "Contact Us Table",
  }
);

customers.hasMany(contactUs, {
  foreignKey: "customerId",
  onDelete: "cascade",
});

contactUs.belongsTo(customers, {
  foreignKey: "customerId",
  onDelete: "cascade",
});

module.exports = contactUs;