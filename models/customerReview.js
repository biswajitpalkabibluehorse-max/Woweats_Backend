const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const customer = require("./customers");
const order = require("./orders");

const customerReview = sequelize.define("customerReview", {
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
  productId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  orderId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  customerId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  title: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  reviewText: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  ratings: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("active", "inactive", "archive"),
    allowNull: true,
    defaultValue: "active",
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
    tableName: "customerReview",
    comment: "Review Table",
  }
);

stores.hasMany(customerReview, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

customerReview.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

customer.hasMany(customerReview, {
  foreignKey: "customerId",
  onDelete: "cascade",
});

customerReview.belongsTo(customer, {
  foreignKey: "customerId",
  onDelete: "cascade",
});

order.hasMany(customerReview, {
  foreignKey: "orderId",
  onDelete: "cascade",
});

customerReview.belongsTo(order, {
  foreignKey: "orderId",
  onDelete: "cascade",
});


module.exports = customerReview;