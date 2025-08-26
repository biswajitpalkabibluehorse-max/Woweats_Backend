const models = require('../../models/index');
var multiparty = require('multiparty');
var helper = require('../../helpers/helper_functions');
// const adminRolePermission = require("../../helpers/adminRolePermission");
const Sequelize = require("sequelize");
var fs = require('file-system');
var formidable = require('formidable');
const Op = Sequelize.Op
var imageHelper = require("../../helpers/uploadImage");
const log = require("../../helpers/logErrorData");
const path = require("path")

const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';
        let appOffer = await models.appOffer.findAll({
            attributes: ['id','image','brandId','city','userType','status'], order: [[column, order]], where: {
                [Op.or]: [
                    { city: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }, limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.appOffer.count({
            where: {
                [Op.or]: [
                    { city: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }
        });

        let itemArr = [];
        if (appOffer && appOffer.length > 0) {
            for (var i = 0; i < appOffer.length; i++) {

                itemArr.push({
                    "id": appOffer[i].id,
                    "image": appOffer[i].image,
                    "brandId": appOffer[i].brandId,
                    "city": appOffer[i].city,
                    "userType": appOffer[i].userType,
                    "status": appOffer[i].status
                })
            }
        }
        let pageCount = Math.ceil(listCount / pageSize);
        if (appOffer) {
            return res.render('admin/appOffer/list', {
                title: 'App Offer List',
                arrData: itemArr,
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
            return res.render('admin/appOffer/list', {
                title: 'App Offer List',
                arrData: '',
                messages: req.flash('info'),
                errors: req.flash('errors'),
                helper: helper
            });
        }
    } catch (error) {

    }
};

const view = async (req, res) => {
    try {
        const id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pagesize) || 10;

        // Fetch active brands
        const brand = await models.client.findAll({
            attributes: ['id', 'name'],
            where: { status: 'active' }
        });

        // Fetch distinct cities
        const city = await models.stores.findAll({
            attributes: [[Sequelize.fn('DISTINCT', Sequelize.col('city')), 'city']],
            where: { status: 'Yes' }
        });

        // If no id is provided, render the form with blank data
        if (!id) {
            return res.render('admin/appOffer/addedit', {
                title: 'App Offer screen',
                arrData: '',
                brand,
                selectedBrand: '',
                city,
                selectedCity: '',
                helper,
                currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        }

        // Fetch app offer details based on the provided id
        const appOffer = await models.appOffer.findOne({
            attributes: ['id', 'image', 'brandId', 'city','page', 'userType', 'status'],
            where: { id }
        });

        if (!appOffer) {
            req.flash('errors', 'App Offer not found');
            return res.redirect('back');
        }

        // Process selected brandIds and cities (split by comma for multiple selections)
        const selectedBrand = appOffer.brandId ? appOffer.brandId.split(',') : [];
        const selectedCity = appOffer.city ? appOffer.city.split(',') : [];

        // Render the form with app offer details
        return res.render('admin/appOffer/addedit', {
            title: 'App Offer screen',
            arrData: appOffer,
            brand,
            selectedBrand,
            city,
            selectedCity,
            helper,
            currentPage,
            messages: req.flash('info'),
            errors: req.flash('errors')
        });

    } catch (error) {
        console.error('Error in appOfferController/view:', error);
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};


const addOrUpdate = async (req, res) => {
    const sessionUserId = req.session.user.id;
    const role = req.session.role;
    const pageSize = parseInt(req.query.pagesize) || 10;

    try {  
        const form = new multiparty.Form();
        form.parse(req, async (err, fields, files) => {
            if (err) {
                req.flash('errors', 'Error processing the form');
                return res.redirect('back');
            }

            const id = fields.updateId ? fields.updateId[0] : null;
            const currentPage = id ? fields.currentPage[0] : 1;
            let finalImage = '';

            // Handle image upload if a new image is provided
            if (files.image && files.image[0] && files.image[0].originalFilename) {
                const ImageName = Date.now() + "_" + files.image[0].originalFilename;
                const ImageExt = ImageName.split('.').pop();
                finalImage = Date.now() + "." + ImageExt;

                await helper.createDirectory('public/admin/appOffer/');
                const tempPath = files.image[0].path;
                await helper.uploadAppOfferImage(tempPath, finalImage);
            }

            // Ensure `brand` is an array and join it as a comma-separated string
            const brandIds = Array.isArray(fields.brand) ? fields.brand.join(',') : fields.brand;
            const cityNames = Array.isArray(fields.city) ? fields.city.join(',') : fields.city; // Join selected cities

            if (!id) {
                // Create new App Offer
                try {
                    const newOffer = await models.appOffer.create({
                        brandId: brandIds,  // Store as a comma-separated string
                        city: cityNames,     // Save cities as a comma-separated string
                        page: fields.page ? fields.page[0] : '',
                        userType: fields.userType ? fields.userType[0] : '',
                        status: fields.status ? fields.status[0] : '',
                        createdAt: new Date(),
                        createdBy: sessionUserId,
                        image: finalImage || null,
                    });

                    req.flash('info', 'Successfully created app offer');
                    return res.redirect('/admin/appOffer/list/1');
                } catch (error) {
                    console.error("Error creating app offer:", error);
                    req.flash('errors', 'Something went wrong');
                    return res.redirect('back');
                }
            } else {
                // Update existing App Offer
                try {
                    const oldOffer = await models.appOffer.findOne({ attributes: ['image'], where: { id } });
                    if (!oldOffer) {
                        req.flash('errors', 'App Offer not found');
                        return res.redirect('back');
                    }

                    const updatedOffer = await models.appOffer.update({
                        brandId: brandIds,  // Store as a comma-separated string
                        city: cityNames,     // Save cities as a comma-separated string
                        page: fields.page ? fields.page[0] : '',
                        userType: fields.userType ? fields.userType[0] : '',
                        status: fields.status ? fields.status[0] : '',
                        image: finalImage || oldOffer.image,  // Keep old image if new one is not provided
                        updatedAt: new Date(),
                        updatedBy: sessionUserId
                    }, { where: { id } });

                    req.flash('info', 'Successfully updated app offer');
                    return res.redirect(`/admin/appOffer/list/${currentPage}?pagesize=${pageSize}`);
                } catch (error) {
                    console.error("Error updating app offer:", error);
                    req.flash('errors', 'Something went wrong');
                    return res.redirect('back');
                }
            }
        });

    } catch (error) {
        console.error('Error in appOfferController/addOrUpdate:', error);
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};


const deleteAppOffer = async (req, res) => {
    var id = req.body.id;
    await models.appOffer.destroy({
        where: { id: id },
    }).then((affected_rows) => {
        if (affected_rows > 0) {
            return res.status(200).send({ "success": true, "message": "app offer deleted successfully!" });
        } else {
            return res.status(200).send({ "success": false, "message": "Failed to delete app offer !" });
        }
    }).catch((error) => {
        return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
    });
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteAppOffer,
};
