const models = require('../../models/index');
var multiparty = require('multiparty');
var helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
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
        let appLoader = await models.appLoader.findAll({
            attributes: ['id','image','duration','status'], order: [[column, order]], where: {
                [Op.or]: [
                    { image: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }, limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.appLoader.count({
            where: {
                [Op.or]: [
                    { image: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }
        });

        let itemArr = [];
        if (appLoader && appLoader.length > 0) {
            for (var i = 0; i < appLoader.length; i++) {

                itemArr.push({
                    "id": appLoader[i].id,
                    "image": appLoader[i].image,
                    "duration": appLoader[i].duration,
                    "status": appLoader[i].status
                })
            }
        }
        let pageCount = Math.ceil(listCount / pageSize);
        if (appLoader) {
            return res.render('admin/appLoader/list', {
                title: 'App Loader List',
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
            return res.render('admin/appLoader/list', {
                title: 'App Loader List',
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
        var id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        let pageSize = parseInt(req.query.pagesize) || 10;

        if (!id) {
            return res.render('admin/appLoader/addedit', {
                title: 'App Loader screen',
                arrData: '',
                helper: helper,
                currentPage: currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            var appLoaderDetails = models.appLoader.findOne({
                attributes: ['id', 'image','duration', 'status'],
                where: {
                    id: id,
                },
            }).then(async function (appLoader) {
                if (appLoader) {
                    return res.render('admin/appLoader/addedit', {
                        title: 'App Loader screen',
                        arrData: appLoader,
                        helper: helper,
                        currentPage: currentPage,
                        messages: req.flash('info'),
                        errors: req.flash('errors')
                    });
                }
            });
        }

    } catch (error) {
        console.log(error, 'appLoaderController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    try {
        const sessionUserId = req.session.user.id;
        const form = new multiparty.Form();

        form.parse(req, async (err, fields, files) => {
            if (err) {
                req.flash('errors', 'Error parsing form data');
                return res.redirect('back');
            }

            const id = fields.updateId?.[0];
            const duration = fields.duration?.[0]?.trim(); // Extract duration

            // Helper function to handle file upload
            const handleFileUpload = async (file) => {
                if (file?.originalFilename && file.originalFilename.trim() !== '') {
                    const splashImage = `loader.gif`; // Fixed file name
                    const uploadDirectory = 'public/admin/splashScreen/';
                    helper.createDirectory(uploadDirectory);
                    const tempPath = file.path;
                    const targetPath = path.join(splashImage);
                    await helper.uploadSplashFiles(tempPath, targetPath);
                    return splashImage;
                }
                return null;
            };

            if (!id) {
                // Create new splash screen
                const newAppLoader = await models.appLoader.create({
                    status: 'Yes',
                    duration: duration || null, // Save duration if available
                    createdBy: sessionUserId,
                });

                if (newAppLoader) {
                    const uploadedFile = await handleFileUpload(files.image?.[0]);
                    if (uploadedFile) {
                        await models.appLoader.update(
                            { image: uploadedFile },
                            { where: { id: newAppLoader.id } }
                        );
                    }
                    req.flash('info', 'Successfully created splash screen');
                    return res.redirect('/admin/appLoader/view/1');
                } else {
                    req.flash('errors', 'Failed to create splash screen');
                    return res.redirect('/admin/appLoader/view/1');
                }
            } else {
                // Update existing splash screen
                const existingSplash = await models.appLoader.findOne({
                    attributes: ['image', 'duration'],
                    where: { id },
                });

                if (!existingSplash) {
                    req.flash('errors', 'Splash screen not found');
                    return res.redirect('back');
                }

                const uploadedFile = await handleFileUpload(files.image?.[0]);
                const updatedData = {
                    status: 'Yes',
                    updatedBy: sessionUserId,
                    image: uploadedFile || existingSplash.image,
                    duration: duration || existingSplash.duration, // Update duration if provided
                };

                const updateResult = await models.appLoader.update(updatedData, { where: { id } });

                if (updateResult) {
                    req.flash('info', 'Successfully updated app loader screen');
                    return res.redirect('/admin/appLoader/view/1');
                } else {
                    req.flash('errors', 'Failed to update app loader screen');
                    return res.redirect('back');
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'appLoaderController/addOrUpdate');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};



const deleteAppLoader = async (req, res) => {
    var id = req.body.id;
    await models.appLoader.destroy({
        where: { id: id },
    }).then((affected_rows) => {
        if (affected_rows > 0) {
            return res.status(200).send({ "success": true, "message": "Splash Screen  deleted successfully!" });
        } else {
            return res.status(200).send({ "success": false, "message": "Failed to delete splash screen !" });
        }
    }).catch((error) => {
        return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
    });
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteAppLoader
};
