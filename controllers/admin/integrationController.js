const models = require('../../models/index');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const log = require("../../helpers/logErrorData");



const list = async (req, res) => {
    let column = req.query.column || 'id';
    let order = req.query.order || 'DESC';
    let pagesizes = req.query.pagesize || 10;
    let pageSize = parseInt(pagesizes);
    let page = req.params.page || 1;
    try {

        let integrationList
        let listCount
        integrationList = await models.integration.findAll({ order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize });

        listCount = await models.integration.count({});

        let pageCount = Math.ceil(listCount / pageSize);

        if (integrationList.length > 0) {
            return res.render('admin/integration/list', {
                title: 'integration',
                arrData: integrationList,
                listCount: listCount,
                pageCount: pageCount,
                columnName: column,
                orderType: order,
                titleFilter: '',
                statusFilter: '',
                pageSize: pageSize,
                currentPage: parseInt(page),
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        } else {
            return res.render('admin/integration/list', {
                title: 'integration',
                arrData: [],
                titleFilter: '',
                statusFilter: '',
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'integrationController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const statusChange = async (req, res, next) => {
    try {
        var id = req.params.id;
        var orderStatusData = req.params.data;
        if (!id) {
            res.status(200).send({ status: 205, message: "Id not found" });
        } else {
            await models.integration.update({
                status: orderStatusData,
            }, { where: { id: id } })
        }
    } catch {
        await log.errorInformationLog(error, 'integrationController/statusChange');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    statusChange
};