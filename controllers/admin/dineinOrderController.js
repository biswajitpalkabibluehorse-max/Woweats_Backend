const models = require('../../models/index');
const Sequelize = require("sequelize");
const sequelize = require("../../config/db.connection")
const Op = Sequelize.Op
const log = require("../../helpers/logErrorData");
const Excel = require("exceljs");
const moment = require('moment');
const axios = require('axios');
const logger = require("../../helpers/logEvents");

const list = async (req, res) => {
  const role = req.session.role;

  try {
    let column = req.query.column || "createdAt";
    let order = req.query.order || "DESC";
    let pageSize = parseInt(req.query.pagesize) || 20;
    let page = parseInt(req.params.page) || 1;
    let search = req.query.searchText || "";

    let dateRange = req.query.dateRange || null;

    // OrderType Handling
    let orderType;
    if (Array.isArray(req.query.orderType)) {
      orderType = req.query.orderType;
    } else if (typeof req.query.orderType === 'string' && req.query.orderType.trim() !== '') {
      orderType = req.query.orderType.split(',');
    } else {
      orderType = ['Delivery', 'Dinein', 'Take-Away'];
    }

    let orderByData = order.toUpperCase() === "ASC" ? "ASC" : "DESC";

    // Where conditions
    let whereCondition = {
      [Op.and]: [
        {
          [Op.or]: [
            { orderNo: { [Op.like]: `%${search}%` } },
            { orderStatus: { [Op.like]: `%${search}%` } },
            { customerName: { [Op.like]: `%${search}%` } },
            { customerMobile: { [Op.like]: `%${search}%` } },
          ],
        },
        {
          paymentStatus: "Done",
        },
      ],
      orderType: { [Op.in]: orderType }
    };

    // Date range filter
    if (dateRange) {
      const dates = dateRange.split(" to ");
      const offset = moment.duration({ hours: 5, minutes: 30 });

      if (dates.length === 2) {
        const fromDate = moment(dates[0].trim()).add(offset).startOf("day").toDate();
        const toDate = moment(dates[1].trim()).add(offset).endOf("day").toDate();
        whereCondition.createdAt = { [Op.between]: [fromDate, toDate] };
      } else {
        const singleDate = moment(dateRange.trim()).add(offset);
        whereCondition.createdAt = {
          [Op.between]: [
            singleDate.clone().startOf("day").toDate(),
            singleDate.clone().endOf("day").toDate(),
          ],
        };
      }
    }

    // Fetch orders
    const orderList = await models.orders.findAll({
      attributes: ["orderNo", "storeId", "orderStatus", "amountPaid", "orderType", "customerName", "customerMobile", "createdAt"],
      where: whereCondition,
      include: [
        {
          model: models.stores,
          attributes: ["refId", "storeCode", "storeName"],
          required: true,
        },
      ],
      order: [[column, orderByData]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    const listCount = await models.orders.count({ where: whereCondition });
    const pageCount = Math.ceil(listCount / pageSize);

    const listData = orderList.map((order) => ({
      orderNo: order.orderNo,
      storeRefId: order.store.refId,
      storeCode: order.store.storeCode,
      storeName: order.store.storeName,
      orderStatus: order.orderStatus,
      amountPaid: order.amountPaid,
      customerName: order.customerName,
      customerMobile: order.customerMobile,
      orderType: order.orderType,
      createdAt: order.createdAt,
    }));

    return res.render("admin/dineinOrder/list", {
      arrData: listData,
      listCount,
      pageCount,
      columnName: column,
      orderType, // pass selected orderType(s)
      searchItem: search,
      dateRange,
      pageSize,
      role,
      currentPage: page,
      messages: req.flash("info"),
      errors: req.flash("errors"),
    });

  } catch (error) {
    await log.errorInformationLog(error, "dineinOrderController/list");
    req.flash("errors", "Something went wrong");
    return res.redirect("back");
  }
};

const downloadCsvData = async (req, res) => {
  try {
    const dateRange = req.query.dateRange || '';

    // Get orderType filter
    let orderType;
    if (Array.isArray(req.query.orderType)) {
      orderType = req.query.orderType;
    } else if (typeof req.query.orderType === 'string' && req.query.orderType.length > 0) {
      orderType = req.query.orderType.split(',');
    } else {
      orderType = ['Delivery', 'Dinein', 'Take-Away']; // default types
    }

    // Base where condition
    let whereCondition = {
      paymentStatus: "Done",
      orderStatus: { [Op.notIn]: ['cancelled', 'Cancelled'] },
      orderType: { [Op.in]: orderType },
    };

    // Filter by date range if provided
    if (dateRange) {
      const dates = dateRange.split(" to ");
      const offset = moment.duration({ hours: 5, minutes: 30 });

      if (dates.length === 2) {
        const fromDate = moment(dates[0].trim()).add(offset).startOf("day").toDate();
        const toDate = moment(dates[1].trim()).add(offset).endOf("day").toDate();
        whereCondition.createdAt = { [Op.between]: [fromDate, toDate] };
      } else {
        const singleDate = moment(dateRange.trim()).add(offset);
        whereCondition.createdAt = {
          [Op.between]: [
            singleDate.clone().startOf("day").toDate(),
            singleDate.clone().endOf("day").toDate(),
          ],
        };
      }
    }

    console.log('Final whereCondition:', whereCondition);

    // Fetch orders
    const orderList = await models.orders.findAll({
      attributes: [
        "orderNo",
        "storeId",
        "orderStatus",
        "amountPaid",
        "orderType",
        "customerName",
        "customerMobile",
        "createdAt",
      ],
      where: whereCondition,
      include: [
        {
          model: models.stores,
          attributes: ["refId", "storeCode", "storeName"],
          required: true,
        },
      ],
    });

    // Setup Excel workbook
    const workbook = new Excel.Workbook();
    const worksheet = workbook.addWorksheet('Filtered Dinein Order Data');

    worksheet.columns = [
      { header: 'Order No', key: 'orderNo', width: 10 },
      { header: 'Store Ref Id', key: 'storeRefId', width: 15 },
      { header: 'Store Code', key: 'storeCode', width: 20 },
      { header: 'Store Name', key: 'storeName', width: 15 },
      { header: 'Order Status', key: 'orderStatus', width: 15 },
      { header: 'Amount Paid', key: 'amountPaid', width: 15 },
      { header: 'Customer Name', key: 'customerName', width: 15 },
      { header: 'Customer Mobile', key: 'customerMobile', width: 15 },
      { header: 'Order Type', key: 'orderType', width: 15 },
      { header: 'Created At', key: 'createdAt', width: 20 },
    ];

    // Add data to worksheet
    if (orderList.length === 0) {
      worksheet.addRow(['No data available for the selected filters']);
    } else {
      for (let order of orderList) {
        worksheet.addRow({
          orderNo: order.orderNo,
          storeRefId: order.store.refId,
          storeCode: order.store.storeCode,
          storeName: order.store.storeName,
          orderStatus: order.orderStatus,
          amountPaid: order.amountPaid,
          customerName: order.customerName,
          customerMobile: order.customerMobile,
          orderType: order.orderType,
          createdAt: moment(order.createdAt).format('DD MMM YYYY HH:mm:ss'),
        });
      }
    }

    // Download Excel file
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename=Filtered_Dinein_Order_Data.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Error exporting CSV:', error);
    req.flash('errors', 'Something went wrong while exporting the CSV.');
    res.redirect('back');
  }
};

const generateAndPushDailyOrderSummary_Old = async () => {
  try {
    const todayStart = moment().utcOffset("+05:30").startOf("day").toDate();
    const todayEnd = moment().utcOffset("+05:30").endOf("day").toDate();

    // Fetch order summary stats using Sequelize ORM
    const reportData = await models.orders.findAll({
      attributes: [
        [Sequelize.fn("DATE", Sequelize.fn("CONVERT_TZ", Sequelize.col("orders.createdAt"), "+00:00", "+05:30")), "orderDate"],
        [Sequelize.col("store.storeCode"), "storeCode"],
        [Sequelize.col("store.storeName"), "storeName"],
        "orderType",
        [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orders.orderStatus IN ('Out For Delivery','Order Arrived','Order Placed','Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'cancelled', 'Cancelled') THEN 1 END`)), "totalOrders"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done'  AND orders.orderStatus IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered') THEN orders.amountPaid ELSE 0 END`)), "totalSuccessOrderRevenue"],
        [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orders.orderStatus IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered') THEN 1 END`)), "totalSuccessOrders"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' AND orders.orderStatus NOT IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'Cancelled') THEN 1 ELSE 0 END`)), "inprocessOrder"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' AND orders.orderStatus NOT IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'Cancelled') THEN orders.amountPaid ELSE 0 END`)), "inprocessOrderRevenue"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.orderStatus IN ('cancelled', 'Cancelled') THEN 1 ELSE 0 END`)), "cancelledOrder"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.orderStatus IN ('cancelled', 'Cancelled') THEN orders.amountPaid ELSE 0 END`)), "cancelledOrderRevenue"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Pending' THEN 1 ELSE 0 END`)), "paymentFailedCount"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Pending' THEN orders.amountPaid ELSE 0 END`)), "failedOrderValue"],
        [Sequelize.literal(`ROUND(SUM(CASE WHEN orders.paymentStatus = 'Done' THEN orders.amountPaid ELSE 0 END)/ NULLIF(SUM(CASE WHEN orders.orderStatus IN ('Out For Delivery','Order Arrived','Order Placed','Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'cancelled', 'Cancelled') THEN 1 ELSE 0 END), 0), 2)`), "averageOrderValue"],
        [Sequelize.literal(`ROUND( SUM(CASE WHEN orders.orderStatus IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered') THEN 1 ELSE 0 END) * 100 / NULLIF(SUM(CASE WHEN orders.orderStatus IN ('Out For Delivery','Order Arrived','Order Placed','Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'cancelled', 'Cancelled') THEN 1 ELSE 0 END), 0), 2) `), "fulfillmentRate"],
        [Sequelize.literal(`ROUND( SUM(CASE WHEN orders.orderStatus IN ('cancelled', 'Cancelled') THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN orders.orderStatus IN ('Out For Delivery','Order Arrived','Order Placed','Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'cancelled', 'Cancelled') THEN 1 ELSE 0 END), 0) * 100, 2)`), "cancelledOrderRate"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' AND orders.couponAmount IS NOT NULL THEN orders.couponAmount ELSE 0 END`)), "totalCouponDiscount"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' AND orders.walletAmount IS NOT NULL THEN orders.walletAmount ELSE 0 END`)), "totalWalletBonusUsed"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' AND orders.cashbackAmount IS NOT NULL THEN orders.cashbackAmount ELSE 0 END`)), "totalOrderCashback"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' THEN orders.amountPaid ELSE 0 END`)), "totalOrderRevenue"],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderType IN ('Dinein', 'Take-Away') AND orderStatus NOT IN ('cancelled', 'Cancelled') THEN 1 END`)), 'ditaOrderCount'],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderType = 'Delivery' AND orderStatus NOT IN ('cancelled', 'Cancelled') THEN 1 END`)), 'deliveryOrderCount'],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN orderStatus = 'Cancelled' AND orderType IN ('Dinein', 'Take-Away') THEN 1 END`)), 'cancelledDitaOrderCount'],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN orderStatus = 'Cancelled' AND orderType = 'Delivery' THEN 1 END`)), 'cancelledDeliveryOrderCount'],
      ],
      include: [
        { model: models.stores, as: "store", attributes: [] }
      ],
      where: {
        createdAt: { [Op.between]: [todayStart, todayEnd] }
      },
      group: [
        Sequelize.fn("DATE", Sequelize.fn("CONVERT_TZ", Sequelize.col("orders.createdAt"), "+00:00", "+05:30")),
        "store.storeCode",
        "store.storeName",
        "orders.orderType"
      ],
      order: [
        [Sequelize.literal("orderDate"), "DESC"],
        [Sequelize.col("store.storeCode"), "ASC"],
        ["orderType", "ASC"]
      ],
      raw: true,
    });

    // Delete existing summary for today
    await models.storeWiseOrderSummary.destroy({ truncate: true });

    // Prepare rows for API
    const apiRows = [];

    for (const row of reportData) {
      const summary = {
        storeCode: row.storeCode,
        storeName: row.storeName,
        date: row.orderDate,
        orderType: row.orderType,
        totalOrders: row.totalOrders,
        totalSuccessOrders: row.totalSuccessOrders,
        totalSuccessOrderRevenue: row.totalSuccessOrderRevenue,
        inprocessOrder: row.inprocessOrder,
        inprocessOrderRevenue: row.inprocessOrderRevenue,
        cancelledOrder: row.cancelledOrder,
        cancelledOrderRevenue: row.cancelledOrderRevenue,
        paymentFailedCount: row.paymentFailedCount,
        failedOrderValue: row.failedOrderValue,
        averageOrderValue: row.averageOrderValue,
        fulfillmentRate: row.fulfillmentRate,
        cancelledOrderRate: row.cancelledOrderRate,
        totalCouponDiscount: row.totalCouponDiscount,
        totalWalletBonusUsed: row.totalWalletBonusUsed,
        totalOrderCashback: row.totalOrderCashback,
        totalOrderRevenue: row.totalOrderRevenue,
        deliveryOrderCount: row.deliveryOrderCount,
        ditaOrderCount: row.ditaOrderCount,
        cancelledDeliveryOrderCount: row.cancelledDeliveryOrderCount,
        cancelledDitaOrderCount: row.cancelledDitaOrderCount,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Insert into local DB
      await models.storeWiseOrderSummary.create(summary);

      // Prepare API push row
      apiRows.push({
        date: row.orderDate,
        storeCode: row.storeCode,
        channel: row.orderType,
        totalOrderCount: Number(row.totalOrders) || 0,
        totalOrderValue: Number(row.totalOrderRevenue) || 0,
        totalCompletedOrderCount: Number(row.totalSuccessOrders) || 0,
        totalCompletedOrderValue: Number(row.totalSuccessOrderRevenue) || 0,
        totalInprocessOrderCount: Number(row.inprocessOrder) || 0,
        totalInprocessOrderValue: Number(row.inprocessOrderRevenue) || 0,
        totalCancelledOrderCount: Number(row.cancelledOrder) || 0,
        totalCancelledOrderValue: Number(row.cancelledOrderRevenue) || 0,
        paymentFailedCount: Number(row.paymentFailedCount) || 0,
        failedOrderValue: Number(row.failedOrderValue) || 0,
        averageOrderValue: Number(row.averageOrderValue) || 0,
        orderFulfillmentRate: Number(row.fulfillmentRate) || 0,
        cancelledOrdersPercent: Number(row.cancelledOrderRate) || 0,
        totalWalletBonusUses: Number(row.totalWalletBonusUsed) || 0,
        totalOrderCashback: Number(row.totalOrderCashback) || 0,
        deliveryOrderCount: Number(row.deliveryOrderCount) || 0,
        ditaOrderCount: Number(row.ditaOrderCount) || 0,
        cancelledDeliveryOrderCount: Number(row.cancelledDeliveryOrderCount) || 0,
        cancelledDitaOrderCount: Number(row.cancelledDitaOrderCount) || 0,
      });
    }

    // Push to external API
    if (apiRows.length > 0) {
      const response = await axios.post(
        'https://vision.wowmomo.com:5502/report/syncOrderSummary',
        { rows: apiRows },
        { headers: { "Content-Type": "application/json" } }
      );
      if (response.data.success == true) {
        logger.Logger.storeWiseOrderSummary(`Data pushed successfully`);
      } else {
        logger.Logger.errorStoreWiseOrderSummary(`Error pushing data: ${JSON.stringify(response.data)}`);
      }
    }
    return true;
  } catch (error) {
    console.error("Error generating and pushing daily summary:", error);
    await log.errorInformationLog(error, "generateAndPushDailyOrderSummary");
  }
};

const generateAndPushDailyOrderSummary = async () => {
  try {
    const todayStart = moment().utcOffset("+05:30").startOf("day").format("YYYY-MM-DD HH:mm:ss");
    const todayEnd = moment().utcOffset("+05:30").endOf("day").format("YYYY-MM-DD HH:mm:ss");

    // ✅ Raw SQL query with CTEs
    const sqlQuery = `
      WITH riderAssigned AS (
          SELECT 
              DATE(CONVERT_TZ(o2.createdAt, '+00:00', '+05:30')) AS orderDate,
              s2.storeCode,
              s2.storeName,
              o2.orderType,
              COUNT(DISTINCT o2.id) AS noOfRiderAssignedIn7Min
          FROM orders o2
          JOIN deliveryHistory dh2 ON dh2.orderId = o2.id
          JOIN deliveryStatusHistory dshPending
              ON dshPending.taskId COLLATE utf8mb4_unicode_ci = dh2.taskId COLLATE utf8mb4_unicode_ci
             AND dshPending.currentStatus = 'Pending'
          JOIN deliveryStatusHistory dshPickup
              ON dshPickup.taskId COLLATE utf8mb4_unicode_ci = dh2.taskId COLLATE utf8mb4_unicode_ci
             AND dshPickup.currentStatus = 'Out for Pickup'
          JOIN stores s2 ON s2.id = o2.storeId
          WHERE o2.createdAt BETWEEN :todayStart AND :todayEnd
            AND TIMESTAMPDIFF(MINUTE, dshPending.createdAt, dshPickup.createdAt) <= 7
          GROUP BY 
              DATE(CONVERT_TZ(o2.createdAt, '+00:00', '+05:30')),
              s2.storeCode,
              s2.storeName,
              o2.orderType
      ),
      orderDelivered AS (
          SELECT 
              DATE(CONVERT_TZ(o3.createdAt, '+00:00', '+05:30')) AS orderDate,
              s3.storeCode,
              s3.storeName,
              o3.orderType,
              COUNT(DISTINCT o3.id) AS noOfOrderDeliveredIn30Min
          FROM orders o3
          JOIN deliveryHistory dh3 ON dh3.orderId = o3.id
          JOIN deliveryStatusHistory dshPending
              ON dshPending.taskId COLLATE utf8mb4_unicode_ci = dh3.taskId COLLATE utf8mb4_unicode_ci
             AND dshPending.currentStatus = 'Pending'
          JOIN deliveryStatusHistory dshDelivered
              ON dshDelivered.taskId COLLATE utf8mb4_unicode_ci = dh3.taskId COLLATE utf8mb4_unicode_ci
             AND dshDelivered.currentStatus = 'Delivered'
          JOIN stores s3 ON s3.id = o3.storeId
          WHERE o3.createdAt BETWEEN :todayStart AND :todayEnd
            AND TIMESTAMPDIFF(MINUTE, dshPending.createdAt, dshDelivered.createdAt) <= 30
          GROUP BY 
              DATE(CONVERT_TZ(o3.createdAt, '+00:00', '+05:30')),
              s3.storeCode,
              s3.storeName,
              o3.orderType
      )
      SELECT 
          DATE(CONVERT_TZ(o.createdAt, '+00:00', '+05:30')) AS orderDate,
          s.storeCode AS storeCode,
          s.storeName AS storeName,
          o.orderType AS orderType,

          COUNT(CASE WHEN o.orderStatus IN (
              'Out For Delivery','Order Arrived','Order Placed',
              'Order Being Prepared','Food Ready','Awaiting Pickup',
              'dispatched','completed','Order Delivered',
              'cancelled','Cancelled') THEN 1 END) AS totalOrders,

          SUM(CASE WHEN o.paymentStatus = 'Done' 
                        AND o.orderStatus IN ('Order Being Prepared','Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered')
                   THEN o.amountPaid ELSE 0 END) AS totalSuccessOrderRevenue,

          COUNT(CASE WHEN o.orderStatus IN ('Order Being Prepared','Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered') 
                     THEN 1 END) AS totalSuccessOrders,

          SUM(CASE WHEN o.paymentStatus = 'Done' 
                        AND o.orderStatus NOT IN ('Order Being Prepared','Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered','Cancelled')
                   THEN 1 ELSE 0 END) AS inprocessOrder,

          SUM(CASE WHEN o.paymentStatus = 'Done' 
                        AND o.orderStatus NOT IN ('Order Being Prepared','Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered','Cancelled')
                   THEN o.amountPaid ELSE 0 END) AS inprocessOrderRevenue,

          SUM(CASE WHEN o.orderStatus IN ('cancelled','Cancelled') THEN 1 ELSE 0 END) AS cancelledOrder,
          SUM(CASE WHEN o.orderStatus IN ('cancelled','Cancelled') THEN o.amountPaid ELSE 0 END) AS cancelledOrderRevenue,

          SUM(CASE WHEN o.paymentStatus = 'Pending' THEN 1 ELSE 0 END) AS paymentFailedCount,
          SUM(CASE WHEN o.paymentStatus = 'Pending' THEN o.amountPaid ELSE 0 END) AS failedOrderValue,

          ROUND(
              SUM(CASE WHEN o.paymentStatus = 'Done' THEN o.amountPaid ELSE 0 END) /
              NULLIF(SUM(CASE WHEN o.orderStatus IN (
                  'Out For Delivery','Order Arrived','Order Placed','Order Being Prepared',
                  'Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered',
                  'cancelled','Cancelled') THEN 1 ELSE 0 END),0), 2
          ) AS averageOrderValue,

          ROUND(
              SUM(CASE WHEN o.orderStatus IN ('Order Being Prepared','Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered') THEN 1 ELSE 0 END) * 100 /
              NULLIF(SUM(CASE WHEN o.orderStatus IN (
                  'Out For Delivery','Order Arrived','Order Placed','Order Being Prepared',
                  'Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered',
                  'cancelled','Cancelled') THEN 1 ELSE 0 END),0), 2
          ) AS fulfillmentRate,

          ROUND(
              SUM(CASE WHEN o.orderStatus IN ('cancelled','Cancelled') THEN 1 ELSE 0 END) /
              NULLIF(SUM(CASE WHEN o.orderStatus IN (
                  'Out For Delivery','Order Arrived','Order Placed','Order Being Prepared',
                  'Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered',
                  'cancelled','Cancelled') THEN 1 ELSE 0 END),0) * 100, 2
          ) AS cancelledOrderRate,

          SUM(CASE WHEN o.paymentStatus = 'Done' AND o.couponAmount IS NOT NULL THEN o.couponAmount ELSE 0 END) AS totalCouponDiscount,
          SUM(CASE WHEN o.paymentStatus = 'Done' AND o.walletAmount IS NOT NULL THEN o.walletAmount ELSE 0 END) AS totalWalletBonusUsed,
          SUM(CASE WHEN o.paymentStatus = 'Done' AND o.cashbackAmount IS NOT NULL THEN o.cashbackAmount ELSE 0 END) AS totalOrderCashback,
          SUM(CASE WHEN o.paymentStatus = 'Done' THEN o.amountPaid ELSE 0 END) AS totalOrderRevenue,

          COUNT(CASE WHEN o.paymentStatus = 'Done' AND o.orderType IN ('Dinein','Take-Away') AND o.orderStatus NOT IN ('cancelled','Cancelled') THEN 1 END) AS ditaOrderCount,
          COUNT(CASE WHEN o.paymentStatus = 'Done' AND o.orderType = 'Delivery' AND o.orderStatus NOT IN ('cancelled','Cancelled') THEN 1 END) AS deliveryOrderCount,

          COUNT(CASE WHEN o.orderStatus = 'Cancelled' AND o.orderType IN ('Dinein','Take-Away') THEN 1 END) AS cancelledDitaOrderCount,
          COUNT(CASE WHEN o.orderStatus = 'Cancelled' AND o.orderType = 'Delivery' THEN 1 END) AS cancelledDeliveryOrderCount,

          COALESCE(r.noOfRiderAssignedIn7Min, 0) AS noOfRiderAssignedIn7Min,
          COALESCE(d.noOfOrderDeliveredIn30Min, 0) AS noOfOrderDeliveredIn30Min

      FROM orders o
      INNER JOIN stores AS s ON s.id = o.storeId
      LEFT JOIN riderAssigned r
         ON r.orderDate = DATE(CONVERT_TZ(o.createdAt, '+00:00', '+05:30'))
        AND r.storeCode = s.storeCode
        AND r.storeName = s.storeName
        AND r.orderType = o.orderType
      LEFT JOIN orderDelivered d
         ON d.orderDate = DATE(CONVERT_TZ(o.createdAt, '+00:00', '+05:30'))
        AND d.storeCode = s.storeCode
        AND d.storeName = s.storeName
        AND d.orderType = o.orderType
      WHERE o.createdAt BETWEEN :todayStart AND :todayEnd
      GROUP BY 
          DATE(CONVERT_TZ(o.createdAt, '+00:00', '+05:30')),
          s.storeCode,
          s.storeName,
          o.orderType,
          r.noOfRiderAssignedIn7Min,
          d.noOfOrderDeliveredIn30Min
      ORDER BY 
          orderDate DESC,
          s.storeCode ASC,
          o.orderType ASC;
    `;

    // Run raw SQL
    const reportData = await sequelize.query(sqlQuery, {
      replacements: { todayStart, todayEnd },
      type: Sequelize.QueryTypes.SELECT,
    });

    // Clear summary table
    await models.storeWiseOrderSummary.destroy({ truncate: true });

    // Prepare inserts
    const summaries = [];
    const apiRows = [];

    for (const row of reportData) {
      summaries.push({
        storeCode: row.storeCode,
        storeName: row.storeName,
        date: row.orderDate,
        orderType: row.orderType,
        totalOrders: row.totalOrders,
        totalSuccessOrders: row.totalSuccessOrders,
        totalSuccessOrderRevenue: row.totalSuccessOrderRevenue,
        inprocessOrder: row.inprocessOrder,
        inprocessOrderRevenue: row.inprocessOrderRevenue,
        cancelledOrder: row.cancelledOrder,
        cancelledOrderRevenue: row.cancelledOrderRevenue,
        paymentFailedCount: row.paymentFailedCount,
        failedOrderValue: row.failedOrderValue,
        averageOrderValue: row.averageOrderValue,
        fulfillmentRate: row.fulfillmentRate,
        cancelledOrderRate: row.cancelledOrderRate,
        totalCouponDiscount: row.totalCouponDiscount,
        totalWalletBonusUsed: row.totalWalletBonusUsed,
        totalOrderCashback: row.totalOrderCashback,
        totalOrderRevenue: row.totalOrderRevenue,
        deliveryOrderCount: row.deliveryOrderCount,
        ditaOrderCount: row.ditaOrderCount,
        cancelledDeliveryOrderCount: row.cancelledDeliveryOrderCount,
        cancelledDitaOrderCount: row.cancelledDitaOrderCount,
        noOfRiderAssignedIn7Min: row.noOfRiderAssignedIn7Min,
        noOfOrderDeliveredIn30Min: row.noOfOrderDeliveredIn30Min,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      apiRows.push({
        date: row.orderDate,
        storeCode: row.storeCode,
        channel: row.orderType,
        totalOrderCount: Number(row.totalOrders) || 0,
        totalOrderValue: Number(row.totalOrderRevenue) || 0,
        totalCompletedOrderCount: Number(row.totalSuccessOrders) || 0,
        totalCompletedOrderValue: Number(row.totalSuccessOrderRevenue) || 0,
        totalInprocessOrderCount: Number(row.inprocessOrder) || 0,
        totalInprocessOrderValue: Number(row.inprocessOrderRevenue) || 0,
        totalCancelledOrderCount: Number(row.cancelledOrder) || 0,
        totalCancelledOrderValue: Number(row.cancelledOrderRevenue) || 0,
        paymentFailedCount: Number(row.paymentFailedCount) || 0,
        failedOrderValue: Number(row.failedOrderValue) || 0,
        averageOrderValue: Number(row.averageOrderValue) || 0,
        orderFulfillmentRate: Number(row.fulfillmentRate) || 0,
        cancelledOrdersPercent: Number(row.cancelledOrderRate) || 0,
        totalWalletBonusUses: Number(row.totalWalletBonusUsed) || 0,
        totalOrderCashback: Number(row.totalOrderCashback) || 0,
        deliveryOrderCount: Number(row.deliveryOrderCount) || 0,
        ditaOrderCount: Number(row.ditaOrderCount) || 0,
        cancelledDeliveryOrderCount: Number(row.cancelledDeliveryOrderCount) || 0,
        cancelledDitaOrderCount: Number(row.cancelledDitaOrderCount) || 0,
        RiderIn7Min: Number(row.noOfRiderAssignedIn7Min) || 0,
        OrderIn30Min: Number(row.noOfOrderDeliveredIn30Min) || 0,
      });
    }

    if (summaries.length > 0) {
      await models.storeWiseOrderSummary.bulkCreate(summaries);
    }

    if (apiRows.length > 0) {
      const response = await axios.post(
        "https://vision.wowmomo.com:5502/report/syncOrderSummary",
        { rows: apiRows },
        { headers: { "Content-Type": "application/json" } }
      );

      if (response.data.success) {
        logger.Logger.storeWiseOrderSummary("Data pushed successfully");
      } else {
        logger.Logger.errorStoreWiseOrderSummary(`Error pushing data: ${JSON.stringify(response.data)}`);
      }
    }

    return true;
  } catch (error) {
    console.error("Error generating and pushing daily summary:", error);
    await log.errorInformationLog(error, "generateAndPushDailyOrderSummary");
  }
};

const generateAndPushYesterdayOrderSummary_Old = async () => {
  try {
    const startOfYesterday = moment().subtract(1, 'day').startOf('day').toDate();
    const endOfYesterday = moment().subtract(1, 'day').endOf('day').toDate();

    // Fetch order summary stats using Sequelize ORM
    const reportData = await models.orders.findAll({
      attributes: [
        [Sequelize.fn("DATE", Sequelize.fn("CONVERT_TZ", Sequelize.col("orders.createdAt"), "+00:00", "+05:30")), "orderDate"],
        [Sequelize.col("store.storeCode"), "storeCode"],
        [Sequelize.col("store.storeName"), "storeName"],
        "orderType",
        [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orders.orderStatus IN ('Out For Delivery','Order Arrived','Order Placed','Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'cancelled', 'Cancelled') THEN 1 END`)), "totalOrders"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done'  AND orders.orderStatus IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered') THEN orders.amountPaid ELSE 0 END`)), "totalSuccessOrderRevenue"],
        [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orders.orderStatus IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered') THEN 1 END`)), "totalSuccessOrders"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' AND orders.orderStatus NOT IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'Cancelled') THEN 1 ELSE 0 END`)), "inprocessOrder"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' AND orders.orderStatus NOT IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'Cancelled') THEN orders.amountPaid ELSE 0 END`)), "inprocessOrderRevenue"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.orderStatus IN ('cancelled', 'Cancelled') THEN 1 ELSE 0 END`)), "cancelledOrder"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.orderStatus IN ('cancelled', 'Cancelled') THEN orders.amountPaid ELSE 0 END`)), "cancelledOrderRevenue"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Pending' THEN 1 ELSE 0 END`)), "paymentFailedCount"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Pending' THEN orders.amountPaid ELSE 0 END`)), "failedOrderValue"],
        [Sequelize.literal(`ROUND(SUM(CASE WHEN orders.paymentStatus = 'Done' THEN orders.amountPaid ELSE 0 END)/ NULLIF(SUM(CASE WHEN orders.orderStatus IN ('Out For Delivery','Order Arrived','Order Placed','Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'cancelled', 'Cancelled') THEN 1 ELSE 0 END), 0), 2)`), "averageOrderValue"],
        [Sequelize.literal(`ROUND( SUM(CASE WHEN orders.orderStatus IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered') THEN 1 ELSE 0 END) * 100 / NULLIF(SUM(CASE WHEN orders.orderStatus IN ('Out For Delivery','Order Arrived','Order Placed','Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'cancelled', 'Cancelled') THEN 1 ELSE 0 END), 0), 2) `), "fulfillmentRate"],
        [Sequelize.literal(`ROUND( SUM(CASE WHEN orders.orderStatus IN ('cancelled', 'Cancelled') THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN orders.orderStatus IN ('Out For Delivery','Order Arrived','Order Placed','Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'cancelled', 'Cancelled') THEN 1 ELSE 0 END), 0) * 100, 2)`), "cancelledOrderRate"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' AND orders.couponAmount IS NOT NULL THEN orders.couponAmount ELSE 0 END`)), "totalCouponDiscount"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' AND orders.walletAmount IS NOT NULL THEN orders.walletAmount ELSE 0 END`)), "totalWalletBonusUsed"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' AND orders.cashbackAmount IS NOT NULL THEN orders.cashbackAmount ELSE 0 END`)), "totalOrderCashback"],
        [Sequelize.fn("SUM", Sequelize.literal(`CASE WHEN orders.paymentStatus = 'Done' THEN orders.amountPaid ELSE 0 END`)), "totalOrderRevenue"],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderType IN ('Dinein', 'Take-Away') AND orderStatus NOT IN ('cancelled', 'Cancelled') THEN 1 END`)), 'ditaOrderCount'],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderType = 'Delivery' AND orderStatus NOT IN ('cancelled', 'Cancelled') THEN 1 END`)), 'deliveryOrderCount'],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN orderStatus = 'Cancelled' AND orderType IN ('Dinein', 'Take-Away') THEN 1 END`)), 'cancelledDitaOrderCount'],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN orderStatus = 'Cancelled' AND orderType = 'Delivery' THEN 1 END`)), 'cancelledDeliveryOrderCount'],
      ],
      include: [
        { model: models.stores, as: "store", attributes: [] }
      ],
      where: {
        createdAt: { [Op.between]: [startOfYesterday, endOfYesterday] }
      },
      group: [
        Sequelize.fn("DATE", Sequelize.fn("CONVERT_TZ", Sequelize.col("orders.createdAt"), "+00:00", "+05:30")),
        "store.storeCode",
        "store.storeName",
        "orders.orderType"
      ],
      order: [
        [Sequelize.literal("orderDate"), "DESC"],
        [Sequelize.col("store.storeCode"), "ASC"],
        ["orderType", "ASC"]
      ],
      raw: true
    });

    // Delete existing summary for today
    await models.storeWiseOrderSummary.destroy({ truncate: true });

    // Prepare rows for API
    const apiRows = [];

    for (const row of reportData) {
      const summary = {
        storeCode: row.storeCode,
        storeName: row.storeName,
        date: row.orderDate,
        orderType: row.orderType,
        totalOrders: row.totalOrders,
        totalSuccessOrders: row.totalSuccessOrders,
        totalSuccessOrderRevenue: row.totalSuccessOrderRevenue,
        inprocessOrder: row.inprocessOrder,
        inprocessOrderRevenue: row.inprocessOrderRevenue,
        cancelledOrder: row.cancelledOrder,
        cancelledOrderRevenue: row.cancelledOrderRevenue,
        paymentFailedCount: row.paymentFailedCount,
        failedOrderValue: row.failedOrderValue,
        averageOrderValue: row.averageOrderValue,
        fulfillmentRate: row.fulfillmentRate,
        cancelledOrderRate: row.cancelledOrderRate,
        totalCouponDiscount: row.totalCouponDiscount,
        totalWalletBonusUsed: row.totalWalletBonusUsed,
        totalOrderCashback: row.totalOrderCashback,
        totalOrderRevenue: row.totalOrderRevenue,
        deliveryOrderCount: row.deliveryOrderCount,
        ditaOrderCount: row.ditaOrderCount,
        cancelledDeliveryOrderCount: row.cancelledDeliveryOrderCount,
        cancelledDitaOrderCount: row.cancelledDitaOrderCount,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Insert into local DB
      await models.storeWiseOrderSummary.create(summary);

      // Prepare API push row
      apiRows.push({
        date: row.orderDate,
        storeCode: row.storeCode,
        channel: row.orderType,
        totalOrderCount: Number(row.totalOrders) || 0,
        totalOrderValue: Number(row.totalOrderRevenue) || 0,
        totalCompletedOrderCount: Number(row.totalSuccessOrders) || 0,
        totalCompletedOrderValue: Number(row.totalSuccessOrderRevenue) || 0,
        totalInprocessOrderCount: Number(row.inprocessOrder) || 0,
        totalInprocessOrderValue: Number(row.inprocessOrderRevenue) || 0,
        totalCancelledOrderCount: Number(row.cancelledOrder) || 0,
        totalCancelledOrderValue: Number(row.cancelledOrderRevenue) || 0,
        paymentFailedCount: Number(row.paymentFailedCount) || 0,
        failedOrderValue: Number(row.failedOrderValue) || 0,
        averageOrderValue: Number(row.averageOrderValue) || 0,
        orderFulfillmentRate: Number(row.fulfillmentRate) || 0,
        cancelledOrdersPercent: Number(row.cancelledOrderRate) || 0,
        totalWalletBonusUses: Number(row.totalWalletBonusUsed) || 0,
        totalOrderCashback: Number(row.totalOrderCashback) || 0,
        deliveryOrderCount: Number(row.deliveryOrderCount) || 0,
        ditaOrderCount: Number(row.ditaOrderCount) || 0,
        cancelledDeliveryOrderCount: Number(row.cancelledDeliveryOrderCount) || 0,
        cancelledDitaOrderCount: Number(row.cancelledDitaOrderCount) || 0,
      });
    }

    // Push to external API
    if (apiRows.length > 0) {
      const response = await axios.post(
        'https://vision.wowmomo.com:5502/report/syncOrderSummary',
        { rows: apiRows },
        { headers: { "Content-Type": "application/json" } }
      );
      if (response.data.success == true) {
        logger.Logger.yesterdayStoreWiseOrderSummary(`Yesterday Data pushed successfully`);
      } else {
        logger.Logger.errorYesterdyStoreWiseOrderSummary(`Error Yesterday pushing data: ${JSON.stringify(response.data)}`);
      }
    }
    return true;
  } catch (error) {
    console.error("Error generating and pushing daily summary:", error);
    await log.errorInformationLog(error, "generateAndPushDailyOrderSummary");
  }
};

const generateAndPushYesterdayOrderSummary = async () => {
  try {
    const startOfYesterday = moment().subtract(1, 'day').startOf('day').toDate();
    const endOfYesterday = moment().subtract(1, 'day').endOf('day').toDate();

    // ✅ Raw SQL query with CTEs
    const sqlQuery = `
      WITH riderAssigned AS (
          SELECT 
              DATE(CONVERT_TZ(o2.createdAt, '+00:00', '+05:30')) AS orderDate,
              s2.storeCode,
              s2.storeName,
              o2.orderType,
              COUNT(DISTINCT o2.id) AS noOfRiderAssignedIn7Min
          FROM orders o2
          JOIN deliveryHistory dh2 ON dh2.orderId = o2.id
          JOIN deliveryStatusHistory dshPending
              ON dshPending.taskId COLLATE utf8mb4_unicode_ci = dh2.taskId COLLATE utf8mb4_unicode_ci
             AND dshPending.currentStatus = 'Pending'
          JOIN deliveryStatusHistory dshPickup
              ON dshPickup.taskId COLLATE utf8mb4_unicode_ci = dh2.taskId COLLATE utf8mb4_unicode_ci
             AND dshPickup.currentStatus = 'Out for Pickup'
          JOIN stores s2 ON s2.id = o2.storeId
          WHERE o2.createdAt BETWEEN :startOfYesterday AND :endOfYesterday
            AND TIMESTAMPDIFF(MINUTE, dshPending.createdAt, dshPickup.createdAt) <= 7
          GROUP BY 
              DATE(CONVERT_TZ(o2.createdAt, '+00:00', '+05:30')),
              s2.storeCode,
              s2.storeName,
              o2.orderType
      ),
      orderDelivered AS (
          SELECT 
              DATE(CONVERT_TZ(o3.createdAt, '+00:00', '+05:30')) AS orderDate,
              s3.storeCode,
              s3.storeName,
              o3.orderType,
              COUNT(DISTINCT o3.id) AS noOfOrderDeliveredIn30Min
          FROM orders o3
          JOIN deliveryHistory dh3 ON dh3.orderId = o3.id
          JOIN deliveryStatusHistory dshPending
              ON dshPending.taskId COLLATE utf8mb4_unicode_ci = dh3.taskId COLLATE utf8mb4_unicode_ci
             AND dshPending.currentStatus = 'Pending'
          JOIN deliveryStatusHistory dshDelivered
              ON dshDelivered.taskId COLLATE utf8mb4_unicode_ci = dh3.taskId COLLATE utf8mb4_unicode_ci
             AND dshDelivered.currentStatus = 'Delivered'
          JOIN stores s3 ON s3.id = o3.storeId
          WHERE o3.createdAt BETWEEN :startOfYesterday AND :endOfYesterday
            AND TIMESTAMPDIFF(MINUTE, dshPending.createdAt, dshDelivered.createdAt) <= 30
          GROUP BY 
              DATE(CONVERT_TZ(o3.createdAt, '+00:00', '+05:30')),
              s3.storeCode,
              s3.storeName,
              o3.orderType
      )
      SELECT 
          DATE(CONVERT_TZ(o.createdAt, '+00:00', '+05:30')) AS orderDate,
          s.storeCode AS storeCode,
          s.storeName AS storeName,
          o.orderType AS orderType,

          COUNT(CASE WHEN o.orderStatus IN (
              'Out For Delivery','Order Arrived','Order Placed',
              'Order Being Prepared','Food Ready','Awaiting Pickup',
              'dispatched','completed','Order Delivered',
              'cancelled','Cancelled') THEN 1 END) AS totalOrders,

          SUM(CASE WHEN o.paymentStatus = 'Done' 
                        AND o.orderStatus IN ('Order Being Prepared','Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered')
                   THEN o.amountPaid ELSE 0 END) AS totalSuccessOrderRevenue,

          COUNT(CASE WHEN o.orderStatus IN ('Order Being Prepared','Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered') 
                     THEN 1 END) AS totalSuccessOrders,

          SUM(CASE WHEN o.paymentStatus = 'Done' 
                        AND o.orderStatus NOT IN ('Order Being Prepared','Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered','Cancelled')
                   THEN 1 ELSE 0 END) AS inprocessOrder,

          SUM(CASE WHEN o.paymentStatus = 'Done' 
                        AND o.orderStatus NOT IN ('Order Being Prepared','Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered','Cancelled')
                   THEN o.amountPaid ELSE 0 END) AS inprocessOrderRevenue,

          SUM(CASE WHEN o.orderStatus IN ('cancelled','Cancelled') THEN 1 ELSE 0 END) AS cancelledOrder,
          SUM(CASE WHEN o.orderStatus IN ('cancelled','Cancelled') THEN o.amountPaid ELSE 0 END) AS cancelledOrderRevenue,

          SUM(CASE WHEN o.paymentStatus = 'Pending' THEN 1 ELSE 0 END) AS paymentFailedCount,
          SUM(CASE WHEN o.paymentStatus = 'Pending' THEN o.amountPaid ELSE 0 END) AS failedOrderValue,

          ROUND(
              SUM(CASE WHEN o.paymentStatus = 'Done' THEN o.amountPaid ELSE 0 END) /
              NULLIF(SUM(CASE WHEN o.orderStatus IN (
                  'Out For Delivery','Order Arrived','Order Placed','Order Being Prepared',
                  'Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered',
                  'cancelled','Cancelled') THEN 1 ELSE 0 END),0), 2
          ) AS averageOrderValue,

          ROUND(
              SUM(CASE WHEN o.orderStatus IN ('Order Being Prepared','Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered') THEN 1 ELSE 0 END) * 100 /
              NULLIF(SUM(CASE WHEN o.orderStatus IN (
                  'Out For Delivery','Order Arrived','Order Placed','Order Being Prepared',
                  'Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered',
                  'cancelled','Cancelled') THEN 1 ELSE 0 END),0), 2
          ) AS fulfillmentRate,

          ROUND(
              SUM(CASE WHEN o.orderStatus IN ('cancelled','Cancelled') THEN 1 ELSE 0 END) /
              NULLIF(SUM(CASE WHEN o.orderStatus IN (
                  'Out For Delivery','Order Arrived','Order Placed','Order Being Prepared',
                  'Food Ready','Awaiting Pickup','dispatched','completed','Order Delivered',
                  'cancelled','Cancelled') THEN 1 ELSE 0 END),0) * 100, 2
          ) AS cancelledOrderRate,

          SUM(CASE WHEN o.paymentStatus = 'Done' AND o.couponAmount IS NOT NULL THEN o.couponAmount ELSE 0 END) AS totalCouponDiscount,
          SUM(CASE WHEN o.paymentStatus = 'Done' AND o.walletAmount IS NOT NULL THEN o.walletAmount ELSE 0 END) AS totalWalletBonusUsed,
          SUM(CASE WHEN o.paymentStatus = 'Done' AND o.cashbackAmount IS NOT NULL THEN o.cashbackAmount ELSE 0 END) AS totalOrderCashback,
          SUM(CASE WHEN o.paymentStatus = 'Done' THEN o.amountPaid ELSE 0 END) AS totalOrderRevenue,

          COUNT(CASE WHEN o.paymentStatus = 'Done' AND o.orderType IN ('Dinein','Take-Away') AND o.orderStatus NOT IN ('cancelled','Cancelled') THEN 1 END) AS ditaOrderCount,
          COUNT(CASE WHEN o.paymentStatus = 'Done' AND o.orderType = 'Delivery' AND o.orderStatus NOT IN ('cancelled','Cancelled') THEN 1 END) AS deliveryOrderCount,

          COUNT(CASE WHEN o.orderStatus = 'Cancelled' AND o.orderType IN ('Dinein','Take-Away') THEN 1 END) AS cancelledDitaOrderCount,
          COUNT(CASE WHEN o.orderStatus = 'Cancelled' AND o.orderType = 'Delivery' THEN 1 END) AS cancelledDeliveryOrderCount,

          COALESCE(r.noOfRiderAssignedIn7Min, 0) AS noOfRiderAssignedIn7Min,
          COALESCE(d.noOfOrderDeliveredIn30Min, 0) AS noOfOrderDeliveredIn30Min

      FROM orders o
      INNER JOIN stores AS s ON s.id = o.storeId
      LEFT JOIN riderAssigned r
         ON r.orderDate = DATE(CONVERT_TZ(o.createdAt, '+00:00', '+05:30'))
        AND r.storeCode = s.storeCode
        AND r.storeName = s.storeName
        AND r.orderType = o.orderType
      LEFT JOIN orderDelivered d
         ON d.orderDate = DATE(CONVERT_TZ(o.createdAt, '+00:00', '+05:30'))
        AND d.storeCode = s.storeCode
        AND d.storeName = s.storeName
        AND d.orderType = o.orderType
      WHERE o.createdAt BETWEEN :startOfYesterday AND :endOfYesterday
      GROUP BY 
          DATE(CONVERT_TZ(o.createdAt, '+00:00', '+05:30')),
          s.storeCode,
          s.storeName,
          o.orderType,
          r.noOfRiderAssignedIn7Min,
          d.noOfOrderDeliveredIn30Min
      ORDER BY 
          orderDate DESC,
          s.storeCode ASC,
          o.orderType ASC;
    `;

    // Run raw SQL
    const reportData = await sequelize.query(sqlQuery, {
      replacements: { startOfYesterday, endOfYesterday },
      type: Sequelize.QueryTypes.SELECT,
    });

    // Clear summary table
    await models.storeWiseOrderSummary.destroy({ truncate: true });

    // Prepare inserts
    const summaries = [];
    const apiRows = [];

    for (const row of reportData) {
      summaries.push({
        storeCode: row.storeCode,
        storeName: row.storeName,
        date: row.orderDate,
        orderType: row.orderType,
        totalOrders: row.totalOrders,
        totalSuccessOrders: row.totalSuccessOrders,
        totalSuccessOrderRevenue: row.totalSuccessOrderRevenue,
        inprocessOrder: row.inprocessOrder,
        inprocessOrderRevenue: row.inprocessOrderRevenue,
        cancelledOrder: row.cancelledOrder,
        cancelledOrderRevenue: row.cancelledOrderRevenue,
        paymentFailedCount: row.paymentFailedCount,
        failedOrderValue: row.failedOrderValue,
        averageOrderValue: row.averageOrderValue,
        fulfillmentRate: row.fulfillmentRate,
        cancelledOrderRate: row.cancelledOrderRate,
        totalCouponDiscount: row.totalCouponDiscount,
        totalWalletBonusUsed: row.totalWalletBonusUsed,
        totalOrderCashback: row.totalOrderCashback,
        totalOrderRevenue: row.totalOrderRevenue,
        deliveryOrderCount: row.deliveryOrderCount,
        ditaOrderCount: row.ditaOrderCount,
        cancelledDeliveryOrderCount: row.cancelledDeliveryOrderCount,
        cancelledDitaOrderCount: row.cancelledDitaOrderCount,
        noOfRiderAssignedIn7Min: row.noOfRiderAssignedIn7Min,
        noOfOrderDeliveredIn30Min: row.noOfOrderDeliveredIn30Min,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      apiRows.push({
        date: row.orderDate,
        storeCode: row.storeCode,
        channel: row.orderType,
        totalOrderCount: Number(row.totalOrders) || 0,
        totalOrderValue: Number(row.totalOrderRevenue) || 0,
        totalCompletedOrderCount: Number(row.totalSuccessOrders) || 0,
        totalCompletedOrderValue: Number(row.totalSuccessOrderRevenue) || 0,
        totalInprocessOrderCount: Number(row.inprocessOrder) || 0,
        totalInprocessOrderValue: Number(row.inprocessOrderRevenue) || 0,
        totalCancelledOrderCount: Number(row.cancelledOrder) || 0,
        totalCancelledOrderValue: Number(row.cancelledOrderRevenue) || 0,
        paymentFailedCount: Number(row.paymentFailedCount) || 0,
        failedOrderValue: Number(row.failedOrderValue) || 0,
        averageOrderValue: Number(row.averageOrderValue) || 0,
        orderFulfillmentRate: Number(row.fulfillmentRate) || 0,
        cancelledOrdersPercent: Number(row.cancelledOrderRate) || 0,
        totalWalletBonusUses: Number(row.totalWalletBonusUsed) || 0,
        totalOrderCashback: Number(row.totalOrderCashback) || 0,
        deliveryOrderCount: Number(row.deliveryOrderCount) || 0,
        ditaOrderCount: Number(row.ditaOrderCount) || 0,
        cancelledDeliveryOrderCount: Number(row.cancelledDeliveryOrderCount) || 0,
        cancelledDitaOrderCount: Number(row.cancelledDitaOrderCount) || 0,
        RiderIn7Min: Number(row.noOfRiderAssignedIn7Min) || 0,
        OrderIn30Min: Number(row.noOfOrderDeliveredIn30Min) || 0,
      });
    }

    if (summaries.length > 0) {
      await models.storeWiseOrderSummary.bulkCreate(summaries);
    }

    if (apiRows.length > 0) {
      const response = await axios.post(
        "https://vision.wowmomo.com:5502/report/syncOrderSummary",
        { rows: apiRows },
        { headers: { "Content-Type": "application/json" } }
      );

      if (response.data.success) {
        logger.Logger.storeWiseOrderSummary("Data pushed successfully");
      } else {
        logger.Logger.errorStoreWiseOrderSummary(`Error pushing data: ${JSON.stringify(response.data)}`);
      }
    }

    return true;
  } catch (error) {
    console.error("Error generating and pushing daily summary:", error);
    await log.errorInformationLog(error, "generateAndPushDailyOrderSummary");
  }
};

module.exports = {
  list,
  downloadCsvData,
  generateAndPushDailyOrderSummary,
  generateAndPushYesterdayOrderSummary,
};
