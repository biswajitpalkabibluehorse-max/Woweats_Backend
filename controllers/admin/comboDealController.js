var models = require('../../models');
var flash = require('connect-flash');
var multiparty = require('multiparty');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const helper = require('../../helpers/helper_functions');
// const adminRolePermission = require("../../helpers/adminRolePermission");
const log = require("../../helpers/logErrorData");
var imageHelper = require("../../helpers/uploadImage");
const { page } = require('pdfkit');


const list = async (req, res) => {
    try {
        const role = req.session.role;       

        let column = req.query.column || 'id';
        let order = req.query.order || 'ASC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';

        let orderByData = 'ASC';
        if (column == 'id') {
            orderByData = 'DESC';
        }

        let comboDealList = await models.comboDeal.findAll({
            order: [[column, orderByData]],
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            },
            limit: pageSize,
            offset: (page - 1) * pageSize
        });

        let listCount = await models.comboDeal.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let itemArr = [];
        if (comboDealList && comboDealList.length > 0) {
            for (var i = 0; i < comboDealList.length; i++) {
                let brandDet = await models.client.findOne({ attributes: ['name'], where: { id: comboDealList[i].brandId } });
                var thumbnailImageUrl = '';
                var thumbnailImage = '';
                if (comboDealList[i].thumbnailImage != '' && comboDealList[i].thumbnailImage != null) {
                    thumbnailImageUrl = await imageHelper.getUrl(comboDealList[i].thumbnailImage);
                    if (thumbnailImageUrl) {
                        thumbnailImage = thumbnailImageUrl;
                    }
                } else if (comboDealList[i].thumbnailImage != '' && comboDealList[i].thumbnailImage != null) {
                    thumbnailImage = comboDealList[i].thumbnailImage + '?format=auto&width=300';
                }

                itemArr.push({
                    "id": comboDealList[i].id,
                    "title": comboDealList[i].title,
                    "brandName": brandDet.name,
                    "thumbnailImage": thumbnailImage,
                    "status": comboDealList[i].status
                })
            }
        }
        let pageCount = Math.ceil(listCount / pageSize);

        return res.render('admin/comboDeal/list', {
            title: 'Combo Deal List',
            arrData: itemArr || '',
            listCount: listCount,
            pageCount: pageCount,
            columnName: column,
            orderType: order,
            searchItem: search,
            pageSize: pageSize,
            role: role,
            currentPage: parseInt(page),
            messages: req.flash("info"),
            errors: req.flash("errors"),
        });

    } catch (error) {
        await log.errorInformationLog(error, 'comboDealController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        var id = req.params.id;
        const role = req.session.role;        
        const currentPage = parseInt(req.query.page) || 1;
        let pageSize = parseInt(req.query.pagesize) || 10;
       
        const brand = await models.client.findAll({
            attributes: ['id', 'name'],
            where: { status: 'active' }
        });

        if (!id) {
            return res.render('admin/comboDeal/addedit', {
                title: 'Add Combo Deal',
                arrData: '',
                helper: helper,
                brand: brand,
                comboDealImage: '',
                currentPage: currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            var comboDealDetails = await models.comboDeal.findOne({
                where: { id: id }
            }).then(async function (comboDeal) {
                if (comboDeal) {
                    var dataArr = [];
                    var thumbnailImageUrl = '';
                    var thumbnailImage = '';
                    if (comboDeal.thumbnailImage != '' && comboDeal.thumbnailImage != null) {
                        thumbnailImageUrl = await imageHelper.getUrl(comboDeal.thumbnailImage);
                        if (thumbnailImageUrl != '') {
                            thumbnailImage = thumbnailImageUrl;
                        }
                    }

                    dataArr.push({
                        "id": comboDeal.id,
                        "title": comboDeal.title,
                        "description": comboDeal.description,
                        "thumbnailImage": thumbnailImage,
                        "brandId": comboDeal.brandId,
                        "status": comboDeal.status,
                    })
                    const selectedBrand = await models.client.findAll({ attributes: ['id', 'name'], where: { status: 'active', id: comboDeal.brandId } })
                    const comboDealImage = await models.comboDealImages.findAll({
                        attributes: ['id', 'image'], where: { comboDealId: comboDeal.id }
                    })
                    var imageArr = [];
                    for (let i = 0; i < comboDealImage.length; i++) {
                        const element = comboDealImage[i];
                        if (element.image != null && element.image != '') {
                            var comboImageUrl = await imageHelper.getUrl(element.image);
                            if (comboImageUrl) {
                                imageArr.push({
                                    "id": element.id,
                                    "image": comboImageUrl
                                })
                            }
                        }
                    }

                    return res.render('admin/comboDeal/addedit', {
                        title: 'Edit Combo Deal',
                        arrData: dataArr.length > 0 ? dataArr[0] : [],
                        helper: helper,
                        brand: brand,
                        comboDealImage: imageArr,
                        selectedBrand: selectedBrand,
                        currentPage: currentPage,
                        messages: req.flash('info'),
                        errors: req.flash('errors')
                    });
                }
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'comboDealController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res, next) => {
    try {
        const sessionUserId = req.session.user.id;
        const role = req.session.role; 
        let pageSize = parseInt(req.query.pagesize) || 10;
        
        var form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            var id = fields.updateId[0];
            var brandId = (fields.brandId && fields.brandId[0] != null && fields.brandId[0] != '') ? fields.brandId[0] : null;
            var currentPage = 1;
            if (id) {
                currentPage = fields.currentPage
            }
            let thumbnailImageName = `ComboDeal/combodeal${id}_thumbnail.jpg`;
            if (!id) {

                await models.comboDeal.create({
                    title: fields.title[0],
                    description: fields.description[0],
                    brandId: brandId,
                    status: fields.status[0],
                    createdAt: Date.now(),
                    createdBy: sessionUserId
                }).then(async function (value) {
                    if (value) {
                        await addFile(req, value.id, files.image);
                        if (files.thumbnailImage[0].originalFilename != '' && files.thumbnailImage[0].originalFilename != null) {
                            let uploadthumbnailImageResponse = await imageHelper.awsImageUpload(files.thumbnailImage[0], thumbnailImageName);
                            if (uploadthumbnailImageResponse == true) {
                                await models.comboDeal.update({
                                    thumbnailImage: thumbnailImageName,
                                }, { where: { id: value.id } });
                            }
                        }

                        req.flash('info', 'Successfully our master category created');
                        return res.redirect(`/admin/comboDeal/list/1`);
                    } else {
                        req.flash('info', 'Successfully our master category created');
                        return res.redirect(`/admin/comboDeal/list/1`);
                    }

                }).catch(function (error) {
                    req.flash('errors', 'Somethings went wrong');
                });
            } else {
                let uploadthumbnailImageResponse = false;
                let comboDealImageList = await models.comboDeal.findOne({ attributes: ['thumbnailImage'], where: { id: id } });

                if (files.thumbnailImage[0].originalFilename != '' && files.thumbnailImage[0].originalFilename != null) {
                    uploadthumbnailImageResponse = await imageHelper.awsImageUpload(files.thumbnailImage[0], thumbnailImageName);
                }

                let oldThumbnailImage = comboDealImageList.thumbnailImage;

                await models.comboDeal.update({
                    title: fields.title[0],
                    description: fields.description[0],
                    brandId: brandId,
                    status: fields.status[0],
                    thumbnailImage: uploadthumbnailImageResponse == true ? thumbnailImageName : oldThumbnailImage,
                    updatedAt: Date.now(),
                    updatedBy: sessionUserId
                }, { where: { id: id } }).then(async function (value) {
                    if (value) {

                        if (files && files.image && files.image[0].originalFilename != '') {
                            await addFile(req, id, files.image);
                        }
                        req.flash("info", "Successfully combo deal updated");

                        res.redirect(`/admin/comboDeal/list/${currentPage}?pagesize=${pageSize}`);
                    }
                }).catch(function (error) {
                    req.flash('errors', 'Somethings went wrong');
                });
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'comboDealController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const deleteComboDeal = async (req, res) => {
    try {
        const role = req.session.role;
        
        const id = req.body.id;
        await models.comboDeal.destroy({ where: { id: id } })
            .then(async function (value) {
                if (value) {
                    return res.status(200).send({ "success": true, "message": "Combo deal deleted successfully!" });
                } else {
                    return res.status(200).send({ "success": false, "message": "Failed to delete combo deal!" });
                }
            });

    } catch (error) {
        await log.errorInformationLog(error, 'comboDealController/delete');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const removeImages = async (req, res) => {
    var comboDealId = req.params.comboDealId;
    var imgId = req.params.imgId;

    if (comboDealId != '' && imgId != '') {
        await models.comboDealImages.destroy({ where: { comboDealId: comboDealId, id: imgId } }).then(function (dst) {
            if (dst) {
                req.flash("info", "Image Successfully Removed");
                return res.redirect("/admin/comboDeal/view/" + comboDealId);
            } else {
                req.flash("errors", "Something Worng! Please try again.");
                return res.redirect("/admin/comboDeal/view/" + comboDealId);
            }
        })
    }
};

async function addFile(req, id, image) {
    for (let i = 0; i < image.length; i++) {
        const comboDealImage = image[i];
        const ImageName = `ComboDeal/Combodeal${id}_comboImage${i}.jpg`;
        if (comboDealImage.originalFilename && comboDealImage.originalFilename !== '') {
            let uploadImageResponse = await imageHelper.awsImageUpload(comboDealImage, ImageName);
            if (uploadImageResponse === true) {
                await models.comboDealImages.create(
                    {
                        image: ImageName,
                        comboDealId: id
                    },
                    { where: { comboDealId: id, } }
                );
            }
        }
    }
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteComboDeal,
    removeImages
};
