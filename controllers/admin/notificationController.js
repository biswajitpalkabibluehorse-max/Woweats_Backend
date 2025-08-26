const models = require('../../models/index');
const multiparty = require('multiparty');
const helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const moment = require('moment');
const pushNotification = require('../../helpers/pushNotification');
const log = require("../../helpers/logErrorData");


const list = async (req, res) => {
    let column = req.query.column || 'id';
    let order = req.query.order || 'DESC';
    let pagesizes = req.query.pagesize || 10;
    let pageSize = parseInt(pagesizes);
    let page = req.params.page || 1;
    let search = req.query.searchText ? req.query.searchText : '';
    try {

        let notificationList
        let listCount
        notificationList = await models.notification.findAll({
            attributes: [
                'title',
                [Sequelize.fn('MIN', Sequelize.col('id')), 'id'],
                [Sequelize.fn('MIN', Sequelize.col('status')), 'status'],
            ],
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { description: { [Op.like]: `%${search}%` } },
                ]
            }, group: 'title', limit: pageSize, offset: (page - 1) * pageSize
        });

        listCount = notificationList.length;

        let pageCount = Math.ceil(listCount / pageSize);

        if (notificationList) {
            return res.render('admin/notification/list', {
                title: 'Notification',
                arrData: notificationList,
                listCount: listCount,
                pageCount: pageCount,
                columnName: column,
                orderType: order,
                searchItem: search,
                titleFilter: '',
                statusFilter: '',
                pageSize: pageSize,
                currentPage: parseInt(page),
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        } else {
            return res.render('admin/notification/list', {
                title: 'Notification',
                arrData: [],
                titleFilter: '',
                statusFilter: '',
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'notificationController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        const customerList = await models.customers.findAll({
            where: { status: 'Yes' },
        });
        return res.render('admin/notification/addedit', {
            title: 'Add Notification',
            arrData: '',
            customerList: customerList,
            helper: helper,
            messages: req.flash('info'),
            errors: req.flash('errors')
        });
    } catch (error) {
        await log.errorInformationLog(error, 'notificationController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    const sessionUserId = req.session.user.id;
    try {
        var form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            if (fields.customerFor[0] == 'Yes') {
                await models.notification.create({
                    customerId: null,
                    title: fields.title[0],
                    description: fields.details[0],
                    status: fields.status[0],
                    forAllCustomer: fields.customerFor[0],
                    createdBy: sessionUserId,
                    createdAt: Date.now()
                }).then(async function (value) {
                    if (value) {
                        pushNotification.pushMultipleNotification(value.title, value.description);
                        req.flash('info', 'Successfully our notification created');
                        return res.redirect('/admin/notification/list/1');
                    } else {
                        req.flash('errors', 'Something went wrong');
                    }
                }).catch(function (error) {
                    req.flash('errors', 'Something went wrong');
                });
            } else {
                if (fields.customer && Array.isArray(fields.customer)) {
                    let tokenArr = [];
                    for (var i = 0; i < fields.customer.length; i++) {
                        await models.notification.create({
                            customerId: fields.customer[i],
                            title: fields.title[0],
                            description: fields.details[0],
                            status: fields.status[0],
                            forAllCustomer: fields.customerFor[0],
                            createdBy: sessionUserId,
                            createdAt: Date.now()
                        }).then(async function (value) {
                            if (value) {
                                let tokenArr = [];
                                let customerDetails = await models.customers.findOne({ attributes: ['pushWebToken', 'pushAndroidToken', 'pushIosToken'], where: { id: fields.customer[i] } });
                                if (customerDetails) {
                                    if (customerDetails.pushWebToken != null && customerDetails.pushWebToken != '') {
                                        tokenArr.push(customerDetails.pushWebToken);
                                    }
                                    if (customerDetails.pushAndroidToken != null && customerDetails.pushAndroidToken != '') {
                                        tokenArr.push(customerDetails.pushAndroidToken);
                                    }
                                    if (customerDetails.pushIosToken != null && customerDetails.pushIosToken != '') {
                                        tokenArr.push(customerDetails.pushIosToken);
                                    }
                                }
                            }
                        });
                    }
                    if (tokenArr.length > 0) {
                        pushNotification.pushNotification(tokenArr, value.title, value.description);
                    }
                    req.flash('info', 'Successfully our notification created');
                    return res.redirect('/admin/notification/list/1');
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'notificationController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    addOrUpdate
};