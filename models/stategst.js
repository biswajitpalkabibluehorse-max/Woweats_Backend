const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const stategst = sequelize.define("stategst", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    state: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    gstNo: {
        type: Sequelize.STRING(128),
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
        tableName: "stategst",
        comment: "stategst  Table",
    }
);



module.exports = stategst;