var models = require("../../models/index");
var multiparty = require("multiparty");
const paginate = require("express-paginate");
var helper = require("../../helpers/helper_functions");
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const log = require("../../helpers/logErrorData");
var imageHelper = require("../../helpers/uploadImage");


const productList = async (req, res, next) => {
    var currPage = req.query.page ? req.query.page : 0;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;
    var offset = currPage != 0 ? currPage * limit - limit : 0;
    var keyword = req.query.search ? req.query.search.trim() : "";
    var brandIds = req.query.brandIds ? req.query.brandIds : '';
    let searchStore = req.query.storeSearchText ? req.query.storeSearchText : '';
    let userPermission = true;

    let brandIdsArr = [];
    if (brandIds != '' && brandIds != null) {
        brandIdsArr = brandIds.split(',');
    }
    if (userPermission == false) {
        req.flash('errors', 'Contact Your administrator for permission');
        res.redirect('/admin/dashboard');
    } else {
        try {
            let brandList = await models.client.findAll({ attributes: ['id', 'name'], where: { status: 'active' } });
            let whereCondition
            let storeDetails = [];
            if (brandIdsArr.length > 0) {
                whereCondition = { visibility: 'Not Visible Individually', title: { [Op.like]: `%${keyword}%` }, clientId: { [Op.in]: brandIdsArr }, isConfigurable: { [Op.in]: [0, null] } }
            } else {
                whereCondition = { visibility: 'Not Visible Individually', title: { [Op.like]: `%${keyword}%` }, clientId: null, isConfigurable: { [Op.in]: [0, null] } }
            }

            await models.masterProducts.count({
                where: whereCondition
            }).then(async productCount => {
                if (productCount) {
                    await models.masterProducts.findAll({
                        where: whereCondition,
                        order: [['id', 'DESC']],
                        offset: offset,
                        limit: limit,
                    }).then(async (value) => {
                        let productValues = []
                        for (let productv of value) {
                            let pv = productv.dataValues

                            productValues.push(pv)
                        }

                        await models.masterProductCategory.findAll({
                            attributes: ['id', 'categoryId', 'productId'],
                            include: [{
                                attributes: ['title'],
                                model: models.masterCategories,
                            }], where: { brandId: { [Op.in]: brandIdsArr } }
                        }).then(async productCategory => {
                            const itemCount = productCount > 0 ? productCount : 0;
                            const pageCount = productCount > 0 ? Math.ceil(productCount / limit) : 1;
                            const previousPageLink = paginate.hasNextPages(req)(pageCount);
                            const startItemsNumber = currPage == 0 || currPage == 1 ? 1 : (currPage - 1) * limit + 1;
                            const endItemsNumber = pageCount == currPage || pageCount == 1 ? itemCount : currPage * limit;
                            return res.render("admin/masterAddonsProduct/list", {
                                title: "Master Product",
                                arrSearchData: keyword,
                                arrData: productValues,
                                brandList: brandList,
                                selectedBrand: brandIdsArr,
                                storeDetails: storeDetails,
                                arrProductCategory: productCategory,
                                helper: helper,
                                messages: req.flash("info"),
                                errors: req.flash("errors"),
                                pageCount,
                                itemCount,
                                pageSize: limit,
                                currentPage: currPage,
                                searchStore: searchStore,
                                previousPage: previousPageLink,
                                startingNumber: startItemsNumber,
                                endingNumber: endItemsNumber,
                                pages: paginate.getArrayPages(req)(
                                    limit,
                                    pageCount,
                                    currPage
                                ),
                            });
                        });
                    })
                } else {
                    return res.render("admin/masterAddonsProduct/list", {
                        title: "Master Product",
                        arrSearchData: '',
                        arrData: '',
                        brandList: brandList,
                        selectedBrand: brandIdsArr,
                        storeDetails: storeDetails,
                        arrproductCategory: '',
                        helper: helper,
                        messages: req.flash("info"),
                        errors: req.flash("errors"),
                        pageCount: 0,
                        itemCount: 0,
                        pageSize: limit,
                        currentPage: currPage,
                        searchStore: searchStore,
                        previousPage: '',
                        startingNumber: '',
                        endingNumber: '',
                        pages: paginate.getArrayPages(req)(
                            limit,
                            0,
                            currPage,
                            keyword
                        ),
                    });
                }
            });
        } catch (error) {
            req.flash('errors', 'something went wrong');
            return res.redirect('back');
        }
    }
};

const view = async (req, res) => {
    var currPage = req.query.page ? req.query.page : 0;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;
    try {
        let id = req.params.id;

        if (!id) {
            return res.render('admin/masterAddonsProduct/addedit', {
                title: 'Add  Product',
                arrData: '',
                helper: helper,
                pageSize: limit,
                currentPage: currPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            let product = await models.masterProducts.findOne({ where: { id: id } });
            if (product) {
                return res.render('admin/masterAddonsProduct/addedit', {
                    title: 'Edit  Product ',
                    arrData: product,
                    helper: helper,
                    pageSize: limit,
                    currentPage: currPage,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            }
        }
    } catch {
        await log.errorInformationLog(error, 'masterAddonsProductController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    var currPage = req.query.page ? req.query.page : 0;
    var pagesize = req.query.pagesize ? parseInt(req.query.pagesize) : 10;
    try {
        let sessionUserId = req.session.user.id;
        let form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            let id = fields.updateId[0];
            let title = fields.title[0];
            let sequence = fields.sequence[0] != '' ? fields.sequence[0] : null;
            let inStock = fields.inStock[0];
            let shortDescription = fields.shortDescription[0];
            let description = fields.description[0];
            let vegOnly = fields.vegOnly[0];
            let price = fields.price[0];
            let refId = fields.refId[0];
            let merchantRefId = fields.merchantRefId[0];
            let categoryRefId = fields.categoryRefId[0];
            let subCategoryRefId = fields.subCategoryRefId[0] != '' ? fields.subCategoryRefId[0] : null;
            let status = fields.status[0]

            if (!id) {
                if (title != '' && sequence != '' && status != '') {
                    await models.masterProducts.create({
                        title: title,
                        slug: title,
                        sequence: sequence,
                        inStock: inStock,
                        shortDescription: shortDescription,
                        description: description,
                        vegOnly: vegOnly,
                        price: price,
                        status: status,
                        createdBy: sessionUserId,
                    }).then(async (value) => {
                        if (value) {
                            if (files.imageUrl[0].originalFilename != '' && files.imageUrl[0].originalFilename != null) {
                                uploadImageResponse = await imageHelper.uploadAdminImage(files.imageUrl[0], 'wowmomo/masterAddonsProduct');
                            }
                            await models.masterProducts.update({
                                imageUrl: (uploadImageResponse && uploadImageResponse.url != null) ? uploadImageResponse.url : ''
                            }, { where: { id: value.id } }).then(function (val) {
                                if (val) {
                                    req.flash('info', 'Successfully  master product created');
                                    return res.redirect(`/admin/masterAddonsProduct`);
                                }
                            })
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
                    let uploadImageResponse = '';
                    let productImage = await models.masterProducts.findOne({ attributes: ['imageUrl'], where: { id: id } });
                    if (files.imageUrl[0].originalFilename != '' && files.imageUrl[0].originalFilename != null) {
                        uploadImageResponse = await imageHelper.uploadAdminImage(files.imageUrl[0], 'wowmomo/masterAddonsProduct');
                    }
                    let oldImageUrl = productImage.imageUrl
                    await models.masterProducts.update({
                        title: title,
                        slug: title,
                        sequence: sequence,
                        inStock: inStock,
                        shortDescription: shortDescription,
                        description: description,
                        vegOnly: vegOnly,
                        price: price,
                        refId: refId,
                        merchantRefId: merchantRefId,
                        categoryRefId: categoryRefId,
                        subCategoryRefId: subCategoryRefId,
                        status: status,
                        updatedBy: sessionUserId,
                        imageUrl: (uploadImageResponse && uploadImageResponse.url != null) ? uploadImageResponse.url : oldImageUrl
                    },
                        { where: { id: id } }).then((value) => {
                            if (value) {
                                req.flash('info', 'Successfully master products updated');
                                return res.redirect(`/admin/masterAddonsProduct?page=${currPage}&pagesize=${pagesize}&brandIds=${req?.query?.brandIds}`);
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
    } catch {
        await log.errorInformationLog(error, 'masterAddonsProductController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    productList,
    view,
    addOrUpdate
};