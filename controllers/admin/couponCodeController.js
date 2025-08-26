const models = require('../../models/index');
const multiparty = require('multiparty');
const helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const moment = require('moment');
const log = require("../../helpers/logErrorData");

const list = async (req, res) => {

    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';

        let couponCodeList
        let listCount
        couponCodeList = await models.couponCode.findAll({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { couponCode: { [Op.like]: `%${search}%` } },,
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }, order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize
        });

        listCount = await models.couponCode.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { couponCode: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (couponCodeList) {
            return res.render('admin/couponCode/list', {
                title: 'couponCode',
                arrData: couponCodeList,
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
            return res.render('admin/couponCode/list', {
                title: 'couponCode',
                arrData: [],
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
        }
    } catch (error) {
        await log.errorInformationLog(error, 'couponCodeController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        const id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pagesize) || 10;

        const dealCodeList = await models.dealCode.findAll({
            attributes: ['id', 'title', 'dealCode'],
            where: { status: 'Yes' }
        });

        let couponCode = {};
        let selectedStore = [];
        let selectedCategory = [];
        let selectedProduct = [];
        let selectedProducts = [];
        let selectedDealCode = [];
        let offerFrom = '';
        let offerTo = '';
        let title = 'Add Coupon Code';
        if (id) {
            title = 'Edit Coupon Code';
            couponCode = await models.couponCode.findOne({ where: { id } });
            if (!couponCode) {
                selectedStore = couponCode.storeId ? couponCode.storeId.split(',') : [];
                selectedCategory = couponCode.purchesProductCategoryids ? couponCode.purchesProductCategoryids.split(',') : [];
                selectedProduct = couponCode.purchesProductids ? couponCode.purchesProductids.split(',') : [];
                selectedProducts = couponCode.offerItemid ? couponCode.offerItemid.split(',') : [];
                selectedDealCode = couponCode.dealCode ? couponCode.dealCode.split(',') : [];
                offerFrom = moment(couponCode.offerFrom).format('YYYY-MM-DDTHH:mm:ss');
                offerTo = moment(couponCode.offerTo).format('YYYY-MM-DDTHH:mm:ss');
            }
        }
        return res.render('admin/couponCode/addedit', {
            title: title,
            productList: [],
            categoriesList: [],
            brandList: [],
            storeList: [],
            dealCodeList,
            arrData: couponCode,
            offerFromDateTime: offerFrom,
            offerToDateTime: offerTo,
            offerItemList: [],
            offerItemCategoryList: [],
            selectedBrand: [],
            selectedStore,
            selectedCategory,
            selectedProduct,
            selectedProducts,
            currentPage,
            helper,
        });
    } catch (error) {
        await log.errorInformationLog(error, 'couponCodeController/view');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    const body = req.body; // Extract body from the request object
    const sessionUserId = req.session.user.id;
    let pageSize = parseInt(req.query.pagesize) || 10;

    try {
        const id = body.updateId ? body.updateId : null;
        let currentPage = 1;
        if (id) {
            currentPage = body.currentPage;
        }

        // Define purchesProductCategoryids
        let purchesProductCategoryids = null;
        if (body.purchesProductCategoryids && body.purchesProductCategoryids !== '') {
            purchesProductCategoryids = Array.isArray(body.purchesProductCategoryids)
                ? body.purchesProductCategoryids.join(',')
                : body.purchesProductCategoryids;
        }

        // Define purchesProductids
        let purchesProductids = null;
        if (body.purchesProductids && body.purchesProductids !== '') {
            purchesProductids = Array.isArray(body.purchesProductids)
                ? body.purchesProductids.join(',')
                : body.purchesProductids;
        }

        // Define offerItemCategory
        let offerItemCategory = null;
        if (body.offerItemCategory && body.offerItemCategory !== '') {
            offerItemCategory = Array.isArray(body.offerItemCategory)
                ? body.offerItemCategory.join(',')
                : body.offerItemCategory;
        }

        // Define offerItemid
        let offerItemid = null;
        if (body.offerItemid && body.offerItemid !== '') {
            offerItemid = Array.isArray(body.offerItemid)
                ? body.offerItemid.join(',')
                : body.offerItemid;
        }

        // Define offerItemid
        let dealCode = null;
        if (body.dealCode && body.dealCode !== '') {
            dealCode = Array.isArray(body.dealCode)
                ? body.dealCode.join(',')
                : body.dealCode;
        }

        // Define storeId
        let storeId = null;
        if (body.storeId && body.storeId !== '') {
            storeId = Array.isArray(body.storeId)
                ? body.storeId.join(',')
                : body.storeId;
        }

        const offerItemprice = body.offerItemprice !== '' ? parseInt(body.offerItemprice) : null;
        const offerTo = body.offerTo || null;
        const purchesProductQty = body.purchesProductQty || null;
        const maxDiscountValue = body.maxDiscountValue !== '' ? parseInt(body.maxDiscountValue) : null;
        const minCartvalue = body.minCartvalue !== '' ? parseInt(body.minCartvalue) : null;
        const discountValue = body.discountValue !== '' ? parseInt(body.discountValue) : null;

        let autoGenerate = body.autoGenerate || 'no';
        let couponFormat = null;
        let couponQuantityLength = 1;
        let couponQuantity = null;
        let codeLength = null;
        let codePrefix = null;
        let codeSuffix = null;
        let codeCodeData = body.couponCode || '';

        if (autoGenerate === 'yes') {
            couponQuantityLength = body.couponQuantity || 1;
            couponFormat = body.couponFormat || null;
            couponQuantity = body.couponQuantity || null;
            codeLength = body.codeLength || null;
            codePrefix = body.codePrefix || '';
            codeSuffix = body.codeSuffix || '';
        }

        let result;

        if (!id) {
            for (let i = 0; i < couponQuantityLength; i++) {
                if (autoGenerate === 'yes') {
                    let chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
                    if (couponFormat === 'Number') {
                        chars = '0123456789';
                    } else if (couponFormat === 'Character') {
                        chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
                    }

                    let generatedCode = '';
                    for (let j = 0; j < codeLength; j++) {
                        generatedCode += chars.charAt(Math.floor(Math.random() * chars.length));
                    }
                    codeCodeData = codePrefix + generatedCode + codeSuffix;
                }

                result = await models.couponCode.create({
                    title: body.title,
                    storeId,
                    couponCode: autoGenerate === 'no' ? body.couponCode : codeCodeData,
                    description: body.description,
                    discountType: body.discountType || null,
                    discountValue: parseInt(body.discountValue, 10) || null,
                    sameitem: body.sameitem || null,
                    dealCode,
                    offerItemCategory: parseInt(body.offerItemCategory, 10) || null,
                    offerItemid: parseInt(body.offerItemid, 10) || null,
                    offerItemprice: parseInt(body.offerItemprice, 10) || null,
                    offerFrom: body.offerFrom || null,
                    offerTo: body.offerTo || null,
                    purchesProductCategoryids: parseInt(body.purchesProductCategoryids, 10) || null,
                    purchesProductids: parseInt(body.purchesProductids, 10) || null,
                    purchesProductQty: parseInt(body.purchesProductQty, 10) || null,
                    maxDiscountValue: parseInt(body.maxDiscountValue, 10) || null,
                    minCartvalue: parseInt(body.minCartvalue, 10) || null,
                    status: body.status,
                    visibility: body.visibility,
                    createdBy: sessionUserId,
                    createdAt: Date.now(),
                });
            }
        } else {
            result = await models.couponCode.update(
                {
                    title: body.title,
                    storeId,
                    couponCode: body.couponCode,
                    description: body.description,
                    discountType: body.discountType || null,
                    discountValue: parseInt(body.discountValue, 10) || null,
                    sameitem: body.sameitem || null,
                    dealCode,
                    offerItemCategory: parseInt(body.offerItemCategory, 10) || null,
                    offerItemid: parseInt(body.offerItemid, 10) || null,
                    offerItemprice: parseInt(body.offerItemprice, 10) || null,
                    offerFrom: body.offerFrom || null,
                    offerTo: body.offerTo || null,
                    purchesProductCategoryids: parseInt(body.purchesProductCategoryids, 10) || null,
                    purchesProductids: parseInt(body.purchesProductids, 10) || null,
                    purchesProductQty: parseInt(body.purchesProductQty, 10) || null,
                    maxDiscountValue: parseInt(body.maxDiscountValue, 10) || null,
                    minCartvalue: parseInt(body.minCartvalue, 10) || null,
                    status: body.status,
                    visibility: body.visibility,
                },
                { where: { id } }
            );
        }

        if (result) {
            req.flash('info', `Successfully ${id ? 'updated' : 'created'} our couponCode`);
            return res.redirect(`/admin/couponCode/list/${currentPage}?pagesize=${pageSize}`);
        } else {
            req.flash('errors', 'Something went wrong');
        }
    } catch (error) {
        req.flash('errors', 'Something went wrong');
        console.error(error);
        res.redirect('back');
    }
};

const getCategories = async () => {
    const masterCategories = await models.masterCategories.findAll({
        attributes: ['id', 'title', 'brandId', 'refId'],
        where: { status: 'Yes' },
    });
    return masterCategories;
};

const getProducts = async (id, type) => {

    const ids = id.split(',');

    let products = [];
    if (type == 'category') {
        var productList = await models.masterProductCategory.findAll({
            attributes: ['productId'],
            where: { categoryId: { [Sequelize.Op.in]: ids } },
            raw: true
        });
        let productIds = productList.map(product => product.productId);

        products = await models.masterProducts.findAll({
            attributes: ['id', 'title'],
            where: { status: 'active', id: { [Sequelize.Op.in]: productIds } },
            raw: true
        });
    } else if (type == 'brand') {
        products = await models.masterProducts.findAll({
            attributes: ['id', 'title'],
            where: { status: 'active', clientId: { [Sequelize.Op.in]: ids } },
            raw: true
        });
    }
    return products;
};

const getProductsByBrand = async (selectedBrand) => {

    const brandIds = selectedBrand.split(',');
    const productLists = await models.products.findAll({
        attributes: ['id', 'title', 'clientId'],
        where: { status: 'active', clientId: { [Sequelize.Op.in]: brandIds } },
    });
    return productLists;
};

const deleteCouponCode = async (req, res) => {
    try {
        var id = req.body.id;
        await models.couponCode.destroy({
            where: { id: id },
        }).then((affected_rows) => {
            if (affected_rows > 0) {
                return res.status(200).send({ "success": true, "message": "Coupon Code deleted successfully!" });
            } else {
                return res.status(200).send({ "success": false, "message": "Failed to delete Coupon Code !" });
            }
        }).catch((error) => {
            return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
        });
    } catch (error) {
        await log.errorInformationLog(error, 'dealCodeController/delete');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    addOrUpdate,
    getCategories,
    getProducts,
    getProductsByBrand,
    deleteCouponCode
};
