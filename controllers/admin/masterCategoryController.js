const models = require('../../models/index');
const multiparty = require('multiparty');
const helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const slugify = require("../../helpers/slugify");
// const adminRolePermission = require("../../helpers/adminRolePermission");
const log = require("../../helpers/logErrorData");
var imageHelper = require("../../helpers/uploadImage");

const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'ASC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let searchText = req.query.searchText ? req.query.searchText : '';

        let orderByDate = 'ASC';
        if (column == 'id') {
            orderByDate = 'DESC';
        }

        const role = req.session.role;
        
            let categoryList = await models.masterCategories.findAll({
                where: {
                    [Op.or]: [
                        { title: { [Op.like]: `%${searchText}%` } }
                    ]
                },
                order: [[column, orderByDate]],
                limit: pageSize,
                offset: (page - 1) * pageSize
            });

            let listCount = await models.masterCategories.count({
                where: {
                    [Op.or]: [
                        { title: { [Op.like]: `%${searchText}%` } }
                    ]
                }
            });

            let itemArr = [];
            if (categoryList && categoryList.length > 0) {
                for (let i = 0; i < categoryList.length; i++) {
                    let brandDet = '';
                    if (categoryList[i].brandId != null && categoryList[i].brandId != '') {
                        brandDet = await models.client.findOne({
                            attributes: ['name'],
                            where: { id: categoryList[i].brandId }
                        });
                    }

                    let newS3MobileImageUrl = '';
                    let mobileImage = '';
                    if (categoryList[i].newS3MobileImage) {
                        newS3MobileImageUrl = await imageHelper.getUrl(categoryList[i].newS3MobileImage);
                        if (newS3MobileImageUrl) {
                            mobileImage = newS3MobileImageUrl;
                        }
                    } else if (categoryList[i].mobileImage) {
                        mobileImage = categoryList[i].mobileImage + '?format=auto&width=300';
                    }

                    itemArr.push({
                        "id": categoryList[i].id,
                        "brandName": (brandDet && brandDet.name) ? brandDet.name : '',
                        "title": categoryList[i].title,
                        "mobileImage": mobileImage,
                        "position": categoryList[i].position
                    });
                }
                console.log(JSON.stringify(itemArr));
            }

            let pageCount = Math.ceil(listCount / pageSize);

            return res.render('admin/masterCategory/list', {
                title: 'Category List',
                arrData: itemArr,
                listCount: listCount,
                pageCount: pageCount,
                columnName: column,
                orderType: order,
                searchItem: searchText,
                pageSize: pageSize,
                role: role,
                currentPage: parseInt(page),
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
    } catch (error) {
        await log.errorInformationLog(error, 'masterCategoryController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    let id = req.params.id;
    var currPage = req.query.currentPage ? req.query.currentPage : 0;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;
    const brand = await models.client.findAll({
        attributes: ['id', 'name'],
        where: { status: 'active' }
    });
    try {
        if (!id) {
            return res.render('admin/masterCategory/addedit', {
                title: 'Add Category',
                arrData: '',
                helper: helper,
                pageSize: limit,
                currentPage: currPage,
                brand: brand,
                selectedBrand: '',
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            let categoryDetails = models.masterCategories.findOne({
                where: {
                    id: id
                }
            }).then(async function (categories) {
                if (categories) {
                    var dataArr = [];
                    var newS3MobileImageUrl = '';
                    var mobileImage = '';
                    if (categories.newS3MobileImage != '' && categories.newS3MobileImage != null) {
                        newS3MobileImageUrl = await imageHelper.getUrl(categories.newS3MobileImage);
                        if (newS3MobileImageUrl != '') {
                            mobileImage = newS3MobileImageUrl;
                        } else {
                            mobileImage = (categories.mobileImage != '' && categories.mobileImage != null) ? categories.mobileImage + '?format=auto&width=300' : '';
                        }
                    } else if (categories.mobileImage != '' && categories.mobileImage != null) {
                        mobileImage = categories.mobileImage + '?format=auto&width=300';
                    }

                    var newS3LogoImageUrl = '';
                    var logoImage = '';
                    if (categories.newS3LogoImage != '' && categories.newS3LogoImage != null) {
                        newS3LogoImageUrl = await imageHelper.getUrl(categories.newS3LogoImage);
                        if (newS3LogoImageUrl != '') {
                            logoImage = newS3LogoImageUrl;
                        } else {
                            logoImage = (categories.image1 != '' && categories.image1 != null) ? categories.image1 + '?format=auto&width=300' : '';
                        }
                    } else if (categories.image1 != '' && categories.image1 != null) {
                        logoImage = categories.image1 + '?format=auto&width=300';
                    }

                    var newS3Image2Url = '';
                    var newS3HomePageImage = '';
                    if (categories.newS3HomePageImage != '' && categories.newS3HomePageImage != null) {
                        newS3Image2Url = await imageHelper.getUrl(categories.newS3HomePageImage);
                        if (newS3Image2Url != '') {
                            newS3HomePageImage = newS3Image2Url;
                        } else {
                            newS3HomePageImage = (categories.newS3HomePageImage != '' && categories.newS3HomePageImage != null) ? categories.newS3HomePageImage + '?format=auto&width=300' : '';
                        }
                    } else if (categories.newS3HomePageImage != '' && categories.newS3HomePageImage != null) {
                        newS3HomePageImage = categories.newS3HomePageImage + '?format=auto&width=300';
                    }
                    dataArr.push({
                        "id": categories.id,
                        "title": categories.title,
                        "label": categories.label,
                        "mobileImage": mobileImage,
                        "image1": logoImage,
                        "image2": newS3HomePageImage,
                        "status": categories.status,
                        "brandId": categories.brandId,
                        "position": categories.position,
                        "metaTitle": categories.metaTitle,
                        "metaKey": categories.metaKey,
                        "metaDescription": categories.metaDescription,
                    })
                    return res.render('admin/masterCategory/addedit', {
                        title: 'Edit Category',
                        arrData: dataArr.length > 0 ? dataArr[0] : [],
                        helper: helper,
                        pageSize: limit,
                        currentPage: currPage,
                        brand: brand,
                        messages: req.flash('info'),
                        errors: req.flash('errors')
                    });
                }
            });
        }

    } catch (error) {
        await log.errorInformationLog(error, 'masterCategoryController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    let sessionUserId = req.session.user.id;
    var currPage = req.query.currentPage ? req.query.currentPage : 0;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;
    try {
        const role = req.session.role;        
            let form = new multiparty.Form();
            form.parse(req, async function (err, fields, files) {
                const id = fields.updateId[0] || null
                const title = fields.title[0] || null
                const label = fields.label[0] || null
                const position = fields.position[0] || null
                const metaTitle = fields.metaTitle[0] || null
                const metaKey = fields.metaKey[0] || null
                const metaDescription = fields.metaDescription[0] || null
                const status = fields.status[0] || null
                const brandId = fields.brand[0];

                let mobileImageName = `MasterCategory/category${id}_mob.jpg`;
                let logoImageName = `MasterCategory/category${id}_logo.jpg`;
                let homePageImageName = `MasterCategory/category${id}_home.jpg`;

                if (!id) {
                    const slugName = slugify(title);
                    const categories = await models.masterCategories.create({
                        title: title,
                        label: label,
                        slug: slugName,
                        position: position,
                        status: status,
                        metaTitle: metaTitle,
                        metaKey: metaKey,
                        brandId: brandId,
                        metaDescription: metaDescription,
                        createdBy: sessionUserId
                    }).then(async function (value) {
                        if (value) {
                            if (files.mobileImage[0].originalFilename != '' && files.mobileImage[0].originalFilename != null) {
                                let uploadMobileImageResponse = await imageHelper.awsImageUpload(files.mobileImage[0], mobileImageName);
                                if (uploadMobileImageResponse == true) {
                                    await models.masterCategories.update({
                                        newS3MobileImage: mobileImageName,
                                    }, { where: { id: value.id } });
                                }
                            }
                            if (files.logo[0].originalFilename != '' && files.logo[0].originalFilename != null) {
                                let uploadLogoImageResponse = await imageHelper.awsImageUpload(files.logo[0], logoImageName);
                                if (uploadLogoImageResponse == true) {
                                    await models.masterCategories.update({
                                        newS3LogoImage: logoImageName,
                                    }, { where: { id: value.id } });
                                }
                            }

                            if (files.homePageImage[0].originalFilename != '' && files.homePageImage[0].originalFilename != null) {
                                let uploadHomeImageResponse = await imageHelper.awsImageUpload(files.homePageImage[0], homePageImageName);
                                if (uploadHomeImageResponse == true) {
                                    await models.masterCategories.update({
                                        newS3LogoImage: homePageImageName,
                                    }, { where: { id: value.id } });
                                }
                            }
                            req.flash('info', 'Successfully our master category created');
                            return res.redirect(`/admin/masterCategory/list/${currPage}?pageSize=${limit}`);
                        } else {
                            req.flash('info', 'Successfully our master category created');
                            return res.redirect(`/admin/masterCategory/list/${currPage}?pageSize=${limit}`);
                        }
                    });
                } else {
                    let uploadMobileImageResponse = false;
                    let uploadLogoImageResponse = false;
                    let uploadHomeImageResponse = false;
                    let CatImage = await models.masterCategories.findOne({ attributes: ['newS3LogoImage', 'newS3MobileImage', 'newS3HomePageImage'], where: { id: id } });
                    if (files.mobileImage[0].originalFilename != '' && files.mobileImage[0].originalFilename != null) {
                        uploadMobileImageResponse = await imageHelper.awsImageUpload(files.mobileImage[0], mobileImageName);
                    }
                    if (files.logo[0].originalFilename != '' && files.logo[0].originalFilename != null) {
                        uploadLogoImageResponse = await imageHelper.awsImageUpload(files.logo[0], logoImageName);
                    }
                    if (files.homePageImage[0].originalFilename != '' && files.homePageImage[0].originalFilename != null) {
                        uploadHomeImageResponse = await imageHelper.awsImageUpload(files.homePageImage[0], homePageImageName);
                    }
                    let oldLogoImageUrl = CatImage.newS3LogoImage;
                    let oldMobileImageUrl = CatImage.newS3MobileImage;
                    let oldHomeImageUrl = CatImage.newS3HomePageImage;
                    const categories = await models.masterCategories.update({
                        title: title,
                        label: label,
                        position: position,
                        metaTitle: metaTitle,
                        metaKey: metaKey,
                        brandId: brandId,
                        metaDescription: metaDescription,
                        newS3MobileImage: uploadMobileImageResponse == true ? mobileImageName : oldMobileImageUrl,
                        newS3LogoImage: uploadLogoImageResponse == true ? logoImageName : oldLogoImageUrl,
                        newS3HomePageImage: uploadHomeImageResponse == true ? homePageImageName : oldHomeImageUrl,
                        status: status,
                        createdBy: sessionUserId
                    }, { where: { id: id } }).then(async function (value) {
                        if (value) {
                            req.flash('info', 'Successfully our master category updated');
                            return res.redirect(`/admin/masterCategory/list/${currPage}?pageSize=${limit}`);
                        }
                    }).catch(function (error) {
                        console.log(error);
                        req.flash('errors', 'Somethings went wrong');
                    });
                }
            });

    } catch (error) {
        await log.errorInformationLog(error, 'masterCategoryController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const deleteMasterCategory = async (req, res) => {
    try {
        const role = req.session.role;        
            var id = req.body.id;
            await models.masterCategories.destroy({
                where: { id: id },
            }).then((affected_rows) => {
                if (affected_rows > 0) {
                    return res.status(200).send({ "success": true, "message": "Master Categories  deleted successfully!" });
                } else {
                    return res.status(200).send({ "success": false, "message": "Failed to delete Master Categories !" });
                }
            }).catch((error) => {
                return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
            });

    } catch (error) {
        await log.errorInformationLog(error, 'masterCategoryController/delete');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteMasterCategory
};