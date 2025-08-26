const models = require('../../models/index');
var multiparty = require('multiparty');
var helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
// const adminRolePermission = require("../../helpers/adminRolePermission");
const log = require("../../helpers/logErrorData");

const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';
        let recomendedProductList = await models.recomendedProduct.findAll({
            attributes: ['id', 'title', 'sequence', 'appImage', 'status'], order: [[column, order]],
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            },
            limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.recomendedProduct.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);
        if (recomendedProductList) {
            return res.render('admin/recomendedProduct/list', {
                title: 'Recomended ProductList List',
                arrData: recomendedProductList,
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
            return res.render('admin/recomendedProduct/list', {
                title: 'Recomended Product List',
                arrData: [],
                messages: req.flash('info'),
                errors: req.flash('errors'),
                helper: helper
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'recomendedProductController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        let id = req.params.id;

        if (!id) {
            return res.render('admin/recomendedProduct/addedit', {
                title: 'Add Recomended Product',
                arrData: '',
                helper: helper,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            let recomendedProduct = await models.recomendedProduct.findOne({ where: { id: id } });
            if (recomendedProduct) {
                return res.render('admin/recomendedProduct/addedit', {
                    title: 'Edit Recomended Product ',
                    arrData: recomendedProduct,
                    helper: helper,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            }
        }
    } catch {
        await log.errorInformationLog(error, 'recomendedProductController/view');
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
            let title = fields.title[0];
            let sequence = fields.sequence[0];
            let inStock = fields.inStock[0] == 'yes' ? 1 : 0;
            let shortDescription = fields.shortDescription[0];
            let description = fields.description[0];
            let vegOnly = fields.vegOnly[0];
            let price = fields.price[0];
            let specialPrice = fields.specialPrice[0] != '' ? fields.specialPrice[0] : null;
            let specialPriceFrom = fields.specialPriceFrom[0] != '' ? fields.specialPriceFrom[0] : null;
            let specialPriceTo = fields.specialPriceTo[0] != '' ? fields.specialPriceTo[0] : null;
            let bestSellers = fields.bestSellers ? fields.bestSellers[0] : 'no';
            let newArrivals = fields.newArrivals ? fields.newArrivals[0] : 'no';
            let spicey = fields.spicey ? fields.spicey[0] : 'no';
            let featured = fields.featured ? fields.featured[0] : 'no';
            let isAddon = fields.isAddon ? fields.isAddon[0] : 'no';
            let status = fields.status[0]
            if (!id) {
                if (title != '' && sequence != '' && status != '') {
                    await models.recomendedProduct.create({
                        title: title,
                        slug: title,
                        sequence: sequence,
                        inStock: inStock,
                        shortDescription: shortDescription,
                        description: description,
                        vegOnly: vegOnly,
                        price: price,
                        specialPrice: specialPrice,
                        specialPriceFrom: specialPriceFrom,
                        specialPriceTo: specialPriceTo,
                        bestSellers: bestSellers,
                        newArrivals: newArrivals,
                        spicey: spicey,
                        featured: featured,
                        isAddon: isAddon,
                        status: status,
                        createdBy: sessionUserId,
                    }).then(async (value) => {
                        if (value) {
                            if (files.webImage[0].originalFilename != '' && files.webImage[0].originalFilename != null) {
                                let recomendedProductImage = Date.now() + files.webImage[0].originalFilename;
                                let ImageExt = recomendedProductImage.split('.').pop();
                                let recomendedProductImageWithEXT = Date.now() + files.webImage[0] + "." + ImageExt;
                                var userFinalwebImage = recomendedProductImageWithEXT.replace("[object Object]", "");
                                await helper.createDirectory('public/admin/recomendedProduct/');
                                let tempPath = files.webImage[0].path;
                                let fileName = userFinalwebImage;
                                let targetPath = fileName;
                                await helper.uploadRecomendedProductImageFiles(tempPath, targetPath);
                            }
                            if (files.appImage[0].originalFilename != '' && files.appImage[0].originalFilename != null) {
                                let recomendedProductappImage = Date.now() + files.appImage[0].originalFilename;
                                let ImageExt = recomendedProductappImage.split('.').pop();
                                let recomendedProductappImageWithEXT = Date.now() + files.appImage[0] + "." + ImageExt;
                                var userFinalappImage = recomendedProductappImageWithEXT.replace("[object Object]", "");
                                await helper.createDirectory('public/admin/recomendedProduct/');
                                let tempPath = files.appImage[0].path;
                                let fileName1 = userFinalappImage;
                                let targetPath = fileName1;
                                await helper.uploadRecomendedProductImageFiles(tempPath, targetPath);
                            }
                            await models.recomendedProduct.update({
                                webImage: userFinalwebImage,
                                appImage: userFinalappImage
                            }, { where: { id: value.id } }).then(function (val) {

                                if (val) {
                                    req.flash('info', 'Successfully recomended product created');
                                    return res.redirect('/admin/recomendedProduct/list/1');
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
                if (title != '' && sequence != '' && status != '') {
                    let recomendedProductImageList = await models.recomendedProduct.findOne({ attributes: ['webImage', 'appImage'], where: { id: id } });
                    if (files.webImage[0].originalFilename != '' && files.webImage[0].originalFilename != null) {
                        let recomendedProductImage = Date.now() + files.webImage[0].originalFilename;
                        let ImageExt = recomendedProductImage.split('.').pop();
                        let recomendedProductImageWithEXT = Date.now() + files.webImage[0] + "." + ImageExt;
                        var userFinalwebImage = recomendedProductImageWithEXT.replace("[object Object]", "");
                        await helper.createDirectory('public/admin/recomendedProduct/');
                        let tempPath = files.webImage[0].path;
                        let fileName = userFinalwebImage;
                        let targetPath = fileName;
                        await helper.uploadRecomendedProductImageFiles(tempPath, targetPath);
                    }
                    if (files.appImage[0].originalFilename != '' && files.appImage[0].originalFilename != null) {
                        let recomendedProductappImage = Date.now() + files.appImage[0].originalFilename;
                        let ImageExt = recomendedProductappImage.split('.').pop();
                        let recomendedProductappImageWithEXT = Date.now() + files.appImage[0] + "." + ImageExt;
                        var userFinalappImage = recomendedProductappImageWithEXT.replace("[object Object]", "");
                        await helper.createDirectory('public/admin/recomendedProduct/');
                        let tempPath = files.appImage[0].path;
                        let fileName1 = userFinalappImage;
                        let targetPath = fileName1;
                        await helper.uploadRecomendedProductImageFiles(tempPath, targetPath);
                    }
                    let oldWebImage = recomendedProductImageList.webImage
                    let oldAppImage = recomendedProductImageList.appImage
                    await models.recomendedProduct.update({
                        title: title,
                        slug: title,
                        sequence: sequence,
                        inStock: inStock,
                        shortDescription: shortDescription,
                        description: description,
                        vegOnly: vegOnly,
                        price: price,
                        specialPrice: specialPrice,
                        specialPriceFrom: specialPriceFrom,
                        specialPriceTo: specialPriceTo,
                        bestSellers: bestSellers,
                        newArrivals: newArrivals,
                        spicey: spicey,
                        featured: featured,
                        isAddon: isAddon,
                        status: status,
                        updatedBy: sessionUserId,
                        webImage: userFinalwebImage ? userFinalwebImage : oldWebImage,
                        appImage: userFinalappImage ? userFinalappImage : oldAppImage
                    },
                        { where: { id: id } }).then((value) => {
                            if (value) {
                                req.flash('info', 'Successfully recomendedProduct updated');
                                return res.redirect('/admin/recomendedProduct/list/1');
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
        await log.errorInformationLog(error, 'recomendedProductController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const deleteProduct = async (req, res) => {
    try {
        const role = req.session.role;        
            var id = req.body.id;
            models.recomendedProduct.destroy({
                where: { id: id },
            }).then((affected_rows) => {
                if (affected_rows > 0) {
                    return res.status(200).send({ "success": true, "message": "Recomended Product  deleted successfully!" });
                } else {
                    return res.status(200).send({ "success": false, "message": "Failed to delete Recomended Product !" });
                }
            }).catch((error) => {
                return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
            });

    } catch (error) {
        await log.errorInformationLog(error, 'recomendedProductController/delete');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteProduct
};