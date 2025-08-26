const models = require('../../models/index');
const multiparty = require('multiparty');
const helper = require('../../helpers/helper_functions');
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

        let faqList
        let listCount
        faqList = await models.faq.findAll({
            where: {
                [Op.or]: [
                    { question: { [Op.like]: `%${search}%` } },
                    { answer: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }, order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize
        });

        listCount = await models.faq.count({
            where: {
                [Op.or]: [
                    { question: { [Op.like]: `%${search}%` } },
                    { answer: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (faqList) {
            return res.render('admin/faq/list', {
                title: 'FAQ',
                arrData: faqList,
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
            return res.render('admin/faq/list', {
                title: 'FAQ',
                arrData: [],
                titleFilter: '',
                statusFilter: '',
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'faqController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
}

const view = async (req, res) => {
    var id = req.params.id;
    const currentPage = parseInt(req.query.page) || 1;
    let pageSize = parseInt(req.query.pagesize) || 10;
    try {
        if (!id) {
            return res.render('admin/faq/addedit', {
                title: 'Add FAQ',
                arrData: '',
                helper: helper,
                currentPage: currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            await models.faq.findOne({
                where: {
                    id: id
                },
            }).then(async function (faqDetails) {
                return res.render('admin/faq/addedit', {
                    title: 'Add FAQ',
                    arrData: faqDetails,
                    helper: helper,
                    currentPage: currentPage,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'faqController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    const sessionUserId = req.session.user.id;
    let pageSize = parseInt(req.query.pagesize) || 10;
    try {
        var form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            var id = fields.updateId[0];
            let question = fields.question[0];
            let answer = fields.answer[0];
            let sequence = fields.sequence[0];
            let status = fields.status[0];
            var currentPage = 1;
            if (id) {
                currentPage = fields.currentPage
            }
            if (!id) {
                if (question != '' && answer != '') {
                    await models.faq.create({
                        question: question,
                        answer: answer,
                        sequence: sequence,
                        status: status,
                        createdBy: sessionUserId,
                        createdAt: Date.now()
                    }).then(function (value) {
                        if (value) {
                            req.flash('info', 'Successfully our faq created');
                            return res.redirect('/admin/faq/list/1');
                        } else {
                            req.flash('errors', 'Something went wrong');
                        }
                    }).catch(function (error) {
                        req.flash('errors', 'Something went wrong');
                    });
                } else {
                    req.flash('errors', 'Please fill the required fields.')
                    return res.redirect('back')
                }
            } else {
                if (question != '' && answer != '') {
                    await models.faq.update({
                        question: question,
                        answer: answer,
                        sequence: sequence,
                        status: status,
                        updatedBy: sessionUserId,
                        updatedAt: Date.now()
                    }, { where: { id: id } }).then(function (value) {
                        if (value) {
                            req.flash('info', 'Successfully our faq updated');
                            return res.redirect(`/admin/faq/list/${currentPage}?pagesize=${pageSize}`);
                        } else {
                            req.flash('errors', 'Something went wrong');
                        }
                    }).catch(function (error) {
                        req.flash('errors', 'Something went wrong');
                    });
                } else {
                    req.flash('errors', 'Please fill the required fields.')
                    return res.redirect('back')
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'faqController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const deleteFaq = async (req, res) => {
    try {
        var id = req.body.id;
        models.faq.destroy({
            where: { id: id },
        }).then((affected_rows) => {
            if (affected_rows > 0) {
                return res.status(200).send({ "success": true, "message": "FAQ  deleted successfully!" });
            } else {
                return res.status(200).send({ "success": false, "message": "Failed to delete FAQ !" });
            }
        }).catch((error) => {
            console.log(error);
            return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
        });
    } catch (error) {
        await log.errorInformationLog(error, 'faqController/delete');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteFaq
};