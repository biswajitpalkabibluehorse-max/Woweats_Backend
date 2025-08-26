const { DataTypes } = require("sequelize");
const sequelize = require("../config/db.connection");
const customers = require("./customers");

const referrals = sequelize.define("referrals", {
    id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    referrerId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    refereeId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    rewardCredited: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
    rewardAmount: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    createdBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    updatedBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
    }
}, {
    tableName: "referrals",
    timestamps: true, // automatically adds createdAt and updatedAt
    comment: "Tracks referral relationships and rewards",
});

// Associations
customers.hasMany(referrals, {
    foreignKey: "referrerId",
    as: "referralsMade",
    onDelete: "CASCADE",
});

referrals.belongsTo(customers, {
    foreignKey: "referrerId",
    as: "referrer",
    onDelete: "CASCADE",
});

referrals.belongsTo(customers, {
    foreignKey: "refereeId",
    as: "referee",
    onDelete: "CASCADE",
});

module.exports = referrals;
