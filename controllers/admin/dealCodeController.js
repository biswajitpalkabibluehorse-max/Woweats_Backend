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

        let dealCodeList
        let listCount
        dealCodeList = await models.dealCode.findAll({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { dealCode: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }, order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize
        });
        const brandList = await models.client.findAll({
            attributes: ['id', 'name'],
            where: { status: 'active' }
        });

        listCount = await models.dealCode.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { dealCode: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (dealCodeList) {
            return res.render('admin/dealCode/list', {
                title: 'dealCode',
                arrData: dealCodeList,
                listCount: listCount,
                brandList: brandList,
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
            return res.render('admin/dealCode/list', {
                title: 'dealCode',
                arrData: [],
                titleFilter: '',
                statusFilter: '',
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'dealCodeController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view11 = async (req, res) => {
    try {
        const id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pagesize) || 10;

        const storeList = await models.stores.findAll({
            attributes: ['id', 'storeName', 'clientId'],
            where: { status: 'Yes' }
        });

        const brandList = await models.client.findAll({
            attributes: ['id', 'name'],
            where: { status: 'active' }
        });

        let categoriesSet = new Set();
        let products = [];

        for (let brand of brandList) {
            const masterCategories = await models.masterCategories.findAll({
                attributes: ['id', 'brandId', 'title', 'refId'],
                where: { status: 'Yes', brandId: brand.id }
            });

            for (let category of masterCategories) {
                categoriesSet.add(JSON.stringify({
                    id: category.id,
                    title: category.title,
                    refId: category.refId
                }));
            }

            const masterProducts = await models.masterProducts.findAll({
                attributes: ['id', 'clientId', 'title'],
                where: { status: 'active', clientId: brand.id }
            });

            products = products.concat(masterProducts);
        }

        const categoriesList = Array.from(categoriesSet).map(category => JSON.parse(category));
        if (!id) {
            return res.render('admin/dealCode/addedit', {
                title: 'Add DealCode',
                productList: [],
                categoriesList: [],
                brandList,
                storeList,
                offerFromDateTime: '',
                offerToDateTime: '',
                offerItemList: [],
                offerItemCategoryList: categoriesList,
                arrData: '',
                currentPage,
                helper,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        }

        // Fetch deal code by id
        let dealCode = await models.dealCode.findOne({ where: { id } });
        if (!dealCode) {
            req.flash('errors', 'Deal code not found');
            return res.redirect('back');
        }

        // Process deal code details
        const selectedBrand = dealCode.brandids ? dealCode.brandids.split(',') : [];
        const selectedCategory = dealCode.purchesProductCategoryids ? dealCode.purchesProductCategoryids.split(',') : [];
        const selectedProduct = dealCode.purchesProductids ? dealCode.purchesProductids.split(',') : [];
        const selectedProducts = dealCode.offerItemid ? dealCode.offerItemid.split(',') : [];
        const offerFrom = moment(dealCode.offerFrom).format('YYYY-MM-DDTHH:mm:ss');
        const offerTo = moment(dealCode.offerTo).format('YYYY-MM-DDTHH:mm:ss');

        // Fetch product list based on deal code details
        const productList = await models.masterProductCategory.findAll({
            attributes: ['id', 'productId'],
            include: [{
                model: models.masterProducts,
                attributes: ['id', 'title', 'slug'],
                required: true,
                where: {
                    status: 'active'
                }
            }]
        });

        // Render edit deal code page
        return res.render('admin/dealCode/addedit', {
            title: 'Edit DealCode',
            productList,
            categoriesList,
            brandList,
            storeList,
            arrData: dealCode,
            offerFromDateTime: offerFrom,
            offerToDateTime: offerTo,
            offerItemList: products,
            offerItemCategoryList: categoriesList,
            selectedBrand,
            selectedCategory,
            selectedProduct,
            selectedProducts,
            currentPage,
            helper,
            messages: req.flash('info'),
            errors: req.flash('errors')
        });

    } catch (error) {
        await log.errorInformationLog(error, 'dealCodeController/view');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        var selectedStore = []
        const id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pagesize) || 10;

        const storeList = await models.stores.findAll({
            attributes: ['id', 'storeName', 'clientId'],
            where: { status: 'Yes' }
        });

        const brandList = await models.client.findAll({
            attributes: ['id', 'name'],
            where: { status: 'active' }
        });

        let categoriesSet = new Set();
        let products = [];

        for (let brand of brandList) {
            const masterCategories = await models.masterCategories.findAll({
                attributes: ['id', 'brandId', 'title', 'refId'],
                where: { status: 'Yes', brandId: brand.id }
            });

            for (let category of masterCategories) {
                categoriesSet.add(JSON.stringify({
                    id: category.id,
                    title: category.title,
                    refId: category.refId
                }));
            }

            const masterProducts = await models.masterProducts.findAll({
                attributes: ['id', 'clientId', 'title'],
                where: { status: 'active', clientId: brand.id }
            });

            products = products.concat(masterProducts);
        }

        const categoriesList = Array.from(categoriesSet).map(category => JSON.parse(category));

        if (!id) {
            return res.render('admin/dealCode/addedit', {
                title: 'Add DealCode',
                productList: [],
                categoriesList: [],
                brandList,
                storeList,
                offerFromDateTime: '',
                offerToDateTime: '',
                offerItemList: [],
                selectedChannel: [],
                selectedDiscountedItemType: [],
                offerItemCategoryList: categoriesList,
                selectedStoreRefIds: null,
                arrData: '',
                currentPage,
                helper,
                selectedStore: [],
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        }

        let dealCode = await models.dealCode.findOne({ where: { id } });
        if (!dealCode) {
            req.flash('errors', 'Deal code not found');
            return res.redirect('back');
        }

        const selectedBrand = dealCode.brandids ? dealCode.brandids.split(',') : [];
        const selectedStoreRefIds = dealCode.storeRefIds ? dealCode.storeRefIds.split(',') : [];
        const selectedChannel = dealCode.channels ? dealCode.channels.split(',') : [];
        const selectedDiscountedItemType = dealCode.discountedItemType;
        const offerFrom = moment(dealCode.offerFrom).format('YYYY-MM-DDTHH:mm:ss');
        const offerTo = moment(dealCode.offerTo).format('YYYY-MM-DDTHH:mm:ss');
        const productList = await models.masterProductCategory.findAll({
            attributes: ['id', 'productId'],
            include: [{
                model: models.masterProducts,
                attributes: ['id', 'title', 'slug'],
                required: true,
                where: { status: 'active' }
            }]
        });

        if (selectedBrand.length > 0) {
            // for (let io = 0; io < selectedBrand.length; io++) {
            selectedStore = await models.stores.findAll({
                attributes: ['storeName', 'refId'],
                where: { clientId: { [Sequelize.Op.in]: selectedBrand } },
            });
            // }
        }


        return res.render('admin/dealCode/addedit', {
            title: 'Edit DealCode',
            productList,
            categoriesList,
            brandList,
            storeList,
            arrData: dealCode,
            offerFromDateTime: offerFrom,
            offerToDateTime: offerTo,
            offerItemList: products,
            offerItemCategoryList: categoriesList,
            selectedBrand,
            selectedStoreRefIds,
            selectedStore,
            selectedChannel,
            selectedDiscountedItemType,
            currentPage,
            helper,
            messages: req.flash('info'),
            errors: req.flash('errors')
        });

    } catch (error) {
        await log.errorInformationLog(error, 'dealCodeController/view');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};


const addOrUpdate = async (req, res) => {
    const sessionUserId = req.session.user.id;
    let pageSize = parseInt(req.query.pagesize) || 10;
    try {
        var form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {


            // return res.send((fields))

            const id = fields.updateId ? fields.updateId[0] : null;
            var currentPage = 1;
            if (id) {
                currentPage = fields.currentPage
            }
            const storeRefIds = fields.storeRefIds && fields.storeRefIds[0] !== '' ? fields.storeRefIds.join(',') : null;
            const days_json = JSON.parse(fields.days_json[0]);
            const offer_based_on = fields.offer_based_on[0]
            const offerFrom = offer_based_on == "dateWise" ? (fields.offerFrom && fields.offerFrom[0] && fields.offerFrom[0] != "Invalid date") ? fields.offerFrom[0] : null : null
            const offerTo = offer_based_on == "dateWise" ? (fields.offerTo && fields.offerTo[0] && fields.offerTo[0] != "Invalid date") ? fields.offerTo[0] : null : null
            const startTime = offer_based_on == "daysWise" ? (fields.startTime && fields.startTime[0] && fields.startTime[0] != "00:00:00") ? fields.startTime[0] : null : null
            const endTime = offer_based_on == "daysWise" ? (fields.endTime && fields.endTime[0] && fields.endTime[0] != "00:00:00") ? fields.endTime[0] : null : null
            const days = offer_based_on == "daysWise" ? days_json : null
            const purchesProductCategoryids = fields.purchesProductCategoryids && fields.purchesProductCategoryids[0] !== '' ? fields.purchesProductCategoryids.join(',') : null;
            const purchesProductids = fields.purchesProductids && fields.purchesProductids[0] !== '' ? fields.purchesProductids.join(',') : null;
            const offerItemCategory = fields.offerItemCategory && fields.offerItemCategory[0] !== '' ? fields.offerItemCategory.join(',') : null;
            const offerItemid = fields.offerItemid && fields.offerItemid[0] !== '' ? fields.offerItemid.join(',') : null;
            const offerItemprice = fields.offerItemprice[0] !== '' ? parseInt(fields.offerItemprice[0]) : null;
            // const offerFrom = (fields.offerFrom && fields.offerFrom[0]) ? fields.offerFrom[0] : null;
            // const offerTo = (fields.offerTo && fields.offerTo[0]) ? fields.offerTo[0] : null;
            const purchesProductQty = (fields.purchesProductQty && fields.purchesProductQty[0]) ? fields.purchesProductQty[0] : null;
            const offerItemQty = (fields.offerItemQty && fields.offerItemQty[0]) ? fields.offerItemQty[0] : null;
            const maxDiscountValue = fields.maxDiscountValue[0] !== '' ? parseInt(fields.maxDiscountValue[0]) : null;
            const minCartvalue = fields.minCartvalue[0] !== '' ? parseInt(fields.minCartvalue[0]) : null;
            const discountValue = fields.discountValue[0] !== '' ? parseInt(fields.discountValue[0]) : null;
            const usesPerCustomer = fields.usesPerCustomer[0] !== '' ? parseInt(fields.usesPerCustomer[0]) : null;
            const usesFrequency = fields.usesFrequency[0] !== '' ? fields.usesFrequency[0] : null;
            const dealCodeData = {
                title: fields.title[0],
                dealCode: fields.dealCode[0],
                description: fields.description[0],
                tagOnApp: fields.tagOnApp[0],
                discountType: fields.discountType[0],
                discountValue: discountValue,
                sameitem: fields.sameitem[0],
                offerItemCategory: offerItemCategory,
                offerItemid: offerItemid,
                offerItemprice: offerItemprice,
                offerItemQty: offerItemQty,
                offerBasedOn: offer_based_on,
                offerFrom: offerFrom,
                offerTo: offerTo,
                startTime: startTime,
                endTime: endTime,
                days: days,
                purchesProductCategoryids: purchesProductCategoryids,
                purchesProductids: purchesProductids,
                purchesProductQty: purchesProductQty,
                maxDiscountValue: maxDiscountValue,
                minCartvalue: minCartvalue,
                brandids: fields.brandids && fields.brandids[0] !== '' ? fields.brandids.join(',') : null,
                storeRefIds: storeRefIds,
                channels: fields.channels && fields.channels[0] !== '' ? fields.channels.join(',') : null,
                status: fields.status[0],
                visibility: fields.visibility[0],
                generic: fields.generic[0],
                autoApply: fields.autoApply[0],
                discountedItemType: fields.discountedItemType[0],
                purchaseProductType: fields.purchaseProductType[0],
                usesPerCustomer: usesPerCustomer,
                usesFrequency: usesFrequency,
                createdBy: sessionUserId,
                createdAt: Date.now(),
            };

            try {
                let result;
                if (!id) {
                    result = await models.dealCode.create(dealCodeData);
                } else {
                    result = await models.dealCode.update(dealCodeData, { where: { id: id } });
                }

                if (result) {
                    req.flash('info', `Successfully ${id ? 'updated' : 'created'} our dealCode`);
                    return res.redirect(`/admin/dealCode/list/${currentPage}?pagesize=${pageSize}`);
                } else {
                    req.flash('errors', 'Something went wrong');
                }
            } catch (error) {
                req.flash('errors', 'Something went wrong');
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'dealCodeController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const getCategories = async (req, res) => {
    try {
        // Retrieve the selected brand from the request
        const { selectedBrand } = req.query;

        // Parse the selected brand IDs into an array
        const brandIds = selectedBrand.split(',');

        // Fetch categories based on the selected brand IDs using the "in" operator
        const masterCategories = await models.masterCategories.findAll({
            attributes: ['id', 'title', 'brandId', 'refId'],
            where: { status: 'Yes', brandId: { [Sequelize.Op.in]: brandIds } }, // Use Sequelize's "in" operator here
        });
        const stores = await models.stores.findAll({
            attributes: ['storeName', 'refId'],
            where: { clientId: { [Sequelize.Op.in]: brandIds } },
        });
        // let masterCategoryDetails = [];
        // for (var j = 0; j < masterCategories.length; j++) {
        //     const myArray = (masterCategories[j].brandId != '' && masterCategories[j].brandId != null) ? masterCategories[j].brandId.split(",") : [];
        //     if (myArray.length > 0 && brandId.length > 0) {
        //         let setB = new Set(brandId);
        //         // Find common elements using filter method
        //         let commonElements = myArray.filter(num => setB.has(num));

        //         // If common elements are found
        //         if (commonElements.length > 0) {
        //             masterCategoryDetails.push({
        //                 "id": masterCategories[j].id,
        //                 "title": masterCategories[j].title,
        //                 "refId": masterCategories[j].refId
        //             })
        //         }
        //     }
        // }

        // Send the category list as a response
        res.status(200).json({ dataList: masterCategories, stores: stores });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
};

const getProducts = async (req, res) => {
    try {
        // Extract the selected category IDs from the request query
        const { id, type } = req.query;

        // Parse the selected category IDs into an array
        const ids = id.split(',');

        let products = [];
        if (type == 'category') {
            // Find products based on the selected category IDs
            var productList = await models.masterProductCategory.findAll({
                attributes: ['productId'],
                where: { categoryId: { [Sequelize.Op.in]: ids } },
                raw: true // Fetch only as array of IDs
            });
            // Extract the list of product IDs from the fetched product list
            let productIds = productList.map(product => product.productId);

            // Fetch the product details based on the product IDs
            products = await models.masterProducts.findAll({
                attributes: ['id', 'title'],
                where: { status: 'active', id: { [Sequelize.Op.in]: productIds } },
                raw: true // Fetch only as array of objects
            });
        } else if (type == 'brand') {
            // Find products based on the selected brand IDs
            products = await models.masterProducts.findAll({
                attributes: ['id', 'title'],
                where: { status: 'active', clientId: { [Sequelize.Op.in]: ids } },
                raw: true // Fetch only as array of IDs
            });
        }
        // Send the fetched product list as a JSON response
        res.json({ productList: products });
    } catch (error) {
        console.error("Error fetching products:", error);
        res.status(500).json({ error: "Error fetching products" });
    }
};

const getProductsByBrand = async (req, res) => {
    try {
        // Retrieve the selected brand from the request
        const { selectedBrand } = req.query;

        // Parse the selected brand IDs into an array
        const brandIds = selectedBrand.split(',');

        // Fetch products based on the selected brand IDs using the "in" operator
        const productLists = await models.masterProducts.findAll({
            attributes: ['id', 'title', 'clientId'], // Adjust attributes as needed
            where: { status: 'active', clientId: { [Sequelize.Op.in]: brandIds } }, // Use Sequelize's "in" operator here
        });

        // Send the product list as a response
        res.status(200).json({ productLists });
    } catch (error) {
        console.error('Error fetching products:', error);
        // Send an error response if something goes wrong
        res.status(500).json({ error: 'Failed to fetch products' });
    }
};

const deleteDealCode = async (req, res) => {
    try {
        var id = req.body.id;
        await models.dealCode.destroy({
            where: { id: id },
        }).then((affected_rows) => {
            if (affected_rows > 0) {
                return res.status(200).send({ "success": true, "message": "Deal Code deleted successfully!" });
            } else {
                return res.status(200).send({ "success": false, "message": "Failed to delete Deal Code !" });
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
    deleteDealCode
};

