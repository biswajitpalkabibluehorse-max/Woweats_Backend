const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const client = require("./client");

const visitedOffer = sequelize.define("visitedOffer", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    brandId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    visitCount: {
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
        tableName: "visitedOffer",
        comment: "visitedOffer Table",
    }
);

client.hasMany(visitedOffer, {
    foreignKey: "brandId",
    onDelete: "cascade",
});

visitedOffer.belongsTo(client, {
    foreignKey: "brandId",
    onDelete: "cascade",
});

module.exports = visitedOffer;