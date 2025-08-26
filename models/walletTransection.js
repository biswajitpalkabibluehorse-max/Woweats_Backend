const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const customers = require("./customers");

const walletTransection = sequelize.define("walletTransection", {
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
    transactionAmount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    transactionType: {
        type: Sequelize.ENUM("cr", "debt"),
        allowNull: true,
    },
    closingBalance: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    orderId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    transactionId: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    reason: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    createdBy: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: true,
    }
},
    {
        tableName: "walletTransection",
        comment: "walletTransection Table",
    }
);

customers.hasMany(walletTransection, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

walletTransection.belongsTo(customers, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

// AfterCreate Hook: Updates wallet balance
walletTransection.afterCreate(async (transaction, options) => {
    const walletInstance = await customers.findByPk(transaction.customerId);

    // Update wallet balance based on transaction type
    if (transaction.transactionType === "cr") {
        // walletInstance.walletBalance += Number(transaction.transactionAmount);
        walletInstance.walletBalance = (Number(walletInstance.walletBalance) + Number(transaction.transactionAmount));
    } else if (transaction.transactionType === "debt") {
        // walletInstance.walletBalance -= transaction.transactionAmount;
        walletInstance.walletBalance = (Number(walletInstance.walletBalance) - Number(transaction.transactionAmount));
    }

    await walletInstance.save(); // Save updated balance to the database
});


module.exports = walletTransection;