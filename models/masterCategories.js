const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const client = require("./client")

const masterCategories = sequelize.define("masterCategories", {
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
    parentCategoryId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    position: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    refId: {
        type: Sequelize.STRING(50),
        allowNull: true,
    },
    title: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    label: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    slug: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    url: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    mobileImage: {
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
    newS3MobileImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    newS3LogoImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    newS3HomePageImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    includeInHome: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
    },
    includeInMenu: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
    },
    includeInFooter: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
    },
    metaTitle: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    metaKey: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    metaDescription: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    metaImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("Yes", "No", "Archive"),
        allowNull: true,
        defaultValue: "Yes",
    },
    featured: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "yes",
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
        tableName: "masterCategories",
        comment: "masterCategories Table",
    }
);
client.hasMany(masterCategories, {
    foreignKey: "brandId"
});

masterCategories.belongsTo(client, {
    foreignKey: "brandId"
});

module.exports = masterCategories;