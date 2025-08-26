const sequelize = require("../../config/db.connection");
const models = require('../../models/index');
var { Sequelize, QueryTypes } = require("sequelize");
const Op = Sequelize.Op
const log = require("../../helpers/logErrorData");
const moment = require('moment');
const { paymentStatus } = require("../api/easypayController");

const dashboard = async (req, res) => {
console.log("4444444444444444444444444444");

    const { productDuration } = req.query;
    const fromDate = req.query.fromDate;
    const toDate = req.query.toDate;
    const dateRange = req.query.dateRange || 'today';
    let whereCondition = {};
    const offset = moment.duration({ hours: 5, minutes: 30 });
    let tempCreatedAt = null;
    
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

    try {
       
        const totalOrdersByClientAndDate = await models.orders.findAll({
            attributes: [
                [sequelize.col('store->client.id'), 'clientId'],
                [sequelize.col('store->client.name'), 'clientName'],
                [sequelize.fn('COUNT', sequelize.col('orders.id')), 'orderCount'],
            ],
            include: [
                {
                    model: models.stores,
                    attributes: [],
                    include: [
                        {
                            model: models.client,
                            attributes: ['name'],
                        },
                    ],
                },
            ],
            where: {
                paymentStatus: 'Done',
                createdAt: tempCreatedAt,
            },
            group: ['store->client.id'],
            raw: true,
        });

        const generateChartData = (queryResults) => {
            const dateLabel = `Week of ${moment().format('YYYY-MM-DD')}`;
            const clients = {};
            queryResults.forEach(({ clientId, clientName, orderCount }) => {
                if (!clients[clientId]) {
                    clients[clientId] = { name: clientName, totalOrders: 0 };
                }
                clients[clientId].totalOrders += parseInt(orderCount, 10);
            });

            return {
                categories: [dateLabel],
                seriesData: Object.entries(clients).map(([id, { name, totalOrders }]) => ({
                    name,
                    data: [totalOrders],
                })),
            };
        };

        const chartData = generateChartData(totalOrdersByClientAndDate);       
       
         const orderStatsToday = await models.orders.findAll({
            attributes: [
                [sequelize.fn('COUNT', sequelize.literal(`CASE WHEN paymentStatus = 'Done' THEN 1 END`)), 'totalOrdersToday'],
                [sequelize.fn('COUNT', sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderStatus IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered') THEN 1 END`)), 'successOrdersToday'],
                [sequelize.fn('COUNT', sequelize.literal(`CASE WHEN orderStatus = 'Cancelled' THEN 1 END`)), 'cancelOrdersToday'],
                [sequelize.fn('COUNT', sequelize.literal(`CASE WHEN orderStatus = 'Cancelled' AND orderType IN ('Dinein', 'Take-Away') THEN 1 END`)), 'cancelDitaOrdersToday'],
                [sequelize.fn('COUNT', sequelize.literal(`CASE WHEN orderStatus = 'Cancelled' AND orderType = 'Delivery' THEN 1 END`)), 'cancelDelOrdersToday'],
                [sequelize.fn('COUNT', sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderStatus NOT IN ('Order Being Prepared', 'Food Ready', 'Awaiting Pickup', 'dispatched', 'completed', 'Order Delivered', 'Cancelled') THEN 1 END`)), 'inProcessOrdersToday'],
                [sequelize.fn('COUNT', sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderType IN ('Dinein', 'Take-Away') AND orderStatus NOT IN ('cancelled', 'Cancelled') THEN 1 END`)), 'dineinOrderCount'],
                [sequelize.fn('COUNT', sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderType = 'Delivery' AND orderStatus NOT IN ('cancelled', 'Cancelled') THEN 1 END`)), 'deliveryOrderCount'],
                [sequelize.fn('SUM', sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderStatus NOT IN ('cancelled', 'Cancelled') THEN amountPaid ELSE 0 END`)), 'totalOrderAmount'],
            ],
            where: {
                createdAt: tempCreatedAt,
            },
            raw: true
        });
          
          console.log(orderStatsToday[0]);
          

        const customersCount = await models.customers.count({
            where: {
                createdAt: tempCreatedAt,   
            }
        });

        const stats = orderStatsToday[0];
       
        return res.render('admin/home/dashboard', {
            title: 'Dashboard',
            totalOrdersToday: stats.totalOrdersToday,
            successOrdersToday: stats.successOrdersToday,
            cancelOrdersToday: stats.cancelOrdersToday,
            cancelDitaOrdersToday: stats.cancelDitaOrdersToday,
            cancelDelOrdersToday: stats.cancelDelOrdersToday,
            inProcessOrdersToday: stats.inProcessOrdersToday,
            dineinOrderCount: stats.dineinOrderCount,
            deliveryOrderCount: stats.deliveryOrderCount,
            totalOrderAmount: stats.totalOrderAmount,
            customersCount, 
            chartData,
            productDuration,
            fromDate,
            toDate,
            dateRange,
            messages: req.flash('info'),
            errors: req.flash('errors'),
        });
    } catch (error) {
        await log.errorInformationLog(error, 'dashboardController/dashboard');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

function js_yyyy_mm_dd_hh_mm_ss() {
    now = new Date();
    year = "" + now.getFullYear();
    month = "" + (now.getMonth() + 1);
    if (month.length == 1) {
        month = "0" + month;
    }
    day = "" + now.getDate();
    if (day.length == 1) {
        day = "0" + day;
    }
    hour = "" + now.getHours();
    if (hour.length == 1) {
        hour = "0" + hour;
    }
    minute = "" + now.getMinutes();
    if (minute.length == 1) {
        minute = "0" + minute;
    }
    second = "" + now.getSeconds();
    if (second.length == 1) {
        second = "0" + second;
    }
    return year + "-" + month + "-" + day + "  00:00:00";
};

const formatDate = (date) => {
    const year = date.getFullYear()
    let month = date.getMonth() + 1
    let day = date.getDate()

    if (month < 10)
        month = `0${month}`
    if (day < 10)
        day = `0${day}`

    const hr = date.getHours()
    const min = date.getMinutes()
    const sec = date.getSeconds()

    const modifyDate = `${year}-${month}-${day} ${hr}:${min}:${sec}:000000`;
    return modifyDate
};

module.exports = {
    dashboard
};