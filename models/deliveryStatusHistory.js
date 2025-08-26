const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const deliveryStatusHistory = sequelize.define("deliveryStatusHistory", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    taskId: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    deliveryPartnerName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    currentStatus: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    eventDateTime: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    pickupEta: {
        type: Sequelize.STRING(20),
        allowNull: true,
    },
    dropoffEta: {
        type: Sequelize.STRING(20),
        allowNull: true,
    },
    pickStatus: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    pickDateTime: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    pickOtp: {
        type: Sequelize.STRING(20),
        allowNull: true,
    },
    dropStatus: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    dropDateTime: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    dropOtp: {
        type: Sequelize.STRING(20),
        allowNull: true,
    },
    runnerName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    runnerPhoneNumber: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    runnerProfileImgUrl: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    runnerLat: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    runnerLng: {
        type: Sequelize.STRING(128),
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
        tableName: "deliveryStatusHistory",
        comment: "Delivery Status History Table"
    }
);

module.exports = deliveryStatusHistory;