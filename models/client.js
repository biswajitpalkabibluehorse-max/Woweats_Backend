const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const company = require("./company")

const client = sequelize.define("client", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
    },
    companyId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    sequence: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    name: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    email: {
        type: Sequelize.STRING(128),
        allowNull: true
    },
    mobile: {
        type: Sequelize.STRING(15),
        allowNull: true
    },
    password: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    address: {
        type: Sequelize.TEXT(),
        allowNull: true
    },
    description: {
        type: Sequelize.TEXT(),
        allowNull: true
    },
    image: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    image1: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    image2: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    moreInformation1: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    moreInformation2: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("active", "inactive", "archive"),
        allowNull: true,
        defaultValue: "active",
    },
    foodPreparationTime: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    upApikey: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    ubApiUrl: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },

    createdBy: {
        type: Sequelize.INTEGER(11),
        allowNull: true
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: true
    },
    updatedBy: {
        type: Sequelize.INTEGER(11),
        allowNull: true
    },
    updatedAt: {
        type: Sequelize.DATE,
        allowNull: true
    }
}, {
    tableName: 'client',
    comment: "Client Table",
});

company.hasMany(client, {
    foreignKey: "companyId",
    onDelete: "cascade",
});

client.belongsTo(company, {
    foreignKey: "companyId",
    onDelete: "cascade",
});


module.exports = client;
