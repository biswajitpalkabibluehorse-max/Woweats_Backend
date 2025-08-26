const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const blogCategory = require("./blogCategory");
const blogs = require("./blogs");

const blogSelectedCategory = sequelize.define("blogSelectedCategory", {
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
    categoryId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    blogId: {
        type: Sequelize.INTEGER(11),
        allowNull: true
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
        tableName: "blogSelectedCategory",
        comment: "Blog Selected Category Table"
    }
);

stores.hasMany(blogSelectedCategory, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

blogSelectedCategory.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

blogCategory.hasMany(blogSelectedCategory, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

blogSelectedCategory.belongsTo(blogCategory, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

blogs.hasMany(blogSelectedCategory, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

blogSelectedCategory.belongsTo(blogs, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

module.exports = blogSelectedCategory;