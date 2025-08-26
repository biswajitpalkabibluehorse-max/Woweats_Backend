const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const serviceCategory = sequelize.define("serviceCategory", {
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
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    slug: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    sequence: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    image: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("active", "inactive"),
        allowNull: true,
        defaultValue: "active",
    },
    isFeatured: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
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
        tableName: "serviceCategory",
        comment: "ServiceCategory Table",
    }
);

stores.hasMany(serviceCategory)

stores.hasMany(serviceCategory, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

serviceCategory.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});


module.exports = serviceCategory;