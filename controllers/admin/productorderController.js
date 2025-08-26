const models = require('../../models/index');
const fs = require("fs");
const multiparty = require('multiparty');
const helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const Excel = require("exceljs");
const moment = require('moment');
const log = require("../../helpers/logErrorData");
const whatsappSMS = require('../../helpers/whatsappSms');
const ubPiper = require("../../helpers/ubPiper");
const mloyal = require("../../helpers/mloyal");
const deliveryPartner = require("../../helpers/deliveryPartner");
const sendSMS = require("../../helpers/sendSms")
const cartDataRemove = require("../../helpers/cartDataRemove");
var formidable = require('formidable');
const csv = require('fast-csv');
var imageHelper = require("../../helpers/uploadImage");
const razorPay = require("../../helpers/razorPay");
const checkRolePermission = require('../../helpers/checkPermission');
const sendEmail = require('../../helpers/sendMail');
const { chromium } = require('playwright');
const path = require('path');

const list = async function (req, res) {
    let column = req.query.column || 'id';
    let order = req.query.order || 'DESC';
    let pagesizes = req.query.pagesize || 50;
    let pageSize = parseInt(pagesizes);
    let page = req.params.page || 1;
    let search = req.query.searchText || '';
    let dateRange = req.query.dateRange || 'today';
    let brandIdsArr = Array.isArray(req.query.brandIds) ? req.query.brandIds : req.query.brandIds ? req.query.brandIds.split(',') : [];
    let storeIdsArr = Array.isArray(req.query.storeIds) ? req.query.storeIds : req.query.storeIds ? req.query.storeIds.split(',') : [];
    let orderStatus = req.query.orderStatus ? req.query.orderStatus : 'successOrder';
    let orderType;
    if (Array.isArray(req.query.orderType)) {
        orderType = req.query.orderType;
    } else if (typeof req.query.orderType === 'string') {
        orderType = req.query.orderType.split(',');
    } else {
        orderType = ['Delivery', 'Dinein', 'Take-Away'];
    }
    let searchStore = req.query.storeSearchText || '';

    try {
        let brandList = await models.client.findAll({ attributes: ['id', 'name'], where: { status: 'active' } });
        let storeDetails = [];
        let whereCondition = {};

        // Handle orderType filter dynamically
        // if (Array.isArray(orderType)) {
        whereCondition.orderType = { [Op.in]: orderType }; // Allow filtering by multiple order types
        // } else {
        //     whereCondition.orderType = orderType; // Single value filtering
        // }

        // Handle brandIds and storeIds dynamically
        if (storeIdsArr.length > 0) {
            whereCondition.storeId = { [Op.in]: storeIdsArr };
        }

        if (brandIdsArr.length > 0) {
            let storesForBrands = await models.stores.findAll({
                attributes: ['id'],
                where: { clientId: { [Op.in]: brandIdsArr } }
            });
            let storeIdsForBrands = storesForBrands.map(store => store.id);
            whereCondition.storeId = { [Op.in]: storeIdsForBrands };
        }

        if (orderStatus === 'successOrder') {
            whereCondition.paymentStatus = 'Done';
        } else if (orderStatus !== 'All') {
            whereCondition.orderStatus = orderStatus;
        }

        // Apply search filters dynamically
        if (search) {
            whereCondition[Op.or] = [
                { customerName: { [Op.like]: `%${search}%` } },
                { orderNo: { [Op.like]: `%${search}%` } },
                { orderStatus: { [Op.like]: `%${search}%` } },
                { paymentMethod: { [Op.like]: `%${search}%` } },
                { customerMobile: { [Op.like]: `%${search}%` } },
            ];
        }

        // Apply store search filter dynamically
        if (searchStore) {
            storeDetails = await models.stores.findAll({
                attributes: ['id', 'storeName'],
                where: {
                    storeName: { [Op.like]: `%${searchStore}%` }
                }
            });
        } else {
            storeDetails = await models.stores.findAll({
                attributes: ['id', 'storeName'],
                where: {}
            });
        }

        // Date range filtering
        const offset = moment.duration({ hours: 5, minutes: 30 });

        if (dateRange === 'today') {
            const todayStart = moment().startOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const todayEnd = moment().endOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [todayStart, todayEnd] };

        } else if (dateRange === 'yesterday') {
            const yesterdayStart = moment().subtract(1, 'days').startOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const yesterdayEnd = moment().subtract(1, 'days').endOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [yesterdayStart, yesterdayEnd] };

        } else if (dateRange === 'this week') {
            const weekStart = moment().startOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const weekEnd = moment().endOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [weekStart, weekEnd] };

        } else if (dateRange === 'last week') {
            const lastWeekStart = moment().subtract(1, 'weeks').startOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const lastWeekEnd = moment().subtract(1, 'weeks').endOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [lastWeekStart, lastWeekEnd] };

        } else if (dateRange === 'this month') {
            const monthStart = moment().startOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const monthEnd = moment().endOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [monthStart, monthEnd] };

        } else if (dateRange === 'last month') {
            const lastMonthStart = moment().subtract(1, 'months').startOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const lastMonthEnd = moment().subtract(1, 'months').endOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [lastMonthStart, lastMonthEnd] };
        }



        let orderList = await models.orders.findAll({
            where: whereCondition,
            order: [[column, order]],
            limit: pageSize,
            offset: (page - 1) * pageSize
        });

        let listCount = await models.orders.count({ where: whereCondition });

        let ordersArr = [];
        if (orderList.length > 0) {
            for (let k = 0; k < orderList.length; k++) {
                let currentStatus = "";
                let orderStatusDetails = await models.deliveryHistory.findOne({
                    where: { orderId: orderList[k].id, orderNo: orderList[k].orderNo }
                });

                if (orderStatusDetails && orderStatusDetails.taskId) {
                    let deliveryStatusHistory = await models.deliveryStatusHistory.findOne({
                        attributes: ['id', 'currentStatus'],
                        where: { taskId: orderStatusDetails.taskId },
                        order: [['id', 'DESC']]
                    });
                    if (deliveryStatusHistory) {
                        currentStatus = deliveryStatusHistory.currentStatus;
                    }
                }

                ordersArr.push({
                    "id": orderList[k].id,
                    "orderNo": orderList[k].orderNo,
                    "customerName": orderList[k].customerName,
                    "orderStatus": orderList[k].orderStatus,
                    "paymentStatus": orderList[k].paymentStatus,
                    "paymentMethod": orderList[k].paymentMethod,
                    "grandTotal": orderList[k].grandTotal,
                    "orderType": orderList[k].orderType,
                    "createdAt": moment(orderList[k].createdAt).format('DD MMM YYYY HH:mm:ss'),
                    "platform": orderList[k].platform,
                    "customerMobile": orderList[k].customerMobile,
                    "assignedDeliveryPartner": orderList[k].assignedDeliveryPartner,
                    "deliveryPartnerName": orderList[k].deliveryPartnerName,
                    "currentStatus": currentStatus,
                });
            }
        }

        let pageCount = Math.ceil(listCount / pageSize);

        return res.render('admin/orders/list', {
            title: 'Order History',
            arrData: ordersArr,
            listCount: listCount,
            brandList: brandList,
            selectedBrand: brandIdsArr,
            storeDetails: storeDetails,
            selectedStore: storeIdsArr,
            selectedOrderStatus: orderStatus !== '' ? orderStatus : 'All',
            selectedOrderType: Array.isArray(orderType) ? orderType : [orderType],
            pageCount: pageCount,
            columnName: column,
            orderType: order,
            searchStore: searchStore,
            searchItem: search,
            dateRange: dateRange,
            pageSize: pageSize,
            adminbaseurl: req.app.locals.adminbaseurl,
            currentPage: parseInt(page),
            messages: req.flash('info'),
            errors: req.flash('errors'),
        });
    } catch (error) {
        console.error(error);
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const view = async function (req, res) {
    try {
        var id = req.body.id;
        var currPage = req.query.currentPage ? req.query.currentPage : 0;
        var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;

        let orderDetails = await models.orders.findOne({
            where: {
                id: id,
            },
            limit: limit,
            offset: currPage * limit
        });

        res.json({ orderDetails });
    } catch (error) {
        console.error(error);
        await log.errorInformationLog(error, 'customerController/view');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const vieworderdetails = async function (req, res) {
    const id = req.params.id;

    try {
        // Fetch order details including related store and client details
        var orderDetails = await models.orders.findOne({
            where: { id: id },
            include: [{
                model: models.stores,
                attributes: ['clientId', 'storeOwner', 'storeCode', 'storeName', 'email', 'logo', 'address'],
                include: [{
                    model: models.client,
                    attributes: ['name', 'image']
                }]
            }]
        });

        // Fetch client image URL
        var imageUrl = '';
        var image = '';
        if (orderDetails.store.client.image && orderDetails.store.client.image !== '') {
            imageUrl = await imageHelper.getUrl(orderDetails.store.client.image);
            if (imageUrl) {
                image = imageUrl;
            }
        }

        // Fetch store logo URL
        var storeImageUrl = '';
        var storeImage = '';
        if (orderDetails.store.logo && orderDetails.store.logo !== '') {
            storeImageUrl = await imageHelper.getUrl(orderDetails.store.logo);
            if (storeImageUrl) {
                storeImage = storeImageUrl;
            }
        }

        if (orderDetails) {
            // Fetch order items details
            let orderItemDetails = await models.orderItems.findAll({
                where: { orderId: id }
            });

            // Fetch customer details
            let customerDetails = await models.customers.findOne({
                attributes: ['id', 'image'],
                where: { id: orderDetails.customerId }
            });

            // Prepare products array
            let productsArr = [];
            for (let i = 0; i < orderItemDetails.length; i++) {
                let productDetails = await models.products.findOne({
                    where: {
                        title: orderItemDetails[i].name,
                        storeId: orderDetails.storeId
                    }
                });

                let storeDetails = orderDetails.store;
                let brandDetails = storeDetails.client;

                productsArr.push({
                    id: orderItemDetails[i].id,
                    storeId: orderItemDetails[i].storeId,
                    orderId: orderItemDetails[i].orderId,
                    productId: orderItemDetails[i].productId,
                    name: orderItemDetails[i].name,
                    description: orderItemDetails[i].description,
                    qty: orderItemDetails[i].qty,
                    price: orderItemDetails[i].price,
                    gst: orderItemDetails[i].gst,
                    gstAmount: orderItemDetails[i].gstAmount,
                    shippingAmount: orderItemDetails[i].shippingAmount,
                    totalPrice: orderItemDetails[i].totalPrice,
                    brandName: brandDetails ? brandDetails.name : "",
                    vendorName: storeDetails ? storeDetails.storeOwner : "",
                    vendorEmail: storeDetails ? storeDetails.email : "",
                    storeName: storeDetails ? storeDetails.storeName : "",
                    productImageDetails: productDetails && productDetails.upImageUrl ? productDetails.upImageUrl : `${req.app.locals.adminbaseurl}noimage.png`,
                });
            }

            // Fetch delivery or non-delivery status history
            const orderStatusHist = await models.orderStatusHistory.findAll({
                where: { orderId: orderDetails.id },
                order: [['createdAt', 'ASC']]
            });

            // Filter out duplicates based on orderStatus
            const distinctOrderStatusHist = [];
            const seenStatuses = new Set();

            orderStatusHist.forEach(status => {
                if (!seenStatuses.has(status.orderStatus)) {
                    seenStatuses.add(status.orderStatus);
                    distinctOrderStatusHist.push(status);
                }
            });

            let deliveryStatusArr = [];
            if (orderDetails.orderType == 'Delivery') {
                for (let j = 0; j < distinctOrderStatusHist.length; j++) {
                    let deliveryStatusDetails = await models.deliveryHistory.findOne({
                        where: {
                            orderId: distinctOrderStatusHist[j].orderId
                        }
                    });
                    let statusDetails = {
                        status: distinctOrderStatusHist[j].orderStatus,
                        date: distinctOrderStatusHist[j].createdAt,
                        deliveryStatus: [] // Initialize as empty by default
                    };

                    if (distinctOrderStatusHist[j].orderStatus == 'Placed') {
                        let placedStatusDetails = {
                            status: distinctOrderStatusHist[j].orderStatus,
                            date: distinctOrderStatusHist[j].createdAt,
                            deliveryStatus: [{ currentStatus: 'Payment Successfull', updatedAt: distinctOrderStatusHist[j].createdAt }]
                        };
                        statusDetails = placedStatusDetails;
                    }
                    if (distinctOrderStatusHist[j].orderStatus == 'Order Being Prepared') {
                        if (deliveryStatusDetails) {
                            var deliveryHistStatus = await models.deliveryStatusHistory.findAll({
                                where: {
                                    taskId: deliveryStatusDetails.taskId,
                                    currentStatus: 'Looking For Delivery Partner'
                                },
                                order: [['createdAt', 'ASC']]
                            });
                        }
                        statusDetails.deliveryStatus = deliveryHistStatus;
                    }
                    if (distinctOrderStatusHist[j].orderStatus == 'Awaiting Pickup') {
                        if (deliveryStatusDetails) {
                            var deliveryHistStatus = await models.deliveryStatusHistory.findAll({
                                where: {
                                    taskId: deliveryStatusDetails.taskId,
                                    currentStatus: {
                                        [Op.notIn]: [
                                            'Pending', 'Start For Delivery', 'Reached For Delivery', 'Delivered'

                                        ]
                                    }
                                },
                                order: [['createdAt', 'ASC']]
                            });
                        }
                        statusDetails.deliveryStatus = deliveryHistStatus;
                    }
                    if (distinctOrderStatusHist[j].orderStatus == 'Out For Delivery') {
                        if (deliveryStatusDetails) {
                            var deliveryHistStatus = await models.deliveryStatusHistory.findAll({
                                where: {
                                    taskId: deliveryStatusDetails.taskId,
                                    currentStatus: {
                                        [Op.in]: [
                                            'Start For Delivery', 'Reached For Delivery'
                                        ]
                                    }
                                },
                                order: [['createdAt', 'ASC']]
                            });
                        }
                        statusDetails.deliveryStatus = deliveryHistStatus;
                    }
                    if (distinctOrderStatusHist[j].orderStatus == 'Order Delivered') {
                        if (deliveryStatusDetails) {
                            var deliveryHistStatus = await models.deliveryStatusHistory.findAll({
                                where: {
                                    taskId: deliveryStatusDetails.taskId,
                                    currentStatus: {
                                        [Op.in]: [
                                            'Delivered'
                                        ]
                                    }
                                },
                                order: [['createdAt', 'ASC']]
                            });
                        }
                        statusDetails.deliveryStatus = deliveryHistStatus;
                    }
                    deliveryStatusArr.push(statusDetails);
                }
            } else {
                for (let k = 0; k < distinctOrderStatusHist.length; k++) {
                    let statusDetails = {
                        status: distinctOrderStatusHist[k].orderStatus,
                        date: distinctOrderStatusHist[k].createdAt,
                        deliveryStatus: [] // Initialize as empty by default
                    };
                    deliveryStatusArr.push(statusDetails);
                }
            }

            // Fetch loyalty points if applicable
            let pointDetails = '';
            if (orderDetails.mloyalApplyPointId) {
                pointDetails = await models.mloyalApplyPoints.findOne({ where: { id: orderDetails.mloyalApplyPointId } });
            }

            // Render the order details page
            return res.render('admin/orders/viewdetails', {
                title: 'Order Details',
                arrData: orderDetails,
                productsArr: productsArr,
                orderStatusHist: distinctOrderStatusHist,
                deliveryStatusArr: deliveryStatusArr,
                mloyalApplyPoints: pointDetails ? pointDetails.points : 0.00,
                customerImage: customerDetails ? customerDetails.image : `${req.app.locals.adminbaseurl}noimage.png`,
                storeImages: storeImage,
                brandImage: image,
                helper: helper,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productorderController/vieworderdetails');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const viewstatusdetails = async function (req, res) {
    var orderId = req.params.orderId;
    var orderNo = req.params.orderNo;
    try {
        var orderDetails = await models.orders.findOne({
            attributes: ['id', 'assignedDeliveryPartner', 'deliveryPartnerName'],
            where: {
                id: orderId
            }
        });
        var orderStatusDetails = await models.deliveryHistory.findOne({
            where: {
                orderId: orderId,
                orderNo: orderNo
            }
        });
        let orderStatusHistory = [];
        if (orderStatusDetails && orderStatusDetails.taskId && orderStatusDetails.taskId != null) {
            orderStatusHistory = await models.deliveryStatusHistory.findAll({
                where: {
                    taskId: orderStatusDetails.taskId
                }, order: [['createdAt', 'DESC']]
            });
        }
        if (orderStatusHistory.length > 0) {
            return res.render('admin/orders/vieworderstatus', {
                title: 'View Status',
                arrData: orderStatusHistory,
                helper: helper,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            return res.render('admin/orders/vieworderstatus', {
                title: 'View Status',
                arrData: [],
                helper: helper,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productorderController/viewstatusdetails');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const updateStatus = async function (req, res, next) {
    var sessionStoreId = req.session.user.storeId;
    var sessionUserId = req.session.user.id;
    var role = req.session.role;
    try {

        var userPermission = false;
        if (role == 'superAdmin') {
            userPermission = true;
        } else {
            userPermission = !!req.session.permissions.find(permission => {
                return permission === 'Products Order'
            })
        }
        if (userPermission == false) {
            req.flash('errors', 'Contact Your administrator for permission');
            res.redirect('/admin/dashboard');
        } else {
            var form = new multiparty.Form();
            form.parse(req, function (err, fields, files) {
                var status = fields.status[0];
                var comment = fields.comment[0];
                var id = fields.updateId[0];
                var productId = fields.productId[0];

                if (status != '' && comment != '') {
                    if (status == 'Shipping') {
                        models.orderItems.update({
                            courierAwbNo: fields.awbNo[0],
                            courierWebsiteLink: fields.courierLink[0],
                            courierContactNo: fields.contactNo[0],
                            expectedDeliveryInDays: fields.expectedDelivery[0],
                            storeId: sessionUserId,
                            createdBy: sessionUserId
                        }, {
                            where: { orderId: id, productId: productId, storeId: sessionStoreId }
                        })
                    }
                    models.orderStatusHistory.create({
                        orderStatus: status,
                        orderId: id,
                        productId: productId,
                        message: comment,
                        storeId: sessionStoreId,
                        createdBy: sessionUserId
                    }).then(function (value) {
                        if (value) {
                            req.flash('info', 'Successfully Status Created');
                            return res.redirect('back');
                        }
                    }).catch(function (error) {
                        console.log(error);
                        req.flash('errors', 'Somethings went wrong');
                    });
                } else {
                    req.flash('errors', 'Please fill the required fields.')
                    return res.redirect('back')
                }
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productorderController/updateStatus');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const createInvoice = async function (req, res) {
    try {
        var id = req.params.id;
        var templateHtml = "";

        var role = req.session.role;
        var userPermission = false;
        if (role == 'superAdmin') {
            userPermission = true;
        } else {
            userPermission = !!req.session.permissions.find(permission => {
                return permission === 'Products Order'
            })
        }
        if (userPermission == false) {
            req.flash('errors', 'Contact Your administrator for permission');
            res.redirect('/admin/dashboard');
        } else {
            var orderDetails = await models.orders.findOne({ where: { id: id } });
            let orderItemDetails = await models.orderItems.findAll({ where: { orderId: orderDetails.id } });
            var storeDetails = await models.stores.findOne({ where: { id: orderDetails.storeId } });
            var trData = `<tbody style="width: 100%;">`

            for (var i = 0; i < orderItemDetails.length; i++) {
                var addonsDetails = await models.orderAddons.findAll({ where: { orderItemId: orderItemDetails[i].id, orderId: orderDetails.id } });
                trData += `<tr>
                <td
                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                    ${orderItemDetails[i].name}</td>
                <td
                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                    ₹${orderItemDetails[i].originalPrice}</td>
                <td
                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                    ${orderItemDetails[i].qty}</td>
                <td
                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                    ₹${(Number(orderItemDetails[i].price) * Number(orderItemDetails[i].qty)).toFixed(2)}</td>
            </tr>`
                if (addonsDetails.length > 0) {
                    for (var io = 0; io < addonsDetails.length; io++) {
                        var addonProductDetails = await models.products.findOne({ where: { id: addonsDetails[io].productId } });
                        trData += `<tr>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ${addonsDetails[io].title}</td>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ₹${addonsDetails[io].price}</td>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            1</td>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ₹${addonsDetails[io].price}</td>
                    </tr>`
                    }
                }
            }
            trData += `</tbody>`

            var imageUrl = 'data:image/png;base64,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'

            html1 = `<!DOCTYPE html>
        <html lang="en">
        
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Document</title>
        </head>
        
        <body>
            <section style="background-color: #fff;">
                <div
                    style="width: 20cm; height: 26cm; background-color: #fff; margin-top:10px; margin: auto; box-shadow: 0px 3px 15px rgb(0 0 0 / 10%); padding: 15px;">
                    <div id="prt" style="background-color: #fff; padding: 0;">
                        <table cellspacing="0" cellpadding="0"
                            style="font-family: 'Roboto', sans-serif !important; width: 100%; ">
                            <tbody style="border: solid 1px #ddd; vertical-align: top;">
                                <tr>
                                    <td>
                                        <table cellspacing="0" cellpadding="0" style="width: 100%;">
                                            <tbody>
                                                <tr style="margin: 0 auto;">
                                                    <td style="text-align: center;" colspan="2">
                                                        <img style="width: 100px;"
                                                            src="${imageUrl}" alt="image">
                                                    </td>
                                                    <td>
                                                        <p
                                                            style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 9px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                            Order Number: #${orderDetails.orderNo}</p>
                                                        <p
                                                            style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 9px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                            Invoice Number: INV-WOWMOMO-SUUNTO-0001</p>
                                                        <p
                                                            style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 9px; font-weight: normal; line-height: 12px; color: #333;">
                                                            Order Date: ${moment(orderDetails.createdAt).format('DD-MM-YYYY')}</p>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td colspan="3" style="text-align: center;">
                                                        <h3 style="font-size: 12px;
                                                            font-weight: bold;
                                                            color: #333;
                                                            background-color: #ddd;
                                                            font-family: 'Roboto', sans-serif !important;
                                                            padding: 5px 0;
                                                            margin: 10px 0;
                                                            margin-bottom: 5px;">Tax Invoice</h3>
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                        <table cellspacing="0" cellpadding="0"
                                            style="border-bottom: solid 1px #ddd; padding-bottom: 10px;">
                                            <tbody>
                                                <tr>
                                                    <td
                                                        style="width: 33%; padding: 10px; padding-bottom: 0; vertical-align: top;">
                                                        <h4
                                                            style="font-size: 10px; line-height: 18px; font-family: 'Roboto', sans-serif !important; font-weight: 500; margin: 0; margin-bottom: 3px;">
                                                            Sold By:</h4>
                                                        <p
                                                            style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: bold; line-height: 12px; color: #333;">
                                                           ${storeDetails.storeName}</p>
                                                        <p
                                                            style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                            ${storeDetails.address}
                                                        </p>
                                                        <p
                                                            style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                            <b>Email:</b> ${storeDetails.email}
                                                        </p>
                                                        <p
                                                            style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                            <b>GSTIN:</b>
                                                        </p>
                                                    </td>
                                                    <td
                                                        style="width: 33%; padding: 10px; padding-bottom: 0; vertical-align: top;">
                                                        <h4
                                                            style="font-size: 10px; line-height: 18px; font-family: 'Roboto', sans-serif !important; font-weight: 500; margin: 0; margin-bottom: 3px;">
                                                            Delivery Address:</h4>
                                                        <p
                                                            style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: bold; line-height: 12px; color: #333;">
                                                            ${orderDetails.customerName}</p>
                                                        <p
                                                            style="font-family: 'Roboto', sans-serif !important; font-size: 8px; font-weight: normal; line-height: 16px; color: #333; margin: 0; margin-bottom: 5px; word-break: break-word;">
                                                            ${orderDetails.customerEmail}
                                                            ${orderDetails.shippingAddress}
                                                            ${orderDetails.shippingState},
                                                            ${orderDetails.shippingCity},
                                                            ${orderDetails.shippingPin}
                                                        </p>
                                                        <p
                                                            style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 2px; color: #333;">
                                                            <b>Phone:</b> ${orderDetails.customerMobile}
                                                        </p>
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                        <table cellspacing="0" cellpadding="0" style="width: 100%;">
                                            <tbody>
                                                <tr>
                                                    <td style="padding: 10px; padding-bottom: 0;">
                                                        <table style="width: 100%; border-collapse: collapse;">
                                                            <thead style="width: 100%;">
                                                                <tr>
                                                                    <th
                                                                        style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                        Item</th>
                                                                    <th
                                                                        style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                        Unit Price</th>
                                                                    <th
                                                                        style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                        Qty</th>
                                                                    <th
                                                                        style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                        Total</th>
                                                                </tr>
                                                            </thead>
                                                           ${trData}
                                                        </table>
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                        <table cellspacing="0" cellpadding="0"
                                            style="width: 100%; border-bottom: solid 1px #ddd;">
                                            <tr>
                                                <td style="padding: 10px;">
                                                    <p
                                                        style="font-family: 'Roboto', sans-serif !important; font-size: 7px; font-weight: normal; line-height: 14px; color: #333; margin: 0;">
                                                        <b style="display: block; font-weight: 500 !important;">NOTICE:</b>
                                                        The goods sold are intended for end-user consumption and not for
                                                        re-sale.
                                                    </p>
                                                </td>
                                                <td style="padding: 10px; text-align: right;">
                                                    <p
                                                        style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: normal; color: #333; margin: 0; margin-bottom: 5px;">
                                                        Delivery Charges: ₹ ${orderDetails.shippingAmount == null ? 0 : orderDetails.shippingAmount}</p>
                                                    <p
                                                        style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: normal; color: #333; margin: 0; margin-bottom: 5px;">
                                                        GST: ₹ ${orderDetails.tax == null ? 0 : orderDetails.tax}</p>
                                                    <p
                                                        style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: normal; color: #333; margin: 0; margin-bottom: 5px;">
                                                        Packaging Charges: ₹ ${orderDetails.charge == null ? 0 : orderDetails.charge}</p>
                                                    <p
                                                        style="font-size: 10px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0;">
                                                        Sub Total: ₹${((Number(orderDetails.grandTotal) + (orderDetails.couponAmount == null ? 0 : Number(orderDetails.couponAmount))).toFixed(2))}</p>
                                                </td>
                                            </tr>
                                        </table>
                                        <table cellspacing="0" cellpadding="0" style="width: 100%;">
                                            <tbody>
                                                <tr>
                                                    <td colspan="3" style="text-align: center;">
                                                        <h3 style="font-size: 9px;
                                                        font-weight: bold;
                                                        color: #333;
                                                        background-color: #ddd;
                                                        font-family: 'Roboto', sans-serif !important;
                                                        padding: 8px 0;
                                                        margin: 10px 0;
                                                        margin-bottom: 5px;">Order Information</h3>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td style="padding: 10px;">
                                                        <p
                                                            style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0; margin-bottom: 5px;">
                                                            Payment Method:  ${orderDetails.paymentMethod}</p>
                                                        <p
                                                            style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0; margin-bottom: 5px;">
                                                            Order Number: #${orderDetails.orderNo}</p>
                                                        <p
                                                            style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0; margin-bottom: 5px;">
                                                            Order Date: ${moment(orderDetails.createdAt).format('DD-MM-YYYY')}</p>
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                        <table cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse;">
                                            <tbody>
                                                <tr>
                                                    <td
                                                        style="text-align: right; font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                        Product Item Total:</td>
                                                    <td
                                                        style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                        ₹ ${((Number(orderDetails.grandTotal) + (orderDetails.couponAmount == null ? 0 : Number(orderDetails.couponAmount))).toFixed(2))}</td>
                                                </tr>                                                
                                                <tr>
                                                    <td
                                                        style="text-align: right; font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                        Coupon Discount: (Coupon Code: ${orderDetails.couponCode == null ? '' : orderDetails.couponCode})</td>
                                                    <td
                                                        style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                        - ₹ ${orderDetails.couponAmount == null ? 0 : orderDetails.couponAmount}</td>
                                                </tr>
                                                <tr>
                                                    <td
                                                        style="text-align: right; font-size: 8px; font-weight: bold; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                        Grand Total:</td>
                                                    <td
                                                        style="font-size: 8px; font-weight: bold; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                        ${orderDetails.grandTotal}</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                        <table cellspacing="0" cellpadding="0" style="width: 100%; border-top: solid 1px #ddd; margin-top: 20px; padding-top: 5px;">
                                            <tbody>
                                                <tr>
                                                    <td style="text-align: center; font-family: 'Roboto', sans-serif !important; font-size: 7px; font-weight: normal; color: #333;">Invoice was created on a computer and is valid without the signature and seal.</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <div style="page-break-after: always;"></div>
                </div>
            </section>
        </body>
        
        </html>`;
            templateHtml += html1;
            const dateTime = new Date();
            const nameDateTime = `${dateTime.getDate()}-${dateTime.getMonth() + 1}-${dateTime.getFullYear()}_${dateTime.getTime()}`;
            const fileName = `Invoice${nameDateTime}.pdf`;

            const directory = path.join(__dirname, '../../public/admin/pdf');
            if (!fs.existsSync(directory)) {
                helper.createDirectory('public/admin/pdf/');
            }

            const filePath = path.join(directory, fileName);
            const browser = await chromium.launch({ headless: true });
            const page = await browser.newPage();

            await page.setContent(templateHtml, {
                waitUntil: 'domcontentloaded'
            });
            await page.pdf({
                path: filePath,
                format: 'A4',
                printBackground: true
            });

            await browser.close();
            await models.orders.update(
                { invoiceNo: fileName },
                { where: { id: id } }
            );
            return res.download(filePath);
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productorderController/createInvoice');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const updatePaymentStatus = async function (req, res) {
    try {
        const orderId = req.body.updateId;

        var orderDetails = await models.orders.findOne({
            attributes: ["id", "storeId", "customerId", "orderNo", "orderType", "platform", "grandTotal", "customerName", "customerMobile", "couponCode", "mloyalApplyPointId"],
            where: {
                id: orderId
            }
        });

        await genarateInvoice(orderId);
        let integrationCheck = await models.integration.findOne({ where: { slug: 'push-order-to-urbanpiper' } });
        if (integrationCheck && integrationCheck.status == 'Active') {
            await ubPiper.pushOrderData(orderId, orderDetails.storeId);
        }

        let templateId = '1707168691550055808';
        let message = `Wow! Eats: Your order is accepted! We're preparing your delicious meal. Sit tight!`
        let countryCode = '91'
        await sendSMS(countryCode, orderDetails.customerMobile, templateId, message);
        await whatsappSMS.storeAcceptTheOrderSms(orderDetails.customerMobile, orderDetails.customerName);
        await cartDataRemove.itemRemove(orderId);
        await models.orders.update({
            paymentStatus: 'Done',
            paymentDateTime: new Date()
        }, { where: { id: orderId } });
        if (orderDetails.orderType == 'Delivery') {
            await deliveryPartner.checkAvailablePartner(orderId);
        }
        if (orderDetails.couponCode && orderDetails.couponCode != '' && orderDetails.couponCode != null) {
            const mloyalApply = await models.mloyalApply.findOne({ where: { storeId: orderDetails.storeId, customerId: orderDetails.customerId, coupon: orderDetails.couponCode, status: "Not Executed" } });
            if (mloyalApply) {
                if (mloyalApply.brandVisitCoupon == 'brandVisitCoupon') {
                    await models.brandVisitCoupon.update({
                        status: 'Redeem',
                    }, { where: { couponCode: mloyalApply.coupon, customerId: orderDetails.customerId } });
                } else if (mloyalApply.validateFrom == 'staticCoupon') {
                    await models.couponCode.update({
                        status: 'Redeem',
                    }, { where: { couponCode: mloyalApply.coupon } });
                }
                await models.mloyalApply.update({
                    status: 'Executed',
                }, { where: { id: mloyalApply.id } });
            }
        };
        if (orderDetails.mloyalApplyPointId && orderDetails.mloyalApplyPointId != '' && orderDetails.mloyalApplyPointId != null) {
            const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { id: orderDetails.mloyalApplyPointId, status: "Not Executed" } });
            if (mloyalApplyPoints) {
                await models.mloyalApplyPoints.update({
                    status: 'Executed',
                }, { where: { id: mloyalApplyPoints.id } });
            }
        };

        req.flash('info', 'Successfully payment status updated');
        return res.redirect('/admin/productorders/vieworderdetails/' + orderId);
    } catch (error) {
        await log.errorInformationLog(error, 'productorderController/updatePaymentStatus');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const orderListAjax = async function (req, res) {
    let column = req.query.column || 'id';
    let order = req.query.order || 'DESC';
    let pagesizes = req.query.pagesize || 50;
    let pageSize = parseInt(pagesizes);
    let page = req.params.page || 1;
    let search = req.query.searchText ? req.query.searchText : '';
    let dateRange = req.query.dateRange ? req.query.dateRange : 'today';
    const role = req.session.role;
    const permission = req.session.rolePermissions;
    let brandIdsArr = Array.isArray(req.query.brandIds) ? req.query.brandIds : req.query.brandIds ? req.query.brandIds.split(',') : [];
    let storeIdsArr = Array.isArray(req.query.storeIds) ? req.query.storeIds : req.query.storeIds ? req.query.storeIds.split(',') : [];
    let orderStatus = req.query.orderStatus ? req.query.orderStatus : 'successOrder';
    let orderType;
    if (Array.isArray(req.query.orderType)) {
        orderType = req.query.orderType;
    } else if (typeof req.query.orderType === 'string') {
        orderType = req.query.orderType.split(',');
    } else {
        orderType = ['Delivery', 'Dinein', 'Take-Away'];
    }
    let searchStore = req.query.storeSearchText ? req.query.storeSearchText : '';

    try {
        let brandList = await models.client.findAll({ attributes: ['id', 'name'], where: { status: 'active' } });
        let storeDetails = [];
        let whereCondition = {};

        // Handle orderType filter dynamically
        // if (Array.isArray(orderType)) {
        whereCondition.orderType = { [Op.in]: orderType }; // Allow filtering by multiple order types
        // } else {
        //     whereCondition.orderType = orderType; // Single value filtering
        // }

        // Handle brandIds and storeIds dynamically
        if (storeIdsArr.length > 0) {
            whereCondition.storeId = { [Op.in]: storeIdsArr };
        }

        if (brandIdsArr.length > 0) {
            let storesForBrands = await models.stores.findAll({
                attributes: ['id'],
                where: { clientId: { [Op.in]: brandIdsArr } }
            });
            let storeIdsForBrands = storesForBrands.map(store => store.id);
            whereCondition.storeId = { [Op.in]: storeIdsForBrands };
        }

        if (orderStatus === 'successOrder') {
            whereCondition.paymentStatus = 'Done';
        } else if (orderStatus !== 'All') {
            whereCondition.orderStatus = orderStatus;
        }

        // Apply search filters dynamically
        if (search) {
            whereCondition[Op.or] = [
                { customerName: { [Op.like]: `%${search}%` } },
                { orderNo: { [Op.like]: `%${search}%` } },
                { orderStatus: { [Op.like]: `%${search}%` } },
                { paymentMethod: { [Op.like]: `%${search}%` } },
                { customerMobile: { [Op.like]: `%${search}%` } },
            ];
        }

        // Apply store search filter dynamically
        if (searchStore) {
            storeDetails = await models.stores.findAll({
                attributes: ['id', 'storeName'],
                where: {
                    storeName: { [Op.like]: `%${searchStore}%` }
                }
            });
        } else {
            storeDetails = await models.stores.findAll({
                attributes: ['id', 'storeName'],
                where: {}
            });
        }
        let viewDetails = false;
        let RiderStatus = false;
        let cancleOrder = false;
        let riderPush = false;
        let pushBillingData = false;
        let invoice = false;

        if (role == 'superAdmin') {
            viewDetails = true;
            RiderStatus = true;
            cancleOrder = true;
            riderPush = true;
            pushBillingData = true;
            invoice = true;
        } else {
            const permissionStr = JSON.stringify(permission);

            if (await checkRolePermission(permissionStr, 2, 5)) {
                viewDetails = true;
            }
            if (await checkRolePermission(permissionStr, 2, 6)) {
                RiderStatus = true;
            }
            if (await checkRolePermission(permissionStr, 2, 7)) {
                cancleOrder = true;
            }
            if (await checkRolePermission(permissionStr, 2, 8)) {
                riderPush = true;
            }
            if (await checkRolePermission(permissionStr, 2, 9)) {
                pushBillingData = true;
            }
            if (await checkRolePermission(permissionStr, 2, 10)) {
                invoice = true;
            }
        }

        // Date range filtering
        const offset = moment.duration({ hours: 5, minutes: 30 });

        if (dateRange === 'today') {
            const todayStart = moment().startOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const todayEnd = moment().endOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [todayStart, todayEnd] };

        } else if (dateRange === 'yesterday') {
            const yesterdayStart = moment().subtract(1, 'days').startOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const yesterdayEnd = moment().subtract(1, 'days').endOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [yesterdayStart, yesterdayEnd] };

        } else if (dateRange === 'this week') {
            const weekStart = moment().startOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const weekEnd = moment().endOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [weekStart, weekEnd] };

        } else if (dateRange === 'last week') {
            const lastWeekStart = moment().subtract(1, 'weeks').startOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const lastWeekEnd = moment().subtract(1, 'weeks').endOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [lastWeekStart, lastWeekEnd] };

        } else if (dateRange === 'this month') {
            const monthStart = moment().startOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const monthEnd = moment().endOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [monthStart, monthEnd] };

        } else if (dateRange === 'last month') {
            const lastMonthStart = moment().subtract(1, 'months').startOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const lastMonthEnd = moment().subtract(1, 'months').endOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [lastMonthStart, lastMonthEnd] };
        }


        console.log("tttttttttttttt44444" + dateRange);

        let orderList = await models.orders.findAll({
            where: whereCondition,
            order: [[column, order]],
            limit: pageSize,
            offset: (page - 1) * pageSize
        });

        let listCount = await models.orders.count({ where: whereCondition });

        let ordersArr = [];
        if (orderList.length > 0) {
            for (let k = 0; k < orderList.length; k++) {
                let currentStatus = "";
                let orderStatusDetails = await models.deliveryHistory.findOne({
                    where: { orderId: orderList[k].id, orderNo: orderList[k].orderNo }
                });

                if (orderStatusDetails && orderStatusDetails.taskId) {
                    let deliveryStatusHistory = await models.deliveryStatusHistory.findOne({
                        attributes: ['id', 'currentStatus'],
                        where: { taskId: orderStatusDetails.taskId },
                        order: [['id', 'DESC']]
                    });
                    if (deliveryStatusHistory) {
                        currentStatus = deliveryStatusHistory.currentStatus;
                    }
                }
                ordersArr.push({
                    "id": orderList[k].id,
                    "orderNo": orderList[k].orderNo,
                    "customerName": orderList[k].customerName,
                    "orderStatus": orderList[k].orderStatus,
                    "paymentStatus": orderList[k].paymentStatus,
                    "paymentMethod": orderList[k].paymentMethod,
                    "grandTotal": orderList[k].grandTotal,
                    "orderType": orderList[k].orderType,
                    "createdAt": moment(orderList[k].createdAt).format('DD MMM YYYY HH:mm:ss'),
                    "platform": orderList[k].platform,
                    "customerMobile": orderList[k].customerMobile,
                    "assignedDeliveryPartner": orderList[k].assignedDeliveryPartner,
                    "deliveryPartnerName": orderList[k].deliveryPartnerName,
                    "currentStatus": currentStatus,
                });
            }
        }

        let pageCount = Math.ceil(listCount / pageSize);

        let dataObject = {
            title: 'Order History',
            arrData: ordersArr,
            listCount: listCount,
            brandList: brandList,
            selectedBrand: brandIdsArr,
            storeDetails: storeDetails,
            selectedStore: storeIdsArr,
            selectedOrderStatus: orderStatus !== '' ? orderStatus : 'All',
            selectedOrderType: Array.isArray(orderType) ? orderType : [orderType],
            viewDetails,
            RiderStatus,
            cancleOrder,
            riderPush,
            pushBillingData,
            invoice,
            role,
            pageCount: pageCount,
            columnName: column,
            orderType: order,
            searchStore: searchStore,
            searchItem: search,
            dateRange: dateRange,
            pageSize: pageSize,
            adminbaseurl: req.app.locals.adminbaseurl,
            currentPage: parseInt(page),
            messages: req.flash('info'),
            errors: req.flash('errors'),
        };

        res.status(200).json({ dataList: dataObject });
    } catch (error) {
        console.error(error);
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const cancelOrder = async function (req, res) {
    let sessionUserId = req.session.user.id;
    var currPage = req.query.currentPage ? req.query.currentPage : 1;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 50;

    try {
        let form = new multiparty.Form();

        form.parse(req, async function (err, fields, files) {
            const orderId = fields.updateId[0] || null
            const reason = fields.cancleReason[0];
            const paymentMode = fields.paymentMode[0];

            await models.orders.update({
                orderStatus: "Cancelled",
                cancleReason: reason,
            }, { where: { id: orderId } }).then(async function (order_update) {
                await ubPiper.pushOrderStatus(orderId, 'cancelled', reason);
                let orderDetails = await models.orders.findOne({ where: { id: orderId, orderStatus: 'Cancelled' } });
                if (orderDetails.assignedDeliveryPartner == 'Yes') {
                    let delivaryTaskDetails = await models.deliveryHistory.findOne({ attributes: ["id", "taskId"], where: { orderId: orderDetails.id, orderNo: orderDetails.orderNo } });
                    if (delivaryTaskDetails.taskId != null) {
                        if (orderDetails.deliveryPartnerName == 'Adloggs') {
                            await deliveryPartner.cancelAdloggsDeliveryPartner(delivaryTaskDetails.taskId);
                        } else if (orderDetails.deliveryPartnerName == 'Pidge') {
                            let delivaryTransactionDetails = await models.deliveryStatusHistory.findOne({ attributes: ["id", "taskId"], where: { taskId: delivaryTaskDetails.taskId, currentStatus: 'Out for Pickup' } });
                            if (delivaryTransactionDetails) {
                                await deliveryPartner.unallocateRider(delivaryTaskDetails.taskId);
                            }
                            await deliveryPartner.cancelDeliveryPartner(delivaryTaskDetails.taskId);
                        }
                    }
                }
                if (paymentMode == 'originalPayment') {
                    var customerCheck = await models.customers.findOne({ attributes: ['id', 'mobile', 'useNewLoyality'], where: { id: orderDetails.customerId } });
                    if (orderDetails.paymentStatus == 'Done' && (orderDetails.paymentMethod == 'RAZORPAY' || orderDetails.paymentMethod == 'Razorpay') && orderDetails.razorpayPaymentId != '' && orderDetails.razorpayPaymentId != null) {
                        let statusCheck = await razorPay.paymentStatusCheck(orderDetails.razorpayPaymentId, orderDetails.orderNo);
                        if (statusCheck && statusCheck.status == 'captured') {
                            await razorPay.refundPayment(orderDetails.razorpayPaymentId, Math.abs(statusCheck.amount), orderDetails.orderNo);
                            let actualAmount = (statusCheck.amount / 100);
                            let templateId = '1707168691575583389';
                            let message = `We have initiated a refund of Rs.${Math.abs(actualAmount)} for ${orderDetails.orderNo} to your original payment mode, which should reflect in 4-7 business days. -Wow! Eats`
                            let countryCode = '91'
                            sendSMS(countryCode, customerCheck.mobile, templateId, message);
                        }
                    }
                    if (orderDetails.mloyalApplyPointId && orderDetails.mloyalApplyPointId != '' && orderDetails.mloyalApplyPointId != null) {
                        const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({ where: { id: orderDetails.mloyalApplyPointId, status: 'Executed' } });
                        if (mloyalApplyPoints) {
                            if (customerCheck.useNewLoyality == 'Yes') {
                                var reversePoint = await mloyal.mloyalReversPointsNew(customerCheck.mobile, mloyalApplyPoints.points, mloyalApplyPoints.createdAt, mloyalApplyPoints.refBillNo, mloyalApplyPoints.storeCode);
                            }
                            if (reversePoint && reversePoint.status == true) {
                                await models.mloyalApplyPoints.update({
                                    status: "Removed"
                                }, { where: { id: mloyalApplyPoints.id } })

                                let templateId = '1707168691575583389';
                                let message = `We have initiated a refund of Rs.${mloyalApplyPoints.points} for ${orderDetails.orderNo} to your Wow! Eats Wallet, which should reflect in 5-10 mins. -Wow! Eats&route=10`;
                                sendSMS('91', customerCheck.mobile, templateId, message);
                            }
                        }
                    };
                } else if (paymentMode == 'walletPayment') {
                    if (orderDetails.mloyalApplyPointId) {
                        const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({
                            where: { id: orderDetails.mloyalApplyPointId, status: 'Executed' }
                        });

                        if (mloyalApplyPoints) {
                            let amount = mloyalApplyPoints.points + orderDetails.grandTotal;
                            console.log("Refund Amount to Wallet:", amount);

                            let reversePoint;
                            if (customerCheck.useNewLoyality == 'Yes') {
                                reversePoint = await mloyal.mloyalAddCustomerPointsNew(
                                    customerCheck.mobile,
                                    amount,
                                    orderDetails.storeCode, // Ensure storeCode is correctly retrieved
                                    "Refund Payment"
                                );
                            }

                            if (reversePoint && reversePoint.status == true) {
                                await models.mloyalApplyPoints.update(
                                    { status: "Removed" },
                                    { where: { id: mloyalApplyPoints.id } }
                                );

                                let templateId = '1707168691575583389';
                                let message = `We have initiated a refund of Rs.${amount} for ${orderDetails.orderNo} to your Wow! Eats Wallet, which should reflect in 5-10 mins. -Wow! Eats&route=10`;
                                sendSMS('91', customerCheck.mobile, templateId, message);
                            }
                        }
                    } else {
                        if (customerCheck.useNewLoyality == 'Yes') {
                            await mloyal.mloyalAddCustomerPointsNew(
                                customerCheck.mobile,
                                orderDetails.grandTotal,
                                orderDetails.storeCode,
                                "Refund Payment"
                            );
                        }
                    }
                }

                // Confirmation message and redirect
                req.flash('info', 'Successfully cancelled order');
                return res.redirect(`/admin/orders/list/${currPage}?pageSize=${limit}`);
            }).catch(async (error) => {
                await log.errorInformationLog(error, 'customerController/updateDetails');
                req.flash('errors', 'Something went wrong while updating the order');
                return res.redirect('back');
            });
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productorderController/cancelOrder');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const pushOrderToRider = async function (req, res) {
    var currPage = req.query.currentPage ? req.query.currentPage : 1;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 50;

    try {
        let form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            if (err) {
                console.error("Form parsing error:", err);
                req.flash('errors', 'Form parsing failed.');
                return res.redirect('back');
            }
            const orderId = fields.orderId[0];
            const deliveryPartnerName = fields.deliveryPartnerName[0];
            console.log("sssssssssss" + orderId);
            console.log("ddddddddddd" + deliveryPartnerName);

            let orderDetails = await models.orders.findOne({
                attributes: ['id', 'orderType', 'orderNo', 'assignedDeliveryPartner', 'deliveryPartnerName'],
                where: { id: orderId }
            });

            if (!orderDetails) {
                console.error("Order not found for ID:", orderId);
                req.flash('errors', 'Order not found or invalid order type.');
                return res.redirect('back');
            }
            if (orderDetails.assignedDeliveryPartner == 'Yes') {
                let delivaryTaskDetails = await models.deliveryHistory.findOne({ attributes: ["id", "taskId"], where: { orderId: orderDetails.id, orderNo: orderDetails.orderNo } });
                if (delivaryTaskDetails.taskId != null) {
                    if (orderDetails.deliveryPartnerName == 'Adloggs') {
                        await deliveryPartner.cancelAdloggsDeliveryPartner(delivaryTaskDetails.taskId);
                    } else if (orderDetails.deliveryPartnerName == 'Pidge') {
                        let delivaryTransactionDetails = await models.deliveryStatusHistory.findOne({ attributes: ["id", "taskId"], where: { taskId: delivaryTaskDetails.taskId, currentStatus: 'Out for Pickup' } });
                        if (delivaryTransactionDetails) {
                            await deliveryPartner.unallocateRider(delivaryTaskDetails.taskId);
                        }
                        await deliveryPartner.cancelDeliveryPartner(delivaryTaskDetails.taskId);
                    }
                }
            }
            if (orderDetails.orderType == 'Delivery' && deliveryPartnerName == 'Pidge') {
                await deliveryPartner.checkAvailablePartner(orderDetails.id);
                await models.orders.update({ deliveryPartnerName: deliveryPartnerName }, { where: { id: orderDetails.id } });
            } else if (orderDetails.orderType == 'Delivery' && deliveryPartnerName == 'Adloggs') {
                await deliveryPartner.checkAdloggsDeliveryPartner(orderDetails.id);
                await models.orders.update({ deliveryPartnerName: deliveryPartnerName }, { where: { id: orderDetails.id } });
            }
            req.flash('info', 'Successfully pushed order');
            return res.redirect(`/admin/productorders/list/${currPage}?pageSize=${limit}`);
        });
    } catch (error) {
        console.error("Error in pushOrderToRider:", error);
        await log.errorInformationLog(error, 'productorderController/riderPushToOrder');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const refundOrderAmount = async function (req, res) {
    var currPage = req.query.currentPage ? req.query.currentPage : 1;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 50;

    try {
        let form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            if (err) {
                console.error("Form parsing error:", err);
                req.flash('errors', 'Form parsing failed.');
                return res.redirect('back');
            }

            // Extract fields safely
            if (!fields.orderId.length > 0 || !fields.paymentMode) {
                req.flash('errors', 'Missing required fields.');
                return res.redirect('back');
            }

            const orderId = fields.orderId[0];
            const paymentMode = fields.paymentMode[0];

            console.log("Received Order ID:", orderId);
            console.log("Selected Payment Mode:", paymentMode);

            let orderDetails = await models.orders.findOne({
                where: { id: orderId, paymentStatus: 'Done' }
            });

            if (!orderDetails) {
                req.flash('errors', 'Order not found or already refunded');
                return res.redirect('back');
            }

            var customerCheck = await models.customers.findOne({
                attributes: ['id', 'mobile', 'useNewLoyality'],
                where: { id: orderDetails.customerId }
            });

            if (paymentMode == 'originalPayment') {
                if ((orderDetails.paymentMethod === 'RAZORPAY' || orderDetails.paymentMethod === 'Razorpay') && orderDetails.razorpayPaymentId) {
                    let statusCheck = await razorPay.paymentStatusCheck(orderDetails.razorpayPaymentId, orderDetails.orderNo);

                    if (statusCheck && statusCheck.status == 'captured') {
                        await razorPay.refundPayment(orderDetails.razorpayPaymentId, Math.abs(statusCheck.amount), orderDetails.orderNo);

                        let templateId = '1707168691575583389';
                        let message = `We have initiated a refund of Rs.${orderDetails.grandTotal} for ${orderDetails.orderNo} to your original payment mode, which should reflect in 4-7 business days.`;
                        sendSMS('91', customerCheck.mobile, templateId, message);
                    }
                }

                if (orderDetails.mloyalApplyPointId) {
                    const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({
                        where: { id: orderDetails.mloyalApplyPointId, status: 'Executed' }
                    });

                    if (mloyalApplyPoints) {
                        let reversePoint;
                        if (customerCheck.useNewLoyality == 'Yes') {
                            reversePoint = await mloyal.mloyalReversPointsNew(
                                customerCheck.mobile,
                                mloyalApplyPoints.points,
                                mloyalApplyPoints.createdAt,
                                mloyalApplyPoints.refBillNo,
                                mloyalApplyPoints.storeCode
                            );
                        }

                        if (reversePoint && reversePoint.status == true) {
                            await models.mloyalApplyPoints.update(
                                { status: "Removed" },
                                { where: { id: mloyalApplyPoints.id } }
                            );

                            let templateId = '1707168691575583389';
                            let message = `We have initiated a refund of Rs.${mloyalApplyPoints.points} for ${orderDetails.orderNo} to your Wow! Eats Wallet, which should reflect in 5-10 mins. -Wow! Eats`;
                            sendSMS('91', customerCheck.mobile, templateId, message);
                        }
                    }
                }
            } else if (paymentMode == 'walletPayment') {
                if (orderDetails.mloyalApplyPointId) {
                    const mloyalApplyPoints = await models.mloyalApplyPoints.findOne({
                        where: { id: orderDetails.mloyalApplyPointId, status: 'Executed' }
                    });

                    if (mloyalApplyPoints) {
                        let amount = mloyalApplyPoints.points + orderDetails.grandTotal;
                        console.log("Refund Amount to Wallet:", amount);

                        let reversePoint;
                        if (customerCheck.useNewLoyality == 'Yes') {
                            reversePoint = await mloyal.mloyalAddCustomerPointsNew(
                                customerCheck.mobile,
                                amount,
                                orderDetails.storeCode, // Ensure storeCode is correctly retrieved
                                "Refund Payment"
                            );
                        }

                        if (reversePoint && reversePoint.status == true) {
                            await models.mloyalApplyPoints.update(
                                { status: "Removed" },
                                { where: { id: mloyalApplyPoints.id } }
                            );

                            let templateId = '1707168691575583389';
                            let message = `We have initiated a refund of Rs.${amount} for ${orderDetails.orderNo} to your Wow! Eats Wallet, which should reflect in 5-10 mins. -Wow! Eats`;
                            sendSMS('91', customerCheck.mobile, templateId, message);
                        }
                    }
                } else {
                    if (customerCheck.useNewLoyality == 'Yes') {
                        await mloyal.mloyalAddCustomerPointsNew(
                            customerCheck.mobile,
                            orderDetails.grandTotal,
                            orderDetails.storeCode, // Ensure storeCode is correctly retrieved
                            "Refund Payment"
                        );
                    }
                }
            }

            req.flash('info', 'Successfully pushed order');
            return res.redirect(`/admin/productorders/list/${currPage}?pageSize=${limit}`);
        });
    } catch (error) {
        console.error("Error in refundOrderAmount:", error);
        await log.errorInformationLog(error, 'productorderController/refundOrderAmount');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

async function genarateInvoice(orderId) {
    var id = orderId;
    var templateHtml = "";
    var orderDetails = await models.orders.findOne({ where: { id: id } });
    let orderItemDetails = await models.orderItems.findAll({ where: { orderId: orderDetails.id } });
    let soldByName = '';
    let soldByEmail = '';
    let soldByAddress = '';
    let soldByGstNo = '';

    var storeDetails = await models.stores.findOne({ where: { id: orderDetails.storeId } });
    var trData = `<tbody style="width: 100%;">`
    var trData1 = `<tbody style="width: 100%;">`

    let gstDetails = await models.stategst.findOne({ where: { state: storeDetails.state } });
    if (gstDetails) {
        soldByGstNo = gstDetails.gstNo;
    }
    for (var i = 0; i < orderItemDetails.length; i++) {
        var addonsDetails = await models.orderAddons.findAll({ where: { orderItemId: orderItemDetails[i].id, orderId: orderDetails.id } });
        trData += `<tr>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ${orderItemDetails[i].name}</td>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ₹${orderItemDetails[i].originalPrice}</td>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ${orderItemDetails[i].qty}</td>
                        <td
                            style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                            ₹${(Number(orderItemDetails[i].price) * Number(orderItemDetails[i].qty)).toFixed(2)}</td>
                    </tr>`
        if (addonsDetails.length > 0) {
            for (var io = 0; io < addonsDetails.length; io++) {
                var addonProductDetails = await models.products.findOne({ where: { id: addonsDetails[io].productId } });
                trData += `<tr>
                                <td
                                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                    ${addonsDetails[io].title}</td>
                                <td
                                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                    ₹${addonsDetails[io].price}</td>
                                <td
                                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                    1</td>
                                <td
                                    style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                    ₹${addonsDetails[io].price}</td>
                            </tr>`
            }
        }
    }
    trData += `</tbody>`

    var imageUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAH1AfIDASIAAhEBAxEB/8QAHgABAAEDBQEAAAAAAAAAAAAAAAkBBwgCAwQFBgr/xABSEAABAwMCBAQDAwgGBQkHBQABAAIDBAURBgcIEiExCRNBUSJhcRQykRUWI0JSgaHBFzNikrHRJENy0vAYJTRTY3OCosIZJiejpLLDg5O00+L/xAAcAQEAAwEBAQEBAAAAAAAAAAAAAgMEAQUGBwj/xABAEQACAQIEAgUKAgkEAwEAAAAAAQIDEQQSITEFQQYTUWGRBxQiMnGBobHR4TPBFRcjQkNSU6LxFjRy8ERigpL/2gAMAwEAAhEDEQA/AJU0REAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREARFtz1EFLC+oqZmRRRgue97g1rQPUk9kBuIsad5/EA4f9oJaq1fl52obxTgj7JbB5jA/2dL90fuysRdd+Lnr24UFTSaL29tlrfK0tiqJpnzSMPuOzc91S68E7LV9xJQbJUEUG1dx/8U1ZKZRuZWwl55uSI8jQDnoMf8dlrofEC4paCoiqP6Sq2oMTgTFN8bHDp0dn/juuqpJ7RZ3Jra5OMijF0H4u99p4YKfcLbaiqOTDZai31D2OwM5PI7PXt6rMfZvjP2C3ulioNLauZSXOXAFBcW+RKSfRpPwuPyBXesjopae07KlKOrL5oqNc1wDmkEHsQqqwrCIiAIiIAiIgCIiAIiIAiIgCIvAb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1oa0YA6AKqiSQREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQHU36yR3WDmYA2eMZY73+RXgpoZIJDDMzlew4IV010Oo7A2viNXSsAqGDOP2gupnGjw6LU9jmOLHggg4IK0qREIiIAiIgCIuystnmu1SGgcsLPvu+XsgN2w2OS6TeZICKdh+I+jvkF7yKKOGNsUTQ1rRgALTTU0NJC2CBgaxowAFuqLdySQREXDoREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAeZ1Pp/z2uuFEweYB+kYP1h7/VeOyQrrd+hXjtU6fMLnXGjYfLd/WNH6vzXUzjR5nJTJRFIiMlMlFvUdJPXTtpoGEvefQdB80BvWu21F0qm08IwM5c70AVw6Chgt9M2ngaAB3PufdbVptUFqphDGMvPV7vUlc5RbJJBERcOhERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBUc1r2lj2gtIwQfVVRAeE1JYHW6U1VK0mnefT9QroldSeGKoidDMwOY8YIK8FetP1Fvqy2CN0kMh+AgdvkpJkWjq4YZaiVsMTC57zgBXAsNkitMGXAOnePjd7fILi6asAt8Yq6poNQ8dB+yF3642dSCIi4dCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAqEA9wCqogCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiA//Z';

    html1 = `<!DOCTYPE html>
                <html lang="en">
                
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>Document</title>
                </head>
                
                <body>
                    <section style="background-color: #fff;">
                        <div
                            style="width: 14cm; height: 20cm; background-color: #fff; margin: auto; box-shadow: 0px 3px 15px rgb(0 0 0 / 10%); padding: 15px;">
                            <div id="prt" style="background-color: #fff; padding: 0;">
                                <table cellspacing="0" cellpadding="0"
                                    style="font-family: 'Roboto', sans-serif !important; width: 100%; ">
                                    <tbody style="border: solid 1px #ddd; vertical-align: top;">
                                        <tr>
                                            <td>
                                                <table cellspacing="0" cellpadding="0" style="width: 100%;">
                                                    <tbody>
                                                        <tr style="margin: 0 auto;">
                                                            <td style="text-align: center;" colspan="2">
                                                                <img style="width: 100px;"
                                                                    src="${imageUrl}" alt="image">
                                                            </td>
                                                            <td>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 9px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                                    Order Number: #${orderDetails.orderNo}</p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 9px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                                    Invoice Number: INV-WOWMOMO-SUUNTO-0001</p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 9px; font-weight: normal; line-height: 12px; color: #333;">
                                                                    Order Date: ${moment(orderDetails.createdAt).format('DD-MM-YYYY')}</p>
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td colspan="3" style="text-align: center;">
                                                                <h3 style="font-size: 12px;
                                                                    font-weight: bold;
                                                                    color: #333;
                                                                    background-color: #ddd;
                                                                    font-family: 'Roboto', sans-serif !important;
                                                                    padding: 5px 0;
                                                                    margin: 10px 0;
                                                                    margin-bottom: 5px;">Tax Invoice</h3>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                                <table cellspacing="0" cellpadding="0"
                                                    style="border-bottom: solid 1px #ddd; padding-bottom: 10px;">
                                                    <tbody>
                                                        <tr>
                                                            <td
                                                                style="width: 33%; padding: 10px; padding-bottom: 0; vertical-align: top;">
                                                                <h4
                                                                    style="font-size: 10px; line-height: 18px; font-family: 'Roboto', sans-serif !important; font-weight: 500; margin: 0; margin-bottom: 3px;">
                                                                    Sold By:</h4>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: bold; line-height: 12px; color: #333;">
                                                                   ${storeDetails.storeName}</p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                                    ${storeDetails.address}
                                                                </p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                                    <b>Email:</b> ${storeDetails.email}
                                                                </p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 5px; color: #333;">
                                                                    <b>GSTIN:</b> ${soldByGstNo}
                                                                </p>
                                                            </td>
                                                            <td
                                                                style="width: 33%; padding: 10px; padding-bottom: 0; vertical-align: top;">
                                                                <h4
                                                                    style="font-size: 10px; line-height: 18px; font-family: 'Roboto', sans-serif !important; font-weight: 500; margin: 0; margin-bottom: 3px;">
                                                                    Delivery Address:</h4>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: bold; line-height: 12px; color: #333;">
                                                                    ${orderDetails.customerName}</p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; font-size: 8px; font-weight: normal; line-height: 16px; color: #333; margin: 0; margin-bottom: 5px; word-break: break-word;">
                                                                    ${orderDetails.customerEmail}
                                                                    ${orderDetails.shippingAddress}
                                                                    ${orderDetails.shippingState},
                                                                    ${orderDetails.shippingCity},
                                                                    ${orderDetails.shippingPin}
                                                                </p>
                                                                <p
                                                                    style="font-family: 'Roboto', sans-serif !important; margin: 0; font-size: 8px; font-weight: normal; line-height: 12px; margin-bottom: 2px; color: #333;">
                                                                    <b>Phone:</b> ${orderDetails.customerMobile}
                                                                </p>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                                <table cellspacing="0" cellpadding="0" style="width: 100%;">
                                                    <tbody>
                                                        <tr>
                                                            <td style="padding: 10px; padding-bottom: 0;">
                                                                <table style="width: 100%; border-collapse: collapse;">
                                                                    <thead style="width: 100%;">
                                                                        <tr>
                                                                            <th
                                                                                style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                                Item</th>
                                                                            <th
                                                                                style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                                Unit Price</th>
                                                                            <th
                                                                                style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                                Qty</th>
                                                                            <th
                                                                                style="font-size: 8px; font-weight: bold; color: #333; background-color: #ddd; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                                Total</th>
                                                                        </tr>
                                                                    </thead>
                                                                   ${trData}
                                                                </table>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                                <table cellspacing="0" cellpadding="0"
                                                    style="width: 100%; border-bottom: solid 1px #ddd;">
                                                    <tr>
                                                        <td style="padding: 10px;">
                                                            <p
                                                                style="font-family: 'Roboto', sans-serif !important; font-size: 7px; font-weight: normal; line-height: 14px; color: #333; margin: 0;">
                                                                <b style="display: block; font-weight: 500 !important;">NOTICE:</b>
                                                                The goods sold are intended for end-user consumption and not for
                                                                re-sale.
                                                            </p>
                                                        </td>
                                                        <td style="padding: 10px; text-align: right;">
                                                            <p
                                                                style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: normal; color: #333; margin: 0; margin-bottom: 5px;">
                                                                Delivery Charges: ₹ ${orderDetails.shippingAmount == null ? 0 : orderDetails.shippingAmount}</p>
                                                            <p
                                                                style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: normal; color: #333; margin: 0; margin-bottom: 5px;">
                                                                GST: ₹ ${orderDetails.tax == null ? 0 : orderDetails.tax}</p>
                                                            <p
                                                                style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: normal; color: #333; margin: 0; margin-bottom: 5px;">
                                                                Packaging Charges: ₹ ${orderDetails.charge == null ? 0 : orderDetails.charge}</p>
                                                            <p
                                                                style="font-size: 10px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0;">
                                                                Sub Total: ₹${((Number(orderDetails.grandTotal) + (orderDetails.couponAmount == null ? 0 : Number(orderDetails.couponAmount))).toFixed(2))}</p>
                                                        </td>
                                                    </tr>
                                                </table>
                                                <table cellspacing="0" cellpadding="0" style="width: 100%;">
                                                    <tbody>
                                                        <tr>
                                                            <td colspan="3" style="text-align: center;">
                                                                <h3 style="font-size: 9px;
                                                                font-weight: bold;
                                                                color: #333;
                                                                background-color: #ddd;
                                                                font-family: 'Roboto', sans-serif !important;
                                                                padding: 8px 0;
                                                                margin: 10px 0;
                                                                margin-bottom: 5px;">Order Information</h3>
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td style="padding: 10px;">
                                                                <p
                                                                    style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0; margin-bottom: 5px;">
                                                                    Payment Method:  ${orderDetails.paymentMethod}</p>
                                                                <p
                                                                    style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0; margin-bottom: 5px;">
                                                                    Order Number: #${orderDetails.orderNo}</p>
                                                                <p
                                                                    style="font-size: 8px; line-height: 14px; font-family: 'Roboto', sans-serif !important; font-weight: 500; color: #333; margin: 0; margin-bottom: 5px;">
                                                                    Order Date: ${moment(orderDetails.createdAt).format('DD-MM-YYYY')}</p>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                                <table cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse;">
                                                    <tbody>
                                                        <tr>
                                                            <td
                                                                style="text-align: right; font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                Product Item Total:</td>
                                                            <td
                                                                style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                ₹ ${((Number(orderDetails.grandTotal) + (orderDetails.couponAmount == null ? 0 : Number(orderDetails.couponAmount))).toFixed(2))}</td>
                                                        </tr>                                                
                                                        <tr>
                                                            <td
                                                                style="text-align: right; font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                Coupon Discount: (Coupon Code: ${orderDetails.couponCode == null ? '' : orderDetails.couponCode})</td>
                                                            <td
                                                                style="font-size: 8px; font-weight: normal; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                - ₹ ${orderDetails.couponAmount == null ? 0 : orderDetails.couponAmount}</td>
                                                        </tr>
                                                        <tr>
                                                            <td
                                                                style="text-align: right; font-size: 8px; font-weight: bold; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                Grand Total:</td>
                                                            <td
                                                                style="font-size: 8px; font-weight: bold; color: #333; font-family: 'Roboto', sans-serif !important; padding: 6px 10px; border: solid 1px #c1c1c1;">
                                                                ${orderDetails.grandTotal}</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                                <table cellspacing="0" cellpadding="0" style="width: 100%; border-top: solid 1px #ddd; margin-top: 20px; padding-top: 5px;">
                                                    <tbody>
                                                        <tr>
                                                            <td style="text-align: center; font-family: 'Roboto', sans-serif !important; font-size: 7px; font-weight: normal; color: #333;">Invoice was created on a computer and is valid without the signature and seal.</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                            <div style="page-break-after: always;"></div>
                        </div>
                    </section>
                </body>
                
                </html>`;

    templateHtml += html1;

    const dateTime = new Date();
        const nameDateTime = `${dateTime.getDate()}-${dateTime.getMonth() + 1}-${dateTime.getFullYear()}_${dateTime.getTime()}`;
        const fileName = `Invoice${nameDateTime}.pdf`;
    
        const directory = path.join(__dirname, '../../public/admin/pdf');
        if (!fs.existsSync(directory)) {
            helper.createDirectory('public/admin/pdf/');
        }
    
        const filePath = path.join(directory, fileName);
        const browser = await chromium.launch({ headless: true });
        const page = await browser.newPage();
    
        await page.setContent(templateHtml, {
            waitUntil: 'domcontentloaded'
        });
        await page.pdf({
            path: filePath,
            format: 'A4',
            printBackground: true
        });
    
        await browser.close();
        await models.orders.update(
            { invoiceNo: fileName },
            { where: { id: id } }
        );
        return true;
};

const downloadCsvData = async (req, res) => {
    try {
        const search = req.query.searchText || '';
        const dateRange = req.query.dateRange || '';
        const orderStatus = req.query.orderStatus || 'successOrder';
        const column = req.query.column || 'id';
        const orderByData = column === 'id' ? 'DESC' : 'ASC';
        const brandIdsArr = Array.isArray(req.query.brandIds) ? req.query.brandIds : req.query.brandIds ? req.query.brandIds.split(',') : [];
        const storeIdsArr = Array.isArray(req.query.storeIds) ? req.query.storeIds : req.query.storeIds ? req.query.storeIds.split(',') : [];

        // Parse orderType correctly
        let orderType;
        if (req.query.orderType) {
            if (Array.isArray(req.query.orderType)) {
                orderType = req.query.orderType;
            } else {
                orderType = req.query.orderType.split(',');
            }
        } else {
            orderType = ['Delivery', 'Dinein', 'Take-Away'];
        }

        console.log('Parsed orderType:', orderType); // Debugging

        let whereCondition = {
            [Op.or]: [
                { customerName: { [Op.like]: `%${search}%` } },
                { orderNo: { [Op.like]: `%${search}%` } },
                { orderStatus: { [Op.like]: `%${search}%` } },
                { paymentMethod: { [Op.like]: `%${search}%` } },
                { customerMobile: { [Op.like]: `%${search}%` } },
            ],
        };

        if (orderStatus === 'successOrder') {
            whereCondition.paymentStatus = 'Done';
        } else if (orderStatus !== 'All') {
            whereCondition.orderStatus = orderStatus;
        }

        whereCondition.orderType = { [Op.in]: orderType };

        if (storeIdsArr.length > 0) {
            whereCondition.storeId = { [Op.in]: storeIdsArr };
        }

        if (brandIdsArr.length > 0) {
            let storesForBrands = await models.stores.findAll({
                attributes: ['id'],
                where: { clientId: { [Op.in]: brandIdsArr } }
            });
            let storeIdsForBrands = storesForBrands.map(store => store.id);
            whereCondition.storeId = { [Op.in]: storeIdsForBrands };
        }

        const offset = moment.duration({ hours: 5, minutes: 30 });

        if (dateRange === 'today') {
            const todayStart = moment().startOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const todayEnd = moment().endOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [todayStart, todayEnd] };

        } else if (dateRange === 'yesterday') {
            const yesterdayStart = moment().subtract(1, 'days').startOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const yesterdayEnd = moment().subtract(1, 'days').endOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [yesterdayStart, yesterdayEnd] };

        } else if (dateRange === 'this week') {
            const weekStart = moment().startOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const weekEnd = moment().endOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [weekStart, weekEnd] };

        } else if (dateRange === 'last week') {
            const lastWeekStart = moment().subtract(1, 'weeks').startOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const lastWeekEnd = moment().subtract(1, 'weeks').endOf('week').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [lastWeekStart, lastWeekEnd] };

        } else if (dateRange === 'this month') {
            const monthStart = moment().startOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const monthEnd = moment().endOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [monthStart, monthEnd] };

        } else if (dateRange === 'last month') {
            const lastMonthStart = moment().subtract(1, 'months').startOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            const lastMonthEnd = moment().subtract(1, 'months').endOf('month').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
            whereCondition.createdAt = { [Op.between]: [lastMonthStart, lastMonthEnd] };
        }


        console.log('Final whereCondition:', whereCondition); // Debugging

        const orderList = await models.orders.findAll({
            order: [[column, orderByData]],
            where: whereCondition,
        });

        const workbook = new Excel.Workbook();
        const worksheet = workbook.addWorksheet('Filtered Orders');
        worksheet.columns = [
            { header: 'ID', key: 'id', width: 10 },
            { header: 'Order No', key: 'orderNo', width: 15 },
            { header: 'Customer Name', key: 'customerName', width: 20 },
            { header: 'Customer Mobile', key: 'customerMobile', width: 15 },
            { header: 'Order Type', key: 'orderType', width: 15 },
            { header: 'Grand Total', key: 'grandTotal', width: 15 },
            { header: 'Payment Status', key: 'paymentStatus', width: 15 },
            { header: 'Order Status', key: 'orderStatus', width: 15 },
            { header: 'Delivery Status', key: 'deliveryStatus', width: 15 },
            { header: 'Created At', key: 'createdAt', width: 20 },
        ];

        if (orderList.length === 0) {
            worksheet.addRow(['No data available for the selected filters']);
        } else {
            for (let s = 0; s < orderList.length; s++) {
                let currentStatus = "";
                const orderStatusDetails = await models.deliveryHistory.findOne({ where: { orderId: orderList[s].id, orderNo: orderList[s].orderNo } });

                if (orderStatusDetails && orderStatusDetails.taskId) {
                    const deliveryStatusHistory = await models.deliveryStatusHistory.findOne({
                        attributes: ['id', 'currentStatus'],
                        where: { taskId: orderStatusDetails.taskId }, order: [['id', 'DESC']]
                    });
                    if (deliveryStatusHistory) {
                        currentStatus = deliveryStatusHistory.currentStatus;
                    }
                }

                worksheet.addRow({
                    id: orderList[s].id,
                    orderNo: orderList[s].orderNo,
                    customerName: orderList[s].customerName,
                    customerMobile: orderList[s].customerMobile,
                    orderType: orderList[s].orderType,
                    grandTotal: orderList[s].grandTotal,
                    paymentStatus: orderList[s].paymentStatus,
                    orderStatus: orderList[s].orderStatus,
                    deliveryStatus: currentStatus,
                    createdAt: moment(orderList[s].createdAt).format('DD MMM YYYY HH:mm:ss'),
                });
            }
        }

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=Filtered_Order_Data.csv');
        await workbook.csv.write(res);
        res.end();
    } catch (error) {
        console.error('Error exporting CSV:', error);
        req.flash('errors', 'Something went wrong while exporting the CSV.');
        res.redirect('back');
    }
};

const insertBillingData = async function (req, res) {
    let sessionUserId = req.session.user.id;
    var currPage = req.query.currentPage ? req.query.currentPage : 1;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 50;
    var orderId = req.params.orderId;

    try {
        let orderDetails = await models.orders.findOne({
            where: { id: orderId, paymentStatus: 'Done' }
        });

        if (!orderDetails) {
            req.flash('errors', 'Order not found or already refunded');
            return res.redirect('back');
        }

        var customerCheck = await models.customers.findOne({
            attributes: ['id', 'mobile', 'useNewLoyality'],
            where: { id: orderDetails.customerId }
        });


        if (orderDetails) {
            if (customerCheck.useNewLoyality == 'Yes') {
                await mloyal.insertBillingDataActionNew(orderDetails.id, orderDetails.storeId, customerCheck.fullName, customerCheck.email, customerCheck.mobile)
            }
        }

        req.flash('info', 'Successfully billing data create');
        return res.redirect(`/admin/productorders/list/${currPage}?pageSize=${limit}`);

    } catch (error) {
        await log.errorInformationLog(error, 'productorderController/refundOrderAmount');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const DineinOrderData = async () => {
    console.log('Running scheduled Dine-in order query...');
    const offset = moment.duration({ hours: 5, minutes: 30 });
    const yesterdayStart = moment().subtract(1, 'days').startOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
    const yesterdayEnd = moment().subtract(1, 'days').endOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');

    try {
        const dineinorders = await models.orders.findAll({
            attributes: ['id', 'storeId', 'orderNo', 'customerId', 'customerName', 'customerMobile', 'couponCode', 'orderTotalDiscount', 'grandTotal', 'amountPaid', 'orderType', 'paymentStatus', 'orderStatus', 'createdAt'],
            order: [['id', 'DESC']],
            where: {
                orderType: 'Dinein',
                paymentStatus: 'Done',
                createdAt: {
                    [Op.between]: [yesterdayStart, yesterdayEnd]
                }
            },
            include: [
                {
                    model: models.stores,
                    attributes: ['refId', 'storeCode', 'storeName', 'address', 'city', 'state', 'country', 'pinCode'],
                }
            ]
        });

        if (dineinorders.length === 0) {
            console.log('No Dine-in orders for today.');
            return;
        }

        // Create Excel workbook & worksheet
        const workbook = new Excel.Workbook();
        const worksheet = workbook.addWorksheet('Dine-in Orders');

        // Define columns
        worksheet.columns = [
            { header: 'Order ID', key: 'id', width: 10 },
            { header: 'Store ID', key: 'storeId', width: 10 },
            { header: 'Order No', key: 'orderNo', width: 15 },
            { header: 'Customer ID', key: 'customerId', width: 12 },
            { header: 'Customer Name', key: 'customerName', width: 20 },
            { header: 'Customer Mobile', key: 'customerMobile', width: 15 },
            { header: 'Coupon Code', key: 'couponCode', width: 15 },
            { header: 'Order Discount', key: 'orderTotalDiscount', width: 15 },
            { header: 'Grand Total', key: 'grandTotal', width: 15 },
            { header: 'Amount Paid', key: 'amountPaid', width: 15 },
            { header: 'Payment Status', key: 'paymentStatus', width: 15 },
            { header: 'Order Type', key: 'orderType', width: 10 },
            { header: 'Order Status', key: 'orderStatus', width: 12 },
            { header: 'Created At', key: 'createdAt', width: 20 },
            { header: 'Store Ref ID', key: 'storeRefId', width: 12 },
            { header: 'Store Code', key: 'storeCode', width: 12 },
            { header: 'Store Name', key: 'storeName', width: 20 },
            { header: 'Store Address', key: 'storeAddress', width: 30 },
            { header: 'Store City', key: 'storeCity', width: 15 },
            { header: 'Store State', key: 'storeState', width: 15 },
            { header: 'Store Country', key: 'storeCountry', width: 15 },
            { header: 'Store Pin Code', key: 'storePinCode', width: 10 }
        ];

        // Add data rows
        dineinorders.forEach(order => {
            const store = order.store || {};
            worksheet.addRow({
                id: order.id,
                storeId: order.storeId,
                orderNo: order.orderNo,
                customerId: order.customerId,
                customerName: order.customerName,
                customerMobile: order.customerMobile,
                couponCode: order.couponCode,
                orderTotalDiscount: order.orderTotalDiscount,
                grandTotal: order.grandTotal,
                amountPaid: order.amountPaid,
                paymentStatus: order.paymentStatus,
                orderType: order.orderType,
                orderStatus: order.orderStatus,
                createdAt: order.createdAt,
                storeRefId: store.refId,
                storeCode: store.storeCode,
                storeName: store.storeName,
                storeAddress: store.address,
                storeCity: store.city,
                storeState: store.state,
                storeCountry: store.country,
                storePinCode: store.pinCode
            });
        });

        // Save Excel file
        //   const filePath = '../../public/admin/store/dinein_orders.xlsx';
        const filePath = './dinein_orders.xlsx';
        await workbook.xlsx.writeFile(filePath);
        console.log('Excel File created. Sending Email...');

        // Email details
        const senderName = 'Wow Eats App Reports';
        const senderEmail = 'appsupport@wowmomo.com';
        const recipients = 'abdul.barik@bluehorse.in';
        const subject = 'Dine-in Orders Details';
        const textBody = 'Please find attached dine-in orders report in Excel format.';
        const htmlBody = '<p>Please find attached <b>dine-in orders</b> report in Excel format.</p>';
        const attachments = [{ filename: 'dinein_orders.xlsx', path: filePath }];

        await sendEmail(senderName, senderEmail, recipients, null, subject, textBody, htmlBody, attachments);

    } catch (error) {
        console.error('Query Error:', error);
    }
};

const dashboardOrderReport = async () => {
   
  try {
    const offset = moment.duration({ hours: 5, minutes: 30 });
    const yesterdayStart = moment().subtract(1, 'days').startOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
    const yesterdayEnd = moment().subtract(1, 'days').endOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');

    const orderStatsYesterday = await models.orders.findAll({
      attributes: [
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN paymentStatus = 'Done' THEN 1 END`)), 'totalOrdersYesterday'],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN orderStatus = 'Cancelled' THEN 1 END`)), 'cancelOrdersYesterday'],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderType IN ('Dinein', 'Take-Away') AND orderStatus NOT IN ('cancelled', 'Cancelled') THEN 1 END`)), 'ditaOrderCount'],
        [Sequelize.fn('COUNT', Sequelize.literal(`CASE WHEN paymentStatus = 'Done' AND orderType = 'Delivery' AND orderStatus NOT IN ('cancelled', 'Cancelled') THEN 1 END`)), 'deliveryOrderCount'],
      ],
      where: {
        createdAt: {
          [Op.between]: [yesterdayStart, yesterdayEnd],
        },
      },
      raw: true,
    });

    const stats = orderStatsYesterday[0];

    // Insert into dashboardReport table
    await models.dailyBasisOrderReport.create({
      totalOrder: stats.totalOrdersYesterday,
      ditaOrder: stats.ditaOrderCount,
      deliveryOrder: stats.deliveryOrderCount,
      cancelledOrder: stats.cancelOrdersYesterday,
      date: moment().subtract(1, 'days').format('YYYY-MM-DD'),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log("Yesterday's order report saved successfully");

  } catch (error) {
    console.error('Error fetching and saving yesterday’s report:', error);
  }
};

const sendReportEmail = async (req, res) => {
    try {       
        const yesterdayDate = moment().subtract(1, 'days').startOf('day').format('YYYY-MM-DD');
        const lastWeekDate = moment().subtract(8, 'days').startOf('day').format('YYYY-MM-DD');
        
        const reportData = await models.dailyBasisOrderReport.findAll({
            attributes: ['totalOrder', 'ditaOrder', 'deliveryOrder', 'cancelledOrder', 'date'],
            where: {
                date: {
                    [Op.in]: [yesterdayDate, lastWeekDate],
                },
            },
            order: [['date', 'DESC']],
            raw: true,
        });
       
        const yesterdayData = reportData.find(r => moment(r.date).format('YYYY-MM-DD') === yesterdayDate);
        const lastWeekData = reportData.find(r => moment(r.date).format('YYYY-MM-DD') === lastWeekDate);

        if (!yesterdayData || !lastWeekData) {
            return res.status(404).json({
                success: false,
                message: 'Comparison data missing for one or both dates',
            });
        }
        
        const getPercentageChange = (current, previous) => {
            if (previous === 0) return '0.00%';
            const diff = ((current - previous) / previous) * 100;
            const sign = diff >= 0 ? '+' : '';
            return `${sign}${diff.toFixed(2)}%`;
        };
       
        const comparison = {
            totalOrderDifference: getPercentageChange(yesterdayData.totalOrder, lastWeekData.totalOrder),
            ditaOrderDifference: getPercentageChange(yesterdayData.ditaOrder, lastWeekData.ditaOrder),
            deliveryOrderDifference: getPercentageChange(yesterdayData.deliveryOrder, lastWeekData.deliveryOrder),
            cancelledOrderDifference: getPercentageChange(yesterdayData.cancelledOrder, lastWeekData.cancelledOrder),
        };

        const {
            totalOrderDifference,
            ditaOrderDifference,
            deliveryOrderDifference,
            cancelledOrderDifference,
        } = comparison;
        
        const senderName = "Wow Eats App Reports";
        const senderEmail = "appsupport@wowmomo.com";
        const recipients = "developer.wowmomo.com@gmail.com, barnik.bardhan@wowmomo.com, muralikrishnan.l@wowmomo.co.in, deepak.rawat@wowmomo.com";
        const bccRecipients = "vineet.agarwala@bluehorse.in, abdul.barik@bluehorse.in";
        const subject = `Wow Eats Daily Sales Overview - ${moment(yesterdayData.date).format('MMMM D, YYYY')}`;
        const textBody = "Please find attached orders report.";

        const staticEmailContent = fs.readFileSync('public/emailContents/orderReport.html', 'utf8');
        const emailContentYesterDayDate = staticEmailContent.replace('{{yesterdayDate}}', moment(yesterdayData.date).format('DD-MM-YYYY'));
        const emailContentLastWeekDate = emailContentYesterDayDate.replace('{{lastWeekDate}}', moment(lastWeekData.date).format('DD-MM-YYYY'));
        const emailContentYesterdayTotalOrder = emailContentLastWeekDate.replace('{{yesterdayTotalOrder}}', yesterdayData.totalOrder);
        const emailContentYesterdayDitaOrder = emailContentYesterdayTotalOrder.replace('{{yesterdayDitaOrder}}', yesterdayData.ditaOrder);
        const emailContentYesterdayDeliveryOrder = emailContentYesterdayDitaOrder.replace('{{yesterdayDeliveryOrder}}', yesterdayData.deliveryOrder);
        const emailContentYesterdayCancelOrder = emailContentYesterdayDeliveryOrder.replace('{{yesterdayCancelOrder}}', yesterdayData.cancelledOrder);
        const emailContentlastWeekTotalOrder = emailContentYesterdayCancelOrder.replace('{{lastWeekTotalOrder}}', lastWeekData.totalOrder);
        const emailContentlastWeekDitaOrder = emailContentlastWeekTotalOrder.replace('{{lastWeekDitaOrder}}', lastWeekData.ditaOrder);
        const emailContentlastWeekDeliveryOrder = emailContentlastWeekDitaOrder.replace('{{lastWeekDeliveryOrder}}', lastWeekData.deliveryOrder);
        const emailContentlastWeekCancelOrder = emailContentlastWeekDeliveryOrder.replace('{{lastWeekCancelOrder}}', lastWeekData.cancelledOrder);
        const emailContentTotalOrderDifference = emailContentlastWeekCancelOrder.replace('{{totalOrderDifference}}', totalOrderDifference);
        const emailContentDitaOrderDifference = emailContentTotalOrderDifference.replace('{{ditaOrderDifference}}', ditaOrderDifference);
        const emailContentDeliveryOrderDifference = emailContentDitaOrderDifference.replace('{{deliveryOrderDifference}}', deliveryOrderDifference);
        const emailContentToDayDate = emailContentDeliveryOrderDifference.replace('{{TodayDate}}', moment(yesterdayData.date).format('DD-MM-YYYY'));
        const htmlBody = emailContentToDayDate.replace('{{cancelledOrderDifference}}', cancelledOrderDifference);
        
        const result = await sendEmail(
            senderName,
            senderEmail,
            recipients,
            bccRecipients,
            subject,
            textBody,
            htmlBody
        );

        if (result.messageId) {
            return res.status(200).json({
                success: true,
                message: 'Email sent successfully',
                messageId: result.messageId,
            });
        } else {
            return res.status(500).json({
                success: false,
                message: 'Email failed to send',
                error: result.error,
            });
        }
    } catch (error) {
        console.error('Error sending report email:', {
            error: error.message,
            stack: error.stack,
        });

        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message,
        });
    }
};

const getCustomerAddress = async (req, res) => {
  const { id } = req.query;
  if (!id) return res.status(400).json({ success: false, message: "Missing ID" });

  try {
    const order = await models.orders.findOne({ where: { id } });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    return res.json({ success: true, arrData: order });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Something went wrong" });
  }
};

const updateAddress = async (req, res) => {
  const { orderId, shippingAddress, shippingCity, shippingState, shippingPin } = req.body;

  if (!orderId) {
    return res.status(400).json({ success: false, message: "Order ID is required" });
  }

  try {
    const [updated] = await models.orders.update(
      {
        shippingAddress,
        shippingCity,
        shippingState,
        shippingPin
      },
      {
        where: { id: orderId }
      }
    );

    if (updated === 0) {
      return res.status(404).json({ success: false, message: "Order not found or not updated" });
    }

    return res.json({ success: true, message: "Address updated successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Something went wrong" });
  }
};


module.exports = {
    list,
    view,
    vieworderdetails,
    viewstatusdetails,
    updateStatus,
    createInvoice,
    updatePaymentStatus,
    orderListAjax,
    cancelOrder,
    pushOrderToRider,
    downloadCsvData,
    refundOrderAmount,
    insertBillingData,
    DineinOrderData,
    dashboardOrderReport,
    sendReportEmail,
    getCustomerAddress,
    updateAddress
};