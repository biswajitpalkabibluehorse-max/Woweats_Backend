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
    let search = req.query.searchText ? req.query.searchText : '';
    try {

        let contactUsList
        let listCount
        contactUsList = await models.contactUs.findAll({
            where: {
                [Op.or]: [
                    { name: { [Op.like]: `%${search}%` } },
                    { email: { [Op.like]: `%${search}%` } },
                    { mobile: { [Op.like]: `%${search}%` } }
                ]
            }, order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize
        });

        listCount = await models.contactUs.count({
            where: {
                [Op.or]: [
                    { name: { [Op.like]: `%${search}%` } },
                    { email: { [Op.like]: `%${search}%` } },
                    { mobile: { [Op.like]: `%${search}%` } }
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (contactUsList) {
            return res.render('admin/contactUs/list', {
                title: 'Contact Us',
                arrData: contactUsList,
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
            return res.render('admin/contactUs/list', {
                title: 'Contact Us',
                arrData: [],
                titleFilter: '',
                statusFilter: '',
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'contactUsController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list
};