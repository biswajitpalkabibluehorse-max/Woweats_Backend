const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const storeWiseOrderSummary = sequelize.define("storeWiseOrderSummary", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    storeCode: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    storeName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    orderType: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    totalOrders: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    totalOrderRevenue: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    totalSuccessOrders: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    totalSuccessOrderRevenue: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    inprocessOrder: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    inprocessOrderRevenue: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    cancelledOrder: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    cancelledOrderRevenue: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    paymentFailedCount: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    failedOrderValue: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    averageOrderValue: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    fulfillmentRate: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    cancelledOrderRate: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    totalCouponDiscount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    totalWalletBonusUsed: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    totalOrderCashback: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    deliveryOrderCount: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    cancelledDeliveryOrderCount: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    ditaOrderCount: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },    
    cancelledDitaOrderCount: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    noOfOrderDeliveredIn30Min: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    noOfRiderAssignedIn7Min: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    updatedAt: {
        type: Sequelize.DATE,
        allowNull: true,
    },
},
    {
        tableName: "storeWiseOrderSummary",
        comment: "Store Wise Order Summary Table",
    }
);

module.exports = storeWiseOrderSummary;