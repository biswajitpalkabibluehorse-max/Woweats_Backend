const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores")

const modules = sequelize.define("module", {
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
    title: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    shortDescription: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    longDescription: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    image: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    tumbImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    bannerImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    slug: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    metaTitle: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    metaKeyword: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    metaDescription: {
        type: Sequelize.TEXT(),
        allowNull: false,       
    },
    relavantIndustry: {
        type: Sequelize.STRING(255),
        allowNull: false,       
    },    
    status: {
        type: Sequelize.ENUM("Active",'Inactive'),
        allowNull: false,
        defaultValue: "Active",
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
    tableName: "module",
    comment: "Module Table",
  }
);

stores.hasMany(modules, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

modules.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

module.exports = modules;