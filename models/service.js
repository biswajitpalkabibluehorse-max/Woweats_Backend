const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const panelist = require("./panelist");
const serviceCategory = require("./serviceCategory");

const service = sequelize.define("service", {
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
    categoryId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    panelistId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    tags: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    mainImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    image: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    city: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    ratings: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    relatedProducts: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    shortDescription: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    youtubeLink: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    metaDescription: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    cancellationAllowed: {
        type: Sequelize.ENUM("Yes", "No"),
        allowNull: true,
    },
    allowToChooseDate: {
        type: Sequelize.ENUM("Yes", "No"),
        allowNull: true,
    },
    optionName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    discountedPrice: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    specialPrice: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    specialPriceFromDate: {
        type: Sequelize.DATEONLY,
        allowNull: true,
    },
    specialPriceToDate: {
        type: Sequelize.DATEONLY,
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
        tableName: "service",
        comment: "service Table",
    }
);

stores.hasMany(service, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

service.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

panelist.hasMany(service, {
    foreignKey: "panelistId",
    onDelete: "cascade",
});

service.belongsTo(panelist, {
    foreignKey: "panelistId",
    onDelete: "cascade",
});

serviceCategory.hasMany(service, {
    foreignKey: "categoryId",
    onDelete: "cascade",
});

service.belongsTo(serviceCategory, {
    foreignKey: "categoryId",
    onDelete: "cascade",
});


module.exports = service;
