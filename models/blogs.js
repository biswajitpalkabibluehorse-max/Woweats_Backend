const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const blogAuthor = require("./blogAuthor");

const blogs = sequelize.define("blogs", {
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
    authorId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    blogTitle: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    slug: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    summary: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    tags: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    blogImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    blogDescription: {
        type: Sequelize.TEXT('long'),
        allowNull: true,
    },
    metaTitle: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    metaDescription: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    metaKeywords: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    thumbnailImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    videoLink: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    type:{
        type: Sequelize.ENUM('blog','video','news'),
        allowNull: false,
        defaultValue: "blog",
    },
    status: {
        type: Sequelize.ENUM("YES", 'NO'),
        allowNull: false,
        defaultValue: "YES",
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
        tableName: "blogs",
        comment: "Blog Author Table",
    }
);

stores.hasMany(blogs, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

blogs.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

blogAuthor.hasMany(blogs, {
    foreignKey: "authorId",
    onDelete: "cascade",
});

blogs.belongsTo(blogAuthor, {
    foreignKey: "authorId",
    onDelete: "cascade",
});

module.exports = blogs;