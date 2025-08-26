const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const customers = require("./customers");

const brandVisitCoupon = sequelize.define("brandVisitCoupon", {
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
    title: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    couponCode: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    assignDealCode: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    visitCount: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM('Active', 'Inactive', 'Redeem'),
        allowNull: true,
    },
    assignDate: {
        type: Sequelize.DATE(),
        allowNull: true,
    },
    redeemDate: {
        type: Sequelize.DATE(),
        allowNull: true,
    },
    expDate: {
        type: Sequelize.DATE(),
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
        tableName: "brandVisitCoupon",
        comment: "brandVisitCoupon Table",
    }
);

customers.hasMany(brandVisitCoupon, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

brandVisitCoupon.belongsTo(customers, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

module.exports = brandVisitCoupon;