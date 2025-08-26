const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores =require("./stores");
const cartPriceRule = require("./cartPriceRule");

const cartPriceRuleAttributes = sequelize.define("cartPriceRuleAttributes", {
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
    cartPriceRuleId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    attributeName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    attributeValue: {
       type: Sequelize.INTEGER(11),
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
    tableName: "cartPriceRuleAttributes",
    comment: "Cart Price Rule Attributes Table",
  }
);

stores.hasMany(cartPriceRuleAttributes, {
    foreignKey: "storeId",
    onDelete: "cascade",
  });
  
  cartPriceRuleAttributes.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
  });

  cartPriceRule.hasMany(cartPriceRuleAttributes, {
    foreignKey: "cartPriceRuleId",
    onDelete: "cascade",
  });
  
  cartPriceRuleAttributes.belongsTo(cartPriceRule, {
    foreignKey: "cartPriceRuleId",
    onDelete: "cascade",
  });

module.exports = cartPriceRuleAttributes;