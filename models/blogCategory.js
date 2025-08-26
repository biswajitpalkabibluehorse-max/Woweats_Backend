const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const blogCategory = sequelize.define("blogCategory", {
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
    categoryName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    categoryImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM('YES', 'NO'),
        allowNull: false,
        defaultValue: 'YES'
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
        tableName: "blogCategory",
        comment: "Blog Category Table"
    }
);

stores.hasMany(blogCategory, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

blogCategory.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

module.exports = blogCategory;