const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores")

const blogAuthor = sequelize.define("blogAuthor", {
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
    firstName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    lastName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    profilePic: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    email: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    facebook: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    twitter: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    linkedin: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    github: {
        type: Sequelize.STRING(255),
        allowNull: true,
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
        tableName: "blogAuthor",
        comment: "Blog Author Table",
    }
);

stores.hasMany(blogAuthor, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

blogAuthor.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

module.exports = blogAuthor;