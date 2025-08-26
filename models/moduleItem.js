const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const modules = require("./module");

const moduleItem = sequelize.define("moduleItem", {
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
    moduleId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    sequence: {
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
    file: {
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
    tableName: "moduleItem",
    comment: "Module Item Table",
  }
);

stores.hasMany(moduleItem, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

moduleItem.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

modules.hasMany(moduleItem, {
    foreignKey: "moduleId",
    onDelete: "cascade",
});

moduleItem.belongsTo(modules, {
    foreignKey: "moduleId",
    onDelete: "cascade",
});

module.exports = moduleItem;