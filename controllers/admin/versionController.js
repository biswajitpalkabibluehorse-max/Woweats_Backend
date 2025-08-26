const models = require('../../models/index');
const multiparty = require('multiparty');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const moment = require('moment');
const log = require("../../helpers/logErrorData");

const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'ASC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';

        let data = await models.version.findAll({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { value: { [Op.like]: `%${search}%` } },
                ]
            }, order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.version.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { value: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (data) {
            return res.render('admin/version/list', {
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
            return res.render('admin/version/list', {
                arrData: [],
                sessionStoreId: sessionStoreId,
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'versionController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    var id = req.body.id;
    try {
        let versionDetails = await models.version.findOne({
            where: {
                id: id,
            }
        });
        res.json({ versionDetails });
    } catch (error) {
        await log.errorInformationLog(error, 'versionController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const updateDetails = async (req, res) => {
    let sessionUserId = req.session.user.id;
    try {
        let form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            const id = fields.updateId[0] || null
            await models.version.update({
                title: fields.versionName[0],
                value: fields.value[0],
                isUpdateRequire: fields.isUpdateRequire[0],
                updatedBy: sessionUserId,
                updatedAt: Date.now()
            }, { where: { id: id } }).then(function (value) {
                if (value > 0) {
                    req.flash('info', 'Successfully our bonus percentage updated');
                    return res.redirect('/admin/version/list/1');
                }
            });
        });
    } catch (error) {
        await log.errorInformationLog(error, 'versionController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    updateDetails
};

