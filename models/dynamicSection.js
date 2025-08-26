const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const modules = require("./module");
const moduleItem = require("./moduleItem")

const dynamicSection = sequelize.define("dynamicSection", {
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
    moduleItemId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    }, 
    crossModuleId: {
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
    description: {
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
    backgroundImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },   
    slug: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    cssclass: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    file: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    link: {
        type: Sequelize.STRING(255),
        allowNull: true,       
    },
    buttonText: {
        type: Sequelize.STRING(255),
        allowNull: true,       
    },   
    buttonLink: {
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
        allowNull: true,       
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
    tableName: "dynamicSection",
    comment: "Dynamic Section Table",
  }
);

stores.hasMany(dynamicSection, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

dynamicSection.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

modules.hasMany(dynamicSection, {
    foreignKey: "moduleId",
    onDelete: "cascade",
});

dynamicSection.belongsTo(modules, {
    foreignKey: "moduleId",
    onDelete: "cascade",
});

moduleItem.hasMany(dynamicSection, {
    foreignKey: "moduleItemId",
    onDelete: "cascade",
});

dynamicSection.belongsTo(moduleItem, {
    foreignKey: "moduleItemId",
    onDelete: "cascade",
});

module.exports = dynamicSection;