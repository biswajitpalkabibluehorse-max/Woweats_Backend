var models = require('../../models');
var flash = require('connect-flash');
var multiparty = require('multiparty');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const helper = require('../../helpers/helper_functions');
const slugify = require('../../helpers/slugify')
const log = require("../../helpers/logErrorData");


const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';
        let cmsList = await models.cms.findAll({
            attributes: ['id', 'title', 'description', 'status'], order: [[column, order]],
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            },
            limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.cms.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);
        if (cmsList) {
            return res.render('admin/cms/list', {
                title: 'page List',
                arrData: cmsList,
                listCount: listCount,
                pageCount: pageCount,
                columnName: column,
                orderType: order,
                searchItem: search,
                pageSize: pageSize,
                currentPage: parseInt(page),
                messages: req.flash('info'),
                errors: req.flash('errors'),
                helper: helper
            });
        } else {
            return res.render('admin/cms/list', {
                title: 'cms List',
                arrData: [],
                listCount: listCount,
                pageCount: pageCount,
                columnName: column,
                orderType: order,
                searchItem: search,
                pageSize: pageSize,
                messages: req.flash('info'),
                errors: req.flash('errors'),
                helper: helper
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'cmsController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        let id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        let pageSize = parseInt(req.query.pagesize) || 10;
        if (!id) {
            return res.render('admin/cms/addedit', {
                title: 'Add Page ',
                arrData: '',
                helper: helper,
                currentPage: currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            let cms = await models.cms.findOne({ where: { id: id } });
            if (cms) {
                return res.render('admin/cms/addedit', {
                    title: 'Edit cms  ',
                    arrData: cms,
                    helper: helper,
                    currentPage: currentPage,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            }
        }
    } catch {
        await log.errorInformationLog(error, 'cmsController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    let sessionUserId = req.session.user.id;
    let pageSize = parseInt(req.query.pagesize) || 10;
    let form = new multiparty.Form();
    form.parse(req, async (err, fields) => {
        const slugName = slugify(fields.title[0]);
        let id = fields.updateId[0];
        let title = fields.title[0];
        let description = fields.description[0];
        let status = fields.status[0]
        var currentPage = 1;
        if (id) {
            currentPage = fields.currentPage
        }
        if (!id) {
            if (title != '' && status != '') {
                await models.cms.create({
                    title: title,
                    slug: slugName,
                    description: description,
                    status: status,
                    createdBy: sessionUserId,
                }).then((value) => {
                    if (value) {
                        req.flash('info', 'Successfully cms created');
                        return res.redirect('/admin/cms/list/1');
                    }
                }).catch((error) => {
                    req.flash('errors', 'Something went wrong');
                });
            } else {
                req.flash('errors', 'Please fill the required fields.')
                return res.redirect('back')
            }
        } else {
            if (title != '' && status != '') {
                await models.cms.update({
                    title: title,
                    description: description,
                    status: status,
                    updatedBy: sessionUserId,
                }, { where: { id: id } }).then((value) => {
                    if (value) {
                        req.flash('info', 'Successfully cms updated');
                        return res.redirect(`/admin/cms/list/${currentPage}?pagesize=${pageSize}`);
                    }
                }).catch((error) => {
                    req.flash('errors', 'Something went wrong');
                });
            } else {
                req.flash('errors', 'Please fill the required fields.')
                return res.redirect('back')
            }
        }
    });
};

const deleteCms = async (req, res) => {
    try {
        var id = req.body.id;
        models.cms.destroy({
            where: { id: id },
        }).then((affected_rows) => {
            if (affected_rows > 0) {
                return res.status(200).send({ "success": true, "message": "CMS  deleted successfully!" });
            } else {
                return res.status(200).send({ "success": false, "message": "Failed to delete CMS !" });
            }
        }).catch((error) => {
            return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
        });
    } catch (error) {
        await log.errorInformationLog(error, 'cmsController/delete');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteCms
};