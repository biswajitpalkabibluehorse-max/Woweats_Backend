const models = require('../../models/index');
const multiparty = require('multiparty');
const helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const moment = require('moment');
const log = require("../../helpers/logErrorData");

const list = async (req, res) => {

    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';

        let brandVisitCouponList
        let listCount
        brandVisitCouponList = await models.brandVisitCoupon.findAll({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { couponCode: { [Op.like]: `%${search}%` } },,
                    { assignDate: { [Op.like]: `%${search}%` } },
                    { expDate: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }, order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize
        });

        listCount = await models.brandVisitCoupon.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { couponCode: { [Op.like]: `%${search}%` } },,
                    { assignDate: { [Op.like]: `%${search}%` } },
                    { expDate: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (brandVisitCouponList) {
            return res.render('admin/brandVisitCoupon/list', {
                title: 'brandVisitCoupon',
                arrData: brandVisitCouponList,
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
            return res.render('admin/brandVisitCoupon/list', {
                title: 'brandVisitCoupon',
                arrData: [],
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
        }
    } catch (error) {
        await log.errorInformationLog(error, 'brandVisitCouponController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list
};