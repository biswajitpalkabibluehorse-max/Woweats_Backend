const models = require('../../models/index');
var flash = require('connect-flash');
var multiparty = require('multiparty');
var helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
var imageHelper = require("../../helpers/uploadImage");
const log = require("../../helpers/logErrorData");


const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';
        let referAndEarn = await models.referAndEarn.findAll({
            attributes: ['id','title', 'cashbackValue', 'minReferelLimit', 'sequence', 'status'], order: [[column, order]], where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { cashbackValue: { [Op.like]: `%${search}%` } },
                    { minReferelLimit: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }, limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.referAndEarn.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { cashbackValue: { [Op.like]: `%${search}%` } },
                    { minReferelLimit: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);
        if (referAndEarn) {
            return res.render('admin/referAndEarn/list', {
                title: 'Instant Cashback List',
                arrData: referAndEarn,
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
            return res.render('admin/referAndEarn/list', {
                title: 'Refer And Earn List',
                arrData: '',
                messages: req.flash('info'),
                errors: req.flash('errors'),
                helper: helper
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'referAndEarnController/list');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        let id = req.params.id;
        var brand = await models.client.findAll({
            attributes: ['id', 'name'],
            where: { status: 'active' }
        });
        if (!id) {
            return res.render('admin/referAndEarn/addedit', {
                title: 'Add Referel And Earn Details',
                arrData: '',
                helper: helper,
                brand: brand,
                selectedBrand: '',
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            let referAndEarn = await models.referAndEarn.findOne({ where: { id: id } });
            var selectedBrand = (referAndEarn.brandIds && referAndEarn.brandIds != '' && referAndEarn.brandIds != null) ? referAndEarn.brandIds.split(',') : [];
            if (referAndEarn) {
                return res.render('admin/referAndEarn/addedit', {
                    title: 'Edit Referel And Earn Details',
                    arrData: referAndEarn,
                    helper: helper,
                    brand: brand,
                    selectedBrand: selectedBrand,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            }
        }
    } catch (error) {
        await log.errorInformationLog(error, 'referAndEarnController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    try {
        let sessionUserId = req.session.user.id;
        let form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            let id = fields.updateId[0];
            let title = (fields.title && fields.title[0] != '') ? fields.title[0] : null;
            let cashbackValue = (fields.cashbackValue && fields.cashbackValue[0] != '') ? fields.cashbackValue[0] : null;
            let minReferelLimit = (fields.minReferelLimit && fields.minReferelLimit[0] != '') ? fields.minReferelLimit[0] : null;
            let sequence = (fields.sequence && fields.sequence[0] != '') ? fields.sequence[0] : null;
            let status = fields.status[0];

            // let brands = (fields.brand && Array.isArray(fields.brand)) ? fields.brand.join(',') : fields.brand;

            if (!id) {
                if (cashbackValue != '') {
                    await models.referAndEarn.create({
                        title: title,
                        cashbackValue: cashbackValue,
                        minReferelLimit: minReferelLimit,                        
                        sequence: sequence,
                        status: status,
                        createdBy: sessionUserId
                    }).then(async (value) => {
                        if (value) {
                            req.flash('info', 'Successfully Refer And Earn created');
                            return res.redirect('/admin/referAndEarn/list/1');
                        }
                    }).catch((error) => {
                        req.flash('errors', 'Something went wrong');
                    });
                } else {
                    req.flash('errors', 'Please fill the required fields.')
                    return res.redirect('back')
                }
            } else {
                if (cashbackValue != '') {

                    await models.referAndEarn.update({
                        title: title,
                        cashbackValue: cashbackValue,
                        minReferelLimit: minReferelLimit,                        
                        sequence: sequence,
                        status: status,
                        updatedBy: sessionUserId,
                    }, { where: { id: id } }).then((value) => {
                        if (value) {
                            req.flash('info', 'Successfully Refer And Earn updated');
                            return res.redirect('/admin/referAndEarn/list/1');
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
        await log.errorInformationLog(error, 'referAndEarnController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const deleteReferData = async (req, res) => {
    var id = req.body.id;
    await models.referAndEarn.destroy({
        where: { id: id },
    }).then((affected_rows) => {
        if (affected_rows > 0) {
            return res.status(200).send({ "success": true, "message": "Refer And Earn  deleted successfully!" });
        } else {
            return res.status(200).send({ "success": false, "message": "Failed to delete Refer And Earn !" });
        }
    }).catch(async (error) => {
        await log.errorInformationLog(error, 'referAndEarnController/delete');
        return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
    });
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteReferData
};
