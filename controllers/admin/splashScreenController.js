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
        let splashScreen = await models.splashScreen.findAll({
            attributes: ['id','image','status'], order: [[column, order]], where: {
                [Op.or]: [
                    { image: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }, limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.splashScreen.count({
            where: {
                [Op.or]: [
                    { image: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }
        });

        let itemArr = [];
        if (splashScreen && splashScreen.length > 0) {
            for (var i = 0; i < splashScreen.length; i++) {

                itemArr.push({
                    "id": splashScreen[i].id,
                    "image": splashScreen[i].image,
                    "status": splashScreen[i].status
                })
            }
        }
        let pageCount = Math.ceil(listCount / pageSize);
        if (splashScreen) {
            return res.render('admin/splashScreen/list', {
                title: 'Splash Screen List',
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
            return res.render('admin/splashScreen/list', {
                title: 'Splash Screen List',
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
            return res.render('admin/splashScreen/addedit', {
                title: 'Add splash screen',
                arrData: '',
                helper: helper,
                currentPage: currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            var splashScreenDetails = models.splashScreen.findOne({
                attributes: ['id', 'image', 'status'],
                where: {
                    id: id,
                },
            }).then(async function (splashScreen) {
                if (splashScreen) {
                    return res.render('admin/splashScreen/addedit', {
                        title: 'Change splash screen',
                        arrData: splashScreen,
                        helper: helper,
                        currentPage: currentPage,
                        messages: req.flash('info'),
                        errors: req.flash('errors')
                    });
                }
            });
        }

    } catch (error) {
        console.log(error, 'splashScreenController/view');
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

            // Helper function to handle file upload
            const handleFileUpload = async (file) => {
                if (file?.originalFilename && file.originalFilename.trim() !== '') {
                    const splashImage = `splash.jpg`; // Fixed file name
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
                const newSplash = await models.splashScreen.create({
                    status: 'Yes',
                    createdBy: sessionUserId,
                });

                if (newSplash) {
                    const uploadedFile = await handleFileUpload(files.image?.[0]);
                    if (uploadedFile) {
                        await models.splashScreen.update(
                            { image: uploadedFile },
                            { where: { id: newSplash.id } }
                        );
                    }
                    req.flash('info', 'Successfully created splash screen');
                    return res.redirect('/admin/splashScreen/view/1');
                } else {
                    req.flash('errors', 'Failed to create splash screen');
                    return res.redirect('/admin/splashScreen/view/1');
                }
            } else {
                // Update existing splash screen
                const existingSplash = await models.splashScreen.findOne({
                    attributes: ['image'],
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
                };

                const updateResult = await models.splashScreen.update(updatedData, { where: { id } });

                if (updateResult) {
                    req.flash('info', 'Successfully updated splash screen');
                    return res.redirect('/admin/splashScreen/view/1');
                } else {
                    req.flash('errors', 'Failed to update splash screen');
                    return res.redirect('back');
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'splashScreenController/addOrUpdate');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};


const deleteSplashScreen = async (req, res) => {
    var id = req.body.id;
    await models.splashScreen.destroy({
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
    deleteSplashScreen
};
