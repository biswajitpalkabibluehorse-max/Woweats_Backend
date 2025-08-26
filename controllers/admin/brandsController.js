var models = require('../../models');
var flash = require('connect-flash');
var multiparty = require('multiparty');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const helper = require('../../helpers/helper_functions');
// const adminRolePermission = require("../../helpers/adminRolePermission");
const log = require("../../helpers/logErrorData");
var imageHelper = require("../../helpers/uploadImage");

exports.list = async (req, res) => {
    try {
        const role = req.session.role;
        
            let column = req.query.column || 'id';
            let order = req.query.order || 'ASC';
            let pagesizes = req.query.pagesize || 10;
            let pageSize = parseInt(pagesizes);
            let page = req.params.page || 1;
            let search = req.query.searchText ? req.query.searchText : '';

            let orderByData = 'ASC'
            if (column == 'id') {
                orderByData = 'DESC'
            }

            let brandList = await models.client.findAll({
                order: [[column, orderByData]], where: {
                    status: { [Op.ne]: 'archive' }, [Op.or]: [
                        { name: { [Op.like]: `%${search}%` } },
                        { email: { [Op.like]: `%${search}%` } },
                        { status: { [Op.like]: `%${search}%` } },
                    ]
                }, limit: pageSize, offset: (page - 1) * pageSize
            });

            let listCount = await models.client.count({
                where: {
                    status: { [Op.ne]: 'archive' }, [Op.or]: [
                        { name: { [Op.like]: `%${search}%` } },
                        { email: { [Op.like]: `%${search}%` } },
                        { status: { [Op.like]: `%${search}%` } },
                    ]
                }
            });
            let itemArr = [];
            if (brandList && brandList.length > 0) {
                for (var i = 0; i < brandList.length; i++) {

                    var imageUrl = '';
                    var image = '';
                    if (brandList[i].image != '' && brandList[i].image != null) {
                        imageUrl = await imageHelper.getUrl(brandList[i].image);
                        if (imageUrl) {
                            image = imageUrl;
                        }
                    }

                    itemArr.push({
                        "id": brandList[i].id,
                        "name": brandList[i].name,
                        "image": image,
                        "email": brandList[i].email,
                        "status": brandList[i].status
                    })
                }
            }
            let pageCount = Math.ceil(listCount / pageSize);
            if (brandList) {
                return res.render('admin/brands/list', {
                    title: 'Brand List',
                    arrData: itemArr,
                    listCount: listCount,
                    pageCount: pageCount,
                    columnName: column,
                    orderType: order,
                    searchItem: search,
                    pageSize: pageSize,
                    role:role,
                    currentPage: parseInt(page),
                    messages: req.flash("info"),
                    errors: req.flash("errors"),
                });
            } else {
                return res.render('admin/brands/list', {
                    title: 'Brand List',
                    arrData: '',
                    messages: req.flash("info"),
                    errors: req.flash("errors"),
                });
            }
    } catch (error) {
        await log.errorInformationLog(error, 'brandsController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

exports.view = async (req, res) => {
    try {
        var id = req.params.id;
        const role = req.session.role;

            if (!id) {
                return res.render('admin/brands/addedit', {
                    title: 'Add Brand',
                    arrData: '',
                    helper: helper,
                    role:role,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            } else {
                var brandDetails = await models.client.findOne({
                    where: { id: id }
                }).then(async (brand) => {
                    if (brand) {
                        var dataArr = [];
                        var imageUrl = '';
                        var image = '';
                        if (brand.image != '' && brand.image != null) {
                            imageUrl = await imageHelper.getUrl(brand.image);
                            if (imageUrl != '') {
                                image = imageUrl;
                            }
                        }

                        var image1Url = '';
                        var image1 = '';
                        if (brand.image1 != '' && brand.image1 != null) {
                            image1Url = await imageHelper.getUrl(brand.image1);
                            if (image1Url != '') {
                                image1 = image1Url;
                            }
                        }

                        var image2Url = '';
                        var image2 = '';
                        if (brand.image2 != '' && brand.image2 != null) {
                            image2Url = await imageHelper.getUrl(brand.image2);
                            if (image2Url != '') {
                                image2 = image2Url;
                            }
                        }
                        dataArr.push({
                            "id": brand.id,
                            "name": brand.name,
                            "image": image,
                            "image1": image1,
                            "image2": image2,
                            "email": brand.email,
                            "status": brand.status,
                            "sequence": brand.sequence,
                            "mobile": brand.mobile,
                            "description": brand.description,
                            "address": brand.address,
                            "moreInformation1": brand.moreInformation1,
                            "moreInformation2": brand.moreInformation2,
                            "foodPreparationTime": brand.foodPreparationTime,
                        })
                        if (brand) {
                            return res.render('admin/brands/addedit', {
                                title: 'Edit Brand',
                                arrData: dataArr.length > 0 ? dataArr[0] : [],
                                helper: helper,
                                role: role,
                                messages: req.flash('info'),
                                errors: req.flash('errors')
                            });
                        }
                    }
                });
            }
    } catch (error) {
        await log.errorInformationLog(error, 'brandsController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

exports.addOrUpdate = async (req, res, next) => {
    try {
        const sessionUserId = req.session.user.id;
        const role = req.session.role;
        
            var form = new multiparty.Form();
            form.parse(req, async (err, fields, files) => {

                var id = fields.updateId[0];
                let imageName = `Brand/brand${id}_img.jpg`;
                let image1Name = `Brand/brand${id}_img1.jpg`;
                let image2Name = `Brand/brand${id}_img2.jpg`;
                if (!id) {
                    await models.client.create({
                        name: fields.name[0],
                        email: fields.email[0],
                        mobile: fields.mobile[0],
                        address: fields.address[0],
                        description: fields.description[0],
                        moreInformation1: fields.moreInformation1[0],
                        moreInformation2: fields.moreInformation2[0],
                        sequence: fields.sequence[0],
                        foodPreparationTime: fields.foodPreparationTime[0],
                        status: fields.status[0],
                        createdAt: Date.now(),
                        createdBy: sessionUserId
                    }).then(async (value) => {
                        if (value) {
                            if (files.image[0].originalFilename != '' && files.image[0].originalFilename != null) {
                                let uploadimageResponse = await imageHelper.awsImageUpload(files.image[0], imageName);
                                if (uploadimageResponse == true) {
                                    await models.client.update({
                                        image: imageName,
                                    }, { where: { id: value.id } });
                                }
                            }

                            if (files.image1[0].originalFilename != '' && files.image1[0].originalFilename != null) {
                                let uploadimage1Response = await imageHelper.awsImageUpload(files.image1[0], image1Name);
                                if (uploadimage1Response == true) {
                                    await models.client.update({
                                        image1: image1Name,
                                    }, { where: { id: value.id } });
                                }
                            }

                            if (files.image2[0].originalFilename != '' && files.image2[0].originalFilename != null) {
                                let uploadimage2Response = await imageHelper.awsImageUpload(files.image2[0], image2Name);
                                if (uploadimage2Response == true) {
                                    await models.client.update({
                                        image2: image2Name,
                                    }, { where: { id: value.id } });
                                }
                            }

                            req.flash("info", "Successfully brand created");
                            res.redirect('/admin/brands/list/1');
                        } else {
                            req.flash('info', 'Successfully our brand created');
                            return res.redirect(`/admin/brands/list/1`);
                        }
                    });
                } else {
                    var clientOldImage = await models.client.findOne({ attributes: ['image', 'image1', 'image2'], where: { id: id } });
                    let uploadimageResponse = false;
                    let uploadimage1Response = false;
                    let uploadimage2Response = false;

                    if (files.image[0].originalFilename != '' && files.image[0].originalFilename != null) {
                        uploadimageResponse = await imageHelper.awsImageUpload(files.image[0], imageName);
                    }
                    if (files.image1[0].originalFilename != '' && files.image1[0].originalFilename != null) {
                        uploadimage1Response = await imageHelper.awsImageUpload(files.image1[0], image1Name);
                    }
                    if (files.image2[0].originalFilename != '' && files.image2[0].originalFilename != null) {
                        uploadimage2Response = await imageHelper.awsImageUpload(files.image2[0], image2Name);
                    }
                    let oldImageUrl = clientOldImage.image
                    let oldImage1Url = clientOldImage.image1
                    let oldImage2Url = clientOldImage.image2
                    await models.client.update({
                        name: fields.name[0],
                        email: fields.email[0],
                        mobile: fields.mobile[0],
                        address: fields.address[0],
                        description: fields.description[0],
                        moreInformation1: fields.moreInformation1[0],
                        moreInformation2: fields.moreInformation2[0],
                        sequence: fields.sequence[0],
                        status: fields.status[0],
                        foodPreparationTime: fields.foodPreparationTime[0],
                        image: uploadimageResponse == true ? imageName : oldImageUrl,
                        image1: uploadimage1Response == true ? image1Name : oldImage1Url,
                        image2: uploadimage2Response == true ? image2Name : oldImage2Url,
                        updatedAt: Date.now(),
                        updatedBy: sessionUserId
                    }, { where: { id: id } }).then(async (value) => {
                        if (value) {
                            req.flash("info", "Successfully brand updated");
                            res.redirect('/admin/brands/list/1');
                        }
                    }).catch(function (error) {
                        req.flash('errors', 'Somethings went wrong');
                    });
                }
            });
    } catch (error) {
        await log.errorInformationLog(error, 'brandsController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }

};

exports.deleteBrands = async (req, res) => {
    try {
        const role = req.session.role;        
            var id = req.body.id;
            await models.client.update({
                status: 'Archive',
            }, { where: { id: id } }).then(async function (value) {
                if (value) {
                    return res.status(200).send({ "success": true, "message": "Brand deleted successfully!" });
                } else {
                    return res.status(200).send({ "success": false, "message": "Failed to delete Brand!" });
                }
            });
    } catch (error) {
        await log.errorInformationLog(error, 'brandsController/delete');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};