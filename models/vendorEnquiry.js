const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const vendorEnquiry = sequelize.define("vendorEnquiry", {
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
    enquiryDate: {
        type: Sequelize.DATEONLY,
        allowNull: true,
    },
    brandName: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    brandDetails: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    remark: {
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
        tableName: "vendorEnquiry",
        comment: "Vendor Registration Table",
    }
);

stores.hasMany(vendorEnquiry, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

vendorEnquiry.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

module.exports = vendorEnquiry;