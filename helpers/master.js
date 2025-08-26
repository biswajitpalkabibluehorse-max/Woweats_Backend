const models = require('../models/index');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const log = require("../helpers/logErrorData");
const ubPiperMenuSync = require("../helpers/ubPiperMenuSync")
const moment = require('moment');
const fs = require('fs');
const path = require('path');

async function categoryDataSync() {
    try {
        await statusChange();
        let brandList = await models.client.findAll({ attributes: ['id'], where: { status: "active" }, order: [['sequence', 'ASC']] });
        if (brandList.length > 0) {
            for (var i = 0; i < brandList.length; i++) {
                var storeDetails = await models.stores.findAll({ attributes: ['id'], where: { clientId: brandList[i].id, status: 'Yes' }, order: [['id', 'DESC']] });
                let storeIdsArray = storeDetails.map(item => item.id);
                if (storeIdsArray.length > 0) {
                    var productsDetails = await models.products.findAll(
                        {
                            attributes: [
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('id')), 'id'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('merchantRefId')), 'merchantRefId'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('title')), 'title'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('description')), 'description'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('foodType')), 'foodType'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('categoryRefId')), 'categoryRefId'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('canonicalId')), 'canonicalId'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('vegOnly')), 'vegOnly'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('inStock')), 'inStock'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('imageUrl')), 'imageUrl'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('visibility')), 'visibility'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('isAddon')), 'isAddon'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('price')), 'price'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('taxIds')), 'taxIds'],
                                [Sequelize.fn('ANY_VALUE', Sequelize.col('chargeIds')), 'chargeIds'],
                            ],
                            group: ['title'],
                            where: {
                                status: 'active',
                                visibility: 'Catalog',
                                inStock: 1,
                                storeId: { [Op.in]: storeIdsArray },
                            }
                        }
                    );
                    if (productsDetails.length > 0) {
                        for (var l = 0; l < productsDetails.length; l++) {
                            let productCategoryDetails = await models.productCategory.findOne({ attributes: ['id', 'categoryId'], where: { productId: productsDetails[l].id } });
                            if (productCategoryDetails) {
                                var proCatDetails = await models.categories.findOne({ attributes: ['id', 'title', 'slug', 'description', 'parentCategoryId', 'imageUrl'], where: { id: productCategoryDetails.categoryId } });
                                var masterCategoryDetails = await models.masterCategories.findOne({ attributes: ['id'], where: { title: proCatDetails.title, brandId: brandList[i].id } });
                                if (masterCategoryDetails) {
                                    await models.masterCategories.update({
                                        title: proCatDetails.title,
                                        description: proCatDetails.description,
                                        mobileImage: proCatDetails.imageUrl ? proCatDetails.imageUrl : null,
                                        parentCategoryId: proCatDetails.parentCategoryId,
                                        status: 'Yes'
                                    }, { where: { id: masterCategoryDetails.id } }).then(async function (value) {
                                        await masterProductCreateUpdate(productsDetails[l], masterCategoryDetails.id, brandList[i].id, 'Catalog');
                                    });
                                } else {
                                    await models.masterCategories.create({
                                        brandId: brandList[i].id,
                                        title: proCatDetails.title,
                                        slug: proCatDetails.slug,
                                        description: proCatDetails.description,
                                        mobileImage: proCatDetails.imageUrl ? proCatDetails.imageUrl : null,
                                        parentCategoryId: proCatDetails.parentCategoryId,
                                        status: 'Yes'
                                    }).then(async function (value) {
                                        await masterProductCreateUpdate(productsDetails[l], value.id, brandList[i].id, 'Catalog');
                                    });
                                }
                            }
                        }
                    } else {
                        console.log("Category not found");
                    }
                } else {
                    console.log("Dont have any store for this brand");
                }
            }
        }
    } catch (error) {
        await log.errorInformationLog(error, 'masterCategoryController/categoryDataSync');
    }
};

async function updateBestSellingProduct() {
    try {
        let brandList = await models.client.findAll({ attributes: ['id'], where: { status: 'active' } });
        if (brandList && brandList.length > 0) {
            for (var i = 0; i < brandList.length; i++) {
                var storeDetails = await models.stores.findAll({ attributes: ['id'], where: { clientId: brandList[i].id, status: 'Yes' } });
                let storeIdsArray = storeDetails.map(item => item.id);
                if (storeIdsArray.length > 0) {
                    const offset = moment.duration({ hours: 5, minutes: 30 });
                    const startDate = moment().subtract(10, 'days').startOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
                    const endDate = moment().endOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
                    let productData = await models.orderItems.findAll({
                        attributes: [
                            'name',
                            [Sequelize.fn('COUNT', Sequelize.col('name')), 'count']
                        ],
                        where: { createdAt: { [Op.between]: [startDate, endDate] }, storeId: { [Op.in]: storeIdsArray } },
                        group: ['name'],
                        having: Sequelize.where(Sequelize.fn('COUNT', Sequelize.col('name')), { [Op.gt]: 1 }),
                        order: [[Sequelize.fn('COUNT', Sequelize.col('name')), 'DESC']],
                        limit: 20
                    });

                    if (productData.length > 0) {
                        if (productData.length > 0) {
                            await models.masterProducts.update({
                                bestSellers: 'no'
                            }, { where: { clientId: brandList[i].id, bestSellers: 'yes' } });
                            let productTitleArr = productData.map(product => product.name);
                            await models.masterProducts.update({
                                bestSellers: 'yes'
                            }, { where: { clientId: brandList[i].id, title: { [Op.in]: productTitleArr } } });
                        }
                    }
                }
            }
            return;
        }
    } catch (error) {
        await log.errorInformationLog(error, 'masterCategoryController/updateBestSellingProduct');
    }
};


async function urbanPiperMenuSync(clientId) {
    try {
        let storeDetails = await models.stores.findAll({
            attributes: ['id', 'refId', 'clientId'],
            where: {
                clientId: clientId,
                status: { [Op.ne]: "Archive" },
                menuSyncSatus: 'Inprogress',
            },
            order: [['id', 'DESC']]
        });
        if (storeDetails && storeDetails.length > 0) {
            for (let k = 0; k < storeDetails.length; k++) {
                let fileName = `${storeDetails[k].refId}.json`;
                let jsonData = await getJsonData(fileName);
                if (jsonData && jsonData.menu) {
                    await ubPiperMenuSync.menuSync(jsonData.bill_components, jsonData.menu, storeDetails[k]);
                }
            }
        }
    } catch (error) {
        await log.errorInformationLog(error, 'masterCategoryController/updateBestSellingProduct');
    }
};

async function statusChange() {
    var categoryDetails = await models.categories.findAll({
        attributes: [
            [Sequelize.fn('ANY_VALUE', Sequelize.col('id')), 'id'],
            [Sequelize.fn('ANY_VALUE', Sequelize.col('title')), 'title'],
            [Sequelize.fn('ANY_VALUE', Sequelize.col('storeId')), 'storeId']
        ],
        group: ['title'],
        where: {
            status: 'Yes'
        }
    });
    var masterCategoryDetails = await models.masterCategories.findAll({ attributes: ['id', 'title'], where: { status: 'Yes' } });
    if (masterCategoryDetails.length > 0 && categoryDetails.length > 0) {
        let categoryTitles = [];
        for (var k = 0; k < categoryDetails.length; k++) {
            var storeDetails = await models.stores.findOne({ attributes: ['id', 'status'], where: { id: categoryDetails[k].storeId } });
            if (storeDetails && storeDetails.status == 'Yes') {
                categoryTitles.push(categoryDetails[k].title)
            }
        }
        var masterCategoryTitles = masterCategoryDetails.map(data => data.title);
        // Create sets from arrays
        let set1 = new Set(masterCategoryTitles);
        let set2 = new Set(categoryTitles);

        // Find elements that exist in set1 but not in set2
        let difference = new Set([...set1].filter(x => !set2.has(x)));

        // Convert the set back to an array
        let result = [...difference];
        await models.masterProducts.update({ status: 'inactive' }, { where: { id: { [Op.ne]: null } } });
        if (result) {
            await models.masterCategories.update({ status: 'No' }, { where: { title: { [Op.in]: result } } });
        }
        return;
    }
};

async function masterProductCreateUpdate(items, catId, clientId, visibility = 'Catalog') {
    var masterProduct = await models.masterProducts.findOne({ attributes: ['id', 'refId', 'merchantRefId', 'sku'], where: { title: items.title, clientId: clientId } });
    if (masterProduct) {
        await models.masterProducts.update({
            merchantRefId: items.merchantRefId,
            title: items.title,
            status: 'active',
            description: items.description,
            foodType: items.foodType,
            categoryRefId: items.categoryRefId,
            canonicalId: items.canonicalId,
            vegOnly: items.vegOnly,
            inStock: items.inStock,
            imageUrl: items.upImageUrl,
            visibility: visibility,
            isAddon: items.isAddon,
            price: items.price,
            taxIds: items.taxIds,
            chargeIds: items.chargeIds
        }, { where: { id: masterProduct.id } }).then(async function (pcheck) {
            if (pcheck) {
                if (catId) {
                    await masterProductCategoryCreate(catId, masterProduct.id, clientId);
                }
            } else {
                req.flash("errors", "Something Worng! Please try again.");
                return res.redirect("back");
            }
        });

    } else {
        await models.masterProducts.create({
            refId: items.refId,
            merchantRefId: items.merchantRefId,
            clientId: clientId,
            title: items.title,
            status: 'active',
            description: items.description,
            foodType: items.foodType,
            categoryRefId: items.categoryRefId,
            canonicalId: items.canonicalId,
            imageUrl: items.upImageUrl,
            vegOnly: items.vegOnly,
            inStock: items.inStock,
            visibility: items.visibility,
            isAddon: items.isAddon,
            price: items.price,
            taxIds: items.taxIds,
            chargeIds: items.chargeIds
        }).then(async function (pcheck) {
            if (pcheck) {
                if (catId) {
                    await masterProductCategoryCreate(catId, pcheck.id, clientId);
                }
            }

        });
    }
    return;
};

async function masterProductCategoryCreate(catid, productId, clientId) {
    var chargedetails = await models.masterProductCategory.findOne({ attributes: ['categoryId', 'productId'], where: { productId: productId, categoryId: catid } });
    if (!chargedetails) {
        await models.masterProductCategory.create({
            clientId: clientId,
            categoryId: catid,
            productId: productId
        })
    }
};

async function getJsonData(fileName) {
    const filePath = path.join(__dirname, '../public/storeWiseMenu/', fileName);
    let jsonData = '';
    try {
        const data = fs.readFileSync(filePath, 'utf8'); // Synchronously read the file
        jsonData = JSON.parse(data); // Parse JSON data
    } catch (err) {
        console.error('Error reading the file:', err);
        jsonData = null; // Return null or handle the error gracefully
    }
    return jsonData;
}

module.exports = {
    categoryDataSync,
    updateBestSellingProduct,
    urbanPiperMenuSync
};