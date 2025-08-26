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
        let instantCashback = await models.instantCashback.findAll({
            attributes: ['id', 'cashbackValue', 'minPurchaseLimit', 'maxPurchaseLimit', 'status'], order: [[column, order]], where: {
                [Op.or]: [
                    { cashbackValue: { [Op.like]: `%${search}%` } },
                    { minPurchaseLimit: { [Op.like]: `%${search}%` } },
                    { maxPurchaseLimit: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }, limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.instantCashback.count({
            where: {
                [Op.or]: [
                    { cashbackValue: { [Op.like]: `%${search}%` } },
                    { minPurchaseLimit: { [Op.like]: `%${search}%` } },
                    { maxPurchaseLimit: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);
        if (instantCashback) {
            return res.render('admin/instantCashback/list', {
                title: 'Instant Cashback List',
                arrData: instantCashback,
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
            return res.render('admin/instantCashback/list', {
                title: 'Instant Cashback List',
                arrData: '',
                messages: req.flash('info'),
                errors: req.flash('errors'),
                helper: helper
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'instantCashbackController/list');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        let id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        let pageSize = parseInt(req.query.pagesize) || 10;

        if (!id) {
            return res.render('admin/instantCashback/addedit', {
                title: 'Add Instant Cashback',
                arrData: '',
                bannerSection: [],
                bannerDisplay: [],
                helper: helper,
                currentPage: currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            let instantCashback = await models.instantCashback.findOne({
                where: { id: id }
            }).then(async function (instantCashback) {
                if (instantCashback) {
                    var dataArr = [];
                    var imageUrl = '';
                    var image = '';
                    if (instantCashback.image != '' && instantCashback.image != null) {
                        imageUrl = await imageHelper.getUrl(instantCashback.image);
                        if (imageUrl != '') {
                            image = imageUrl;
                        }
                    }
                    'id', 'title', 'image', 'cashbackValue', 'minPurchaseLimit', 'maxPurchaseLimit', 'sequence', 'status'
                    dataArr.push({
                        "id": instantCashback.id,
                        "title": instantCashback.title,
                        "image": image,                        
                        "cashbackValue": instantCashback.cashbackValue,
                        "minPurchaseLimit": instantCashback.minPurchaseLimit,
                        "maxPurchaseLimit": instantCashback.maxPurchaseLimit,
                        "sequence": instantCashback.sequence,
                        "status": instantCashback.status,
                    })
                    
                    if (instantCashback) {
                        return res.render('admin/instantCashback/addedit', {
                            title: 'Edit Instant Cashback',
                            arrData: dataArr.length > 0 ? dataArr[0] : [],                            
                            bannerSection: [],
                            bannerDisplay: [],
                            helper: helper,
                            currentPage: currentPage,
                            messages: req.flash('info'),
                            errors: req.flash('errors')
                        });
                    }
                }
            });
        }

    } catch (error) {
        await log.errorInformationLog(error, 'instantCashbackController/view');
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
            let minPurchaseLimit = (fields.minPurchaseLimit && fields.minPurchaseLimit[0] != '') ? fields.minPurchaseLimit[0] : null;
            let maxPurchaseLimit = (fields.maxPurchaseLimit && fields.maxPurchaseLimit[0] != '') ? fields.maxPurchaseLimit[0] : null;
            let sequence = (fields.sequence && fields.sequence[0] != '') ? fields.sequence[0] : null;
            let status = fields.status[0];
           
            let imageName = `instantCashback/instantCashback${title}_web.jpg`;
            if (!id) {
                if (cashbackValue != '') {
                    await models.instantCashback.create({
                        title: title,
                        cashbackValue: cashbackValue,
                        minPurchaseLimit: minPurchaseLimit,
                        maxPurchaseLimit: maxPurchaseLimit,
                        sequence: sequence,
                        status: status,
                        createdBy: sessionUserId
                    }).then(async (value) => {
                        if (value) {
                            if (files.image[0].originalFilename != '' && files.image[0].originalFilename != null) {
                                let uploadimageResponse = await imageHelper.awsImageUpload(files.image[0], imageName);
                                if (uploadimageResponse == true) {
                                    await models.instantCashback.update({
                                        image: imageName,
                                    }, { where: { id: value.id } });
                                }
                            } 
                            req.flash('info', 'Successfully Instant Cashback created');
                            return res.redirect('/admin/instantCashback/list/1');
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
                    let instantCashbackImage = await models.instantCashback.findOne({ attributes: ['id','image'], where: { id: id } });
                    let uploadimageResponse = false;

                    if (files.image[0].originalFilename != '' && files.image[0].originalFilename != null) {
                        uploadimageResponse = await imageHelper.awsImageUpload(files.image[0], imageName);
                    }                   
                    let oldImageUrl = instantCashbackImage.image
                    await models.instantCashback.update({
                        title: title,
                        cashbackValue: cashbackValue,
                        minPurchaseLimit: minPurchaseLimit,
                        maxPurchaseLimit: maxPurchaseLimit,
                        sequence: sequence,
                        image: uploadimageResponse == true ? imageName : oldImageUrl,
                        status: status,
                        updatedBy: sessionUserId,
                    }, { where: { id: id } }).then((value) => {
                        if (value) {
                            req.flash('info', 'Successfully Instant Cashback updated');
                            return res.redirect('/admin/instantCashback/list/1');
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
        await log.errorInformationLog(error, 'instantCashbackController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const deleteCashback = async (req, res) => {
    var id = req.body.id;
    await models.instantCashback.destroy({
        where: { id: id },
    }).then((affected_rows) => {
        if (affected_rows > 0) {
            return res.status(200).send({ "success": true, "message": "instant Cashback  deleted successfully!" });
        } else {
            return res.status(200).send({ "success": false, "message": "Failed to delete instant Cashback !" });
        }
    }).catch(async (error) => {
        await log.errorInformationLog(error, 'instantCashbackController/delete');
        return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
    });
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteCashback
};
