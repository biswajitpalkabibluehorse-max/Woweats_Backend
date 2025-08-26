const models = require('../../models/index');
var multiparty = require('multiparty');
var helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const log = require("../../helpers/logErrorData");

const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';

        let visitedOffer = await models.visitedOffer.findAll({
            order: [[column, order]], where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }, limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.visitedOffer.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }
        });


        let pageCount = Math.ceil(listCount / pageSize);
        if (visitedOffer.length > 0) {
            let dataArr = [];
            for (var i = 0; i < visitedOffer.length; i++) {
                var brand = await models.client.findOne({
                    attributes: ['id', 'name'],
                    where: { id: visitedOffer[i].brandId, status: 'active' }
                });
                dataArr.push({
                    "id": visitedOffer[i].id,
                    "title": visitedOffer[i].title,
                    "brandName": brand ? brand.name : "",
                    "status": visitedOffer[i].status
                });
            }
            return res.render('admin/visitedOffer/list', {
                title: 'visitedOffer List',
                arrData: dataArr,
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
            return res.render('admin/visitedOffer/list', {
                title: 'visitedOffer List',
                arrData: '',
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
        }
    } catch (error) {
        await log.errorInformationLog(error, 'visitedOfferController/list');
    }
}

const view = async (req, res) => {
    try {
        let id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        let pageSize = parseInt(req.query.pagesize) || 10;
        var brand = await models.client.findAll({
            attributes: ['id', 'name'],
            where: { status: 'active' }
        });
        if (!id) {
            return res.render('admin/visitedOffer/addedit', {
                title: 'Add visitedOffer',
                arrData: '',
                helper: helper,
                brand: brand,
                selectedBrand: '',
                currentPage: currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            let visitedOffer = await models.visitedOffer.findOne({ where: { id: id } });
            var selectedBrand = (visitedOffer.brandIds && visitedOffer.brandIds != '' && visitedOffer.brandIds != null) ? visitedOffer.brandIds.split(',') : [];
            if (visitedOffer) {
                return res.render('admin/visitedOffer/addedit', {
                    title: 'Edit visitedOffer',
                    arrData: visitedOffer,
                    helper: helper,
                    brand: brand,
                    selectedBrand: selectedBrand,
                    currentPage: currentPage,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            }
        }
    } catch {
        await log.errorInformationLog(error, 'visitedOfferController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    try {
        let sessionUserId = req.session.user.id;
        let form = new multiparty.Form();
        let pageSize = parseInt(req.query.pagesize) || 10;
        form.parse(req, async function (err, fields, files) {
            let id = fields.updateId[0];
            let title = fields.title[0];
            let description = fields.description[0];
            let brandId = fields.brandId[0];
            let status = fields.status[0];
            let visitCount = fields.visitCount[0];
            var currentPage = 1;
            if (id) {
                currentPage = fields.currentPage
            }
            if (!id) {
                if (title != '' && brandId != '') {
                    await models.visitedOffer.create({
                        brandId: brandId,
                        title: title,
                        description: description,
                        status: status,
                        visitCount: visitCount,
                        createdBy: sessionUserId
                    }).then(async (value) => {
                        if (value) {
                            req.flash('info', 'Successfully Offer created');
                            return res.redirect('/admin/visitedOffer/list/1');
                        }
                    }).catch((error) => {
                        req.flash('errors', 'Something went wrong');
                    });
                } else {
                    req.flash('errors', 'Please fill the required fields.')
                    return res.redirect('back')
                }
            } else {
                if (title != '' && description != '' && brandId != '') {
                    await models.visitedOffer.update({
                        brandId: brandId,
                        title: title,
                        description: description,
                        visitCount: visitCount,
                        status: status
                    }, { where: { id: id } }).then((value) => {
                        if (value) {
                            req.flash('info', 'Successfully Offer updated');
                            return res.redirect(`/admin/visitedOffer/list/${currentPage}?pagesize=${pageSize}`);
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
    } catch (error) {
        await log.errorInformationLog(error, 'visitedOfferController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const deleteVisitedOffer = async (req, res) => {
    var id = req.body.id;
    await models.visitedOffer.destroy({
        where: { id: id },
    }).then((affected_rows) => {
        if (affected_rows > 0) {
            return res.status(200).send({ "success": true, "message": "Visited Offer  deleted successfully!" });
        } else {
            return res.status(200).send({ "success": false, "message": "Failed to delete Visited Offer !" });
        }
    }).catch(async (error) => {
        await log.errorInformationLog(error, 'visitedOfferController/delete');
        return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
    });
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteVisitedOffer
};
