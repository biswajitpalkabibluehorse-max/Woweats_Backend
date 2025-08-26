const models = require('../../models/index');
const Sequelize = require("sequelize");
const Op = Sequelize.Op;
const log = require("../../helpers/logErrorData");
var ubPiperMenuSync = require("../../helpers/ubPiperMenuSync");
const moment = require("moment");
const fs = require('fs');
const path = require('path');

const list = async (req, res) => {
  const role = req.session.role;

  try {
    const column = req.query.column || "createdAt";
    const order = req.query.order || "DESC";
    const pageSize = parseInt(req.query.pagesize) || 20;
    const page = parseInt(req.params.page) || 1;
    const search = req.query.searchText || "";
    const selectedBrand = req.query.brandId || "";
    const selectedStatus = req.query.status || "";
    const orderByData = order.toUpperCase() === "ASC" ? "ASC" : "DESC";

    const brandList = await models.client.findAll({
      attributes: ['id', 'name'],
      where: { status: 'active' },
    });

    const whereCondition = {};
    if (selectedBrand) whereCondition.clientId = selectedBrand;
    if (selectedStatus) whereCondition.status = selectedStatus;

    const storeList = await models.stores.findAll({
      attributes: ["id", "refId", "clientId", "storeName", "status", "menuSyncSatus", "createdAt"],
      where: {
        ...whereCondition,
        menuSyncSatus: { [Op.ne]: null },
      },
      order: [[column, orderByData]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    const listCount = await models.stores.count({
      where: {
        ...whereCondition,
        menuSyncSatus: { [Op.ne]: null },
      },
    });
    const pageCount = Math.ceil(listCount / pageSize);

    const pendingCount = await models.stores.count({
      where: {
        ...whereCondition,
        menuSyncSatus: "Inprogress",
        status: { [Op.ne]: "Archive" },
      },
    });

    return res.render("admin/urbanPiperMenuSync/list", {
      arrData: storeList,
      listCount,
      pageCount,
      columnName: column,
      brandList,
      searchItem: search,
      pendingCount,
      selectedBrand,
      selectedStatus,
      pageSize,
      role,
      currentPage: page,
      messages: req.flash("info"),
      errors: req.flash("errors"),
    });

  } catch (error) {
    await log.errorInformationLog(error, "menuSyncController/list");
    req.flash("errors", "Something went wrong");
    return res.redirect("back");
  }
};

const syncMenu = async (req, res) => {
  try {
    const { brandId, status } = req.body;
    if (brandId) {
      let storeDetails = await models.stores.findAll({
        attributes: ['id', 'refId', 'clientId'],
        where: {
          clientId: brandId,
          status: { [Op.ne]: "Archive" },
          menuSyncSatus: 'Inprogress',
        },
        order: [['id', 'DESC']],
      });

      if (storeDetails && storeDetails.length > 0) {
        for (let k = 0; k < storeDetails.length; k++) {
          let fileName = `${storeDetails[k].refId}.json`;
          let jsonData = await getJsonData(fileName);
          if (jsonData && jsonData.menu) {
            await ubPiperMenuSync.menuSync(jsonData.bill_components, jsonData.menu, storeDetails[k]);
          }
        }
      }
      req.flash("info", "Menu sync process started successfully");
      return res.redirect("back");
    }
  } catch (error) {
    req.flash("errors", "Something went wrong while syncing the menu");
    return res.redirect("back");
  }
};

async function getJsonData(fileName) {
  const filePath = path.join(__dirname, '../../public/storeWiseMenu/', fileName);
  let jsonData = '';
  try {
    const data = fs.readFileSync(filePath, 'utf8'); // Synchronously read the file
    jsonData = JSON.parse(data); // Parse JSON data
  } catch (err) {
    console.error('Error reading the file:', err);
    jsonData = null; // Return null or handle the error gracefully
  }
  return jsonData;
}

module.exports = {
  list,
  syncMenu
};
