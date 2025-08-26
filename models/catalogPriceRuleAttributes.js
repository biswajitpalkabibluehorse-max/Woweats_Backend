const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores =require("./stores");
const catalogPriceRule = require("./catalogPriceRule");

const catalogPriceRuleAttributes = sequelize.define("catalogPriceRuleAttributes", {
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
    catalogPriceRuleId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    attributeName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    attributeValue: {
       type: Sequelize.STRING(255),
       allowNull: true,   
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
    tableName: "catalogPriceRuleAttributes",
    comment: "Catalog Price Rule Attributes Table",
  }
);

stores.hasMany(catalogPriceRuleAttributes, {
    foreignKey: "storeId",
    onDelete: "cascade",
  });
  
  catalogPriceRuleAttributes.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
  });

  catalogPriceRule.hasMany(catalogPriceRuleAttributes, {
    foreignKey: "catalogPriceRuleId",
    onDelete: "cascade",
  });
  
  catalogPriceRuleAttributes.belongsTo(catalogPriceRule, {
    foreignKey: "catalogPriceRuleId",
    onDelete: "cascade",
  });

module.exports = catalogPriceRuleAttributes;