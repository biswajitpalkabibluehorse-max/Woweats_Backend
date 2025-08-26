const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const productsTag = sequelize.define("productsTag", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    title: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    brandId: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    categoryId: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    productId: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    channels: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    storeRefIds: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
    offerBasedOn: {
        type: Sequelize.ENUM('dateWise', 'daysWise'),
        allowNull: true,
      },
      offerFrom: {
        type: Sequelize.DATE(),
        allowNull: true,
      },
      offerTo: {
        type: Sequelize.DATE(),
        allowNull: true,
      },
      days: {
        type: Sequelize.JSON,
        defaultValue: {
          sunday: false,
          monday: false,
          tuesday: false,
          wednesday: false,
          thursday: false,
          friday: false,
          saturday: false,
        },
        allowNull: true,
      },
      startTime: {
        type: Sequelize.TIME(),
        allowNull: true,
      },
      endTime: {
        type: Sequelize.TIME(),
        allowNull: true,
      },
    status: {
        type: Sequelize.ENUM('Yes', 'No'),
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
        tableName: "productsTag",
        comment: "Products Tag Table",
    }
);

module.exports = productsTag;