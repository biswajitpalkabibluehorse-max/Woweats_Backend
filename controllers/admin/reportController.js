const models = require('../../models/index');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const Excel = require("exceljs");
const moment = require('moment');

const repeatedCustomerOrdersWithData = async (req, res) => {
  const { fromDate, toDate, type = null } = req.query;
  const offset = moment.duration({ hours: 5, minutes: 30 });

  let tempCreatedAt;
  if (fromDate && toDate) {
    const from = moment(fromDate);
    const toMoment = moment(toDate);
    if (from.isValid() && toMoment.isValid()) {
      tempCreatedAt = {
        [Op.between]: [
          from.add(offset).startOf("day").toDate(),
          toMoment.add(offset).endOf("day").toDate(),
        ],
      };
    }
  } else {
    const today = moment();
    tempCreatedAt = {
      [Op.between]: [
        today.clone().add(offset).startOf("day").toDate(),
        today.clone().add(offset).endOf("day").toDate(),
      ],
    };
  }

  const whereCondition = {
    createdAt: tempCreatedAt,
    paymentStatus: "Done",
    orderStatus: { [Op.notIn]: ["cancelled", "Cancelled"] },
  };

  if (type === "DITA") {
    whereCondition.orderType = { [Op.in]: ["Dinein", "Take-Away"] };
  } else if (type === "Delivery") {
    whereCondition.orderType = "Delivery";
  }

  const orderStats = await models.orders.findAll({
    attributes: [
      [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orderType IN ('Dinein', 'Take-Away') THEN 1 END`)), "dineinOrderCount"],
      [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orderType = 'Delivery' THEN 1 END`)), "deliveryOrderCount"],
      [Sequelize.fn('SUM', Sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderStatus NOT IN ('cancelled', 'Cancelled') THEN amountPaid ELSE 0 END`)), 'totalOrderAmount'],
    ],
    where: whereCondition,
    raw: true,
  });
  const stats = orderStats[0];

  const repeatedCustomers = await models.orders.findAll({
    attributes: [
      "customerName",
      "customerMobile",
      [Sequelize.fn("COUNT", Sequelize.col("orderNo")), "orderCount"],
      [Sequelize.fn("SUM", Sequelize.col("amountPaid")), "totalSales"],
    ],
    where: whereCondition,
    group: ["customerMobile", "customerName"],
    having: Sequelize.literal(`COUNT(orderNo) > 1`),
    order: [[Sequelize.literal("orderCount"), "DESC"]],
    raw: true,
  });

  const repeatedCustomerCount = repeatedCustomers.length;
  const totalRepeatOrderSales = repeatedCustomers.reduce((acc, c) => acc + parseFloat(c.totalSales || 0), 0);
  const formattedTotal = totalRepeatOrderSales.toFixed(2);

  const customerMobiles = repeatedCustomers.map(c => c.customerMobile);

  const orderDetails = await models.orders.findAll({
    attributes: ["orderNo", "customerName", "customerMobile", "paymentStatus", "orderStatus", "orderType", "amountPaid", "createdAt"],
    where: {
      ...whereCondition,
      customerMobile: { [Op.in]: customerMobiles },
    },
    include: [{ model: models.stores, attributes: ["storeName"] }],
    order: [["customerMobile", "ASC"], ["createdAt", "DESC"]],
  });

 
  const storeOrderStats = await models.orders.findAll({
  attributes: [
    "storeId",
    [Sequelize.col("store.storeCode"), "storeCode"],
    [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orders.orderType = 'Delivery' THEN 1 END`)), "deliveryCount"],
    [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orders.orderType IN ('Dinein', 'Take-Away') THEN 1 END`)), "ditaCount"],
    [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orders.orderType IN ('Delivery', 'Dinein', 'Take-Away') THEN 1 END`)), "totalCount"],
  ],
  where: whereCondition,
  include: [{
    model: models.stores,
    attributes: [],
    where: {
      status: "Yes",
      menuSyncSatus: "Done",
    }
  }],
  group: ["storeId", "store.storeCode"],
  raw: true,
});

let totalDeliveryCount = 0;
let totalDitaCount = 0;
let totalOrderCount = 0;

storeOrderStats.forEach(stat => {
  totalDeliveryCount += parseInt(stat.deliveryCount);
  totalDitaCount += parseInt(stat.ditaCount);
  totalOrderCount += parseInt(stat.totalCount);
});

console.log("Store Order Stats:", storeOrderStats);


  const groupedData = {};
  orderDetails.forEach(order => {
    const mobile = order.customerMobile;
    if (!groupedData[mobile]) {
      groupedData[mobile] = {
        customerName: order.customerName,
        customerMobile: mobile,
        orders: [],
      };
    }
    groupedData[mobile].orders.push({
      orderNo: order.orderNo,
      orderType: order.orderType,
      orderStatus: order.orderStatus,
      amountPaid: order.amountPaid,
      storeName: order.store?.storeName || "",
      createdAt: order.createdAt,
    });
  });

  const orderList = await models.orders.findAll({
    attributes: ["orderNo", "customerName", "customerMobile", "orderType", "orderStatus", "amountPaid", "createdAt"],
    where: whereCondition,
    include: [{ model: models.stores, attributes: ["storeName"] }],
    order: [["createdAt", "DESC"]],
    raw: true
  });

  // initialize customerList
  let customerList = [];

  const customers = await models.customers.findAll({
    where: { createdAt: tempCreatedAt },
    order: [["createdAt", "DESC"]],
  });

  const manageAddresses = await models.manageAddresses.findAll({
    attributes: ['fullAddress', 'address', 'latitude', 'longitude', 'city', 'state', 'country', 'pin', 'customerId'],
    where: {
      isPrimary: 'Yes',
      customerId: { [Op.in]: customers.map(c => c.id) }
    }
  });

  const addressMap = manageAddresses.reduce((acc, address) => {
    acc[address.customerId] = address;
    return acc;
  }, {});

  customerList = customers.map(customer => {
    const address = addressMap[customer.id] || {};
    return {
      customerId: customer.id,
      name: customer.fullName,
      email: customer.email,
      mobile: customer.mobile,
      createdAt: customer.createdAt,
      fullAddress: address.fullAddress || '',
      address: address.address || '',
      latitude: address.latitude || '',
      longitude: address.longitude || '',
      city: address.city || '',
      state: address.state || '',
      country: address.country || '',
      pinCode: address.pin || ''
    };
  });
  
  const customersCount = await models.customers.count({
    where: {
      createdAt: tempCreatedAt,
    }
  });
  const pagedOrderList = await models.orders.findAll({
    attributes: ["orderNo", "storeId", "orderStatus", "amountPaid", "orderType", "customerName", "customerMobile", "createdAt"],
    where: whereCondition,
    include: [{ model: models.stores, attributes: ["storeCode","storeName"] }],
    order: [["createdAt", "DESC"]],
    raw: true    
  });

  const listData = pagedOrderList.map(ords => ({
    orderNo: ords.orderNo,
    storeCode: ords['store.storeCode'],
    storeName: ords['store.storeName'],
    orderStatus: ords.orderStatus,
    amountPaid: ords.amountPaid,
    customerName: ords.customerName,
    customerMobile: ords.customerMobile,
    orderType: ords.orderType,
    createdAt: ords.createdAt,
  }));

  if (req.xhr) {
    return res.json({
      dineinOrderCount: stats.dineinOrderCount,
      deliveryOrderCount: stats.deliveryOrderCount,
      totalOrderAmount: stats.totalOrderAmount,
      repeatedCustomerCount,
      formattedTotal,
      customers: Object.values(groupedData),
      orders: orderList,
      customerList,
      customersCount,
      storeOrderStats,
      totalDitaCount,
      totalDeliveryCount,
      totalOrderCount,
      listData,
    });
  }

  return res.render("admin/dineinOrder/repeatedCustomerList", {
    dineinOrderCount: stats.dineinOrderCount,
    deliveryOrderCount: stats.deliveryOrderCount,
    totalOrderAmount: stats.totalOrderAmount,
    repeatedCustomerCount,
    formattedTotal,
    customers: Object.values(groupedData),
    orders: orderList,
    customerList,
    customersCount,
    storeOrderStats,
    totalDitaCount,
    totalDeliveryCount,
    totalOrderCount,
    listData,
    messages: req.flash("info"),
    errors: req.flash("errors"),
  });
};

const downloadCsvData = async (req, res) => {
  try {
    const { fromDate, toDate, type = null } = req.query;
    const offset = moment.duration({ hours: 5, minutes: 30 });

    let tempCreatedAt;
    if (fromDate && toDate) {
      const from = moment(fromDate);
      const toMoment = moment(toDate);
      if (from.isValid() && toMoment.isValid()) {
        tempCreatedAt = {
          [Op.between]: [
            from.add(offset).startOf("day").toDate(),
            toMoment.add(offset).endOf("day").toDate(),
          ],
        };
      }
    } else {
      const today = moment();
      tempCreatedAt = {
        [Op.between]: [
          today.clone().add(offset).startOf("day").toDate(),
          today.clone().add(offset).endOf("day").toDate(),
        ],
      };
    }

    const whereCondition = {
      createdAt: tempCreatedAt,
      paymentStatus: "Done",
      orderStatus: { [Op.notIn]: ["cancelled", "Cancelled"] },
    };

    if (type === "DITA") {
      whereCondition.orderType = { [Op.in]: ["Dinein", "Take-Away"] };
    } else if (type === "Delivery") {
      whereCondition.orderType = "Delivery";
    }

    const workbook = new Excel.Workbook();

    // === Repeat Customer Sheet
    if (type === "RepeatCustomer" || !type) {
      const repeatedCustomers = await models.orders.findAll({
        attributes: [
          "customerName",
          "customerMobile",
          [Sequelize.fn("COUNT", Sequelize.col("orderNo")), "orderCount"],
          [Sequelize.fn("SUM", Sequelize.col("amountPaid")), "totalSales"],
        ],
        where: whereCondition,
        group: ["customerMobile", "customerName"],
        having: Sequelize.literal(`COUNT(orderNo) > 1`),
        order: [[Sequelize.literal("orderCount"), "DESC"]],
        raw: true,
      });

      const repeatCustomerSheet = workbook.addWorksheet("Repeated Customers");
      repeatCustomerSheet.addRow(["Customer Name", "Mobile", "Order Count", "Total Sales"]);
      repeatedCustomers.forEach((c) => {
        repeatCustomerSheet.addRow([c.customerName, c.customerMobile, c.orderCount, c.totalSales]);
      });
    }

    // === Repeat Sale Sheet
    if (type === "RepeatSale" || !type) {
      const repeatedCustomers = await models.orders.findAll({
        attributes: [
          "customerName",
          "customerMobile",
          [Sequelize.fn("COUNT", Sequelize.col("orderNo")), "orderCount"],
        ],
        where: whereCondition,
        group: ["customerMobile", "customerName"],
        having: Sequelize.literal(`COUNT(orderNo) > 1`),
        raw: true,
      });

      const customerMobiles = repeatedCustomers.map((c) => c.customerMobile);

      const orderDetails = await models.orders.findAll({
        attributes: [
          "orderNo",
          "customerName",
          "customerMobile",
          "paymentStatus",
          "orderStatus",
          "orderType",
          "amountPaid",
          "createdAt",
        ],
        where: {
          ...whereCondition,
          customerMobile: { [Op.in]: customerMobiles },
        },
        include: [{ model: models.stores, attributes: ["storeName"] }],
        order: [["customerMobile", "ASC"], ["createdAt", "DESC"]],
      });

      const repeatSaleSheet = workbook.addWorksheet("Repeat Sales");
      repeatSaleSheet.addRow([
        "Customer Name",
        "Mobile",
        "Order No",
        "Order Type",
        "Status",
        "Amount Paid",
        "Store",
        "Created At",
      ]);
      orderDetails.forEach((o) => {
        repeatSaleSheet.addRow([
          o.customerName,
          o.customerMobile,
          o.orderNo,
          o.orderType,
          o.orderStatus,
          o.amountPaid,
          o.store?.storeName || "",
          moment(o.createdAt).utcOffset("+05:30").format("YYYY-MM-DD HH:mm:ss"),
        ]);
      });
    }

    // === Customer Registration Sheet
    if (type === "CustomerReg" || !type) {
      const customers = await models.customers.findAll({
        where: { createdAt: tempCreatedAt },
        order: [["createdAt", "DESC"]],
      });

      const manageAddresses = await models.manageAddresses.findAll({
        attributes: [
          "fullAddress",
          "address",
          "latitude",
          "longitude",
          "city",
          "state",
          "country",
          "pin",
          "customerId",
        ],
        where: {
          isPrimary: "Yes",
          customerId: { [Op.in]: customers.map((c) => c.id) },
        },
      });

      const addressMap = manageAddresses.reduce((acc, address) => {
        acc[address.customerId] = address;
        return acc;
      }, {});

      const customerRegSheet = workbook.addWorksheet("Customer Registrations");
      customerRegSheet.addRow([
        "Customer ID",
        "Name",
        "Email",
        "Mobile",
        "Created At",
        "Full Address",
        "Address",
        "Latitude",
        "Longitude",
        "City",
        "State",
        "Country",
        "Pin Code",
      ]);

      customers.forEach((c) => {
        const address = addressMap[c.id] || {};
        customerRegSheet.addRow([
          c.id,
          c.fullName,
          c.email,
          c.mobile,
          moment(c.createdAt).utcOffset("+05:30").format("YYYY-MM-DD HH:mm:ss"),
          address.fullAddress || "",
          address.address || "",
          address.latitude || "",
          address.longitude || "",
          address.city || "",
          address.state || "",
          address.country || "",
          address.pin || "",
        ]);
      });
    }

    // === Orders / DITA / Delivery Orders Sheet
    if (["Orders", "DITA", "Delivery"].includes(type) || !type) {
      const orders = await models.orders.findAll({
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
        include: [{ model: models.stores, attributes: ["storeCode", "storeName"] }],
        order: [["createdAt", "DESC"]],
        raw: true,
      });

      const orderSheet = workbook.addWorksheet(
        type === "Orders"
          ? "Orders List"
          : type === "DITA"
          ? "DITA Orders"
          : "Delivery Orders"
      );

      orderSheet.addRow([
        "Order No",
        "Store Code",
        "Store Name",
        "Order Type",
        "Status",
        "Amount Paid",
        "Customer Name",
        "Mobile",
        "Created At",
      ]);

      orders
        .filter((o) => {
          if (type === "Orders") return true;
          if (type === "DITA") return ["Dinein", "Take-Away"].includes(o.orderType);
          if (type === "Delivery") return o.orderType === "Delivery";
        })
        .forEach((o) => {
          orderSheet.addRow([
            o.orderNo,
            o["store.storeCode"],
            o["store.storeName"],
            o.orderType,
            o.orderStatus,
            o.amountPaid,
            o.customerName,
            o.customerMobile,
            moment(o.createdAt).utcOffset("+05:30").format("YYYY-MM-DD HH:mm:ss"),
          ]);
        });
    }
    // === Store-wise DITA/Delivery Order Stats Sheet
    if (["storeWiseOrders"].includes(type) || !type) {
      const storeOrderStats = await models.orders.findAll({
        attributes: [
          "storeId",
          [Sequelize.col("store.storeCode"), "storeCode"],
          [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orders.orderType = 'Delivery' THEN 1 END`)), "deliveryCount"],
          [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orders.orderType IN ('Dinein', 'Take-Away') THEN 1 END`)), "ditaCount"],
          [Sequelize.fn("COUNT", Sequelize.literal(`CASE WHEN orders.orderType IN ('Delivery', 'Dinein', 'Take-Away') THEN 1 END`)), "totalCount"],
        ],
        where: whereCondition,
        include: [{
          model: models.stores,
          attributes: [],
          where: {
            status: "Yes",
            menuSyncSatus: "Done",
          }
        }],
        group: ["storeId", "store.storeCode"],
        raw: true,
      });

      const storeStatsSheet = workbook.addWorksheet("Store Wise Orders");
      storeStatsSheet.addRow(["Store Code", "Delivery Orders", "DITA Orders", "Total Orders"]);

      storeOrderStats.forEach(stat => {
        storeStatsSheet.addRow([
          stat.storeCode,
          stat.deliveryCount,
          stat.ditaCount,
          stat.totalCount,
        ]);
      });

      // Add Grand Total Row
      const totalDelivery = storeOrderStats.reduce((sum, s) => sum + parseInt(s.deliveryCount), 0);
      const totalDita = storeOrderStats.reduce((sum, s) => sum + parseInt(s.ditaCount), 0);
      const totalAll = storeOrderStats.reduce((sum, s) => sum + parseInt(s.totalCount), 0);

      storeStatsSheet.addRow([]);
      storeStatsSheet.addRow(["Grand Total", totalDelivery, totalDita, totalAll]);
    }


    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Report_${type || "All"}.xlsx`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Error exporting CSV:", error);
    req.flash("errors", "Something went wrong while exporting the CSV.");
    res.redirect("back");
  }
};


module.exports = {
  repeatedCustomerOrdersWithData,
  downloadCsvData,
};
