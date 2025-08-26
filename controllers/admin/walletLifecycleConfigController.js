const models = require('../../models/index');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const log = require("../../helpers/logErrorData");

const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'ASC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';

        let data = await models.walletLifecycleConfig.findAll({
            where: {
                [Op.or]: [
                    { transactionType: { [Op.like]: `%${search}%` } },
                    { expDays: { [Op.like]: `%${search}%` } },
                ]
            }, order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.walletLifecycleConfig.count({
            where: {
                [Op.or]: [
                    { transactionType: { [Op.like]: `%${search}%` } },
                    { expDays: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (data) {

            return res.render('admin/walletLifecycleConfig/list', {
                arrData: data,
                listCount: listCount,
                pageCount: pageCount,
                columnName: column,
                orderType: order,
                searchItem: search,
                pageSize: pageSize,
                currentPage: parseInt(page),
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        } else {
            return res.render('admin/configuration/list', {
                arrData: [],
                sessionStoreId: sessionStoreId,
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'settingController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const updateDetails = async (req, res) => {
    try {
        const resp = await models.walletLifecycleConfig.update({
            expDays: Number(req.body.expDays)
        }, { where: { id: req.body.id } });
        res.json({ success: resp > 0 ? true : false })
    } catch (error) {
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    updateDetails
};

