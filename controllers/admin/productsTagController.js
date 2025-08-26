const models = require('../../models/index');
const multiparty = require('multiparty');
const helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const literal = Sequelize.literal;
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

        let productsTagList
        let listCount
        productsTagList = await models.productsTag.findAll({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }, order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize
        });
        const brandList = await models.client.findAll({
            attributes: ['id', 'name'],
            where: { status: 'active' }
        });

        listCount = await models.productsTag.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (productsTagList) {
            return res.render('admin/productsTag/list', {
                title: 'Products Tags',
                arrData: productsTagList,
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
            return res.render('admin/productsTag/list', {
                title: 'Products Tags',
                arrData: [],
                titleFilter: '',
                statusFilter: '',
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productsTagController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        const id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;

        const brandList = await models.client.findAll({
            attributes: ['id', 'name'],
            where: { status: 'active' }
        });

        const storeList = await models.stores.findAll({
            attributes: ['id', 'refId', 'storeName', 'clientId'],
            where: { status: 'Yes' }
        });

        if (!id) {
            // NEW ENTRY: show all active stores in selectedStore as well
            const selectedStore = storeList.map(store => ({
                clientId: store.clientId,
                storeName: store.storeName,
                refId: store.refId
            }));

            return res.render('admin/productsTag/addedit', {
                title: 'Add Products Tag',
                productList: [],
                categoriesList: [],
                brandList,
                storeList,
                selectedBrand: [],
                selectedChannel: [],
                selectedCategory: [],
                selectedProduct: [],
                offerFromDateTime: '',
                offerToDateTime: '',
                selectedStoreRefIds: [],
                selectedStore,
                arrData: '',
                currentPage,
                helper,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            const productsTag = await models.productsTag.findOne({ where: { id } });
            if (!productsTag) {
                req.flash('errors', 'Products Tag not found');
                return res.redirect('back');
            }

            const selectedBrand = productsTag.brandId ? productsTag.brandId.split(',') : [];
            const selectedStoreRefIds = productsTag.storeRefIds ? productsTag.storeRefIds.split(',') : [];
            const selectedChannel = productsTag.channels ? productsTag.channels.split(',') : [];
            const selectedCategory = productsTag.categoryId ? productsTag.categoryId.split(',') : [];
            const selectedProduct = productsTag.productId ? productsTag.productId.split(',') : [];
            const offerFrom = moment(productsTag.offerFrom).format('YYYY-MM-DDTHH:mm:ss');
            const offerTo = moment(productsTag.offerTo).format('YYYY-MM-DDTHH:mm:ss');

            let categoriesSet = new Set();
            let products = [];

            // get categories for this brand
            const categories = await models.masterCategories.findAll({
                attributes: ['id', 'brandId', 'title', 'refId'],
                where: { status: 'Yes', brandId: { [Sequelize.Op.in]: selectedBrand } },
                order: [['title', 'DESC']]
            });

            let selectedStore = [];
            if (selectedBrand.length > 0) {
                selectedStore = await models.stores.findAll({
                    attributes: ['clientId', 'storeName', 'refId'],
                    where: {
                        clientId: { [Sequelize.Op.in]: selectedBrand },
                        status: 'Yes'
                    }
                });
            }

            categories.forEach(category => {
                categoriesSet.add(JSON.stringify({
                    id: category.id,
                    title: category.title,
                    refId: category.refId,
                    brandId: category.brandId
                }));
            });

            const categoryIds = categories.map(category => category.id);
            const productCategories = await models.masterProductCategory.findAll({
                attributes: ['productId'],
                where: { categoryId: { [Sequelize.Op.in]: categoryIds } },
                raw: true
            });

            const productIds = productCategories.map(p => p.productId);

            products = await models.masterProducts.findAll({
                attributes: ['id', 'title'],
                where: { status: 'active', id: { [Sequelize.Op.in]: productIds } },
                raw: true
            });

            const categoriesList = Array.from(categoriesSet).map(c => JSON.parse(c));

            return res.render('admin/productsTag/addedit', {
                title: 'Edit Products Tag',
                productList: products,
                categoriesList,
                brandList,
                storeList,
                arrData: productsTag,
                offerFromDateTime: offerFrom,
                offerToDateTime: offerTo,
                selectedBrand,
                selectedChannel,
                selectedCategory,
                selectedProduct,
                selectedStoreRefIds,
                selectedStore,
                currentPage,
                helper,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        }

    } catch (error) {
        console.error('Error in view function:', error);
        await log.errorInformationLog(error, 'productsTagController/view');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};



const getCategories = async (req, res) => {
    try {
        const { selectedBrand } = req.query;
        const brandIds = selectedBrand.split(',');

        const masterCategories = await models.masterCategories.findAll({
            attributes: ['id', 'title', 'brandId', 'refId'],
            where: { status: 'Yes', brandId: { [Sequelize.Op.in]: brandIds } }
        });
        res.status(200).json({ dataList: masterCategories });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
};

const getProducts = async (req, res) => {
    try {
        const { id, type } = req.query;

        const ids = id.split(',');

        let products = [];
        if (type == 'category') {
            var productList = await models.masterProductCategory.findAll({
                attributes: ['productId'],
                where: { categoryId: { [Sequelize.Op.in]: ids } },
                raw: true // Fetch only as array of IDs
            });
            let productIds = productList.map(product => product.productId);

            products = await models.masterProducts.findAll({
                attributes: ['id', 'title'],
                where: { status: 'active', id: { [Sequelize.Op.in]: productIds } },
                raw: true // Fetch only as array of objects
            });
        } else if (type == 'brand') {
            products = await models.masterProducts.findAll({
                attributes: ['id', 'title'],
                where: { status: 'active', clientId: { [Sequelize.Op.in]: ids } },
                raw: true // Fetch only as array of IDs
            });
        }
        res.json({ productList: products });
    } catch (error) {
        console.error("Error fetching products:", error);
        res.status(500).json({ error: "Error fetching products" });
    }
};

const parseForm = req => {
    return new Promise((resolve, reject) => {
        const form = new multiparty.Form();
        form.parse(req, (err, fields, files) => {
            if (err) return reject(err);
            resolve({ fields, files });
        });
    });
};

const addOrUpdate = async (req, res) => {
    const sessionUserId = req.session.user.id;
    const pageSize = parseInt(req.query.pagesize) || 10;

    try {
        const { fields } = await parseForm(req);
        // return res.send(fields)
        const id = fields.updateId?.[0] ? parseInt(fields.updateId[0]) : null;
        const currentPage = id ? fields.currentPage : 1;

        const title = fields.title?.[0] || null;
        if (!title) {
            req.flash('errors', 'Title is required');
            return res.redirect('back');
        }

        const offer_based_on = fields.offer_based_on?.[0];
        const offerFrom = offer_based_on === "dateWise" ? (fields.offerFrom?.[0] !== "Invalid date" ? fields.offerFrom?.[0] : null) : null;
        const offerTo = offer_based_on === "dateWise" ? (fields.offerTo?.[0] !== "Invalid date" ? fields.offerTo?.[0] : null) : null;
        const startTime = offer_based_on === "daysWise" && fields.startTime?.[0] !== "00:00:00" ? fields.startTime[0] : null;
        const endTime = offer_based_on === "daysWise" && fields.endTime?.[0] !== "00:00:00" ? fields.endTime[0] : null;
        const days = offer_based_on === "daysWise" ? JSON.parse(fields.days_json?.[0] || '[]') : null;

        const categoryId = (fields.categoryId && fields.categoryId?.[0] != '') ? fields.categoryId.join(',') : null;
        const productId = (fields.productId && fields.productId?.[0] != '') ? fields.productId.join(',') : null;
        const brandId = fields.brandId?.[0] !== '' ? fields.brandId.join(',') : null;
        const channels = fields.channels?.[0] !== '' ? fields.channels.join(',') : null;
        const storeRefIds = (fields.storeRefIds && fields.storeRefIds?.[0] !== '') ? fields.storeRefIds.join(',') : null;

        const productsTagData = {
            title,
            categoryId,
            productId,
            brandId,
            channels,
            offerBasedOn: offer_based_on,
            offerFrom,
            offerTo,
            startTime,
            endTime,
            days,
            storeRefIds,
            status: fields.status?.[0] || 'No',
            createdBy: sessionUserId,
            createdAt: Date.now(),
        };

        let savedTag;
        if (!id) {
            savedTag = await models.productsTag.create(productsTagData);
        } else {
            await models.productsTag.update(productsTagData, { where: { id } });
            savedTag = await models.productsTag.findOne({ where: { id } });
        }

        if (!savedTag) {
            req.flash('errors', 'Something went wrong during save');
            return res.redirect('back');
        }

        // If status is 'No', clear tags from products
        if (savedTag.status === 'No') {
            await models.products.update({
                tagOnMenu: null,
                tagChannels: null,
                tagOnMenuOfferBasedOn: null,
                tagOnMenuOfferFrom: null,
                tagOnMenuOfferTo: null,
                tagOnMenuDays: null,
                tagOnMenuStartTime: null,
                tagOnMenuEndTime: null
            }, {
                where: { tagOnMenu: savedTag.title }
            });
        } else {
            let whereCondition = {};

            let channelCheckCondition = [];
            let updateChannelFor = fields.channels && fields.channels != '' ? fields.channels : [];
            if (updateChannelFor.length > 0) {
                for (let i = 0; i < updateChannelFor.length; i++) {
                    channelCheckCondition.push(literal(`FIND_IN_SET('${updateChannelFor[i]}', storeType)`));
                }

            }

            // Update by brandId + storeId
            const brandIdArray = savedTag.brandId ? savedTag.brandId.split(',') : [];
            const storeRefIdArray = savedTag.storeRefIds ? savedTag.storeRefIds.split(',') : [];

            var checkStore = [];
            if (storeRefIdArray.length > 0) {
                if (channelCheckCondition.length > 0) {
                    checkStore = await models.stores.findAll({
                        attributes: ['id'],
                        where: { refId: { [Op.in]: storeRefIdArray }, [Op.or]: channelCheckCondition, status: 'Yes' }
                    });
                } else {
                    checkStore = await models.stores.findAll({
                        attributes: ['id'],
                        where: { refId: { [Op.in]: storeRefIdArray }, status: 'Yes' }
                    });
                }

            } else if (brandIdArray.length > 0) {
                if (channelCheckCondition.length > 0) {
                    checkStore = await models.stores.findAll({
                        attributes: ['id'],
                        where: { status: 'Yes', clientId: { [Op.in]: brandIdArray }, [Op.or]: channelCheckCondition }
                    });
                } else {
                    checkStore = await models.stores.findAll({
                        attributes: ['id'],
                        where: { status: 'Yes', clientId: { [Op.in]: brandIdArray } }
                    });
                }
            }

            if (checkStore.length > 0) {
                let storeIdsArr = checkStore.map(store => store.id);
                whereCondition.storeId = { [Op.in]: storeIdsArr };
            }

            // Update by productId
            const productIds = savedTag.productId ? savedTag.productId.split(',') : [];
            const categoryIds = savedTag.categoryId ? savedTag.categoryId.split(',') : [];
            if (productIds.length > 0) {
                const masterProducts = await models.masterProducts.findAll({
                    attributes: ['title'],
                    where: { status: 'active', id: productIds }
                });
                const productTitles = masterProducts.map(p => p.title);
                if (productTitles.length > 0) {
                    whereCondition.title = { [Op.in]: productTitles };
                }
            } else if (categoryIds.length > 0) {
                const masterCategoryCheck = await models.masterCategories.findAll({
                    attributes: ['title'],
                    where: { id: { [Op.in]: categoryIds }, status: 'Yes' }
                });

                const masterCategoryTitleArr = masterCategoryCheck.map(c => c.title);

                if (masterCategoryTitleArr.length > 0) {
                    const categoryCheck = await models.categories.findAll({
                        attributes: ['id'],
                        where: { status: 'Yes', title: { [Op.in]: masterCategoryTitleArr } }
                    });
                    const categoryIdArr = categoryCheck.map(p => p.id);

                    if (categoryIdArr.length > 0) {
                        const productCategoryCheck = await models.productCategory.findAll({
                            attributes: ['productId'],
                            where: { categoryId: { [Op.in]: categoryIdArr } },
                        })
                        if (productCategoryCheck.length > 0) {
                            const productIds = productCategoryCheck.map(p => p.productId);
                            whereCondition.id = { [Op.in]: productIds };
                        }
                    }
                }
            }
            // Update products with the tag
            await models.products.update({
                tagOnMenu: savedTag.title,
                tagChannels: savedTag.channels,
                tagOnMenuOfferBasedOn: savedTag.offerBasedOn,
                tagOnMenuOfferFrom: savedTag.offerFrom,
                tagOnMenuOfferTo: savedTag.offerTo,
                tagOnMenuDays: savedTag.days,
                tagOnMenuStartTime: savedTag.startTime,
                tagOnMenuEndTime: savedTag.endTime
            }, {
                where: whereCondition
            });
        }
        req.flash('info', `Successfully ${id ? 'updated' : 'created'} the Products Tag`);
        return res.redirect(`/admin/productsTag/list/${currentPage}?pagesize=${pageSize}`);
    } catch (error) {
        await log.errorInformationLog(error, 'productsTagController/addOrUpdate');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};


// const addOrUpdate = async (req, res) => {
//     const sessionUserId = req.session.user.id;
//     const pageSize = parseInt(req.query.pagesize) || 10;

//     try {
//         const form = new multiparty.Form();

//         form.parse(req, async (err, fields, files) => {
//             if (err) {
//                 await log.errorInformationLog(err, 'productsTagController/addOrUpdate');
//                 req.flash('errors', 'Error parsing form data');
//                 return res.redirect('back');
//             }

//             // Extract fields
//             const id = fields.updateId ? fields.updateId[0] : null;
//             const currentPage = id ? fields.currentPage : 1;

//             const storeRefIds = fields.storeRefIds && fields.storeRefIds[0] !== '' ? fields.storeRefIds.join(',') : null;
//             const days_json = JSON.parse(fields.days_json[0]);
//             const offer_based_on = fields.offer_based_on[0];
//             const offerFrom = offer_based_on == "dateWise" ? (fields.offerFrom && fields.offerFrom[0] && fields.offerFrom[0] != "Invalid date") ? fields.offerFrom[0] : null : null;
//             const offerTo = offer_based_on == "dateWise" ? (fields.offerTo && fields.offerTo[0] && fields.offerTo[0] != "Invalid date") ? fields.offerTo[0] : null : null;
//             const startTime = offer_based_on == "daysWise" ? (fields.startTime && fields.startTime[0] && fields.startTime[0] != "00:00:00") ? fields.startTime[0] : null : null;
//             const endTime = offer_based_on == "daysWise" ? (fields.endTime && fields.endTime[0] && fields.endTime[0] != "00:00:00") ? fields.endTime[0] : null : null;
//             const days = offer_based_on == "daysWise" ? days_json : null;
//             const categoryId = fields.categoryId && fields.categoryId[0] !== '' ? fields.categoryId.join(',') : null;
//             const productId = fields.productId && fields.productId[0] !== '' ? fields.productId.join(',') : null;
//             const brandId = fields.brandId && fields.brandId[0] !== '' ? fields.brandId.join(',') : null;
//             const channels = fields.channels && fields.channels[0] !== '' ? fields.channels.join(',') : null;

//             const productsTagData = {
//                 title: fields.title[0],
//                 categoryId: categoryId,
//                 productId: productId,
//                 brandId: brandId,
//                 channels: channels,
//                 offerBasedOn: offer_based_on,
//                 offerFrom: offerFrom,
//                 offerTo: offerTo,
//                 startTime: startTime,
//                 endTime: endTime,
//                 days: days,
//                 storeRefIds: storeRefIds,
//                 status: fields.status[0],
//                 createdBy: sessionUserId,
//                 createdAt: Date.now(),
//             };

//             try {
//                 let savedTag;

//                 if (!id) {
//                     savedTag = await models.productsTag.create(productsTagData);
//                 } else {
//                     await models.productsTag.update(productsTagData, { where: { id } });
//                     savedTag = await models.productsTag.findOne({ where: { id } });
//                 }

//                 if (savedTag) {
//                     if (savedTag.status == 'No') {
//                         await models.products.update({
//                             tagOnMenu: null,
//                             tagChannels: null,
//                             tagOnMenuOfferBasedOn: null,
//                             tagOnMenuOfferFrom: null,
//                             tagOnMenuOfferTo: null,
//                             tagOnMenuDays: null,
//                             tagOnMenuStartTime: null,
//                             tagOnMenuEndTime: null
//                         }, { where: { tagOnMenu: savedTag.title } });
//                     } else {
//                         const productIds = savedTag.productId ? savedTag.productId.split(',') : [];
//                         const masterProducts = await models.masterProducts.findAll({
//                             attributes: ['id', 'title', 'categoryRefId'],
//                             where: { status: 'active', id: productIds },
//                             order: [['title', 'DESC']]
//                         });
//                         const productTitles = masterProducts.map(prod => prod.title);
//                         // Update products matching those titles & categoryRefId
//                         await models.products.update(
//                             {
//                                 tagOnMenu: savedTag.title,
//                                 tagChannels: savedTag.channels,                                
//                                 tagOnMenuOfferBasedOn: savedTag.offerBasedOn,
//                                 tagOnMenuOfferFrom: savedTag.offerFrom,
//                                 tagOnMenuOfferTo: savedTag.offerTo,
//                                 tagOnMenuDays: savedTag.days,
//                                 tagOnMenuStartTime: savedTag.startTime,
//                                 tagOnMenuEndTime: savedTag.endTime

//                             },
//                             {
//                                 where: {
//                                     title: productTitles.length > 0 ? { [Op.in]: productTitles } : '',
//                                 }
//                             }
//                         );

//                         const categoryRefIds = savedTag.categoryId ? savedTag.categoryId.split(',') : [];

//                         if (categoryRefIds.length > 0) {
//                             // Step 1: Get internal category IDs
//                             const categoryDetails = await models.masterCategories.findAll({
//                                 attributes: ['id'],
//                                 where: {
//                                     refId: { [Op.in]: categoryRefIds },
//                                     status: 'Yes'
//                                 }
//                             });

//                             const categoryIds = categoryDetails.map(category => category.id);

//                             if (categoryIds.length > 0) {
//                                 // Step 2: Get master product titles from those categories
//                                 const masterProducts = await models.masterProducts.findAll({
//                                     attributes: ['title'],
//                                     where: {
//                                         status: 'active',
//                                         categoryRefId: { [Op.in]: categoryIds }
//                                     }
//                                 });

//                                 const productTitles = masterProducts.map(prod => prod.title);

//                                 if (productTitles.length > 0) {
//                                     // Step 3: Update products where title matches
//                                     await models.products.update(
//                                         {
//                                             tagOnMenu: savedTag.title,
//                                             tagChannels: savedTag.channels,
//                                             tagOnMenuOfferBasedOn: savedTag.offerBasedOn,
//                                             tagOnMenuOfferFrom: savedTag.offerFrom,
//                                             tagOnMenuOfferTo: savedTag.offerTo,
//                                             tagOnMenuDays: savedTag.days,
//                                             tagOnMenuStartTime: savedTag.startTime,
//                                             tagOnMenuEndTime: savedTag.endTime
//                                         },
//                                         {
//                                             where: {
//                                                 title: { [Op.in]: productTitles }
//                                             }
//                                         }
//                                     );
//                                 }
//                             }
//                         }

//                         // Update products based on storeRefIds
//                         const storeRefIds = savedTag.storeRefIds ? savedTag.storeRefIds.split(',') : [];

//                         if (storeRefIds.length > 0) {
//                             // Step 1: Resolve internal store IDs
//                             const storeDetails = await models.stores.findAll({
//                                 attributes: ['id'],
//                                 where: {
//                                     refId: { [Op.in]: storeRefIds },
//                                     status: 'Yes'
//                                 }
//                             });
//                             const storeIdsArr = storeDetails.map(store => store.id);

//                             // Step 3: Get master products using categoryRefId
//                             if (storeIdsArr.length > 0) {

//                                 await models.products.update(
//                                     {
//                                         tagOnMenu: savedTag.title,
//                                         tagChannels: savedTag.channels,
//                                         tagOnMenuOfferBasedOn: savedTag.offerBasedOn,
//                                         tagOnMenuOfferFrom: savedTag.offerFrom,
//                                         tagOnMenuOfferTo: savedTag.offerTo,
//                                         tagOnMenuDays: savedTag.days,
//                                         tagOnMenuStartTime: savedTag.startTime,
//                                         tagOnMenuEndTime: savedTag.endTime
//                                     },
//                                     {
//                                         where: {
//                                             storeId: { [Op.in]: storeIdsArr },
//                                         }
//                                     }
//                                 );
//                             }
//                         }


//                         const brandIds = savedTag.brandId ? savedTag.brandId.split(',') : [];

//                         if (brandIds.length > 0) {
//                             const brandDetails = await models.client.findAll({
//                                 attributes: ['id'],
//                                 where: {
//                                     id: { [Op.in]: brandIds },
//                                     status: 'active'
//                                 }
//                             });
//                             const brandIdsArr = brandDetails.map(brand => brand.id);

//                         if (brandIdsArr.length > 0 && storeIdsArr.length > 0) {
//                             // Step 1: Get all master products for given brands
//                             const masterProducts = await models.masterProducts.findAll({
//                                 attributes: ['title'],
//                                 where: {
//                                     status: 'active',
//                                     clientId: { [Op.in]: brandIdsArr }
//                                 },
//                                 order: [['title', 'DESC']]
//                             });

//                             const productTitles = masterProducts.map(prod => prod.title);

//                             // Step 2: Update products matching by title and storeId
//                             if (productTitles.length > 0) {
//                                 await models.products.update(
//                                     {
//                                         tagOnMenu: savedTag.title,
//                                         tagChannels: savedTag.channels,
//                                         tagOnMenuOfferBasedOn: savedTag.offerBasedOn,
//                                         tagOnMenuOfferFrom: savedTag.offerFrom,
//                                         tagOnMenuOfferTo: savedTag.offerTo,
//                                         tagOnMenuDays: savedTag.days,
//                                         tagOnMenuStartTime: savedTag.startTime,
//                                         tagOnMenuEndTime: savedTag.endTime
//                                     },
//                                     {
//                                         where: {
//                                             title: { [Op.in]: productTitles },
//                                             storeId: { [Op.in]: storeIdsArr }
//                                         }
//                                     }
//                                 );
//                             }
//                         }

//                         }                        
//                     }

//                     req.flash('info', `Successfully ${id ? 'updated' : 'created'} the Products Tag`);
//                     return res.redirect(`/admin/productsTag/list/${currentPage}?pagesize=${pageSize}`);
//                 } else {
//                     req.flash('errors', 'Something went wrong during save');
//                     return res.redirect('back');
//                 }

//             } catch (error) {
//                 await log.errorInformationLog(error, 'productsTagController/addOrUpdate (save)');
//                 req.flash('errors', 'Something went wrong while saving');
//                 return res.redirect('back');
//             }
//         });

//     } catch (error) {
//         await log.errorInformationLog(error, 'productsTagController/addOrUpdate (outer)');
//         req.flash('errors', 'Something went wrong');
//         return res.redirect('back');
//     }
// };

const deleteProTag = async (req, res) => {
    try {
        var id = req.body.id;
        const productsTag = await models.productsTag.findOne({ where: { id } });
        if (!productsTag) {
            req.flash('errors', 'Products Tag not found');
            return res.redirect('back');
        }
        await models.products.update({
            tagOnMenu: null,
            tagChannels: null
        }, { where: { tagOnMenu: productsTag.title } });

        await models.productsTag.destroy({
            where: { id: id },
        }).then((affected_rows) => {
            if (affected_rows > 0) {
                return res.status(200).send({ "success": true, "message": "Products tag deleted successfully!" });
            } else {
                return res.status(200).send({ "success": false, "message": "Failed to delete Products Tag!" });
            }
        }).catch((error) => {
            return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsTagController/delete');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    getCategories,
    getProducts,
    addOrUpdate,
    deleteProTag,
};