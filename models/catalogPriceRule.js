const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores")

const catalogPriceRule = sequelize.define("catalogPriceRule", {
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
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    discountType: {
       type: Sequelize.ENUM("fixed","percentage"),
       allowNull: false,
       defaultValue: "fixed",   
    },
    discountValue: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },   
    offerFrom: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    offerTo: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    customerType: {
        type: Sequelize.ENUM("new","existing","both"),
        allowNull: false,
        defaultValue: "both",
    },    
    sequence: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("yes",'no'),
        allowNull: false,
        defaultValue: "yes",
    },
    applied: {
        type: Sequelize.ENUM("yes",'no'),
        allowNull: false,
        defaultValue: "no",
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
    tableName: "catalogPriceRule",
    comment: "Catalog Price Rule Table",
  }
);

stores.hasMany(catalogPriceRule, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

catalogPriceRule.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

module.exports = catalogPriceRule;