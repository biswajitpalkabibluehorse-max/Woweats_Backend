var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
var Sequelize = require("sequelize");
const Op = Sequelize.Op
const slugify = require("../../helpers/slugify");
const apiRolePermission = require("../../helpers/apiRolePermission");
const path = require('path');
const fs = require("fs");
const log = require("../../helpers/logErrorData");
const moment = require('moment');
var imageHelper = require("../../helpers/uploadImage");
const ubPiper = require('../../helpers/ubPiper');
const storeDistanceCkeck = require("../../helpers/storeDistance");
const moengageNotification = require('../../helpers/moengageNotification');
var validation = require("../../helpers/validation");
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });
const { format } = require('date-fns');

const crypto = require('crypto');

/**
* Description:  Category List
* @param req
* @param res user details with jwt token
* Developer: Biswajit Pal
**/

const productList = async (req, res, next) => {
    try {
        const clientId = req.body.brandId;
        const customerId = req.body.customerId;
        const vegOnly = req.body.vegOnly || "";
        const nonVegOnly = req.body.nonVegOnly || "";
        const newlyLunch = req.body.newlyLunch || "";
        const bestSeller = req.body.bestSeller || "";
        const limit = req.body.limit ? req.body.limit : 10;
        const pageNumber = req.body.pageNumber ? req.body.pageNumber : 1;
        const platform = req.body.platform ? req.body.platform : '';
        let token = req.headers["token"];

        if (pageNumber == 1) {
            var offset = 0;
        } else {
            var offset = ((pageNumber) - 1) * limit;
        }

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (clientId && clientId != '' && clientId != null) {
                    let storeDetails = await models.stores.findAll({ attributes: ['id'], where: { clientId: clientId }, });
                    let storeIds = [];
                    if (storeDetails.length > 0) {
                        for (var i = 0; i < storeDetails.length; i++) {
                            storeIds.push(
                                storeDetails[i].id
                            )
                        }
                        let productCondition = {};
                        productCondition.storeId = { [Op.in]: storeIds };
                        productCondition.status = 'active';
                        productCondition.isConfigurable = 0;
                        productCondition.visibility = 'Catalog';

                        if (newlyLunch != undefined && newlyLunch != null && newlyLunch != '') {
                            productCondition.newArrivals = newlyLunch;
                        } else if (bestSeller != undefined && bestSeller != null && bestSeller != '') {
                            productCondition.bestSellers = bestSeller;
                        }

                        if (vegOnly != undefined && vegOnly != null && vegOnly != '' && vegOnly == 'yes' && nonVegOnly != undefined && nonVegOnly != null && nonVegOnly != '' && nonVegOnly == 'yes') {

                        } else if (vegOnly == '' && nonVegOnly == '') {
                            productCondition.vegOnly = null;
                        } else if (vegOnly != undefined && vegOnly != null && vegOnly != '' && vegOnly == 'yes') {
                            productCondition.vegOnly = vegOnly;
                        } else if (nonVegOnly != undefined && nonVegOnly != null && nonVegOnly != '' && nonVegOnly == 'yes') {
                            productCondition.vegOnly = 'no';
                        }
                        let productsList = await models.products.findAll({ attributes: ['id', 'storeId', 'title', 'slug', 'sku', 'description', 'shortDescription', 'price', 'createdBy', 'specialPrice', 'vegOnly', 'imageUrl', 'isAddon', 'bestSellers', 'inStock'], where: productCondition, limit: limit, offset: offset })
                        let totalProduct = await models.products.count({ where: productCondition });
                        let list = [];

                        if (productsList.length > 0) {
                            for (var j = 0; j < productsList.length; j++) {
                                let discountPercentResultForProduct = 0
                                if (productsList[j].specialPrice != null && productsList[j].specialPrice != '' && productsList[j].specialPrice != 0) {
                                    let discountPercentForProduct = productsList[j].price - productsList[j].specialPrice;
                                    discountPercentResultForProduct = (discountPercentForProduct / productsList[j].price) * 100
                                }

                                let isFavourite = false;
                                let isInCart = false;
                                if (customerId && customerId != '' && customerId != null) {
                                    const customerCartCheck = await models.carts.findAll({ attributes: ['id', 'productId'], where: { customerId: customerId, productId: productsList[j].id, status: 'Not Executed' } });
                                    if (customerCartCheck.length > 0) {
                                        isInCart = true;
                                    }
                                }

                                list.push({
                                    "id": productsList[j].id,
                                    "storeId": productsList[j].storeId,
                                    "title": productsList[j].title,
                                    "slug": productsList[j].slug,
                                    "sku": productsList[j].sku,
                                    "description": productsList[j].description,
                                    "shortDescription": productsList[j].shortDescription,
                                    "price": parseInt(productsList[j].price),
                                    "specialPrice": productsList[j].specialPrice > 0 ? parseInt(productsList[j].specialPrice) : null,
                                    "discountPercent": discountPercentResultForProduct,
                                    "thumbnailImage": (productsList[j].imageUrl != '' && productsList[j].imageUrl != null) ? productsList[j].imageUrl + '?format=auto&width=100' : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                                    "type": "product",
                                    "isConfigurable": false,
                                    "configurableProductArr": [],
                                    "isFavourite": isFavourite,
                                    "isInCart": isInCart,
                                    "isVeg": productsList[j].vegOnly,
                                    "isAddon": productsList[j].isAddon,
                                    "isBestSelling": productsList[j].bestSellers,
                                    "inStock": productsList[j].inStock
                                });
                            }
                        }

                        if (list.length > 0) {
                            if (customerId && customerId != '' && customerId != null) {
                            }
                            return res.status(200).send({
                                data: {
                                    success: true,
                                    details: list,
                                    message: "Product found",
                                    totalProduct: totalProduct
                                },
                                errorNode: {
                                    errorCode: 0,
                                    errorMsg: "No Error"
                                }
                            });
                        } else {
                            return res.status(200).send({
                                data: {
                                    success: false,
                                    details: [],
                                    message: "NO product found",
                                    totalProduct: 0
                                },
                                errorNode: {
                                    errorCode: 0,
                                    errorMsg: "No Error"
                                }
                            });
                        }
                    } else {
                        return res.status(200).send({
                            data: {
                                success: false,
                                details: [],
                                message: "Dont have any store",
                                totalProduct: 0
                            },
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "No Error"
                            }
                        });
                    }
                } else {
                    return res.status(200).send({
                        data: {
                            success: false,
                            details: [],
                            message: "Client id is required",
                            totalProduct: 0
                        },
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/productList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const productView = async (req, res) => {
    const storeId = req.body.storeId;
    const productId = req.body.productId;
    try {
        if (!storeId && !productId) {
            return res.status(200).send({
                data: {
                    success: false,
                    details: [],
                    message: "Store id and product id is required"
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg:
                        "No Error"
                }
            });
        }
        const cacheKey = `productViewDetails_${storeId}_${productId}`;
        const cachedData = cache.get(cacheKey);
        if (cachedData) {
            console.log("Serving from cache");
            return res.status(200).send(cachedData);
        }
        let productDetails = await models.products.findOne({ where: { storeId: storeId, id: productId } });
        if (!productDetails) {
            return res.status(200).send({
                data: {
                    success: false,
                    details: [],
                    message: "Product not found"
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        }
        var productCategoryList = await models.productCategory.findAll({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { storeId: storeId, productId: productId } });
        let addonsGlist = [];
        let addongroups = await models.addongroups.findAll({ attributes: ['id', 'productId', 'title', 'refId', 'maximumAllowed', 'minimumNeeded', 'storeId', 'storeRefId'], where: { storeId: storeId, productId: productId } });
        if (addongroups.length > 0) {
            for (var k = 0; k < addongroups.length; k++) {
                var addononegroup = addongroups[k];
                var addons = await models.addons.findAll({ attributes: ['id', 'productId', 'productRefId', 'aGroupsId', 'aGroupsRefId', 'storeId', 'storeRefId', 'productTitle', 'productPrice', 'status', 'inStock', 'vegOnly'], where: { aGroupsId: addononegroup.id, storeId: storeId }, order: [['id', 'DESC']] });
                let addonslist = [];
                for (var l = 0; l < addons.length; l++) {
                    var oneaddon = addons[l];
                    if (oneaddon.productTitle) {
                        var masterAddonproduct = await models.masterProducts.findOne({
                            attributes: ['id', 'imageUrl'],
                            where: { visibility: 'Not Visible Individually', title: oneaddon.productTitle }
                        });
                        let isAvailableAdonsProductImage = (masterAddonproduct && masterAddonproduct.imageUrl != '' && masterAddonproduct.imageUrl != null) ? true : false;
                        addonslist.push({
                            'addonId': oneaddon.id,
                            'productId': oneaddon.id,
                            'productRefId': oneaddon.productRefId,
                            'productSku': '',
                            'productTitle': oneaddon.productTitle,
                            'productPrice': Number(oneaddon.productPrice),
                            'specialPrice': null,
                            'productStatus': oneaddon.status,
                            'productInStock': oneaddon.inStock,
                            'isVeg': oneaddon.vegOnly,
                            'isAvailableAdonsProductImage': isAvailableAdonsProductImage,
                            'image': (masterAddonproduct && masterAddonproduct.imageUrl != '' && masterAddonproduct.imageUrl != null) ? masterAddonproduct.imageUrl : null
                        });
                    }
                }
                if (addonslist.length > 0) {
                    addonsGlist.push({
                        "id": addononegroup.id,
                        "title": addononegroup.title,
                        "maximumAllowed": addononegroup.maximumAllowed,
                        "minimumNeeded": addononegroup.minimumNeeded,
                        "addonproduct": addonslist
                    });
                }
            }
        }

        productDetails.dataValues.thumbnailImage = (productDetails.upImageUrl != '' && productDetails.upImageUrl != null) ? productDetails.upImageUrl : req.app.locals.baseurl + 'admin/products/no_image.jpg';
        productDetails.dataValues.productImages = (productDetails.upImageUrl != '' && productDetails.upImageUrl != null) ? productDetails.upImageUrl : req.app.locals.baseurl + 'admin/products/no_image.jpg';
        productDetails.dataValues.brandName = null;
        productDetails.dataValues.vendorId = null;
        productDetails.dataValues.productCategory = productCategoryList;
        productDetails.dataValues.type = "product";
        productDetails.dataValues.discountedPrice = productDetails.specialPrice > 0 ? productDetails.specialPrice : null;
        productDetails.dataValues.isConfigurable = false;
        productDetails.dataValues.configurableProductArr = [];
        productDetails.dataValues.isAvailableOffer = false;
        productDetails.dataValues.availableOfferListArr = [];
        productDetails.dataValues.addons = addonsGlist;

        const responseData = {
            data: {
                success: true,
                details: JSON.parse(JSON.stringify(productDetails))
            },
            errorNode: {
                errorCode: 0,
                errorMsg: "No Error"
            }
        }
        cache.set(cacheKey, responseData);
        return res.status(200).send(responseData);
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/productView');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const productViewNew = async (req, res) => {
    const storeId = req.body.storeId;
    const productId = req.body.productId;
    try {
        if (!storeId && !productId) {
            return res.status(200).send({
                data: {
                    success: false,
                    details: [],
                    message: "Store id and product id is required"
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg:
                        "No Error"
                }
            });
        }
        const cacheKey = `productViewDetails_${storeId}_${productId}`;
        const cachedData = cache.get(cacheKey);
        if (cachedData) {
            console.log("Serving from cache");
            return res.status(200).send(cachedData);
        }
        let productDetails = await models.products.findOne({ where: { storeId: storeId, id: productId } });
        if (!productDetails) {
            return res.status(200).send({
                data: {
                    success: false,
                    details: [],
                    message: "Product not found"
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        }
        var productCategoryList = await models.productCategory.findAll({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { storeId: storeId, productId: productId } });
        let addonsGlist = [];
        let addongroups = await models.addongroups.findAll({ attributes: ['id', 'productId', 'title', 'refId', 'maximumAllowed', 'minimumNeeded', 'storeId', 'storeRefId'], where: { storeId: storeId, productId: productId } });
        if (addongroups.length > 0) {
            for (var k = 0; k < addongroups.length; k++) {
                var addononegroup = addongroups[k];
                var addons = await models.addons.findAll({ attributes: ['id', 'productId', 'productRefId', 'aGroupsId', 'aGroupsRefId', 'storeId', 'storeRefId', 'productTitle', 'productPrice', 'status', 'inStock', 'vegOnly'], where: { aGroupsId: addononegroup.id, storeId: storeId }, order: [['id', 'DESC']] });
                let addonslist = [];
                for (var l = 0; l < addons.length; l++) {
                    var oneaddon = addons[l];
                    if (oneaddon.productTitle) {
                        var masterAddonproduct = await models.masterProducts.findOne({
                            attributes: ['id', 'imageUrl'],
                            where: { visibility: 'Not Visible Individually', title: oneaddon.productTitle }
                        });
                        let isAvailableAdonsProductImage = (masterAddonproduct && masterAddonproduct.imageUrl != '' && masterAddonproduct.imageUrl != null) ? true : false;
                        addonslist.push({
                            'addonId': oneaddon.id,
                            'productId': oneaddon.id,
                            'productRefId': oneaddon.productRefId,
                            'productSku': '',
                            'productTitle': oneaddon.productTitle,
                            'productPrice': Number(oneaddon.productPrice),
                            'specialPrice': null,
                            'productStatus': oneaddon.status,
                            'productInStock': oneaddon.inStock,
                            'isVeg': oneaddon.vegOnly,
                            'isAvailableAdonsProductImage': isAvailableAdonsProductImage,
                            'image': (masterAddonproduct && masterAddonproduct.imageUrl != '' && masterAddonproduct.imageUrl != null) ? masterAddonproduct.imageUrl : null
                        });
                    }
                }
                if (addonslist.length > 0) {
                    addonsGlist.push({
                        "id": addononegroup.id,
                        "title": addononegroup.title,
                        "maximumAllowed": addononegroup.maximumAllowed,
                        "minimumNeeded": addononegroup.minimumNeeded,
                        "addonproduct": addonslist
                    });
                }
            }
        }

        productDetails.dataValues.thumbnailImage = (productDetails.upImageUrl != '' && productDetails.upImageUrl != null) ? productDetails.upImageUrl : req.app.locals.baseurl + 'admin/products/no_image.jpg';
        productDetails.dataValues.productImages = (productDetails.upImageUrl != '' && productDetails.upImageUrl != null) ? productDetails.upImageUrl : req.app.locals.baseurl + 'admin/products/no_image.jpg';
        productDetails.dataValues.brandName = null;
        productDetails.dataValues.vendorId = null;
        productDetails.dataValues.productCategory = productCategoryList;
        productDetails.dataValues.type = "product";
        productDetails.dataValues.discountedPrice = productDetails.specialPrice > 0 ? productDetails.specialPrice : null;
        productDetails.dataValues.isConfigurable = false;
        productDetails.dataValues.configurableProductArr = [];
        productDetails.dataValues.isAvailableOffer = false;
        productDetails.dataValues.availableOfferListArr = [];
        productDetails.dataValues.addons = addonsGlist;

        const responseData = {
            data: {
                success: true,
                details: JSON.parse(JSON.stringify(productDetails))
            },
            errorNode: {
                errorCode: 0,
                errorMsg: "No Error"
            }
        }
        cache.set(cacheKey, responseData);
        return res.status(200).send(responseData);
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/productView');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const productDelete = async (req, res, next) => {
    try {
        const storeId = req.body.storeId;
        const productId = req.body.productId;
        let token = req.headers["token"];
        const userId = req.body.userId || null;

        const userRolePermission = await apiRolePermission(userId, 'Products', storeId);
        if (userRolePermission == true) {

            jwt.verify(token, SECRET, async (err, decoded) => {
                if (err) {
                    res.json("Invalid Token");
                } else {
                    if (storeId && storeId != '' && storeId != null) {
                        if (productId && productId != '' && productId != null) {

                            var productImagesDetails = await models.productImages.findAll({ attributes: ["file", "id"], where: { storeId: storeId, productId: productId } });
                            if (productImagesDetails.length > 0) {
                                for (var j = 0; j < productImagesDetails.length; j++) {
                                    if (productImagesDetails[j].file && productImagesDetails[j].file != '' && productImagesDetails[j].file != null) {
                                        if (fs.existsSync(__dirname + '/../../public/admin/products/image/' + productId + '/' + productImagesDetails[j].file)) {
                                            fs.unlink(__dirname + '/../../public/admin/products/image/' + productId + '/' + productImagesDetails[j].file, (err) => {
                                                if (err) throw err;
                                                console.log('successfully deleted /tmp/hello');
                                            });
                                        }
                                        models.productImages.destroy({
                                            where: { storeId: storeId, id: productImagesDetails[j].id }
                                        })
                                    }
                                }
                            }

                            let productTags = await models.productTags.destroy({ where: { storeId: storeId, productId: productId } });
                            let relatedProduct = await models.relatedProduct.destroy({ where: { storeId: storeId, productId: productId } });
                            let inventory = await models.inventory.destroy({ where: { storeId: storeId, productId: productId } });
                            let productCategory = await models.productCategory.destroy({ where: { storeId: storeId, productId: productId } });
                            let products = await models.products.destroy({ where: { storeId: storeId, id: productId } });

                            return res.status(200).send({ data: { success: true, message: "Product successfully deleted" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else {
                            return res.status(200).send({ data: { success: false, message: "Product id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                }
            });
        } else {
            return res.status(200).send({ data: { success: false, message: "Contact Your administrator for permission" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/productDelete');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const addEditProduct = async (req, res, next) => {
    try {
        const { storeId, productId, featured, bestSellers, newArrivals, title, sku, price, specialPrice, specialPriceFrom, specialPriceTo, weight, headerTitle, inventory, description, shortDescription, status, thumbnailImage, thumbnailImageExt } = req.body;
        const categoryArr = req.body.categoryArr ? req.body.categoryArr : [];
        const tagsArr = req.body.tagsArr ? req.body.tagsArr : [];
        const relatedProductArr = req.body.relatedProductArr ? req.body.relatedProductArr : [];
        const imageArr = req.body.imageArr ? req.body.imageArr : [];
        let token = req.headers["token"];
        const createdBy = req.body.createdBy || null;

        const userRolePermission = await apiRolePermission(createdBy, 'Products', storeId);
        if (userRolePermission == true) {

            jwt.verify(token, SECRET, async (err, decoded) => {
                if (err) {
                    res.json("Invalid Token");
                } else {
                    if (storeId && storeId != '' && storeId != null) {
                        if (title && title != '' && title != null) {
                            if (price && price != '' && price != null) {
                                if (headerTitle && headerTitle != '' && headerTitle != null) {
                                    if (categoryArr.length > 0) {
                                        if (sku && sku != '' && sku != null) {
                                            if (productId && productId != '' && productId != null) {
                                                var skuCheck = await models.products.findAll({ attributes: ['id', 'title', 'sku'], where: { storeId: storeId, sku: sku, id: { [Op.ne]: productId } } });
                                                if (skuCheck.length > 0) {
                                                    return res.status(200).send({ data: { success: false, message: "Sku already exit" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                                } else {
                                                    models.products.update({
                                                        title: title,
                                                        sku: sku,
                                                        storeId: storeId,
                                                        price: price ? price : 0,
                                                        specialPrice: specialPrice ? specialPrice : null,
                                                        specialPriceFrom: specialPriceFrom ? specialPriceFrom : null,
                                                        specialPriceTo: specialPriceTo ? specialPriceTo : null,
                                                        weight: weight ? weight : null,
                                                        headerTitle: headerTitle ? headerTitle : null,
                                                        shortDescription: shortDescription ? shortDescription : null,
                                                        description: description ? description : null,
                                                        newArrivals: newArrivals ? newArrivals : 'no',
                                                        bestSellers: bestSellers ? bestSellers : 'no',
                                                        featured: featured ? featured : 'no',
                                                        status: status ? status : 'active',
                                                        type: 'Simple',
                                                        visibility: 'Catalog',
                                                        isConfigurable: 0,
                                                        updatedBy: createdBy
                                                    }, { where: { id: productId } })

                                                    if (thumbnailImage && thumbnailImageExt) {
                                                        const productThumbnailAdd = thumbnailImageCreate(thumbnailImage, thumbnailImageExt, productId, storeId);
                                                    }
                                                    if (imageArr > 0) {
                                                        const productImageAdd = imagesCreate(imageArr, productId, storeId);
                                                    }
                                                    if (categoryArr > 0) {
                                                        const productCategoryAdd = productCategoryCreate(categoryArr, productId, storeId);
                                                    }
                                                    if (tagsArr > 0) {
                                                        const productTagsAdd = productTagsCreate(tagsArr, productId, storeId);
                                                    }
                                                    if (relatedProductArr > 0) {
                                                        const relatedProductAdd = relatedProductCreate(relatedProductArr, productId, storeId);
                                                    }
                                                    if (inventory && inventory != null && inventory != '') {
                                                        const hsnCodeAdd = productInventoryAdd(inventory, productId, storeId);
                                                    }
                                                    return res.status(200).send({ data: { success: true, message: "Product successfully updated" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                                }
                                            } else {
                                                var skuCheck = await models.products.findAll({ attributes: ['id', 'title', 'sku'], where: { storeId: storeId, sku: sku } });
                                                if (skuCheck.length > 0) {
                                                    return res.status(200).send({ data: { success: false, message: "Sku already exit" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                                } else {
                                                    const slugName = slugify(title);
                                                    var createProduct = await models.products.create({
                                                        title: title,
                                                        sku: sku,
                                                        storeId: storeId,
                                                        price: price ? price : 0,
                                                        specialPrice: specialPrice ? specialPrice : null,
                                                        specialPriceFrom: specialPriceFrom ? specialPriceFrom : null,
                                                        specialPriceTo: specialPriceTo ? specialPriceTo : null,
                                                        weight: weight ? weight : null,
                                                        headerTitle: headerTitle ? headerTitle : null,
                                                        shortDescription: shortDescription ? shortDescription : null,
                                                        description: description ? description : null,
                                                        newArrivals: newArrivals ? newArrivals : 'no',
                                                        bestSellers: bestSellers ? bestSellers : 'no',
                                                        featured: featured ? featured : 'no',
                                                        status: status ? status : 'active',
                                                        type: 'Simple',
                                                        visibility: 'Catalog',
                                                        isConfigurable: 0,
                                                        createdBy: createdBy
                                                    })
                                                    models.products.update({
                                                        slug: slugName + "-" + createProduct.id,
                                                    }, { where: { id: createProduct.id } })

                                                    if (thumbnailImage && thumbnailImageExt) {
                                                        const productThumbnailAdd = thumbnailImageCreate(thumbnailImage, thumbnailImageExt, productId, storeId);
                                                    }
                                                    if (imageArr > 0) {
                                                        const productImageAdd = imagesCreate(imageArr, productId, storeId);
                                                    }
                                                    if (categoryArr > 0) {
                                                        const productCategoryAdd = productCategoryCreate(categoryArr, productId, storeId);
                                                    }
                                                    if (tagsArr > 0) {
                                                        const productTagsAdd = productTagsCreate(tagsArr, productId, storeId);
                                                    }
                                                    if (relatedProductArr > 0) {
                                                        const relatedProductAdd = relatedProductCreate(relatedProductArr, productId, storeId);
                                                    }
                                                    if (inventory && inventory != null && inventory != '') {
                                                        const productInventoryCreate = productInventoryAdd(inventory, productId, storeId);
                                                    }
                                                    return res.status(200).send({ data: { success: true, message: "Product successfully Created" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                                }
                                            }
                                        } else {
                                            return res.status(200).send({ data: { success: false, message: "Sku is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                        }
                                    } else {
                                        return res.status(200).send({ data: { success: false, message: "Category is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                    }
                                } else {
                                    return res.status(200).send({ data: { success: false, message: "Header Title is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                }
                            } else {
                                return res.status(200).send({ data: { success: false, message: "price is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                            }

                        } else {
                            return res.status(200).send({ data: { success: false, message: "Title is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                }
            });
        } else {
            return res.status(200).send({ data: { success: false, message: "Contact Your administrator for permission" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/addEditProduct');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const productImageDelete = async (req, res, next) => {
    try {
        const productId = req.body.productId;
        const storeId = req.body.storeId;
        const imageId = req.body.imageId;
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '') {
                    if (productId && productId != '') {
                        if (imageId && imageId != '') {
                            const productImagesDetails = await models.productImages.findOne({ attributes: ["file", "id"], where: { storeId: storeId, productId: productId, id: imageId } });
                            if (productImagesDetails) {
                                if (productImagesDetails.file && productImagesDetails.file != '' && productImagesDetails.file != null) {
                                    if (fs.existsSync(__dirname + '/../../public/admin/products/image/' + productId + '/' + productImagesDetails.file)) {
                                        fs.unlink(__dirname + '/../../public/admin/products/image/' + productId + '/' + productImagesDetails.file, (err) => {
                                            if (err) throw err;
                                            console.log('successfully deleted /tmp/hello');
                                        });
                                    }
                                    models.productImages.destroy({
                                        where: { storeId: storeId, id: imageId }
                                    })
                                }
                                return res.status(200).send({ data: { success: true, message: 'Image successfully Deleted' }, errorNode: { errorCode: 0, errorMsg: '' } });
                            } else {
                                return res.status(200).send({ data: { success: false, message: 'Image not found' }, errorNode: { errorCode: 1, errorMsg: '' } });
                            }
                        } else {
                            return res.status(200).send({ data: { success: false, message: 'Image id is required' }, errorNode: { errorCode: 1, errorMsg: '' } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, message: 'Product id is required' }, errorNode: { errorCode: 1, errorMsg: '' } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, message: 'Store id is required' }, errorNode: { errorCode: 1, errorMsg: '' } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/productImageDelete');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const relatedProductsDetails = async (req, res) => {
    try {
        const storeId = req.body.storeId;
        const productId = req.body.productId;
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {
                    if (productId && productId != '' && productId != null) {

                        let relatedProduct = await models.relatedProduct.findAll({ attributes: ['selectedProductId'], where: { storeId: storeId, productId: productId, type: "Related" } });
                        let relatedArr = []
                        for (let rdt of relatedProduct) {
                            let products = await models.products.findOne({ where: { storeId: storeId, id: rdt.selectedProductId, inStock: 1 } });
                            relatedArr.push({
                                'id': products.id,
                                'storeId': products.storeId,
                                'sku': products.sku,
                                'title': products.title,
                                'slug': products.slug,
                                'shortDescription': products.shortDescription,
                                'description': products.description,
                                'price': products.price,
                                'specialPrice': products.specialPrice,
                                'specialPriceFrom': products.specialPriceFrom,
                                'bestSellers': products.bestSellers,
                                'newArrivals': products.newArrivals,
                                'spicey': products.spicey,
                                'trending': products.trending,
                                'featured': products.featured,
                                'onSale': products.onSale,
                                'weight': products.weight,
                                'isConfigurable': products.isConfigurable,
                                'visibility': products.visibility,
                                'status': products.status,
                                'inventory': products.inventory,
                                'sequence': products.sequence,
                                'headerTitle': products.headerTitle,
                            })
                        }
                        let productCategory = await models.productCategory.findOne({ attributes: ['categoryId'], where: { storeId: storeId, productId: productId } });
                        let productCategoryIdCheck = await models.productCategory.findAll({ attributes: ['productId'], where: { storeId: storeId, categoryId: productCategory.categoryId } });

                        for (let pc of productCategoryIdCheck) {
                            try {
                                let productsForCategory = await models.products.findOne({ where: { storeId: storeId, id: pc.productId, inStock: 1 } });
                                relatedArr.push({
                                    'id': productsForCategory.id,
                                    'storeId': productsForCategory.storeId,
                                    'sku': productsForCategory.sku,
                                    'title': productsForCategory.title,
                                    'slug': productsForCategory.slug,
                                    'shortDescription': productsForCategory.shortDescription,
                                    'description': productsForCategory.description,
                                    'price': productsForCategory.price,
                                    'specialPrice': productsForCategory.specialPrice,
                                    'specialPriceFrom': productsForCategory.specialPriceFrom,
                                    'bestSellers': productsForCategory.bestSellers,
                                    'newArrivals': productsForCategory.newArrivals,
                                    'spicey': productsForCategory.spicey,
                                    'trending': productsForCategory.trending,
                                    'featured': productsForCategory.featured,
                                    'onSale': productsForCategory.onSale,
                                    'weight': productsForCategory.weight,
                                    'isConfigurable': productsForCategory.isConfigurable,
                                    'visibility': productsForCategory.visibility,
                                    'status': productsForCategory.status,
                                    'inventory': productsForCategory.inventory,
                                    'sequence': productsForCategory.sequence,
                                    'headerTitle': productsForCategory.headerTitle,
                                })
                            } catch (err) {
                                console.log(err);
                            }
                        }

                        if (relatedArr) {
                            return res.status(200).send({ data: { success: true, details: relatedArr }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else {
                            return res.status(200).send({ data: { success: false, details: [], message: "NO category found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, details: [], message: "Product id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }

            }
        })
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/relatedProductsDetails');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerWishList = async (req, res) => {
    try {
        var storeId = req.body.storeId;
        var customerId = req.body.customerId;
        const platform = req.body.platform ? req.body.platform : '';

        var favouriteProductArray = [];
        if (storeId && storeId != '') {
            if (customerId && customerId != '') {
                const product_id_check = await models.favouriteProduct.findAll({ attributes: ['id', 'productId', 'serviceId'], where: { customerId: customerId, storeId: storeId } });
                if (product_id_check.length > 0) {
                    for (let pic of product_id_check) {
                        let Type = null;
                        let id = null;
                        let itemId = null;
                        let title = null;
                        let slug = null;
                        let shortDescription = null;
                        let price = null;
                        let specialPrice = null;
                        let image = null
                        let discountPercentResult = 0
                        if (pic.productId && pic.productId != null && pic.productId != '') {
                            Type = 'product'
                            let productDetails = await models.products.findOne({ attributes: ['id', 'title', 'slug', 'shortDescription', 'price', 'specialPrice'], where: { id: pic.productId } });
                            let productImages = await models.productImages.findOne({ attributes: ['id', 'productId', 'file', 'imageTitle'], where: { productId: productDetails.id, isPrimary: 'Yes' } });
                            let productThumbnailImages = req.app.locals.baseurl + 'admin/products/no_image.jpg';
                            if (productImages) {
                                productThumbnailImages = (productImages.file != '' && productImages.file != null) ? req.app.locals.baseurl + 'admin/products/image/' + productImages.file : req.app.locals.baseurl + 'admin/products/no_image.jpg';
                            }

                            if (productDetails.specialPrice != null && productDetails.specialPrice != '' && productDetails.specialPrice != 0) {
                                let discountPercentForProduct = productDetails.price - productDetails.specialPrice;
                                discountPercentResult = (discountPercentForProduct / productDetails.price) * 100
                            }

                            itemId = productDetails ? productDetails.id : null;
                            title = productDetails ? productDetails.title : null;
                            slug = productDetails ? productDetails.slug : null;
                            shortDescription = productDetails ? productDetails.shortDescription : null;
                            price = productDetails ? productDetails.price : null;
                            specialPrice = productDetails ? productDetails.specialPrice : null;
                            image = productThumbnailImages;

                        } else if (pic.serviceId && pic.serviceId != null && pic.serviceId != '') {
                            Type = 'service'
                            let serviceDetails = await models.service.findOne({ attributes: ['id', 'name', 'slug', 'image', 'shortDescription', 'price', 'specialPrice', 'discountedPrice'], where: { id: pic.serviceId } });

                            if (serviceDetails.specialPrice != null && serviceDetails.specialPrice != '' && serviceDetails.specialPrice != 0) {
                                let discountPercentForService = serviceDetails.price - serviceDetails.specialPrice;
                                discountPercentResult = (discountPercentForService / serviceDetails.price) * 100
                            }

                            itemId = serviceDetails ? serviceDetails.id : null;
                            title = serviceDetails ? serviceDetails.name : null;
                            slug = serviceDetails ? serviceDetails.slug : null;
                            shortDescription = serviceDetails ? serviceDetails.shortDescription : null;
                            price = serviceDetails ? serviceDetails.price : null;
                            specialPrice = serviceDetails ? serviceDetails.specialPrice : null;
                            image = serviceDetails.image ? `${req.app.locals.adminbaseurl}service/${serviceDetails.image}` : `${req.app.locals.adminbaseurl}noimage.png`;
                        };
                        favouriteProductArray.push({
                            type: Type,
                            itemId: itemId,
                            id: pic.id,
                            title: title,
                            slug: slug,
                            shortDescription: shortDescription,
                            price: price,
                            specialPrice: specialPrice,
                            discountPercent: discountPercentResult.toFixed(2),
                            image: image
                        })
                    }
                    if (favouriteProductArray) {
                        if (customerId && customerId != '' && customerId != null) {
                        }
                        res.status(200).send({ data: { success: true, favouriteProductList: favouriteProductArray }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        res.status(200).send({ data: { success: false, message: "No product found" }, errorNode: { errorCode: 1, errorMsg: "Error" } });
                    }
                } else {
                    res.status(200).send({ data: { success: false, message: "No product found" }, errorNode: { errorCode: 1, errorMsg: "Error" } });
                }
            } else {
                res.status(200).send({ data: { success: false, message: "Customer id is required" }, errorNode: { errorCode: 1, errorMsg: "Error" } });
            }
        } else {
            res.status(200).send({ data: { success: false, message: "Store id is required" }, errorNode: { errorCode: 1, errorMsg: "Error" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/customerWishList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const wishListAdd = async (req, res) => {
    try {
        const storeId = req.body.storeId;
        const customerId = req.body.customerId;
        const productId = req.body.productId || null;
        const platform = req.body.platform ? req.body.platform : '';
        if (storeId != '' && storeId != null && customerId != '' && customerId != null) {
            if ((productId != '' && productId != null)) {

                if (productId && productId != '' && productId != null) {
                    const checkProduct = await models.favouriteProduct.findAll({ where: { storeId: storeId, productId: productId, customerId: customerId } });
                    if (checkProduct.length > 0) {
                        res.status(200).send({ data: { success: false, message: 'This product already in favourite list.' }, errorNode: { errorCode: 1, errorMsg: "This product already in favourite list." } });
                    } else {
                        const createNewFavourite = await models.favouriteProduct.create({ storeId: storeId, productId: productId, customerId: customerId });
                        if (createNewFavourite) {
                            res.status(200).send({ data: { success: true, message: "Successfully saved in favourite list.", favouriteProductDetails: createNewFavourite }, errorNode: { errorCode: 0, errorMsg: "No error" } });
                        } else {
                            res.status(200).send({ data: { success: false, message: "Something Worng! Please try again." }, errorNode: { errorCode: 0, errorMsg: "Something Worng! Please try again" } });
                        }
                    }
                } else {
                    res.status(200).send({ data: { success: false, message: 'product id is required' }, errorNode: { errorCode: 1, errorMsg: "product id or service is is required" } });
                }
            } else {
                res.status(200).send({ data: { success: false, message: 'Please fill atleast one field' }, errorNode: { errorCode: 1, errorMsg: "Please fill atleast one field" } });
            }
        } else {
            res.status(200).send({ data: { success: false, message: "Please fill the required field" }, errorNode: { errorCode: 1, errorMsg: "Please fill the required field" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/wishListAdd');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const wishListDelete = async (req, res) => {
    try {
        var storeId = req.body.storeId;
        const platform = req.body.platform ? req.body.platform : '';
        var favId = req.body.favId;
        if (storeId && storeId != '') {
            if (favId && favId != '') {
                const favouriteProductDetails = await models.favouriteProduct.findOne({ where: { storeId: storeId, id: favId, } });
                if (favouriteProductDetails) {
                    await models.favouriteProduct.destroy({
                        where: { id: favId, storeId: storeId },
                    })
                    res.status(200).send({ data: { success: true, message: "Item successfully remove from your favourite list" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                } else {
                    res.status(200).send({ data: { success: false, message: "This item not your wish list" }, errorNode: { errorCode: 1, errorMsg: "This item not your wish list" } });
                }
            } else {
                res.status(200).send({ data: { success: false, message: "Id is required" }, errorNode: { errorCode: 1, errorMsg: "Error" } });
            }
        } else {
            res.status(200).send({ data: { success: false, message: "Store id is required" }, errorNode: { errorCode: 1, errorMsg: "Error" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/wishListDelete');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const productSearch = async (req, res) => {
    try {
        const clientId = req.body.brandId;
        const name = req.body.name;
        const customerId = req.body.customerId;
        const limit = req.body.limit ? req.body.limit : 10;
        const pageNumber = req.body.pageNumber ? req.body.pageNumber : 1;
        const platform = req.body.platform ? req.body.platform : '';

        let token = req.headers["token"];
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {

                if (clientId && clientId != '' && clientId != null) {
                    if (name && name != '' && name != null) {
                        if (pageNumber == 1) {
                            var offset = 0;
                        } else {
                            var offset = ((pageNumber) - 1) * limit;
                        }
                        let storeDetails = await models.stores.findAll({ attributes: ['id'], where: { clientId: clientId }, });
                        let storeIds = [];
                        if (storeDetails.length > 0) {
                            for (var i = 0; i < storeDetails.length; i++) {
                                storeIds.push(
                                    storeDetails[i].id
                                )
                            }
                            var productsList = await models.products.findAll({
                                where: { storeId: { [Op.in]: storeIds }, visibility: 'Catalog', title: { [Op.like]: '%' + name + '%' } }, limit: limit, offset: offset
                            });
                            var totalProduct = await models.products.count({
                                where: { storeId: { [Op.in]: storeIds }, visibility: 'Catalog', title: { [Op.like]: '%' + name + '%' } }
                            });
                            var list = [];
                            if (productsList.length > 0) {
                                for (var j = 0; j < productsList.length; j++) {
                                    let productImages = await models.productImages.findOne({ attributes: ['id', 'productId', 'file', 'imageTitle'], where: { productId: productsList[j].id, isPrimary: 'Yes' } });
                                    let productThumbnailImages = req.app.locals.baseurl + 'admin/products/no_image.jpg';
                                    if (productImages) {
                                        productThumbnailImages = (productImages.file != '' && productImages.file != null) ? req.app.locals.baseurl + 'admin/products/image/' + productImages.file : req.app.locals.baseurl + 'admin/products/no_image.jpg';
                                    }

                                    let configurableProduct = await models.products.findAll({ attributes: ['id', 'sku', 'price', 'specialPrice', 'status'], where: { isConfigurable: productsList[j].id, inStock: 1 } });
                                    let inventoryArr = [];
                                    if (configurableProduct.length > 0) {
                                        for (var k = 0; k < configurableProduct.length; k++) {
                                            let discountPercentResultForConfig = 0
                                            if (configurableProduct[k].specialPrice != null && configurableProduct[k].specialPrice != '' && configurableProduct[k].specialPrice != 0) {
                                                let discountPercentForConfig = configurableProduct[k].price - configurableProduct[k].specialPrice;
                                                discountPercentResultForConfig = (discountPercentForConfig / configurableProduct[k].price) * 100
                                            }
                                            var inventoryDetails = await models.inventory.findAll({ attributes: ['id', 'stock'], where: { productId: configurableProduct[k].id }, order: [['id', 'DESC']] });
                                            inventoryArr.push({
                                                "id": configurableProduct[k].id,
                                                "sku": configurableProduct[k].sku,
                                                "price": configurableProduct[k].price,
                                                "specialPrice": configurableProduct[k].specialPrice > 0 ? configurableProduct[k].specialPrice : null,
                                                "discountPercent": discountPercentResultForConfig,
                                                "quantity": inventoryDetails.length > 0 ? inventoryDetails[0].stock : 0
                                            });
                                        }
                                    }
                                    let discountPercentResultForProduct = 0
                                    if (productsList[j].specialPrice != null && productsList[j].specialPrice != '' && productsList[j].specialPrice != 0) {
                                        let discountPercentForProduct = productsList[j].price - productsList[j].specialPrice;
                                        discountPercentResultForProduct = (discountPercentForProduct / productsList[j].price) * 100
                                    }

                                    let isFavourite = false;
                                    let isInCart = false;
                                    if (customerId && customerId != '' && customerId != null) {
                                        const favouriteProductCheck = await models.favouriteProduct.findAll({ attributes: ['id', 'productId', 'serviceId'], where: { customerId: customerId, productId: productsList[j].id } });
                                        const customerCartCheck = await models.carts.findAll({ attributes: ['id', 'productId'], where: { customerId: customerId, productId: productsList[j].id, status: 'Not Executed' } });
                                        if (favouriteProductCheck.length > 0) {
                                            isFavourite = true;
                                        }
                                        if (customerCartCheck.length > 0) {
                                            isInCart = true;
                                        }
                                    }

                                    list.push({
                                        "id": productsList[j].id,
                                        "storeId": productsList[j].storeId,
                                        "title": productsList[j].title,
                                        "slug": productsList[j].slug,
                                        "sku": productsList[j].sku,
                                        "description": productsList[j].description,
                                        "shortDescription": productsList[j].shortDescription,
                                        "price": Number(productsList[j].price),
                                        "specialPrice": productsList[j].specialPrice > 0 ? Number(productsList[j].specialPrice) : null,
                                        "discountPercent": discountPercentResultForProduct,
                                        "thumbnailImage": (productsList[j].upImageUrl != '' && productsList[j].upImageUrl != null) ? productsList[j].upImageUrl + '?format=auto&width=100' : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                                        "type": "product",
                                        "isConfigurable": configurableProduct.length > 0 ? true : false,
                                        "configurableProductArr": inventoryArr,
                                        "isFavourite": isFavourite,
                                        "isInCart": isInCart,
                                        "isVeg": productsList[j].vegOnly,
                                        "isAddon": productsList[j].isAddon,
                                        "inStock": productsList[j].inStock
                                    });
                                }
                            }
                            if (list.length > 0) {
                                return res.status(200).send({ data: { success: true, details: list, totalProduct: totalProduct }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                            } else {
                                return res.status(200).send({ data: { success: false, details: [], message: "NO product found", totalProduct: 0 }, errorNode: { errorCode: 0, errorMsg: "NO product found" } });
                            }
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, message: "Name is required", totalProduct: 0 }, errorNode: { errorCode: 1, errorMsg: "Name is required" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, message: "Client id is required", totalProduct: 0 }, errorNode: { errorCode: 1, errorMsg: "Client id is required" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/productSearch');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const categoryWiseProductList = async (req, res, next) => {
    try {
        const storeId = req.body.storeId;
        const customerId = req.body.customerId;
        const vegOnly = req.body.vegOnly;
        const nonVegOnly = req.body.nonVegOnly;
        const searchText = req.body.searchText || '';
        let token = req.headers["token"];
        let baseUrl = req.app.locals.baseurl;
        const selectedCategoryId = req.body.selectedCategoryId || '';
        const latitude = req.body.latitude || '';
        const longitude = req.body.longitude || '';



        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {
                    const customerTotalCartCheck = await models.carts.findOne({ attributes: ['id', 'productId', 'itemQuantity'], where: { customerId: customerId, status: "Not Executed" } });
                    const cacheKey = `categoryProducts_${storeId}_${customerId}_${vegOnly}_${nonVegOnly}_${searchText}_${selectedCategoryId}_${latitude}_${longitude}`;
                    if (!customerTotalCartCheck) {
                        const cachedData = cache.get(cacheKey);
                        if (cachedData) {
                            return res.status(200).send(cachedData);
                        }
                    }
                    let storeDetails = await models.stores.findOne({
                        where: { id: storeId },
                        include: [{
                            model: models.client,
                            attributes: ['foodPreparationTime']
                        }]
                    });
                    let openStore = true;
                    if (storeDetails && storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
                        let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
                        if (checkStoreTime && checkStoreTime == true) {
                            openStore = true;
                        } else {
                            openStore = false;
                        }
                    }
                    let selectedCategoryDetails = '';
                    if (selectedCategoryId != '' && selectedCategoryId != null) {
                        selectedCategoryDetails = await models.categories.findOne({ attributes: ['id', 'title'], where: { title: selectedCategoryId, storeId: storeId, status: 'Yes' } });
                    } else {
                        selectedCategoryDetails = await models.categories.findOne({ attributes: ['id', 'title'], where: { storeId: storeId, status: 'Yes' }, order: [['position', 'ASC']] });
                    }
                    let productCondition = {};
                    productCondition.storeId = storeId;
                    productCondition.status = 'active';
                    productCondition.visibility = 'Catalog';

                    if (vegOnly != undefined && vegOnly != null && vegOnly != '' && vegOnly == 'yes' && nonVegOnly != undefined && nonVegOnly != null && nonVegOnly != '' && nonVegOnly == 'yes') {

                    } else if (vegOnly != undefined && vegOnly == '' && nonVegOnly != undefined && nonVegOnly == '') {

                    } else if (vegOnly != undefined && vegOnly != null && vegOnly != '' && vegOnly == 'yes') {
                        productCondition.vegOnly = vegOnly;
                    } else if (nonVegOnly != undefined && nonVegOnly != null && nonVegOnly != '' && nonVegOnly == 'yes') {
                        productCondition.vegOnly = 'no';
                    }

                    if (searchText != undefined && searchText != null && searchText != '') {
                        productCondition.title = { [Op.like]: '%' + searchText + '%' }
                    }
                    let productsList = [];
                    let productsCategoryList = await models.categories.findAll({ attributes: ['id', 'title', 'slug', 'imageUrl'], where: { storeId: storeId, status: 'Yes', parentCategoryId: null }, order: [['position', 'ASC']] });
                    if (selectedCategoryDetails) {
                        productsList = await models.productCategory.findAll({ attributes: ['id', 'productId'], where: { storeId: storeId, categoryId: selectedCategoryDetails.id } });
                        if (productsList.length == 0) {
                            let subScategoryDetails = await models.categories.findOne({ attributes: ['id', 'title'], where: { parentCategoryId: selectedCategoryId, storeId: storeId, status: 'Yes' } });
                            if (subScategoryDetails) {
                                productsList = await models.productCategory.findAll({ attributes: ['id', 'productId'], where: { storeId: storeId, categoryId: subScategoryDetails.id } });
                            }
                        }
                    }

                    if (productsCategoryList.length > 0) {
                        let categoryProductArr = [];
                        for (var i = 0; i < productsCategoryList.length; i++) {
                            var arrData = await categoryAndProductDataPush(productsCategoryList[i], storeId, customerId, productCondition, baseUrl);
                            if (arrData != null) {
                                categoryProductArr.push(arrData)
                            }
                        }
                        if (categoryProductArr.length > 0) {
                            let storeItemIsInCart = false;
                            let previousCartstoreDetails = "";
                            let customerCartCheck = await models.carts.findOne({ attributes: ['id', 'storeId', 'productId'], where: { storeId: { [Op.ne]: storeId }, customerId: customerId, status: "Not Executed" } });
                            if (customerCartCheck) {
                                previousCartstoreDetails = await models.stores.findOne({ attributes: ['id', 'storeName'], where: { id: customerCartCheck.storeId } });
                                storeItemIsInCart = true;
                            }
                            let storedatabygo = '';
                            if (latitude != '' && longitude != '') {
                                storedatabygo = await storeDistanceCkeck.checkStoreDistance(storeId, latitude, longitude);
                            } else {
                                let foodPreparationTime = (storeDetails && storeDetails.client.foodPreparationTime != '' && storeDetails.client.foodPreparationTime != null) ? storeDetails.client.foodPreparationTime : 20;
                                storedatabygo = {
                                    "distance": null,
                                    "duration": `${foodPreparationTime} mins`,
                                    "details": storeDetails
                                }
                            }
                            var checkBestSellingProduct = await models.products.findOne({ attributes: ['id', 'title'], where: { storeId: storeId, status: 'active', bestSellers: 'yes', visibility: 'Catalog' } });
                            const response = {
                                data: {
                                    success: true,
                                    storeId: storeDetails.id,
                                    storeName: storeDetails.storeName,
                                    storeAddress: storeDetails.address,
                                    openStore: openStore,
                                    storeItemIsInCart: storeItemIsInCart,
                                    existingCartStoreName: previousCartstoreDetails ? previousCartstoreDetails.storeName : null,
                                    isAvailableBestSeller: checkBestSellingProduct ? true : false,
                                    details: categoryProductArr,
                                    storeDistance: (storedatabygo && storedatabygo.distance != null) ? storedatabygo.distance : 2,
                                    duration: (storedatabygo && storedatabygo.duration != null) ? storedatabygo.duration : 2,
                                    storeType: storeDetails ? storeDetails.storeType : null,
                                    storeRating: storeDetails ? storeDetails.rating : "4.5",
                                    selectedCategoryId: selectedCategoryDetails ? selectedCategoryDetails.id : '',
                                    selectedProductId: ''
                                },
                                errorNode: { errorCode: 0, errorMsg: "No Error" }
                            };

                            // Save response to cache
                            if (!customerTotalCartCheck) {
                                cache.set(cacheKey, response);
                            }
                            console.log("Saving data to cache");

                            return res.status(200).send(response);

                        } else {
                            return res.status(200).send({
                                data: {
                                    success: false,
                                    openStore: openStore,
                                    details: [],
                                    message: "NO product found",
                                    selectedCategoryId: selectedCategoryDetails ? selectedCategoryDetails.id : '',
                                    selectedProductId: ''
                                },
                                errorNode: {
                                    errorCode: 0,
                                    errorMsg: "No Error"
                                }
                            });
                        }
                    } else {
                        return res.status(200).send({
                            data: {
                                success: false,
                                openStore: openStore,
                                details: [],
                                message: "NO category found",
                                selectedCategoryId: selectedCategoryDetails ? selectedCategoryDetails.id : '',
                                selectedProductId: ''
                            },
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "NO category found"
                            }
                        });
                    }
                } else {
                    return res.status(200).send({
                        data: {
                            success: false,
                            openStore: false,
                            details: [],
                            message: "Store id is required",
                            selectedCategoryId: ''
                        },
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/categoryWiseProductList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const categoryWiseProductListCopy = async (req, res, next) => {
    try {
        const storeRefId = req.body.storeRefId;
        const customerId = req.body.customerId;
        const vegOnly = req.body.vegOnly;
        const nonVegOnly = req.body.nonVegOnly;
        const searchText = req.body.searchText || '';
        let token = req.headers["token"];
        let baseUrl = req.app.locals.baseurl;
        const platform = req.body.platform ? req.body.platform : '';
        const selectedCategoryId = req.body.selectedCategoryId || '';



        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeRefId && storeRefId != '' && storeRefId != null) {
                    // Create a unique cache key based on request parameters
                    const cacheKey = `categoryProducts_${storeRefId}_${vegOnly}_${nonVegOnly}_${searchText}_${selectedCategoryId}`;

                    // Check cache for existing data
                    const cachedData = cache.get(cacheKey);
                    if (cachedData) {
                        console.log("Serving from cache");
                        return res.status(200).send(cachedData);
                    }
                    let storeDetails = await models.stores.findOne({ attributes: ["id", "startHour", "endHour"], where: { refId: storeRefId } });
                    if (!storeDetails) {
                        return res.status(200).send({
                            data: {
                                success: false,
                                openStore: false,
                                details: [],
                                message: `N0 store found with ref id ${storeRefId}`,
                                selectedCategoryId: '',
                                selectedProductId: ''
                            },
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "NO category found"
                            }
                        });
                    }
                    let openStore = true;
                    if (storeDetails && storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
                        let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
                        if (checkStoreTime && checkStoreTime == true) {
                            openStore = true;
                        } else {
                            openStore = false;
                        }
                    }
                    let storeId = storeDetails.id;
                    let selectedCategoryDetails = '';
                    if (selectedCategoryId != '' && selectedCategoryId != null) {
                        selectedCategoryDetails = await models.categories.findOne({ attributes: ['id', 'title'], where: { title: selectedCategoryId, storeId: storeId, status: 'Yes' } });
                    } else {
                        selectedCategoryDetails = await models.categories.findOne({ attributes: ['id', 'title'], where: { storeId: storeId, status: 'Yes' }, order: [['position', 'ASC']] });
                    }
                    let productCondition = {};
                    productCondition.storeId = storeId;
                    productCondition.status = 'active';
                    productCondition.visibility = 'Catalog';

                    if (vegOnly != undefined && vegOnly != null && vegOnly != '' && vegOnly == 'yes' && nonVegOnly != undefined && nonVegOnly != null && nonVegOnly != '' && nonVegOnly == 'yes') {

                    } else if (vegOnly != undefined && vegOnly == '' && nonVegOnly != undefined && nonVegOnly == '') {

                    } else if (vegOnly != undefined && vegOnly != null && vegOnly != '' && vegOnly == 'yes') {
                        productCondition.vegOnly = vegOnly;
                    } else if (nonVegOnly != undefined && nonVegOnly != null && nonVegOnly != '' && nonVegOnly == 'yes') {
                        productCondition.vegOnly = 'no';
                    }

                    if (searchText != undefined && searchText != null && searchText != '') {
                        productCondition.title = { [Op.like]: '%' + searchText + '%' }
                    }
                    let productsList = [];
                    let productsCategoryList = await models.categories.findAll({ attributes: ['id', 'title', 'slug', 'imageUrl'], where: { storeId: storeId, status: 'Yes', parentCategoryId: null }, order: [['position', 'ASC']] });
                    if (selectedCategoryDetails) {
                        productsList = await models.productCategory.findAll({ attributes: ['id', 'productId'], where: { storeId: storeId, categoryId: selectedCategoryDetails.id } });
                        if (productsList.length == 0) {
                            let subScategoryDetails = await models.categories.findOne({ attributes: ['id', 'title'], where: { parentCategoryId: selectedCategoryId, storeId: storeId, status: 'Yes' } });
                            if (subScategoryDetails) {
                                productsList = await models.productCategory.findAll({ attributes: ['id', 'productId'], where: { storeId: storeId, categoryId: subScategoryDetails.id } });
                            }
                        }
                    }

                    if (productsCategoryList.length > 0) {
                        let categoryProductArr = [];
                        for (var i = 0; i < productsCategoryList.length; i++) {
                            var arrData = await categoryAndProductDataPush(productsCategoryList[i], storeId, customerId, productCondition, baseUrl);
                            if (arrData != null) {
                                categoryProductArr.push(arrData)
                            }
                        }
                        if (categoryProductArr.length > 0) {
                            const response = {
                                data: {
                                    success: true,
                                    openStore: openStore,
                                    details: categoryProductArr,
                                    selectedCategoryId: selectedCategoryDetails ? selectedCategoryDetails.id : '',
                                    selectedProductId: ''
                                },
                                errorNode: { errorCode: 0, errorMsg: "No Error" }
                            };
                            // Save response to cache
                            cache.set(cacheKey, response);
                            console.log("Saving data to cache");

                            return res.status(200).send(response);

                        } else {
                            return res.status(200).send({
                                data: {
                                    success: false,
                                    openStore: openStore,
                                    details: [],
                                    message: "NO product found",
                                    selectedCategoryId: selectedCategoryDetails ? selectedCategoryDetails.id : '',
                                    selectedProductId: ''
                                },
                                errorNode: {
                                    errorCode: 0,
                                    errorMsg: "No Error"
                                }
                            });
                        }
                    } else {
                        return res.status(200).send({
                            data: {
                                success: false,
                                openStore: openStore,
                                details: [],
                                message: "NO category found",
                                selectedCategoryId: selectedCategoryDetails ? selectedCategoryDetails.id : '',
                                selectedProductId: ''
                            },
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "NO category found"
                            }
                        });
                    }
                } else {
                    return res.status(200).send({
                        data: {
                            success: false,
                            openStore: false,
                            details: [],
                            message: "Store id is required",
                            selectedCategoryId: ''
                        },
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/categoryWiseProductList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const getMenu = async (req, res) => {
    const { storeId, brandId, customerId, latitude = '', longitude = '', selectedCategoryId = '', storeType, type = 'Category' } = req.body;

    const encryptedAppVersion = req.headers['appversion'];
    const encryptedDeviceId = req.headers['deviceid'];
    const encryptedDeviceName = req.headers['devicename'];
    const encryptedIp = req.headers['ip'];
    const encryptedPlatform = req.headers['platform'];

    const baseUrl = req.app.locals.baseurl;
    const currentHour = moment().format('HH:mm:ss');

    try {
        if (!encryptedAppVersion && !encryptedDeviceId && !encryptedDeviceName && !encryptedIp && !encryptedPlatform) {
            return res.status(400).send({
                success: false,
                details: "",
                errorNode: { errorCode: 4, errorMsg: "Some headers are missing" }
            });
        }

        const checkHeaders = await validation.headerData(encryptedAppVersion, encryptedDeviceId, encryptedDeviceName, encryptedIp, encryptedPlatform)
        if (checkHeaders.success) {
            checkHeaders.data.Latitude = latitude;
            checkHeaders.data.Longitude = longitude;
            checkHeaders.data.Event = 'Menu';
        } else {
            return res.status(200).send({
                success: false,
                details: "",
                errorNode: { errorCode: 1, errorMsg: "Wrong headers" }
            });
        }

        saveHeaderData(customerId, checkHeaders.data);

        if (!brandId && !storeId) {
            return res.status(400).send({
                data: {
                    success: false,
                    openStore: false,
                    details: [],
                    message: "Either Brand ID or Store ID is required",
                    selectedCategoryId: ''
                },
                errorNode: {
                    errorCode: 1001,
                    errorMsg: "Both Brand ID and Store ID are missing"
                }
            });
        }

        const customerTotalCartCheck = await models.carts.findOne({
            attributes: ['id', 'productId', 'itemQuantity'],
            where: { customerId, status: "Not Executed" }
        });

        const cacheKey = `getMenu_${storeId}_${brandId}_${customerId}_${latitude}_${longitude}_${selectedCategoryId}_${storeType}`;
        if (!customerTotalCartCheck) {
            const cachedData = cache.get(cacheKey);
            if (cachedData) return res.status(200).send(cachedData);
        }

        let storeDetails = '';
        let message = '';
        let messageTitle = '';
        let isNearestStore = true;

        if (storeId) {
            let checkStore = await checkStoreData(latitude, longitude, storeId);
            storeDetails = checkStore.dataValues;
        } else {
            const availableStore = await checkAvailableStore(latitude, longitude, brandId, storeType);
            if (availableStore?.length) {
                for (let store of availableStore) {
                    const { startHour, endHour } = store;
                    if (startHour && endHour) {
                        const currentMoment = moment(currentHour, 'HH:mm:ss');
                        const startMoment = moment(startHour, 'HH:mm');
                        const timeSinceOpen = moment.duration(currentMoment.diff(startMoment));
                        let formattedElapsed = `${Math.abs(timeSinceOpen.hours())}h ${Math.abs(timeSinceOpen.minutes())}m`;

                        const checkStoreTime = await isStoreOpen(startHour, endHour, endHour);
                        if (checkStoreTime) {
                            if (type === 'Category') {
                                const productsCategoryList = await models.categories.findAll({
                                    attributes: ['id', 'title', 'slug', 'imageUrl'],
                                    where: { storeId: store.id, status: 'Yes' }
                                });

                                if (productsCategoryList.length) {
                                    storeDetails = store.dataValues;
                                    break;
                                } else {
                                    messageTitle = "Store menu not updated yet!";
                                    message = "Hey, our newest menu is getting updated, please comeback in a few minutes.";
                                }
                            }
                        } else {
                            messageTitle = "Store yet to open!";
                            message = `Our store opens in ${formattedElapsed} hours, see you soon!`;
                        }
                    }
                }
            } else {
                messageTitle = "No store nearby!";
                message = "Sorry! We do not deliver to your location, We will be there soon";
            }
        }

        if (storeDetails) {
            const selectedStoreId = storeDetails.id;
            // const storeCacheKey = `getMenu_${selectedStoreId}`;
            // const storeCachedData = cache.get(storeCacheKey);
            // if (storeCachedData) return res.status(200).send(storeCachedData);

            const netDistance = storeDetails.distance;
            const storeDistance = netDistance > 0 ? Number(netDistance.toFixed(2)) : 0;
            let netDistanceInMeter = storeDistance * 1000
            let roundedDistanceInMeter = Math.floor(netDistanceInMeter);

            let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
            let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;

            let successMessage = '';

            if (storeType == 'Dinein') {
                if (roundedDistanceInMeter > 50) {
                    isNearestStore = false;
                    successMessage = roundedDistanceInMeter >= 1000 ? `Your nearest dine in store is located approximately ${storeDistance} km away. Would you still like to dine in at this store?` : `Your nearest dine in store is located approximately ${roundedDistanceInMeter} meters away. Would you still like to dine in at this store?`
                }
            } else if (storeType == 'Take-Away') {
                if (storeDistance > Number(maxStrDistance)) {
                    isNearestStore = false;
                    successMessage = `Your nearest take away store is located approximately ${storeDistance} km away. Would you still like to take away at this store?`
                }
            } else if (storeType == 'Delivery') {
                if (storeDistance > Number(maxStrDistance)) {
                    isNearestStore = false;
                    successMessage = `Oops! Delivery not available. Location is beyond ${Number(maxStrDistance)} km limit.`
                }
            }
            const brandDetails = await models.client.findOne({
                attributes: ['foodPreparationTime'],
                where: { id: storeDetails.clientId }
            });

            let selectedCategoryDetails = '';
            if (type === 'Category') {
                const whereClause = selectedCategoryId
                    ? { title: selectedCategoryId, storeId: selectedStoreId, status: 'Yes' }
                    : { storeId: selectedStoreId, status: 'Yes' };
                selectedCategoryDetails = await models.categories.findOne({
                    attributes: ['id', 'title'],
                    where: whereClause,
                    order: [['position', 'ASC']]
                });
            }

            const productCondition = { storeId: selectedStoreId, status: 'active', visibility: 'Catalog' };

            const productsCategoryList = await models.categories.findAll({
                attributes: ['id', 'title', 'slug', 'imageUrl'],
                where: { storeId: selectedStoreId, status: 'Yes', parentCategoryId: null },
                order: [['position', 'ASC']]
            });

            if (productsCategoryList.length) {
                const categoryProductArr = [];
                for (const category of productsCategoryList) {
                    const arrData = await categoryAndProductDataPush(category, selectedStoreId, customerId, productCondition, baseUrl);
                    if (arrData) categoryProductArr.push(arrData);
                }

                if (categoryProductArr.length) {
                    let storeItemIsInCart = false;
                    let previousCartstoreDetails = '';

                    const customerCartCheck = await models.carts.findOne({
                        attributes: ['id', 'storeId', 'productId'],
                        where: { storeId: { [Op.ne]: selectedStoreId }, customerId, status: "Not Executed" }
                    });

                    if (customerCartCheck) {
                        previousCartstoreDetails = await models.stores.findOne({
                            attributes: ['id', 'storeName'],
                            where: { id: customerCartCheck.storeId }
                        });
                        storeItemIsInCart = true;
                    }

                    const foodPreparationTime = brandDetails?.foodPreparationTime ?? 20;
                    let duration = foodPreparationTime;

                    if (storeType === "Delivery") {
                        const deliveryConfig = await models.configuration.findOne({
                            attributes: ["id", "value"],
                            where: { configurationType: "Delivery time per km in min" }
                        });
                        const deliveryTimePerKm = deliveryConfig?.value ?? 10;
                        duration = storeDistance > 0
                            ? Math.floor(storeDistance * deliveryTimePerKm + foodPreparationTime)
                            : Math.floor(Number(deliveryTimePerKm) + foodPreparationTime);
                    }

                    const checkBestSellingProduct = await models.products.findOne({
                        attributes: ['id', 'title'],
                        where: {
                            storeId: selectedStoreId,
                            status: 'active',
                            bestSellers: 'yes',
                            visibility: 'Catalog'
                        }
                    });
                    const response = {
                        data: {
                            success: true,
                            storeId: selectedStoreId,
                            storeName: storeDetails.storeName,
                            storeAddress: storeDetails.address,
                            openStore: true,
                            isNearestStore: isNearestStore,
                            deliveryServiceableLimit: 3,
                            ditaServiceableLimit: 6,
                            message: successMessage,
                            storeItemIsInCart,
                            existingCartStoreName: previousCartstoreDetails?.storeName ?? null,
                            isAvailableBestSeller: !!checkBestSellingProduct,
                            details: categoryProductArr,
                            storeDistance,
                            duration: `${duration}mins`,
                            storeType: storeDetails.storeType,
                            storeRating: storeDetails.rating ?? "4.5",
                            selectedCategoryId: selectedCategoryDetails?.id ?? '',
                            selectedProductId: type === 'Product' ? selectedCategoryId : ''
                        },
                        errorNode: { errorCode: 0, errorMsg: "No Error" }
                    };
                    // cache.set(storeCacheKey, response);
                    if (!customerTotalCartCheck) cache.set(cacheKey, response);

                    return res.status(200).send(response);
                } else {
                    return res.status(200).send({
                        data: {
                            success: false,
                            openStore: true,
                            details: [],
                            messageTitle: "Store menu not updated yet!",
                            message: "Hey, our newest menu is getting updated, please comeback in a few minutes.",
                            selectedCategoryId: selectedCategoryDetails?.id ?? '',
                            selectedProductId: ''
                        },
                        errorNode: { errorCode: 0, errorMsg: "No Error" }
                    });
                }
            } else {
                return res.status(200).send({
                    data: {
                        success: false,
                        openStore: true,
                        details: [],
                        messageTitle: "Category unavailable!",
                        message: "Hey, our newest menu is getting updated, please comeback in a few minutes.",
                        selectedCategoryId: selectedCategoryDetails?.id ?? '',
                        selectedProductId: ''
                    },
                    errorNode: {
                        errorCode: 0,
                        errorMsg: "Hey, our newest menu is getting updated, please comeback in a few minutes."
                    }
                });
            }
        } else {
            return res.status(200).send({
                data: {
                    success: false,
                    openStore: false,
                    details: [],
                    messageTitle,
                    message,
                    totalStoreCount: 0,
                    selectedCategoryId: ''
                },
                errorNode: { errorCode: 0, errorMsg: "No Error" }
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/categoryWiseProductList');
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message }
        });
    }
};

const getProductAddonsList = async (req, res) => {
    const storeId = req.body.storeId;
    try {
        if (storeId && storeId != '' && storeId != null) {
            let productDetails = await models.products.findAll({ attributes: ["id", "title"], where: { storeId: storeId, status: 'active', isAddon: 'yes' } });
            let productAddons = {};
            if (productDetails.length > 0) {
                for (var i = 0; i < productDetails.length; i++) {
                    let addonsgroupArr = []
                    let addongroups = await models.addongroups.findAll({ attributes: ['id', 'productId', 'title', 'refId', 'maximumAllowed', 'minimumNeeded', 'storeId', 'storeRefId'], where: { storeId: storeId, productId: productDetails[i].id } });
                    if (addongroups.length > 0) {
                        for (var k = 0; k < addongroups.length; k++) {
                            var addononegroup = addongroups[k];
                            var addons = await models.addons.findAll({ attributes: ['id', 'productRefId', 'aGroupsId', 'aGroupsRefId', 'storeId', 'storeRefId', 'productTitle', 'productPrice', 'status', 'inStock', 'vegOnly'], where: { aGroupsId: addononegroup.id, storeId: storeId }, order: [['id', 'DESC']] });
                            let addonslist = [];
                            for (var l = 0; l < addons.length; l++) {
                                var oneaddon = addons[l];
                                addonslist.push({
                                    'addonId': oneaddon.id,
                                    'productId': oneaddon.id,
                                    'productRefId': oneaddon.productRefId,
                                    'productSku': '',
                                    'productTitle': oneaddon.productTitle,
                                    'productPrice': Number(oneaddon.productPrice),
                                    'specialPrice': null,
                                    'productStatus': oneaddon.status,
                                    'productInStock': oneaddon.inStock,
                                    'isVeg': oneaddon.vegOnly,
                                    'isAvailableAdonsProductImage': false,
                                    'image': null
                                });
                            }

                            if (addonslist.length > 0) {
                                let addonsData = {
                                    "id": addononegroup.id,
                                    "title": addononegroup.title,
                                    "maximumAllowed": addononegroup.maximumAllowed,
                                    "minimumNeeded": addononegroup.minimumNeeded,
                                    "addonproduct": addonslist
                                }
                                addonsgroupArr.push(addonsData)
                            }
                        }

                        productAddons = { ...productAddons, [productDetails[i].id]: addonsgroupArr }
                    }
                }
            }
            const response = {
                data: {
                    success: true,
                    openStore: false,
                    details: productAddons,
                    message: "Success",
                    selectedCategoryId: ''
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            };
            return res.status(200).send(response);
        } else {
            return res.status(200).send({
                data: {
                    success: false,
                    openStore: false,
                    details: [],
                    message: "Store id is required",
                    selectedCategoryId: ''
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/categoryWiseProductList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const getProductAddonsListNew = async (req, res) => {
    const { storeId } = req.body;

    if (!storeId) {
        return res.status(200).send({
            data: {
                success: false,
                openStore: false,
                details: [],
                message: "Store id is required",
                selectedCategoryId: ''
            },
            errorNode: {
                errorCode: 0,
                errorMsg: "No Error"
            }
        });
    }

    const cacheKey = `getProductAddonsList_${storeId}`;

    const cachedData = cache.get(cacheKey);
    if (cachedData) {
        return res.status(200).send({
            data: {
                success: true,
                openStore: false,
                details: cachedData,
                message: "Success",
                selectedCategoryId: ''
            },
            errorNode: {
                errorCode: 0,
                errorMsg: "No Error"
            }
        });
    }
    try {
        const products = await models.products.findAll({
            attributes: ["id", "title"],
            where: { storeId, status: 'active', isAddon: 'yes' }
        });

        const productAddons = {};

        for (const product of products) {
            const addonGroups = await models.addongroups.findAll({
                attributes: ['id', 'productId', 'title', 'refId', 'maximumAllowed', 'minimumNeeded', 'storeId', 'storeRefId'],
                where: { storeId, productId: product.id }
            });

            const groupData = await Promise.all(
                addonGroups.map(async group => {
                    const addons = await models.addons.findAll({
                        attributes: ['id', 'productRefId', 'aGroupsId', 'aGroupsRefId', 'storeId', 'storeRefId', 'productTitle', 'productPrice', 'status', 'inStock', 'vegOnly'],
                        where: { aGroupsId: group.id, storeId },
                        order: [['id', 'DESC']]
                    });

                    if (!addons.length) return null;

                    const addonsList = addons.map(addon => ({
                        addonId: addon.id,
                        productId: addon.id,
                        productRefId: addon.productRefId,
                        productSku: '',
                        productTitle: addon.productTitle,
                        productPrice: Number(addon.productPrice),
                        specialPrice: null,
                        productStatus: addon.status,
                        productInStock: addon.inStock,
                        isVeg: addon.vegOnly,
                        isAvailableAdonsProductImage: false,
                        image: null
                    }));

                    return {
                        id: group.id,
                        title: group.title,
                        maximumAllowed: group.maximumAllowed,
                        minimumNeeded: group.minimumNeeded,
                        addonproduct: addonsList
                    };
                })
            );

            const filteredGroups = groupData.filter(group => group !== null);

            if (filteredGroups.length) {
                productAddons[product.id] = filteredGroups;
            }
        }
        cache.set(cacheKey, productAddons)

        return res.status(200).send({
            data: {
                success: true,
                openStore: false,
                details: productAddons,
                message: "Success",
                selectedCategoryId: ''
            },
            errorNode: {
                errorCode: 0,
                errorMsg: "No Error"
            }
        });

    } catch (error) {
        await log.errorInformationLog(error, 'productsController/getProductAddonsList');
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: {
                errorCode: 1,
                errorMsg: error.message
            }
        });
    }
};

const storeWiseProductList = async (req, res, next) => {
    try {
        const storeId = req.body.storeId;
        const customerId = req.body.customerId;
        const vegOnly = req.body.vegOnly || "";
        const nonVegOnly = req.body.nonVegOnly || "";
        const newlyLunch = req.body.newlyLunch || "";
        const bestSeller = req.body.bestSeller || "";
        const limit = req.body.limit ? req.body.limit : 10;
        const pageNumber = req.body.pageNumber ? req.body.pageNumber : 1;
        const platform = req.body.platform ? req.body.platform : '';
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {
                    if (pageNumber == 1) {
                        var offset = 0;
                    } else {
                        var offset = ((pageNumber) - 1) * limit;
                    }
                    let productCondition = {};
                    productCondition.storeId = storeId;
                    productCondition.status = 'active';
                    productCondition.isConfigurable = 0;
                    productCondition.visibility = 'Catalog';

                    if (newlyLunch != undefined && newlyLunch != null && newlyLunch != '') {
                        productCondition.newArrivals = newlyLunch;
                    } else if (bestSeller != undefined && bestSeller != null && bestSeller != '') {
                        productCondition.bestSellers = bestSeller;
                    }

                    if (vegOnly != undefined && vegOnly != null && vegOnly != '' && vegOnly == 'yes' && nonVegOnly != undefined && nonVegOnly != null && nonVegOnly != '' && nonVegOnly == 'yes') {

                    } else if (vegOnly == '' && nonVegOnly == '') {
                        productCondition.vegOnly = null;
                    } else if (vegOnly != undefined && vegOnly != null && vegOnly != '' && vegOnly == 'yes') {
                        productCondition.vegOnly = vegOnly;
                    } else if (nonVegOnly != undefined && nonVegOnly != null && nonVegOnly != '' && nonVegOnly == 'yes') {
                        productCondition.vegOnly = 'no';
                    }

                    let productsList = await models.products.findAll({ attributes: ['id', 'storeId', 'title', 'slug', 'sku', 'description', 'shortDescription', 'price', 'createdBy', 'specialPrice', 'vegOnly', 'imageUrl', 'isAddon', 'bestSellers', 'inStock'], where: productCondition });
                    let totalProduct = await models.products.count({ where: productCondition });

                    let list = [];

                    if (productsList.length > 0) {
                        for (var j = 0; j < productsList.length; j++) {
                            let discountPercentResultForProduct = 0
                            if (productsList[j].specialPrice != null && productsList[j].specialPrice != '' && productsList[j].specialPrice != 0) {
                                let discountPercentForProduct = productsList[j].price - productsList[j].specialPrice;
                                discountPercentResultForProduct = (discountPercentForProduct / productsList[j].price) * 100
                            }

                            let isFavourite = false;
                            let isInCart = false;
                            if (customerId && customerId != '' && customerId != null) {
                                const customerCartCheck = await models.carts.findAll({ attributes: ['id', 'productId'], where: { customerId: customerId, storeId: storeId, productId: productsList[j].id, status: 'Not Executed' } });
                                if (customerCartCheck.length > 0) {
                                    isInCart = true;
                                }
                            }

                            list.push({
                                "id": productsList[j].id,
                                "storeId": productsList[j].storeId,
                                "title": productsList[j].title,
                                "slug": productsList[j].slug,
                                "sku": productsList[j].sku,
                                "description": productsList[j].description,
                                "shortDescription": productsList[j].shortDescription,
                                "price": parseInt(productsList[j].price),
                                "specialPrice": productsList[j].specialPrice > 0 ? parseInt(productsList[j].specialPrice) : null,
                                "discountPercent": discountPercentResultForProduct,
                                "thumbnailImage": (productsList[j].imageUrl != '' && productsList[j].imageUrl != null) ? productsList[j].imageUrl + '?format=auto&width=20' : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                                "type": "product",
                                "isConfigurable": false,
                                "configurableProductArr": [],
                                "isFavourite": isFavourite,
                                "isInCart": isInCart,
                                "isVeg": productsList[j].vegOnly,
                                "isAddon": productsList[j].isAddon,
                                "isBestSelling": productsList[j].bestSellers,
                                "inStock": productsList[j].inStock
                            });
                        }
                    }

                    if (list.length > 0) {
                        return res.status(200).send({
                            data: {
                                success: true,
                                details: list,
                                totalProduct:
                                    totalProduct
                            },
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "No Error"
                            }
                        });
                    } else {
                        return res.status(200).send({
                            data: {
                                success: false,
                                details: [],
                                message: "NO product found",
                                totalProduct: 0
                            },
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "No Error"
                            }
                        });
                    }
                } else {
                    return res.status(200).send({
                        data: {
                            success: false,
                            details: [],
                            message: "Store id is required",
                            totalProduct: 0
                        },
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "Store id is required"
                        }
                    });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/storeWiseProductList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const storeWiseProductSearch = async (req, res) => {
    try {
        const storeId = req.body.storeId;
        const name = req.body.name;
        const customerId = req.body.customerId;
        const limit = req.body.limit ? req.body.limit : 10;
        const pageNumber = req.body.pageNumber ? req.body.pageNumber : 1;
        const platform = req.body.platform ? req.body.platform : '';


        let token = req.headers["token"];
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {

                if (storeId && storeId != '' && storeId != null) {
                    if (name && name != '' && name != null) {
                        if (pageNumber == 1) {
                            var offset = 0;
                        } else {
                            var offset = ((pageNumber) - 1) * limit;
                        }
                        var productsList = await models.products.findAll({
                            attributes: ['id', 'storeId', 'title', 'slug', 'sku', 'description', 'shortDescription', 'price', 'createdBy', 'specialPrice', 'vegOnly', 'imageUrl', 'isAddon', 'inStock'],
                            where: { storeId: storeId, visibility: 'Catalog', title: { [Op.like]: '%' + name + '%' } }
                        });
                        var totalProduct = await models.products.count({
                            where: { storeId: storeId, visibility: 'Catalog', title: { [Op.like]: '%' + name + '%' } }
                        });
                        var list = [];
                        if (productsList.length > 0) {
                            for (var j = 0; j < productsList.length; j++) {
                                let discountPercentResultForProduct = 0
                                if (productsList[j].specialPrice != null && productsList[j].specialPrice != '' && productsList[j].specialPrice != 0) {
                                    let discountPercentForProduct = productsList[j].price - productsList[j].specialPrice;
                                    discountPercentResultForProduct = (discountPercentForProduct / productsList[j].price) * 100
                                }

                                let isFavourite = false;
                                let isInCart = false;
                                if (customerId && customerId != '' && customerId != null) {
                                    const customerCartCheck = await models.carts.findAll({ attributes: ['id', 'productId'], where: { customerId: customerId, storeId: storeId, productId: productsList[j].id, status: 'Not Executed' } });
                                    if (customerCartCheck.length > 0) {
                                        isInCart = true;
                                    }
                                }

                                list.push({
                                    "id": productsList[j].id,
                                    "storeId": productsList[j].storeId,
                                    "title": productsList[j].title,
                                    "slug": productsList[j].slug,
                                    "sku": productsList[j].sku,
                                    "description": productsList[j].description,
                                    "shortDescription": productsList[j].shortDescription,
                                    "price": Number(productsList[j].price),
                                    "specialPrice": productsList[j].specialPrice > 0 ? Number(productsList[j].specialPrice) : null,
                                    "discountPercent": discountPercentResultForProduct,
                                    "thumbnailImage": (productsList[j].imageUrl != '' && productsList[j].imageUrl != null) ? productsList[j].imageUrl + '?format=auto&width=100' : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                                    "type": "product",
                                    "isConfigurable": false,
                                    "configurableProductArr": [],
                                    "isFavourite": isFavourite,
                                    "isInCart": isInCart,
                                    "isVeg": productsList[j].vegOnly,
                                    "isAddon": productsList[j].isAddon,
                                    "inStock": productsList[j].inStock
                                });
                            }
                        }
                        if (list.length > 0) {
                            return res.status(200).send({ data: { success: true, details: list, totalProduct: totalProduct }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else {
                            return res.status(200).send({ data: { success: false, details: [], message: "NO product found", totalProduct: 0 }, errorNode: { errorCode: 1, errorMsg: "NO product found" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, message: "Name is required", totalProduct: 0 }, errorNode: { errorCode: 1, errorMsg: "Name is required" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, message: "Store id is required", totalProduct: 0 }, errorNode: { errorCode: 1, errorMsg: "Store id is required" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/storeWiseProductSearch');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const recomendedProductList = async (req, res, next) => {
    try {
        let token = req.headers["token"];
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                let recomendedProductsList = await models.recomendedProduct.findAll({ where: { status: 'Active' } })
                let totalProduct = await models.products.count({ where: { status: 'Active' } });

                if (recomendedProductsList.length > 0) {
                    let list = [];
                    for (var j = 0; j < recomendedProductsList.length; j++) {
                        list.push({
                            "id": recomendedProductsList[j].id,
                            "title": recomendedProductsList[j].title,
                            "slug": recomendedProductsList[j].slug,
                            "sequence": recomendedProductsList[j].sequence,
                            "description": recomendedProductsList[j].description,
                            "shortDescription": recomendedProductsList[j].shortDescription,
                            "price": parseInt(recomendedProductsList[j].price),
                            "webImage": (recomendedProductsList[j].webImage != '' && recomendedProductsList[j].webImage != null) ? req.app.locals.baseurl + 'admin/recomendedProduct/' + recomendedProductsList[j].webImage : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                            "appImage": (recomendedProductsList[j].appImage != '' && recomendedProductsList[j].appImage != null) ? req.app.locals.baseurl + 'admin/recomendedProduct/' + recomendedProductsList[j].appImage : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                            "specialPrice": recomendedProductsList[j].specialPrice > 0 ? parseInt(recomendedProductsList[j].specialPrice) : null,
                            "type": "product",
                            "isConfigurable": false,
                            "isVeg": recomendedProductsList[j].vegOnly,
                            "isAddon": recomendedProductsList[j].isAddon,
                            "isBestSelling": recomendedProductsList[j].bestSellers
                        });
                    }
                    return res.status(200).send({
                        data: {
                            success: true,
                            details: list,
                            message: "Product found",
                            totalProduct: totalProduct
                        },
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                } else {
                    return res.status(200).send({
                        data: {
                            success: false,
                            details: [],
                            message: "NO product found",
                            totalProduct: 0
                        },
                        errorNode: {
                            errorCode: 0,
                            errorMsg: "No Error"
                        }
                    });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/recomendedProductList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const newArrivalProductList = async (req, res) => {
    const brandId = req.body.brandId;
    try {
        if (!brandId) {
            return res.status(200).send({
                data: {
                    success: false,
                    message: "Brand id is required"
                },
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Brand id is required"
                }
            });
        }
        const cacheKey = `newArrivalProductList_${brandId}`;
        const cachedData = cache.get(cacheKey);
        if (cachedData) {
            return res.status(200).send(cachedData);
        }
        let newArrivalProductsList = await models.masterProducts.findAll({ where: { clientId: brandId, status: 'Active', newArrivals: 'yes' } })
        if (newArrivalProductsList.length > 0) {
            let list = [];
            for (var j = 0; j < newArrivalProductsList.length; j++) {
                if (newArrivalProductsList[j].imageUrl != '' && newArrivalProductsList[j].imageUrl != null) {
                    list.push({
                        "id": newArrivalProductsList[j].id,
                        "title": newArrivalProductsList[j].title,
                        "slug": newArrivalProductsList[j].slug,
                        "sequence": newArrivalProductsList[j].sequence,
                        "description": newArrivalProductsList[j].description,
                        "shortDescription": newArrivalProductsList[j].shortDescription,
                        "price": parseInt(newArrivalProductsList[j].price),
                        "webImage": (newArrivalProductsList[j].imageUrl != '' && newArrivalProductsList[j].imageUrl != null) ? newArrivalProductsList[j].imageUrl : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                        "appImage": (newArrivalProductsList[j].imageUrl != '' && newArrivalProductsList[j].imageUrl != null) ? newArrivalProductsList[j].imageUrl : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                        "specialPrice": newArrivalProductsList[j].specialPrice > 0 ? parseInt(newArrivalProductsList[j].specialPrice) : null,
                        "type": "product",
                        "isConfigurable": false,
                        "isVeg": newArrivalProductsList[j].vegOnly,
                        "isAddon": newArrivalProductsList[j].isAddon,
                        "isBestSelling": newArrivalProductsList[j].bestSellers
                    });
                }
            }
            const response = {
                data: {
                    success: true,
                    details: JSON.parse(JSON.stringify(list)),
                    message: "Product found",
                    totalProduct: list.length > 0 ? Number(list.length) : 0
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            };
            cache.set(cacheKey, response);
            return res.status(200).send(response);
        } else {
            return res.status(200).send({
                data: {
                    success: false,
                    details: [],
                    message: "NO product found",
                    totalProduct: 0
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        }

    } catch (error) {
        await log.errorInformationLog(error, 'productsController/newArrivalProductList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const bestSellingProductList = async (req, res) => {
    const brandId = req.body.brandId;
    try {
        if (!brandId) {
            return res.status(200).send({
                data: {
                    success: false,
                    message: "Brand id is required"
                },
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Brand id is required"
                }
            });
        }
        const cacheKey = `bestSellingProductList_${brandId}`;
        const cachedData = cache.get(cacheKey);
        if (cachedData) {
            return res.status(200).send(cachedData);
        }
        let bestSellingProductList = await models.masterProducts.findAll({ where: { clientId: brandId, status: 'Active', bestSellers: 'yes' } })
        if (bestSellingProductList.length > 0) {
            let list = [];
            for (var j = 0; j < bestSellingProductList.length; j++) {
                if (bestSellingProductList[j].imageUrl != '' && bestSellingProductList[j].imageUrl != null) {
                    list.push({
                        "id": bestSellingProductList[j].id,
                        "title": bestSellingProductList[j].title,
                        "slug": bestSellingProductList[j].slug,
                        "sequence": bestSellingProductList[j].sequence,
                        "description": bestSellingProductList[j].description,
                        "shortDescription": bestSellingProductList[j].shortDescription,
                        "price": parseInt(bestSellingProductList[j].price),
                        "webImage": bestSellingProductList[j].imageUrl,
                        "appImage": bestSellingProductList[j].imageUrl,
                        "specialPrice": bestSellingProductList[j].specialPrice > 0 ? parseInt(bestSellingProductList[j].specialPrice) : null,
                        "type": "product",
                        "isConfigurable": false,
                        "isVeg": bestSellingProductList[j].vegOnly,
                        "isAddon": bestSellingProductList[j].isAddon,
                        "isBestSelling": bestSellingProductList[j].bestSellers
                    });
                }
            }
            const response = {
                data: {
                    success: true,
                    details: JSON.parse(JSON.stringify(list)),
                    message: "Product found",
                    totalProduct: list.length > 0 ? Number(list.length) : 0
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            };
            cache.set(cacheKey, response);
            return res.status(200).send(response);
        } else {
            return res.status(200).send({
                data: {
                    success: false,
                    details: [],
                    message: "NO product found",
                    totalProduct: 0
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            });
        }

    } catch (error) {
        await log.errorInformationLog(error, 'productsController/bestSellingProductList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const productDetails = async (req, res, next) => {
    try {
        const productName = req.body.productName;
        const customerId = req.body.customerId ? req.body.customerId : '';
        const platform = req.body.platform ? req.body.platform : '';
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (productName && productName != '' && productName != null) {
                    let productDetails = await models.products.findOne({ attributes: { exclude: ['updatedAt', 'updatedBy', 'spicey', 'fromTime', 'visibility', 'inventory', 'inStock'] }, where: { title: productName } });
                    let vendorStatus = 'yes';
                    if (vendorStatus == 'yes') {
                        let brandName = {}
                        let inventoryArr = [];
                        var productCategoryList = await models.productCategory.findAll({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { storeId: productDetails.storeId, productId: productDetails.id } });

                        let isFavourite = false;
                        let addonsGlist = [];
                        let addongroups = await models.addongroups.findAll({ attributes: ['id', 'productId', 'title', 'refId', 'maximumAllowed', 'minimumNeeded', 'storeId', 'storeRefId'], where: { storeId: productDetails.storeId, productId: productDetails.id } });
                        if (addongroups.length > 0) {
                            for (var k = 0; k < addongroups.length; k++) {
                                var addononegroup = addongroups[k];
                                var addons = await models.addons.findAll({ attributes: ['id', 'productId', 'productRefId', 'aGroupsId', 'aGroupsRefId', 'storeId', 'storeRefId', 'productTitle', 'productPrice', 'status', 'inStock', 'vegOnly'], where: { aGroupsId: addononegroup.id, storeId: productDetails.storeId }, order: [['id', 'DESC']] });
                                let addonslist = [];
                                for (var l = 0; l < addons.length; l++) {
                                    var oneaddon = addons[l];
                                    if (oneaddon.productId) {
                                        addonslist.push({
                                            'addonId': oneaddon.id,
                                            'productId': oneaddon.productId,
                                            'productRefId': oneaddon.productRefId,
                                            'productSku': '',
                                            'productTitle': oneaddon.productTitle,
                                            'productPrice': Number(oneaddon.productPrice),
                                            'specialPrice': null,
                                            'productStatus': oneaddon.status,
                                            'productInStock': oneaddon.inStock,
                                            'isVeg': oneaddon.vegOnly,
                                        });
                                    }
                                }
                                if (addonslist.length > 0) {
                                    addonsGlist.push({
                                        "id": addononegroup.id,
                                        "title": addononegroup.title,
                                        "maximumAllowed": addononegroup.maximumAllowed,
                                        "minimumNeeded": addononegroup.minimumNeeded,
                                        "addonproduct": addonslist
                                    });
                                }
                            }
                        }

                        productDetails.dataValues.thumbnailImage = (productDetails.imageUrl != '' && productDetails.imageUrl != null) ? productDetails.imageUrl + '?format=auto&width=100' : req.app.locals.baseurl + 'admin/products/no_image.jpg';
                        productDetails.dataValues.productImages = (productDetails.imageUrl != '' && productDetails.imageUrl != null) ? productDetails.imageUrl + '?format=auto&width=100' : req.app.locals.baseurl + 'admin/products/no_image.jpg';
                        productDetails.dataValues.brandName = brandName ? brandName.title : null;
                        productDetails.dataValues.vendorId = brandName ? brandName.vendorId : null;
                        productDetails.dataValues.productCategory = productCategoryList;
                        productDetails.dataValues.type = "product";
                        productDetails.dataValues.discountedPrice = productDetails.specialPrice > 0 ? productDetails.specialPrice : null;
                        productDetails.dataValues.isConfigurable = false;
                        productDetails.dataValues.configurableProductArr = [];
                        productDetails.dataValues.productInventory = await productInventory(productDetails.id, productDetails.storeId);
                        productDetails.dataValues.relatedProduct = await relatedProductDetails(productDetails.id, productDetails.storeId, req);
                        productDetails.dataValues.productTags = await productTagsDetails(productDetails.id, productDetails.storeId);
                        productDetails.dataValues.isAvailableOffer = false;
                        productDetails.dataValues.availableOfferListArr = [];
                        productDetails.dataValues.country = await models.country.findOne({ attributes: ['id', 'name', 'status'], where: { storeId: productDetails.storeId, id: productDetails.countryOrigin } })
                        productDetails.dataValues.vendorDetails = await models.vendor.findOne({ attributes: ['id', 'name', 'email'], where: { storeId: productDetails.storeId, id: brandName.vendorId } })
                        productDetails.dataValues.isFavourite = isFavourite;
                        productDetails.dataValues.addons = addonsGlist;

                        if (productDetails) {
                            return res.status(200).send({ data: { success: true, details: productDetails }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else {
                            return res.status(200).send({ data: { success: false, details: [], message: "NO category found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, details: [], message: "Product vendor in not approved" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "Category id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }
            }
        })
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/productDetails');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const productDetailsNew = async (req, res, next) => {
    try {
        const productName = req.body.productName;
        const customerId = req.body.customerId ? req.body.customerId : '';
        const platform = req.body.platform ? req.body.platform : '';
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (productName && productName != '' && productName != null) {
                    let productDetails = await models.products.findOne({ attributes: { exclude: ['updatedAt', 'updatedBy', 'spicey', 'fromTime', 'visibility', 'inventory', 'inStock'] }, where: { title: productName } });
                    let vendorStatus = 'yes';
                    if (vendorStatus == 'yes') {
                        let brandName = {}
                        let inventoryArr = [];
                        var productCategoryList = await models.productCategory.findAll({ attributes: ['id', 'productId', 'categoryId'], include: [{ model: models.categories, attributes: ['id', 'title', 'slug'], required: false }], where: { storeId: productDetails.storeId, productId: productDetails.id } });

                        let isFavourite = false;
                        let addonsGlist = [];
                        let addongroups = await models.addongroups.findAll({ attributes: ['id', 'productId', 'title', 'refId', 'maximumAllowed', 'minimumNeeded', 'storeId', 'storeRefId'], where: { storeId: productDetails.storeId, productId: productDetails.id } });
                        if (addongroups.length > 0) {
                            for (var k = 0; k < addongroups.length; k++) {
                                var addononegroup = addongroups[k];
                                var addons = await models.addons.findAll({ attributes: ['id', 'productId', 'productRefId', 'aGroupsId', 'aGroupsRefId', 'storeId', 'storeRefId', 'productTitle', 'productPrice', 'status', 'inStock', 'vegOnly'], where: { aGroupsId: addononegroup.id, storeId: productDetails.storeId }, order: [['id', 'DESC']] });
                                let addonslist = [];
                                for (var l = 0; l < addons.length; l++) {
                                    var oneaddon = addons[l];
                                    if (oneaddon.productId) {
                                        addonslist.push({
                                            'addonId': oneaddon.id,
                                            'productId': oneaddon.productId,
                                            'productRefId': oneaddon.productRefId,
                                            'productSku': '',
                                            'productTitle': oneaddon.productTitle,
                                            'productPrice': Number(oneaddon.productPrice),
                                            'specialPrice': null,
                                            'productStatus': oneaddon.status,
                                            'productInStock': oneaddon.inStock,
                                            'isVeg': oneaddon.vegOnly,
                                        });
                                    }
                                }
                                if (addonslist.length > 0) {
                                    addonsGlist.push({
                                        "id": addononegroup.id,
                                        "title": addononegroup.title,
                                        "maximumAllowed": addononegroup.maximumAllowed,
                                        "minimumNeeded": addononegroup.minimumNeeded,
                                        "addonproduct": addonslist
                                    });
                                }
                            }
                        }

                        productDetails.dataValues.thumbnailImage = (productDetails.imageUrl != '' && productDetails.imageUrl != null) ? productDetails.imageUrl + '?format=auto&width=100' : req.app.locals.baseurl + 'admin/products/no_image.jpg';
                        productDetails.dataValues.productImages = (productDetails.imageUrl != '' && productDetails.imageUrl != null) ? productDetails.imageUrl + '?format=auto&width=100' : req.app.locals.baseurl + 'admin/products/no_image.jpg';
                        productDetails.dataValues.brandName = brandName ? brandName.title : null;
                        productDetails.dataValues.vendorId = brandName ? brandName.vendorId : null;
                        productDetails.dataValues.productCategory = productCategoryList;
                        productDetails.dataValues.type = "product";
                        productDetails.dataValues.discountedPrice = productDetails.specialPrice > 0 ? productDetails.specialPrice : null;
                        productDetails.dataValues.isConfigurable = false;
                        productDetails.dataValues.configurableProductArr = [];
                        productDetails.dataValues.productInventory = await productInventory(productDetails.id, productDetails.storeId);
                        productDetails.dataValues.relatedProduct = await relatedProductDetails(productDetails.id, productDetails.storeId, req);
                        productDetails.dataValues.productTags = await productTagsDetails(productDetails.id, productDetails.storeId);
                        productDetails.dataValues.isAvailableOffer = false;
                        productDetails.dataValues.availableOfferListArr = [];
                        productDetails.dataValues.country = await models.country.findOne({ attributes: ['id', 'name', 'status'], where: { storeId: productDetails.storeId, id: productDetails.countryOrigin } })
                        productDetails.dataValues.vendorDetails = await models.vendor.findOne({ attributes: ['id', 'name', 'email'], where: { storeId: productDetails.storeId, id: brandName.vendorId } })
                        productDetails.dataValues.isFavourite = isFavourite;
                        productDetails.dataValues.addons = addonsGlist;

                        if (productDetails) {
                            return res.status(200).send({ data: { success: true, details: productDetails }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else {
                            return res.status(200).send({ data: { success: false, details: [], message: "NO category found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, details: [], message: "Product vendor in not approved" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "Category id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }
            }
        })
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/productDetails');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const filterProductList = async (req, res) => {
    try {
        const storeId = req.body.storeId;
        const name = req.body.name;
        const vegOnly = req.body.vegOnly;
        const nonVegOnly = req.body.nonVegOnly;
        const bestSeller = req.body.bestSeller;

        let token = req.headers["token"];
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {
                    if (name && name != '' && name != null) {
                        var searchText = name.split(" ");
                        let productCondition = {};
                        productCondition.storeId = storeId;
                        productCondition.status = 'active';
                        productCondition.visibility = 'Catalog';
                        productCondition.title = { [Op.like]: '%' + searchText[0] + '%' };

                        if (vegOnly != undefined && vegOnly != null && vegOnly != '' && vegOnly == 'yes') {
                            productCondition.vegOnly = 'yes';
                        } else if (nonVegOnly != undefined && nonVegOnly != null && nonVegOnly != '' && nonVegOnly == 'yes') {
                            productCondition.vegOnly = 'no';
                        }

                        if (bestSeller != undefined && bestSeller != null && bestSeller != '' && bestSeller == 'yes') {
                            productCondition.bestSellers = 'yes';
                        }

                        var productsList = await models.products.findAll({
                            attributes: [
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('title')), 'title'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('id')), 'id'],
                            ],
                            group: ['title'],
                            where: productCondition
                        });
                        if (productsList.length > 0) {
                            if (searchText.length > 1) {
                                for (var m = 1, len = searchText.length; m <= len; m++) {
                                    var search = searchText[m];
                                    if (search != undefined) {
                                        var productsList = productsList.filter(item => (item.title.toLowerCase()).includes(search.toLowerCase()));
                                    }
                                }
                            }
                            const uniqueArray = [...new Set(productsList)];
                            return res.status(200).send({ data: { success: true, details: uniqueArray }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else {
                            return res.status(200).send({ data: { success: false, details: [], message: "NO product found" }, errorNode: { errorCode: 0, errorMsg: "NO product found" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, message: "Name is required", totalProduct: 0 }, errorNode: { errorCode: 1, errorMsg: "Name is required" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, message: "Store id is required", totalProduct: 0 }, errorNode: { errorCode: 1, errorMsg: "Store id is required" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/filterProductList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const comboProductList = async (req, res, next) => {
    const brandId = req.body.brandId;
    try {
        let token = req.headers["token"];
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (brandId && brandId != '' && brandId != null) {
                    let productListArr = [];
                    let productsList = await models.comboDeal.findAll({ where: { brandId: brandId } });
                    if (productsList.length > 0) {
                        for (var j = 0; j < productsList.length; j++) {
                            var thumbnailImageUrl = '';
                            var thumbnailImage = '';
                            if (productsList[j].thumbnailImage != '' && productsList[j].thumbnailImage != null) {
                                thumbnailImageUrl = await imageHelper.getUrl(productsList[j].thumbnailImage);
                                if (thumbnailImageUrl) {
                                    thumbnailImage = thumbnailImageUrl;
                                }
                            } else if (productsList[j].thumbnailImage != '' && productsList[j].thumbnailImage != null) {
                                thumbnailImage = productsList[j].thumbnailImage + '?format=auto&width=100';
                            }
                            let images = await models.comboDealImages.findAll({ where: { comboDealId: productsList[j].id } });

                            var imageArr = [];
                            if (images.length > 0) {
                                for (var k = 0; k < images.length; k++) {
                                    const comboImages = images[k];
                                    if (comboImages.image != null && comboImages.image != '') {
                                        var comboImageUrl = await imageHelper.getUrl(comboImages.image);
                                        if (comboImageUrl) {
                                            imageArr.push(comboImageUrl)
                                        }
                                    }
                                }
                            }
                            productListArr.push({
                                "id": productsList[j].id,
                                "title": productsList[j].title,
                                "description": productsList[j].description,
                                "thumbnailImage": (thumbnailImage != '' && thumbnailImage != null) ? thumbnailImage : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                                "comboImage": imageArr
                            });
                        }
                    }
                    if (productListArr.length > 0) {
                        return res.status(200).send({
                            data: {
                                success: true,
                                details: productListArr,
                                message: "Product found",
                            },
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "No Error"
                            }
                        });
                    } else {
                        return res.status(200).send({
                            data: {
                                success: false,
                                details: [],
                                message: "NO product found",
                            },
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "No Error"
                            }
                        });
                    }
                } else {
                    return res.status(200).send({
                        data: {
                            success: false,
                            message: "Brand id is required"
                        },
                        errorNode: {
                            errorCode: 1,
                            errorMsg: "Brand id is required"
                        }
                    });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'productsController/comboProductList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const updateSpecialPrice = async (req, res) => {
    const clientId = req.body.clientId;
    const storeType = req.body.storeType;
    const marchentRefIdArr = req.body.marchentRefIdArr;
    const specialPrice = req.body.specialPrice;
    const specialPriceFrom = req.body.specialPriceFrom;
    const specialPriceTo = req.body.specialPriceTo;
    try {
        var storeDetails = await models.stores.findAll({ where: { clientId: clientId, status: 'Yes', storeType: { [Op.like]: `%${storeType}%` } } });
        // var storeDetails = await models.stores.findAll({ where: { id: 113 } });

        await models.masterProducts.update({
            specialPrice: Number(specialPrice),
            specialPriceFrom: specialPriceFrom,
            specialPriceTo: specialPriceTo
        }, { where: { status: 'active', merchantRefId: { [Op.in]: marchentRefIdArr } } })

        if (storeDetails.length > 0) {
            for (let i = 0; i < storeDetails.length; i++) {
                await models.products.update({
                    specialPrice: Number(specialPrice),
                    specialPriceFrom: specialPriceFrom,
                    specialPriceTo: specialPriceTo
                }, { where: { status: 'active', storeId: storeDetails[i].id, merchantRefId: { [Op.in]: marchentRefIdArr } } })
            }
        }

        // if (storeDetails.length > 0) {
        //     for (let i = 0; i < storeDetails.length; i++) {
        //         await models.products.update({
        //             price: Number(specialPrice),
        //         }, { where: { status: 'active', storeId: storeDetails[i].id, merchantRefId: { [Op.in]: marchentRefIdArr } } })
        //     }
        // }
        return res.status(200).send({
            data: {
                success: true,
                data: "Done",
            },
            errorNode: {
                errorCode: 0,
                errorMsg: ""
            }
        });
    } catch (error) {
        console.error('Error in processing request:', error);
        return res.status(500).send({
            data: {
                success: false,
                data: null,
            },
            errorNode: {
                errorCode: 1,
                errorMsg: "Internal Server Error"
            }
        });
    }
};

const singleMenuSync = async (req, res) => {
    const storeRefIdArr = req.body.storeRefIdArr;
    try {
        await ubPiper.menuSync(storeRefIdArr);
        return res.status(200).send({
            data: {
                success: true,
                data: "Done",
            },
            errorNode: {
                errorCode: 0,
                errorMsg: ""
            }
        });
    } catch (error) {
        console.error('Error in processing request:', error);
        return res.status(500).send({
            data: {
                success: false,
                data: null,
            },
            errorNode: {
                errorCode: 1,
                errorMsg: "Internal Server Error"
            }
        });
    }
};

const itemCheckInStore = async (req, res) => {
    try {
        const { customerId, latitude, longitude = '', itemName = '', brandId } = req.body;
        const type = req.body.type === 'Takeaway' ? 'Take-Away' : (req.body.type || 'Delivery');
        var currentHour = moment().format('HH:mm:ss');

        if (customerId && latitude && longitude && itemName && brandId && type) {
            let customerCartCheck = await models.carts.findOne({
                attributes: ['id', 'storeId', 'productId'],
                where: { customerId, status: "Not Executed" }
            });

            let isAvailableProduct = false;
            let isAvailableProductInSameStore = false;
            let isAvailableStore = false;
            let productId = -1;
            let storeId = -1;
            let storeName = '';
            let storeAddress = '';
            let distance = '';
            let message = '';
            let messageTitle = '';

            if (customerCartCheck) {
                const storeCheck = await models.stores.findOne({
                    attributes: ['id', 'storeName', 'address', 'latitude', 'longitude'],
                    where: { id: customerCartCheck.storeId, clientId: brandId }
                });

                let isServiceableStore = false;
                let storeDistanceCheck = 0;
                let productCheckInSameStore = '';

                if (storeCheck) {
                    const config = await models.configuration.findOne({
                        attributes: ["id", "value"],
                        where: { configurationType: 'Maximum store distance near you' }
                    });

                    const maxStrDistance = config?.value || 5;
                    storeDistanceCheck = calculateDistance(latitude, longitude, storeCheck.latitude, storeCheck.longitude);

                    if (Number(storeDistanceCheck.toFixed(2)) <= Number(maxStrDistance)) {
                        isServiceableStore = true;
                    }

                    productCheckInSameStore = await models.products.findOne({
                        attributes: ['id'],
                        where: { storeId: customerCartCheck.storeId, title: itemName, status: 'active' }
                    });
                }

                if (productCheckInSameStore) {
                    const productAddToCart = await itemAddToCart(customerCartCheck.storeId, customerId, productCheckInSameStore.id, type);
                    if (productAddToCart) {
                        isAvailableProduct = true;
                        isAvailableStore = true;
                        isAvailableProductInSameStore = true;
                        productId = productCheckInSameStore.id;
                        storeId = customerCartCheck.storeId;
                        storeName = storeCheck.storeName;
                        storeAddress = storeCheck.address;
                        distance = storeDistanceCheck;
                    }
                } else {
                    const storeDetails = await checkAvailableStore(latitude, longitude, brandId, type);
                    if (storeDetails?.length > 0) {
                        for (let i = 0; i < storeDetails.length; i++) {
                            const store = storeDetails[i];
                            let isOpenStore = false;


                            if (store.startHour && store.endHour) {
                                const startMoment = moment(store.startHour, 'HH:mm');
                                const currentMoment = moment(currentHour, 'HH:mm:ss');
                                var timeSinceOpen = moment.duration(currentMoment.diff(startMoment));
                                var formattedElapsed = `${Math.abs(timeSinceOpen.hours())}h ${Math.abs(timeSinceOpen.minutes())}m`;

                                const checkStoreTime = await isStoreOpen(store.startHour, store.endHour);
                                if (checkStoreTime) isOpenStore = true;
                            }

                            const productsCategoryList = await models.categories.findAll({
                                attributes: ['id', 'title', 'slug', 'imageUrl'],
                                where: { storeId: store.id, status: 'Yes', parentCategoryId: null }
                            });

                            if (isOpenStore && productsCategoryList.length > 0) {
                                const product = await models.products.findOne({
                                    attributes: ['id'],
                                    where: { storeId: store.id, title: itemName, status: 'active' }
                                });

                                const netDistance = store.dataValues.distance;
                                const storeDistance = netDistance > 0 ? Number(netDistance.toFixed(2)) : 0;

                                if (product) {
                                    isAvailableProduct = true;
                                    isAvailableStore = true;
                                    productId = product.id;
                                    storeId = store.id;
                                    storeName = store.storeName;
                                    storeAddress = store.address;
                                    distance = storeDistance;
                                    break;
                                } else if (i === 0) {
                                    messageTitle = "This product is out of stock.";
                                    message = "Sorry, selected item not available in any store near your location. Please update your location.";
                                }
                            } else if (i === 0) {
                                messageTitle = "Store yet to open!";
                                message = `Our store opens in ${formattedElapsed} hours, see you soon!`;
                            }
                        }
                    } else {
                        messageTitle = "No store nearby!";
                        message = "Sorry! We do not deliver to your location, We will be there soon";
                    }
                }
            } else {
                const storeDetails = await checkAvailableStore(latitude, longitude, brandId, type);
                if (storeDetails?.length > 0) {
                    for (let i = 0; i < storeDetails.length; i++) {
                        const store = storeDetails[i];
                        let isOpenStore = false;
                        let formattedElapsed = '';

                        if (store.startHour && store.endHour) {
                            const startMoment = moment(store.startHour, 'HH:mm');
                            const currentMoment = moment(currentHour, 'HH:mm:ss');
                            const timeSinceOpen = moment.duration(currentMoment.diff(startMoment));
                            formattedElapsed = `${Math.abs(timeSinceOpen.hours())}h ${Math.abs(timeSinceOpen.minutes())}m`;

                            const checkStoreTime = await isStoreOpen(store.startHour, store.endHour);
                            if (checkStoreTime) isOpenStore = true;
                        }

                        const productsCategoryList = await models.categories.findAll({
                            attributes: ['id', 'title', 'slug', 'imageUrl'],
                            where: { storeId: store.id, status: 'Yes', parentCategoryId: null }
                        });

                        if (isOpenStore && productsCategoryList.length > 0) {
                            const product = await models.products.findOne({
                                attributes: ['id'],
                                where: { storeId: store.id, title: itemName, status: 'active' }
                            });

                            if (product) {
                                const netDistance = store.dataValues.distance;
                                const storeDistance = netDistance > 0 ? Number(netDistance.toFixed(2)) : 0;

                                let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
                                let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;

                                if (storeDistance > Number(maxStrDistance)) {
                                    isAvailableProduct = true;
                                    isAvailableStore = true;
                                    isAvailableProductInSameStore = true;
                                    productId = product.id;
                                    storeId = store.id;
                                    storeName = store.storeName;
                                    storeAddress = store.address;
                                    distance = storeDistance;
                                    break;
                                } else {
                                    const productAddToCart = await itemAddToCart(store.id, customerId, product.id, type);
                                    if (productAddToCart) {
                                        isAvailableProduct = true;
                                        isAvailableStore = true;
                                        isAvailableProductInSameStore = true;
                                        productId = product.id;
                                        storeId = store.id;
                                        storeName = store.storeName;
                                        storeAddress = store.address;
                                        distance = storeDistance;
                                        break;
                                    }
                                }
                            } else if (i === 0) {
                                messageTitle = "This product is out of stock.";
                                message = "Sorry, selected item not available in any store near your location. Please update your location.";
                            }
                        } else if (i === 0) {
                            messageTitle = "Store yet to open!";
                            message = `Our store opens in ${formattedElapsed} hours, see you soon!`;
                        }
                    }
                } else {
                    messageTitle = "No store nearby!";
                    message = "Sorry! We do not deliver to your location, We will be there soon";
                }
            }

            return res.status(200).send({
                success: true,
                isAvailableProduct,
                isAvailableProductInSameStore,
                isAvailableStore,
                productId,
                storeId,
                storeName,
                storeAddress,
                distance,
                message,
                messageTitle,
                errorNode: { errorCode: 0, errorMsg: "No Error" },
            });
        } else {
            return res.status(200).send({
                success: false,
                message: "Store Id and customerId Id required",
                errorNode: { errorCode: 1, errorMsg: "Store id and customerId Id required" },
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'cartController/storeItemCheckInCart');
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message }
        });
    }
};

const itemCheckInStoreNew = async (req, res) => {
    try {
        const { customerId, itemName = '', storeId } = req.body;
        const type = req.body.type === 'Takeaway' ? 'Take-Away' : (req.body.type || 'Delivery');
        var currentHour = moment().format('HH:mm:ss');

        if (customerId && itemName && storeId) {
            let customerCartCheck = await models.carts.findOne({
                attributes: ['id', 'storeId', 'productId'],
                where: { customerId, storeId, status: "Not Executed" }
            });

            let isAvailableProduct = false;
            let isAvailableProductInSameStore = false;

            if (customerCartCheck) {
                const storeCheck = await models.stores.findOne({
                    attributes: ['id', 'storeName', 'address', 'latitude', 'longitude'],
                    where: { id: storeId, clientId: brandId }
                });

                let isServiceableStore = false;
                let storeDistanceCheck = 0;
                let productCheckInSameStore = '';

                if (storeCheck) {
                    const config = await models.configuration.findOne({
                        attributes: ["id", "value"],
                        where: { configurationType: 'Maximum store distance near you' }
                    });

                    const maxStrDistance = config?.value || 5;
                    storeDistanceCheck = calculateDistance(latitude, longitude, storeCheck.latitude, storeCheck.longitude);

                    if (Number(storeDistanceCheck.toFixed(2)) <= Number(maxStrDistance)) {
                        isServiceableStore = true;
                    }

                    productCheckInSameStore = await models.products.findOne({
                        attributes: ['id'],
                        where: { storeId: customerCartCheck.storeId, title: itemName, status: 'active' }
                    });
                }

                if (productCheckInSameStore && isServiceableStore) {
                    const productAddToCart = await itemAddToCart(customerCartCheck.storeId, customerId, productCheckInSameStore.id, type);
                    if (productAddToCart) {
                        isAvailableProduct = true;
                        isAvailableStore = true;
                        isAvailableProductInSameStore = true;
                        productId = productCheckInSameStore.id;
                        storeId = customerCartCheck.storeId;
                        storeName = storeCheck.storeName;
                        storeAddress = storeCheck.address;
                        distance = storeDistanceCheck;
                    }
                } else {
                    const storeDetails = await checkAvailableStore(latitude, longitude, brandId, type);
                    if (storeDetails?.length > 0) {
                        for (let i = 0; i < storeDetails.length; i++) {
                            const store = storeDetails[i];
                            let isOpenStore = false;


                            if (store.startHour && store.endHour) {
                                const startMoment = moment(store.startHour, 'HH:mm');
                                const currentMoment = moment(currentHour, 'HH:mm:ss');
                                var timeSinceOpen = moment.duration(currentMoment.diff(startMoment));
                                var formattedElapsed = `${Math.abs(timeSinceOpen.hours())}h ${Math.abs(timeSinceOpen.minutes())}m`;

                                const checkStoreTime = await isStoreOpen(store.startHour, store.endHour);
                                if (checkStoreTime) isOpenStore = true;
                            }

                            const productsCategoryList = await models.categories.findAll({
                                attributes: ['id', 'title', 'slug', 'imageUrl'],
                                where: { storeId: store.id, status: 'Yes', parentCategoryId: null }
                            });

                            if (isOpenStore && productsCategoryList.length > 0) {
                                const product = await models.products.findOne({
                                    attributes: ['id'],
                                    where: { storeId: store.id, title: itemName, status: 'active' }
                                });

                                const netDistance = store.dataValues.distance;
                                const storeDistance = netDistance > 0 ? Number(netDistance.toFixed(2)) : 0;

                                if (product) {
                                    isAvailableProduct = true;
                                    isAvailableStore = true;
                                    productId = product.id;
                                    storeId = store.id;
                                    storeName = store.storeName;
                                    storeAddress = store.address;
                                    distance = storeDistance;
                                    break;
                                } else if (i === 0) {
                                    messageTitle = "This product is out of stock.";
                                    message = "Sorry, selected item not available in any store near your location. Please update your location.";
                                }
                            } else if (i === 0) {
                                messageTitle = "Store yet to open!";
                                message = `Our store opens in ${formattedElapsed} hours, see you soon!`;
                            }
                        }
                    } else {
                        messageTitle = "No store nearby!";
                        message = "Sorry! We do not deliver to your location, We will be there soon";
                    }
                }
            } else {
                const product = await models.products.findOne({
                    attributes: ['id'],
                    where: { storeId: storeId, title: itemName, status: 'active' }
                });

                if (product) {
                    const productAddToCart = await itemAddToCart(storeId, customerId, product.id, type);
                    if (productAddToCart) {
                        isAvailableProduct = true;
                        isAvailableProductInSameStore = true;
                        productId = product.id;
                    }
                } else if (i === 0) {
                    messageTitle = "This product is out of stock.";
                    message = "Sorry, selected item not available in any store near your location. Please update your location.";
                }
            }

            return res.status(200).send({
                success: true,
                isAvailableProduct,
                isAvailableProductInSameStore,
                isAvailableStore,
                productId,
                storeId,
                storeName,
                storeAddress,
                distance,
                message,
                messageTitle,
                errorNode: { errorCode: 0, errorMsg: "No Error" },
            });
        } else {
            return res.status(200).send({
                success: false,
                message: "Store Id and customerId Id required",
                errorNode: { errorCode: 1, errorMsg: "Store id and customerId Id required" },
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'cartController/storeItemCheckInCart');
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message }
        });
    }
};

const checkCategories = async (req, res) => {
    const storeId = req.body.storeId;
    const categoryTitle = req.body.categoryTitle;

    try {
        const checkCategory = await models.categories.findOne({
            attributes: ['id'],
            where: { storeId: storeId, status: 'Yes', title: categoryTitle }
        });
        let selectedCategoryId = null;
        if (checkCategory) {
            let productCheck = await models.productCategory.findAll({ attributes: ['id', 'productId'], include: [{ model: models.products, required: true, where: { status: 'active', inStock: 1 } }], where: { storeId: storeId, categoryId: checkCategory.id } });

            if (productCheck.length) {
                selectedCategoryId = checkCategory.id;
            } else {
                const subCategoryCheck = await models.categories.findOne({
                    attributes: ['id'],
                    where: { storeId: storeId, status: 'Yes', parentCategoryId: checkCategory.id }
                });
                if (subCategoryCheck) {
                    let subCategoryProductCheck = await models.productCategory.findAll({ attributes: ['id', 'productId'], include: [{ model: models.products, required: true, where: { status: 'active', inStock: 1 } }], where: { storeId: storeId, categoryId: subCategoryCheck.id } });
                    if (subCategoryProductCheck.length) {
                        selectedCategoryId = checkCategory.id;
                    }
                }
            }
        }
        return res.status(200).send({
            success: true,
            selectedCategoryId: selectedCategoryId,
            errorNode: {
                errorCode: 0,
                errorMsg: ""
            }
        });
    } catch (error) {
        console.error('Error in processing request:', error);
        return res.status(500).send({
            success: false,
            data: null,
            errorNode: {
                errorCode: 1,
                errorMsg: "Internal Server Error"
            }
        });
    }
};

async function thumbnailImageCreate(image, imageExt, productId, storeId) {
    var productThumbnailImageDetails = await models.productImages.findOne({ attributes: ['id', 'file'], where: { productId: productId, isPrimary: 'Yes', storeId: storeId, } });

    const dir = `public/admin/products/image/`;
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir);
    }
    const fileTitle = Date.now();
    const path = `public/admin/products/image/${productId}/${fileTitle}.${imageExt}`;
    const normalfile = `${fileTitle}.${imageExt}`;
    const base64Data = image.replace(/^data:image\/(png|jpg|jpeg);base64,/, "");
    fs.writeFileSync(path, base64Data, { encoding: "base64" });

    if (productThumbnailImageDetails && productThumbnailImageDetails?.id != '' && productThumbnailImageDetails?.id != null) {
        await models.productImages.update({ productId: productId, storeId: storeId, file: normalfile, isPrimary: 'Yes' }, { where: { id: productThumbnailImageDetails.id } });
    } else {
        await models.productImages.create({ productId: productId, storeId: storeId, file: normalfile, isPrimary: 'Yes' });
    }
};

async function imagesCreate(imageArr, productId, storeId) {

    const dir = `public/admin/products/image/`;
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir);
    }
    for (var i = 0; i < imageArr.length; i++) {
        if (imageArr[i].image && imageArr[i].image != '' && imageArr[i].image != null && imageArr[i].imageExt && imageArr[i].imageExt != '' && imageArr[i].imageExt != null) {
            const fileTitle = Date.now();
            const path = `public/admin/products/image/${productId}/${fileTitle}.${imageExt}`;
            const normalfile = `${fileTitle}.${imageArr[i].imageExt}`;
            const base64Data = imageArr[i].image.replace(/^data:image\/(png|jpg|jpeg);base64,/, "");
            fs.writeFileSync(path, base64Data, { encoding: "base64" });
            await models.productImages.create({ productId: productId, storeId: storeId, file: normalfile, isPrimary: 'No' });
        }
    }
};

async function productCategoryCreate(categoryArr, productId, storeId) {

    var deletecapPro = await models.productCategory.destroy({ where: { productId: productId, storeId: storeId } });
    for (var i = 0; i < categoryArr.length; i++) {
        await models.productCategory.create({
            storeId: storeId,
            categoryId: categoryArr[i].id,
            productId: productId,
        })
    }
};

async function productTagsCreate(tagsArr, productId, storeId) {

    var deletecTagPro = await models.productTags.destroy({ where: { productId: productId, storeId: storeId } });
    if (tagsArr.length > 0) {
        for (var i = 0; i < tagsArr.length; i++) {
            await models.productTags.create({
                storeId: storeId,
                tagId: tagsArr[i].id,
                productId: productId,
            })
        }
    }
};

async function relatedProductCreate(relatedProductArr, productId, storeId) {

    var deletecRelatedProduct = await models.relatedProduct.destroy({ where: { productId: productId, storeId: storeId } });
    if (relatedProductArr.length > 0) {
        for (var i = 0; i < relatedProductArr.length; i++) {
            await models.relatedProduct.create({
                storeId: storeId,
                selectedProductId: relatedProductArr[i].id,
                type: 'Related',
                productId: productId,
            })
        }
    }
};

async function productInventoryAdd(inventory, productId, storeId) {
    await models.inventory.create({
        productId: productId,
        storeId: storeId,
        stock: inventory,
        remarks: `${inventory} new quantity added`
    })
};

async function productBrandName(brandId, storeId) {
    let productBrands = await models.brands.findOne({ attributes: ['id', 'slug', 'title', 'vendorId'], where: { id: brandId, storeId: storeId } });
    let brandName = ''
    if (productBrands && productBrands.title != null && productBrands.title != '') {
        brandName = productBrands;
    }
    return brandName;
};

async function productInventory(productId, storeId) {
    let productinventory = await models.inventory.findAll({ attributes: ['id', 'stock'], where: { productId: productId, storeId: storeId }, order: [['id', 'DESC']] });
    let stockQuantity = 0
    if (productinventory.length > 0) {
        stockQuantity = productinventory[0].stock;
    }
    return stockQuantity;
};

async function relatedProductDetails(productId, storeId, req) {
    let relatedProductArray = []
    var relatedProductList = await models.relatedProduct.findAll({ attributes: ['id', 'productId', 'selectedProductId'], where: { productId: productId, storeId: storeId } });
    if (relatedProductList.length > 0) {
        for (var i = 0; i < relatedProductList.length; i++) {
            let relatedProductDetails = await models.products.findOne({ attributes: ['id', 'title', 'slug', 'sku', 'imageUrl', 'price', 'specialPrice', 'status', 'shortDescription', 'description', 'headerTitle'], where: { id: relatedProductList[i].selectedProductId, storeId: storeId, inStock: 1 } });
            let productBrandName = null

            let discountPercentResultForProduct = 0
            if (relatedProductDetails.specialPrice != null && relatedProductDetails.specialPrice != '' && relatedProductDetails.specialPrice > 0) {
                let discountPercentForProduct = relatedProductDetails.price - relatedProductDetails.specialPrice;
                discountPercentResultForProduct = (discountPercentForProduct / relatedProductDetails.price) * 100
            }

            relatedProductArray.push({
                "id": relatedProductDetails.id,
                "sku": relatedProductDetails.sku,
                "slug": relatedProductDetails.slug,
                "title": relatedProductDetails.title,
                "price": relatedProductDetails.price,
                "specialPrice": relatedProductDetails.specialPrice,
                "description": relatedProductDetails.description,
                "headerTitle": relatedProductDetails.headerTitle,
                "description": relatedProductDetails.description,
                "shortDescription": relatedProductDetails.shortDescription,
                "type": 'product',
                "brandName": productBrandName,
                "discountPercent": discountPercentResultForProduct,
                "thumbnailImage": (relatedProductDetails.imageUrl != '' && relatedProductDetails.imageUrl != null) ? relatedProductDetails.imageUrl + '?format=auto&width=100' : req.app.locals.baseurl + 'admin/products/no_image.jpg'
            });
        }
    }
    return relatedProductArray;
};

async function productTagsDetails(productId, storeId) {
    let productTagsArray = []
    var productTags = await models.productTags.findAll({ attributes: ['tagId'], where: { productId: productId, storeId: storeId } });
    if (productTags.length > 0) {
        for (var i = 0; i < productTags.length; i++) {
            let tagsDetails = await models.tags.findOne({ attributes: ['id', 'name'], where: { id: productTags[i].tagId, storeId: storeId } });
            productTagsArray.push({
                "id": tagsDetails.id,
                "name": tagsDetails.name
            });
        }
    }
    return productTagsArray;
};

async function offerListForProductDetails(storeId, productId, customerId) {
    // var couponList = await helper.avaiableCouponList(storeId, customerId, productId)
    // var productPrice = await helper.productPriceCalculation(storeId, productId)
    let offerListArr = [];
    if (couponList.length > 0) {
        for (var i = 0, len = couponList.length; i < len; i++) {
            var couponDetails = await models.cartPriceRule.findOne({ where: { id: couponList[i].id, storeId: storeId } });
            if (couponDetails.purchaseLimit <= productPrice) {
                if (couponDetails.discountType == 'percentage') {
                    var discountPrice = (Number(productPrice) * Number(couponDetails.discountValue)) / Number(100)
                    if (couponDetails.minDiscountValue != null && couponDetails.maxDiscountValue != null) {
                        if (discountPrice >= couponDetails.minDiscountValue && discountPrice <= couponDetails.maxDiscountValue) {
                            var productOfferPrice = Number(productPrice) - Number(discountPrice)
                            offerListArr.push({
                                couponId: couponList[i].id,
                                couponCode: couponList[i].couponCode,
                                productOriginalPrice: productPrice,
                                productOfferPrice: productOfferPrice,
                                discountedPrice: discountPrice,
                                discountValue: couponDetails.discountValue,
                                discountType: 'percentage',
                                message: `Successfully get an offer with ${couponDetails.discountValue}% discount`

                            });
                        } else if (discountPrice >= couponDetails.maxDiscountValue) {
                            var productOfferPrice = Number(productPrice) - Number(couponDetails.maxDiscountValue)
                            offerListArr.push({
                                couponId: couponList[i].id,
                                couponCode: couponList[i].couponCode,
                                productOriginalPrice: productPrice,
                                productOfferPrice: productOfferPrice,
                                discountedPrice: couponDetails.maxDiscountValue,
                                discountValue: couponDetails.discountValue,
                                discountType: 'percentage',
                                message: `Successfully get an offer ${couponDetails.discountValue}% discount with maximum value ${couponDetails.maxDiscountValue}`
                            });
                        }
                    } else if (couponDetails.minDiscountValue != null && couponDetails.maxDiscountValue == null) {
                        if (discountPrice >= couponDetails.minDiscountValue) {
                            var productOfferPrice = Number(productPrice) - Number(discountPrice)
                            offerListArr.push({
                                couponId: couponList[i].id,
                                couponCode: couponList[i].couponCode,
                                productOriginalPrice: productPrice,
                                productOfferPrice: productOfferPrice,
                                discountedPrice: discountPrice,
                                discountValue: couponDetails.discountValue,
                                discountType: 'percentage',
                                message: `Successfully get an offer with ${couponDetails.discountValue}% discount`
                            });
                        }
                    } else if (couponDetails.minDiscountValue == null && couponDetails.maxDiscountValue != null) {
                        if (discountPrice >= couponDetails.maxDiscountValue) {
                            var productOfferPrice = Number(productPrice) - Number(couponDetails.maxDiscountValue)
                            offerListArr.push({
                                couponId: couponList[i].id,
                                couponCode: couponList[i].couponCode,
                                productOriginalPrice: productPrice,
                                productOfferPrice: productOfferPrice,
                                discountedPrice: couponDetails.maxDiscountValue,
                                discountValue: couponDetails.discountValue,
                                discountType: 'percentage',
                                message: `Successfully get an offer ${couponDetails.discountValue}% discount with maximum value ${couponDetails.maxDiscountValue}`
                            });
                        } else {
                            var productOfferPrice = Number(productPrice) - Number(discountPrice)
                            offerListArr.push({
                                couponId: couponList[i].id,
                                couponCode: couponList[i].couponCode,
                                productOriginalPrice: productPrice,
                                productOfferPrice: productOfferPrice,
                                discountedPrice: discountPrice,
                                discountValue: couponDetails.discountValue,
                                discountType: 'percentage',
                                message: `Successfully get an offer with ${couponDetails.discountValue}% discount`
                            });
                        }
                    } else if (couponDetails.minDiscountValue == null && couponDetails.maxDiscountValue == null) {
                        var productOfferPrice = Number(productOriginalPrice) - Number(discountPrice)
                        offerListArr.push({
                            couponId: couponList[i].id,
                            couponCode: couponList[i].couponCode,
                            productOriginalPrice: productPrice,
                            productOfferPrice: productOfferPrice,
                            discountedPrice: couponDetails.discountValue,
                            discountValue: couponDetails.discountValue,
                            discountType: 'percentage',
                            message: `Successfully get an offer with ${couponDetails.discountValue}% discount`
                        });
                    }
                } else {
                    var productOfferPrice = Number(productPrice) - Number(couponDetails.discountValue)
                    offerListArr.push({
                        couponId: couponList[i].id,
                        couponCode: couponList[i].couponCode,
                        productOriginalPrice: productPrice,
                        productOfferPrice: productOfferPrice,
                        discountedPrice: couponDetails.discountValue,
                        discountValue: couponDetails.discountValue,
                        discountType: 'flat',
                        message: `Successfully get an offer with flat ${couponDetails.discountValue} discount`
                    });
                }
            }
        }
        return offerListArr
    } else {
        return offerListArr
    }
};

async function categoryAndProductDataPush(categoryDetails, storeId, customerId, productCondition, baseUrl) {
    let subCategoryDetails = await models.categories.findAll({ where: { storeId: storeId, parentCategoryId: categoryDetails.id } });
    let productsList = await models.productCategory.findAll({ attributes: ['id', 'productId'], include: [{ model: models.products, required: true, where: productCondition }], where: { storeId: storeId, categoryId: categoryDetails.id } });

    let productListArr = [];
    let bestSellingProductCount = 0;
    let vegProductCount = 0;
    let nonVegProductCount = 0;
    let vegBestSellingProductCount = 0;
    let nonVegBestSellingProductCount = 0;
    if (productsList.length > 0) {
        for (var j = 0; j < productsList.length; j++) {
            if (productsList[j].product != null && productsList[j].product != '') {
                let discountPercentResultForProduct = 0
                var productSpecialPrice = 0;
                var currentDate = moment(Date.now()).format("YYYY-MM-DD HH:mm:ss");
                var currentDay = moment().format('dddd').toLowerCase();
                if (productsList[j].product.specialPrice != null && productsList[j].product.specialPrice != '' && productsList[j].product.specialPrice > 0) {
                    if (productsList[j].product.specialPriceFrom != null && productsList[j].product.specialPriceTo != null) {
                        if (moment(productsList[j].product.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDate && moment(productsList[j].product.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDate) {
                            productSpecialPrice = productsList[j].product.specialPrice;
                        }
                    } else if (productsList[j].product.specialPriceFrom != null && productsList[j].product.specialPriceTo == null) {
                        if (moment(productsList[j].product.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDate) {
                            productSpecialPrice = productsList[j].product.specialPrice;
                        }
                    } else if (productsList[j].product.specialPriceFrom == null && productsList[j].product.specialPriceTo != null) {
                        if (moment(productsList[j].product.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDate) {
                            productSpecialPrice = productsList[j].product.specialPrice;
                        }
                    } else if (productsList[j].product.specialPriceFrom == null && productsList[j].product.specialPriceTo == null) {
                        productSpecialPrice = productsList[j].product.specialPrice;
                    }
                    let discountPercentForProduct = productsList[j].product.price - productsList[j].product.specialPrice;
                    discountPercentResultForProduct = (discountPercentForProduct / productsList[j].product.price) * 100
                }

                let isFavourite = false;
                let isInCart = false;
                let customerCartCheck = '';
                let cartItemQty = 0;
                if (customerId && customerId != '' && customerId != null) {
                    customerCartCheck = await models.carts.findAll({ attributes: ['id', 'productId', 'itemQuantity'], where: { customerId: customerId, productId: productsList[j].productId, status: "Not Executed" } });
                    if (customerCartCheck.length > 0) {
                        for (let p = 0; p < customerCartCheck.length; p++) {
                            cartItemQty += Number(customerCartCheck[p].itemQuantity)
                        }
                        isInCart = true;
                    }
                }
                if (productsList[j].product.inStock == 1) {
                    let compressImage = baseUrl + 'admin/products/no_image.jpg';
                    let originalImage = baseUrl + 'admin/products/no_image.jpg'
                    if (productsList[j].product && productsList[j].product.upImageUrl != '' && productsList[j].product.upImageUrl != null) {
                        if (productsList[j].product.upImageUrl.includes('imagekit')) {
                            compressImage = productsList[j].product.upImageUrl + '?tr=w-10,h-10';
                            originalImage = productsList[j].product.upImageUrl
                        } else {
                            compressImage = productsList[j].product.upImageUrl + '?format=auto&width=10'
                            originalImage = productsList[j].product.upImageUrl
                        }
                    }
                    if (productsList[j].product.bestSellers == 'yes') {
                        bestSellingProductCount = bestSellingProductCount + 1;
                        if (productsList[j].product.vegOnly == 'yes') {
                            vegBestSellingProductCount = vegBestSellingProductCount + 1;
                        } else {
                            nonVegBestSellingProductCount = nonVegBestSellingProductCount + 1;
                        }
                    }
                    if (productsList[j].product.vegOnly == 'yes') {
                        vegProductCount = vegProductCount + 1;
                    } else {
                        nonVegProductCount = nonVegProductCount + 1;
                    }
                    const specialPriceArray = productsList[j].product.specialPriceFor != null ? productsList[j].product.specialPriceFor.replace(/'/g, '').split(',').map(item => item.trim()) : [];

                    let isAvailableTag = false;
                    if (productsList[j].product.tagOnMenu && productsList[j].product.tagOnMenu != '' && productsList[j].product.tagOnMenu != null) {
                        isAvailableTag = await tagFromToDateCheck(productsList[j].product, currentDate, currentDay);
                    }
                    productListArr.push({
                        "id": productsList[j].product.id,
                        "title": productsList[j].product.title,
                        "slug": productsList[j].product.slug,
                        "sku": productsList[j].product.sku,
                        "description": productsList[j].product.description,
                        "shortDescription": productsList[j].product.shortDescription,
                        "bestSellers": productsList[j].product.bestSellers,
                        "newArrivals": productsList[j].product.newArrivals,
                        "price": Number(productsList[j].product.price),
                        "specialPrice": Number(productSpecialPrice),
                        "specialPriceFor": specialPriceArray,
                        "discountPercent": discountPercentResultForProduct,
                        "thumbnailImage": compressImage,
                        "originalImage": originalImage,
                        "type": "product",
                        "isConfigurable": false,
                        "configurableProductArr": [],
                        "isFavourite": isFavourite,
                        "isInCart": isInCart,
                        "cartId": isInCart == true ? customerCartCheck[0].id : 0,
                        "cartItemQuantity": isInCart == true ? cartItemQty : 0,
                        "isVeg": productsList[j].product.vegOnly,
                        "isAddon": productsList[j].product.isAddon,
                        "inStock": productsList[j].product.inStock,
                        "tagOnMenu": isAvailableTag == true ? productsList[j].product.tagOnMenu : '',
                        "tagChannels": (isAvailableTag == true && productsList[j].product.tagChannels) ? productsList[j].product.tagChannels.replace(/'/g, '').split(',').map(item => item.trim()) : []
                    });
                }
            }
        }
    }

    if (productListArr.length > 0 || subCategoryDetails.length > 0) {
        var subcatlist = [];

        let subCatProductCount = 0;

        if (subCategoryDetails.length > 0) {
            for (var k = 0; k < subCategoryDetails.length; k++) {
                var data = await categoryAndProductDataPush(subCategoryDetails[k], storeId, customerId, productCondition, baseUrl);
                if (data) {
                    subCatProductCount += data.totalProductCount
                }
                data != null ? subcatlist.push(data) : '';
            }
        }
        var masterCategoryDetails = await models.masterCategories.findOne({
            attributes: ['id', 'mobileImage', 'image1'],
            where: { title: categoryDetails.title, mobileImage: { [Op.ne]: null }, mobileImage: { [Op.ne]: '' } }
        });

        let storeDetails = await models.stores.findOne({ attributes: ['id', 'clientId'], include: [{ model: models.client, attributes: ['id', 'name'] }], where: { id: storeId } });

        let defaultCategoryImage = 'no_image.jpg';
        if (storeDetails && storeDetails.client.name != null && storeDetails.client.name == 'Wow! Momo') {
            defaultCategoryImage = 'wowmomo_defaulf_category.jpg';
        } else if (storeDetails && storeDetails.client.name != null && storeDetails.client.name == 'Wow! China') {
            defaultCategoryImage = 'wowchaina_default_category.jpg';
        } else if (storeDetails && storeDetails.client.name != null && storeDetails.client.name == 'Wow! Chicken') {
            defaultCategoryImage = 'wowchicken_default_category.jpg';
        }
        if (subcatlist.length > 0) {
            const totals = subcatlist.reduce((count, subCategory) => {
                count.bestSellingProductCount += subCategory.bestSellingProductCount || 0;
                count.vegProductCount += subCategory.vegProductCount || 0;
                count.nonVegProductCount += subCategory.nonVegProductCount || 0;
                count.vegBestSellingProductCount += subCategory.vegBestSellingProductCount || 0;
                count.nonVegBestSellingProductCount += subCategory.nonVegBestSellingProductCount || 0;
                return count;
            }, {
                bestSellingProductCount: 0,
                vegProductCount: 0,
                nonVegProductCount: 0,
                vegBestSellingProductCount: 0,
                nonVegBestSellingProductCount: 0
            });

            bestSellingProductCount += totals.bestSellingProductCount;
            vegProductCount += totals.vegProductCount;
            nonVegProductCount += totals.nonVegProductCount;
            vegBestSellingProductCount += totals.vegBestSellingProductCount;
            nonVegBestSellingProductCount += totals.nonVegBestSellingProductCount;
        }

        return {
            "id": categoryDetails.id,
            "title": categoryDetails.title,
            "slug": categoryDetails.slug,
            "bestSellingProductCount": bestSellingProductCount,
            "vegProductCount": vegProductCount,
            "nonVegProductCount": nonVegProductCount,
            "vegBestSellingProductCount": vegBestSellingProductCount,
            "nonVegBestSellingProductCount": nonVegBestSellingProductCount,
            "image": (masterCategoryDetails && masterCategoryDetails.mobileImage != '' && masterCategoryDetails.mobileImage != null) ? masterCategoryDetails.mobileImage + '?format=auto&width=20' : baseUrl + `admin/category/${defaultCategoryImage}`,
            "logoImage": (masterCategoryDetails && masterCategoryDetails.image1 != '' && masterCategoryDetails.image1 != null) ? masterCategoryDetails.image1 + '?format=auto&width=20' : baseUrl + 'admin/category/default_category_logo.jpg',
            "totalProductCount": (productListArr.length != 0) ? productListArr.length : subCatProductCount,
            "productList": productListArr,
            "subCategoryList": subcatlist
        };
    }

    return null;
};

async function subCategoryAndProductDataPush(categoryDetails, storeId, customerId, productCondition, baseUrl) {
    let subCategoryDetails = await models.categories.findAll({ where: { storeId: storeId, parentCategoryId: categoryDetails.id } });
    let productsList = await models.productCategory.findAll({ attributes: ['id', 'productId'], include: [{ model: models.products, attributes: ['id', 'storeId', 'title', 'slug', 'sku', 'description', 'shortDescription', 'price', 'createdBy', 'specialPrice', 'specialPriceFrom', 'specialPriceTo', 'vegOnly', 'imageUrl', 'bestSellers', 'newArrivals', 'isAddon', 'inStock'], required: true, where: productCondition }], where: { storeId: storeId, categoryId: categoryDetails.id } });

    let productListArr = [];
    if (productsList.length > 0) {
        for (var j = 0; j < productsList.length; j++) {
            if (productsList[j].product != null && productsList[j].product != '') {
                let discountPercentResultForProduct = 0
                var productSpecialPrice = 0;
                var currentDate = moment(Date.now()).format("YYYY-MM-DD HH:mm:ss");

                if (productsList[j].product.specialPrice != null && productsList[j].product.specialPrice != '' && productsList[j].product.specialPrice > 0) {
                    if (productsList[j].product.specialPriceFrom != null && productsList[j].product.specialPriceTo != null) {
                        if (moment(productsList[j].product.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDate && moment(productsList[j].product.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDate) {
                            productSpecialPrice = productsList[j].product.specialPrice;
                        }
                    } else if (productsList[j].product.specialPriceFrom != null && productsList[j].product.specialPriceTo == null) {
                        if (moment(productsList[j].product.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDate) {
                            productSpecialPrice = productsList[j].product.specialPrice;
                        }
                    } else if (productsList[j].product.specialPriceFrom == null && productsList[j].product.specialPriceTo != null) {
                        if (moment(productsList[j].product.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDate) {
                            productSpecialPrice = productsList[j].product.specialPrice;
                        }
                    } else if (productsList[j].product.specialPriceFrom == null && productsList[j].product.specialPriceTo == null) {
                        productSpecialPrice = productsList[j].product.specialPrice;
                    }
                    let discountPercentForProduct = productsList[j].product.price - productsList[j].product.specialPrice;
                    discountPercentResultForProduct = (discountPercentForProduct / productsList[j].product.price) * 100
                }


                let isFavourite = false;
                let isInCart = false;
                let customerCartCheck = '';
                let cartItemQty = 0;
                if (customerId && customerId != '' && customerId != null) {
                    customerCartCheck = await models.carts.findAll({ attributes: ['id', 'productId', 'itemQuantity'], where: { customerId: customerId, productId: productsList[j].productId, status: "Not Executed" } });
                    if (customerCartCheck.length > 0) {
                        for (let p = 0; p < customerCartCheck.length; p++) {
                            cartItemQty += Number(customerCartCheck[p].itemQuantity)
                        }
                        isInCart = true;
                    }
                }
                if (productsList[j].product.inStock == 1) {
                    productListArr.push({
                        "id": productsList[j].product.id,
                        "title": productsList[j].product.title,
                        "slug": productsList[j].product.slug,
                        "sku": productsList[j].product.sku,
                        "description": productsList[j].product.description,
                        "shortDescription": productsList[j].product.shortDescription,
                        "bestSellers": productsList[j].product.bestSellers,
                        "newArrivals": productsList[j].product.newArrivals,
                        "price": Number(productsList[j].product.price),
                        "specialPrice": Number(productSpecialPrice),
                        "discountPercent": discountPercentResultForProduct,
                        "thumbnailImage": (productsList[j].product && productsList[j].product.imageUrl != '' && productsList[j].product.imageUrl != null) ? productsList[j].product.imageUrl + '?format=auto&width=100' : baseUrl + 'admin/products/no_image.jpg',
                        "type": "product",
                        "isConfigurable": false,
                        "configurableProductArr": [],
                        "isFavourite": isFavourite,
                        "isInCart": isInCart,
                        "cartId": isInCart == true ? customerCartCheck[0].id : 0,
                        "cartItemQuantity": isInCart == true ? cartItemQty : 0,
                        "isVeg": productsList[j].product.vegOnly,
                        "isAddon": productsList[j].product.isAddon,
                        "inStock": productsList[j].product.inStock
                    });
                }
            }
        }
    }

    if (productListArr.length > 0 || subCategoryDetails.length > 0) {
        var subcatlist = [];

        let subCatProductCount = 0;

        if (subCategoryDetails.length > 0) {
            for (var k = 0; k < subCategoryDetails.length; k++) {
                var data = await subCategoryAndProductDataPush(subCategoryDetails[k], storeId, customerId, productCondition, baseUrl);
                if (data) {
                    subCatProductCount += data.totalProductCount
                }
                data != null ? subcatlist.push(data) : '';
            }
        }
        var masterCategoryDetails = await models.masterCategories.findOne({
            attributes: ['id', 'mobileImage', 'image1'],
            where: { title: categoryDetails.title, mobileImage: { [Op.ne]: null }, mobileImage: { [Op.ne]: '' } }
        });

        let storeDetails = await models.stores.findOne({ attributes: ['id', 'clientId'], include: [{ model: models.client, attributes: ['id', 'name'] }], where: { id: storeId } });

        let defaultCategoryImage = 'no_image.jpg';
        if (storeDetails && storeDetails.client.name != null && storeDetails.client.name == 'Wow! Momo') {
            defaultCategoryImage = 'wowmomo_defaulf_category.jpg';
        } else if (storeDetails && storeDetails.client.name != null && storeDetails.client.name == 'Wow! China') {
            defaultCategoryImage = 'wowchaina_default_category.jpg';
        } else if (storeDetails && storeDetails.client.name != null && storeDetails.client.name == 'Wow! Chicken') {
            defaultCategoryImage = 'wowchicken_default_category.jpg';
        }

        return subcatlist;
    }

    return null;
};

async function isStoreOpen(openHour, closeHour) {
    const startHour = openHour;   // Start hour in 24-hour format (11 AM)
    const endHour = closeHour;      // End hour in 24-hour format (1 AM next day)

    const currentHour = moment(Date.now()).format('HH:MM:SS');

    if (startHour < endHour) {
        if (currentHour >= startHour && currentHour < endHour) {
            return true;
        } else {
            return false;
        }
    } else {
        if (currentHour >= startHour || currentHour < endHour) {
            return true;
        } else {
            return false;
        }
    }
};
const earthRadiusKm = 6371; // Radius of the Earth in kilometers

function calculateDistance(lat1, lon1, lat2, lon2) {
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = earthRadiusKm * c;
    return distance;
};

async function checkAvailableStore(latitude, longitude, brandId, storeType) {
    // let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
    // let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;
    var availableStore = await models.stores.findAll({
        attributes: [
            "id",
            "clientId",
            "storeName",
            "address",
            "startHour",
            "endHour",
            "storeType",
            "rating",
            [
                Sequelize.literal(`
                    (6371 * acos(
                        cos(radians(${latitude})) * 
                        cos(radians(CAST(latitude AS DECIMAL(10, 8)))) * 
                        cos(radians(CAST(\longitude\ AS DECIMAL(10, 8))) - radians(${longitude})) + 
                        sin(radians(${latitude})) * 
                        sin(radians(CAST(latitude AS DECIMAL(10, 8))))
                    ))
                `),
                'distance',
            ],
        ],
        where: {
            status: 'Yes', clientId: brandId, storeType: { [Op.like]: `%${storeType}%` }
        },
        order: [[Sequelize.literal('distance'), 'ASC']],
        // having: { distance: { [Op.lt]: Number(maxStrDistance) } },
    });
    return availableStore;
};

async function checkStoreData(latitude, longitude, storeId) {
    var availableStore = await models.stores.findOne({
        attributes: [
            "id",
            "clientId",
            "storeName",
            "address",
            "startHour",
            "endHour",
            "storeType",
            "rating",
            [
                Sequelize.literal(`
                    (6371 * acos(
                        cos(radians(${latitude})) * 
                        cos(radians(CAST(latitude AS DECIMAL(10, 8)))) * 
                        cos(radians(CAST(\longitude\ AS DECIMAL(10, 8))) - radians(${longitude})) + 
                        sin(radians(${latitude})) * 
                        sin(radians(CAST(latitude AS DECIMAL(10, 8))))
                    ))
                `),
                'distance',
            ],
        ],
        where: {
            status: 'Yes', id: storeId
        }
    });
    return availableStore;
};

async function itemAddToCart(storeId, customerId, productId, type) {
    let success = false;
    var cartItemCheck = await models.carts.findAll({
        where: { customerId: customerId },
    });

    if (cartItemCheck.length > 0) {
        var mobile = '';
        var customerCartDetails = await models.customers.findOne({ where: { id: customerId } });
        if (customerCartDetails && customerCartDetails.mobile) {
            mobile = customerCartDetails.mobile;
        }
        const mloyalApply = await models.mloyalApply.findOne({ where: { customerId: customerId, status: "Not Executed" } });
        if (mloyalApply) {
            await models.mloyalApply.update({
                status: "Removed"
            }, { where: { id: mloyalApply.id } });
        }
        const mloyalApplyPoint = await models.mloyalApplyPoints.findOne({ where: { customerId: customerId, status: "Not Executed" } });
        if (mloyalApplyPoint) {
            await models.mloyalApplyPoints.update({
                status: "Removed"
            }, { where: { id: mloyalApplyPoint.id } });
        }
    }
    const cartItemAdd = await models.carts.findAll({ where: { storeId: storeId, customerId: customerId, productId: productId, status: "Not Executed" } });
    let categoryList = [];
    let productLists = [];
    var founditemid = 0;
    var founditemQty = 0;
    if (cartItemAdd.length > 0) {
        for (let data of cartItemAdd) {
            productLists = await models.products.findAll({ where: { id: data.productId } })
        }
        for (let cat of productLists) {
            categoryList = await models.categories.findAll({ where: { refId: cat.categoryRefId } })
        }
        founditemid = cartItemAdd[0].id;
        founditemQty = cartItemAdd[0].itemQuantity;
    }
    if (founditemid == 0) {
        await models.carts.create({
            storeId: storeId,
            customerId: customerId,
            productId: productId,
            itemQuantity: 1,
            orderType: type,
            status: "Not Executed"
        }).then(async function (cart) {
            const timestamp = Math.floor(new Date().getTime() / 1000.0);
            const action = 'Add_To_Cart';
            const attributes = {
                category: 'categoryList.id',
                category_id: 'categoryList.title',
                product_id: 'productLists.id',
                product_name: 'productLists.name',
                product_original_price: 'productLists.price',
                product_discounted_price: 'productLists.specialPrice',
                product_url: '',
                Brand: 'Wow! Eats'
            };
            const platformForMoengage = 'Android';
            const appVersion = '1.2.3';
            const currentTime = timestamp;
            const userTimezoneOffset = 1800;
            await moengageNotification.sendEventData(customerId, action, attributes, platformForMoengage, appVersion, currentTime, userTimezoneOffset)
            success = true;
        })
    } else {
        success = true;
    }
    return success;
};

async function tagFromToDateCheck(productDetails, currentDate, currentDay) {

    let isAvailableTag = false;
    if (productDetails.tagOnMenuOfferBasedOn == "daysWise") {
        const daysObj = JSON.parse(productDetails.tagOnMenuDays);
        if (daysObj[currentDay]) {
            const currentTime = moment(currentDate).format('HH:mm:ss');
            if (productDetails.tagOnMenuStartTime != null && productDetails.tagOnMenuEndTime != null) {
                if (moment(productDetails.tagOnMenuStartTime, 'HH:mm:ss') <= moment(currentTime, 'HH:mm:ss') && moment(productDetails.tagOnMenuEndTime, 'HH:mm:ss') >= moment(currentTime, 'HH:mm:ss')) {
                    isAvailableTag = true;
                }
            } else if (productDetails.tagOnMenuStartTime == null && productDetails.tagOnMenuEndTime != null) {
                if (moment(productDetails.tagOnMenuEndTime, 'HH:mm:ss') >= moment(currentTime, 'HH:mm:ss')) {
                    isAvailableTag = true;
                }
            } else if (productDetails.tagOnMenuStartTime != null && productDetails.tagOnMenuEndTime == null) {
                if (moment(productDetails.tagOnMenuStartTime, 'HH:mm:ss') <= moment(currentTime, 'HH:mm:ss')) {
                    isAvailableTag = true;
                }
            } else if (productDetails.tagOnMenuStartTime == null && productDetails.tagOnMenuEndTime == null) {
                isAvailableTag = true;
            } else {
                isAvailableTag = true;
            }
        }
    } else {
        if (productDetails.tagOnMenuOfferFrom != null && productDetails.tagOnMenuOfferTo != null) {
            if (moment(productDetails.tagOnMenuOfferFrom).format('YYYY-MM-DD HH:mm:ss') <= currentDate && moment(productDetails.tagOnMenuOfferTo).format('YYYY-MM-DD HH:mm:ss') >= currentDate) {
                isAvailableTag = true
            }
        } else if (productDetails.tagOnMenuOfferFrom == null && productDetails.tagOnMenuOfferTo != null) {
            if (moment(productDetails.tagOnMenuOfferTo).format('YYYY-MM-DD HH:mm:ss') >= currentDate) {
                isAvailableTag = true
            }
        } else if (productDetails.tagOnMenuOfferFrom != null && productDetails.tagOnMenuOfferTo == null) {
            if (moment(productDetails.tagOnMenuOfferFrom).format('YYYY-MM-DD HH:mm:ss') <= currentDate) {
                isAvailableTag = true
            }
        } else if (productDetails.tagOnMenuOfferFrom == null && productDetails.tagOnMenuOfferTo == null) {
            isAvailableTag = true
        }
    }
    return isAvailableTag;
};

const saveHeaderData = (customerId, headerData) => {
    const folderPath = path.join(__dirname, '../../public', 'logs', 'HeaderData', String(customerId));
    const logFilePath = path.join(folderPath, 'headers.log');

    // Ensure the directory exists
    if (!fs.existsSync(folderPath)) {
        fs.mkdirSync(folderPath, { recursive: true });
    }

    // Create log message
    const timestamp = format(new Date(), 'yyyy-MM-dd HH:mm:ss');
    const message = `${timestamp} : ${JSON.stringify(headerData)}\n`;

    // Write or append to the file
    fs.appendFile(logFilePath, message, (error) => {
        if (error) {
            console.error('Error writing header log:', error);
        } else {
            console.log('Header log written successfully.');
        }
    });
};


module.exports = {
    productList,
    productView,
    productViewNew,
    productDelete,
    addEditProduct,
    productImageDelete,
    relatedProductsDetails,
    customerWishList,
    wishListAdd,
    wishListDelete,
    productSearch,
    categoryWiseProductList,
    categoryWiseProductListCopy,
    storeWiseProductList,
    storeWiseProductSearch,
    recomendedProductList,
    newArrivalProductList,
    bestSellingProductList,
    productDetails,
    productDetailsNew,
    filterProductList,
    comboProductList,
    updateSpecialPrice,
    singleMenuSync,
    getProductAddonsList,
    getProductAddonsListNew,
    itemCheckInStore,
    getMenu,
    checkCategories
};