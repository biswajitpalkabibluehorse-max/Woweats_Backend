var models = require('../../models');
var flash = require('connect-flash');
var multiparty = require('multiparty');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const helper = require('../../helpers/helper_functions');
const slugify = require('../../helpers/slugify')
const log = require("../../helpers/logErrorData");
var bcrypt = require('bcrypt-nodejs');


const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';

        let userList = await models.admins.findAll({
            attributes: ['id', 'username', 'password', 'adminName', 'email', 'mobile', 'address', 'image', 'roleId', 'userProperty','status'],
            order: [[column, order]],
            where: {
                [Op.or]: [
                    { username: { [Op.like]: `%${search}%` } },
                    { adminName: { [Op.like]: `%${search}%` } },
                    { email: { [Op.like]: `%${search}%` } },
                    { mobile: { [Op.like]: `%${search}%` } },
                ]
            },
            include: [
                {
                    model: models.roles,
                    attributes: ['role'], 
                    as: 'role'
                }
            ],
            limit: pageSize,
            offset: (page - 1) * pageSize
        });

        let listCount = await models.admins.count({
            where: {
                [Op.or]: [
                    { username: { [Op.like]: `%${search}%` } },
                    { adminName: { [Op.like]: `%${search}%` } },
                    { email: { [Op.like]: `%${search}%` } },
                    { mobile: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        return res.render('admin/users/list', {
            title: 'User List',
            arrData: userList,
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
    } catch (error) {
        await log.errorInformationLog(error, 'usersController/list');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        let id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        let pageSize = parseInt(req.query.pagesize) || 10;

       
        const rolesList = await models.roles.findAll({ attributes: ['id', 'role'] });

        if (!id) {
            return res.render('admin/users/addedit', {
                title: 'Add user',
                arrData: '',
                rolesList: rolesList,
                helper: helper,
                currentPage: currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            let user = await models.admins.findOne({ where: { id: id } });
            if (user) {
                return res.render('admin/users/addedit', {
                    title: 'Edit user',
                    arrData: user,
                    rolesList: rolesList,
                    helper: helper,
                    currentPage: currentPage,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            }
        }
    } catch (error) {
        await log.errorInformationLog(error, 'userController/view');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    console.log("$$$$$")
    const sessionUserId = req.session.user.id;
    let pageSize = parseInt(req.query.pagesize) || 10;

    
    const hashPassword = async (password) => {
        const saltRounds = 10;
        return bcrypt.hash(password, saltRounds);
    };

    var form = new multiparty.Form();

    form.parse(req, async function (err, fields, files) {
        if (err) {
            console.error('Form parsing error:', err);
            req.flash('errors', 'Error parsing form data.');
            return res.redirect('back');
        }

        const id = fields.updateId ? fields.updateId[0] : null;
        const currentPage = id ? fields.currentPage : 1;

        try {
            if (!id) {
                const hashedPassword = await hashPassword(fields.password[0]);  
                const newUser = await models.admins.create({
                    username: fields.username[0],
                    password: hashedPassword,
                    adminName: fields.adminName[0],
                    email: fields.email[0],
                    mobile: fields.mobile[0],
                    address: fields.address[0],
                    roleId: fields.roleId[0],
                    userProperty: fields.userProperty[0],
                    status: fields.status[0],
                    createdAt: Date.now(),
                    createdBy: sessionUserId
                });

                if (newUser) {
                    let finalImage = '';
                    if (files.image[0]?.originalFilename) {
                        const image = Date.now() + files.image[0].originalFilename;
                        const ImageExt = image.split('.').pop();
                        const imageWithEXT = Date.now() + files.image[0] + "." + ImageExt;
                        finalImage = imageWithEXT.replace("[object Object]", "");

                        await helper.createDirectory('public/admin/user/');
                        await helper.uploadUserImage(files.image[0].path, finalImage);

                        await models.admins.update({ image: finalImage }, { where: { id: newUser.id } });
                    }

                    req.flash('info', 'Successfully created a user');
                    return res.redirect('/admin/users/list/1');
                }
            } else {
                const storeDetails = await models.admins.findOne({ where: { id } });

                if (!storeDetails) {
                    req.flash('errors', 'User not found.');
                    return res.redirect('back');
                }

                const userOldImage = await models.admins.findOne({ attributes: ['image'], where: { id } });

                let finalImage = userOldImage?.image;

                if (files.image[0]?.originalFilename) {
                    const image = Date.now() + files.image[0].originalFilename;
                    const ImageExt = image.split('.').pop();
                    const imageWithEXT = Date.now() + files.image[0] + "." + ImageExt;
                    finalImage = imageWithEXT.replace("[object Object]", "");

                    await helper.createDirectory('public/admin/user/');
                    await helper.uploadUserImage(files.image[0].path, finalImage);
                }

                const hashedPassword = fields.password[0] 
                    ? await hashPassword(fields.password[0])  
                    : storeDetails.password;

                await models.admins.update({
                    username: fields.username[0],
                    password: hashedPassword,
                    adminName: fields.adminName[0],
                    email: fields.email[0],
                    mobile: fields.mobile[0],
                    address: fields.address[0],
                    roleId: fields.roleId[0],
                    userProperty: fields.userProperty[0],
                    image: finalImage,
                    status: fields.status[0],
                    updatedAt: Date.now(),
                    updatedBy: sessionUserId
                }, { where: { id } });

                req.flash('info', 'Successfully updated the user');
                return res.redirect(`/admin/users/list/${currentPage}?pagesize=${pageSize}`);
            }
        } catch (error) {
            console.error('Database Error:', error);
            req.flash('errors', 'Something went wrong');
            return res.redirect('back');
        }
    });
};



const addOrUpdate111 = async (req, res) => {
    const sessionUserId = req.session.user.id;
    const role = req.session.role;
    let pageSize = parseInt(req.query.pagesize) || 10;
    try {        
            var form = new multiparty.Form();
            form.parse(req, async function (err, fields, files) {
                var id = fields.updateId[0];                
                var currentPage = 1;
                if (id) {
                    currentPage = fields.currentPage
                }
                if (!id ) {
                    await models.admins.create({
                        username : fields.username[0],
                        password : fields.password[0],
                        adminNam : fields.adminName[0],
                        email : fields.email[0],
                        mobile : fields.mobile[0],
                        address : fields.address[0],
                        roleId : fields.roleId[0],
                        userProperty : fields.userProperty[0],
                        status : fields.status[0],
                        createdAt: Date.now(),
                        createdBy: sessionUserId
                    }).then(async function (value) {
                        if (value) {
                            var image = Date.now() + files.image[0].originalFilename;
                            var ImageExt = image.split('.').pop();
                            var imageWithEXT = Date.now() + files.image[0] + "." + ImageExt;
                            var finalImage = imageWithEXT.replace("[object Object]", "");
                            await helper.createDirectory('public/admin/user/');
                            var tempPath = files.image[0].path;
                            var fileName = finalImage;
                            var targetPath = fileName;
                            await helper.uploadUserImage(tempPath, targetPath);
                        }

                        await models.admins.update({
                            image: finalImage
                        }, { where: { id: value.id } }).then(function (val) {
                            if (val) {
                                req.flash('info', 'Successfully our store created');
                                return res.redirect('/admin/store/list/1');
                            }
                        }).catch(function (error) {
                            req.flash('errors', 'Something went wrong');
                        });
                    }).catch(function (error) {
                        req.flash('errors', 'Somethings went wrong');
                    });
                } else {
                    let storeDetails = await models.admins.findOne({ where: { refId: fields.refId[0] } });
                    if(storeDetails){
                        let userOldImage = await models.admins.findOne({ attributes: ['image'], where: { id: id } });
                        if (files.image[0].originalFilename != '' && files.image[0].originalFilename != null) {
                            var image = Date.now() + files.image[0].originalFilename;
                            var ImageExt = image.split('.').pop();
                            var imageWithEXT = Date.now() + files.image[0] + "." + ImageExt;
                            var finalImage = imageWithEXT.replace("[object Object]", "");
                            await helper.createDirectory('public/admin/user/');
                            var tempPath = files.image[0].path;
                            var fileName = finalImage;
                            var targetPath = fileName;
                            await helper.uploadUserImage(tempPath, targetPath);
                        }
                        let oldImage = userOldImage.image;
                        await models.admins.update({
                            username : fields.username[0],
                            password : fields.password[0],
                            adminNam : fields.adminName[0],
                            email : fields.email[0],
                            mobile : fields.mobile[0],
                            address : fields.address[0],
                            roleId : fields.roleId[0],
                            userProperty : fields.userProperty[0],
                            image: finalImage != '' ? finalImage : oldImage,
                            status : fields.status[0],
                            updatedAt: Date.now(),
                            updatedBy: sessionUserId
                        }, { where: { id: storeDetails.id } }).then(async function (value) {
                            if (value) {
    
                                req.flash('info', 'Successfully user updated');
                                return res.redirect(`/admin/users/list/${currentPage}?pagesize=${pageSize}`);
                            }
                        }).catch(function (error) {
                            req.flash('errors', 'Somethings went wrong');
                        });
                    } else {
                        await models.admins.create({
                            username : fields.username[0],
                            password : fields.password[0],
                            adminNam : fields.adminName[0],
                            email : fields.email[0],
                            mobile : fields.mobile[0],
                            address : fields.address[0],
                            roleId : fields.roleId[0],
                            userProperty : fields.userProperty[0],
                            status : fields.status[0],
                            createdAt: Date.now(),
                            createdBy: sessionUserId
                        }).then(async function (value) {
                            if (value) {
                                var image = Date.now() + files.image[0].originalFilename;
                                var ImageExt = image.split('.').pop();
                                var imageWithEXT = Date.now() + files.image[0] + "." + ImageExt;
                                var finalImage = imageWithEXT.replace("[object Object]", "");
                                await helper.createDirectory('public/admin/user/');
                                var tempPath = files.image[0].path;
                                var fileName = finalImage;
                                var targetPath = fileName;
                                await helper.uploadUserImage(tempPath, targetPath);
                            }
    
                            await models.admins.update({
                                image: finalImage
                            }, { where: { id: value.id } }).then(function (val) {
                                if (val) {
                                    req.flash('info', 'Successfully our user created');
                                    return res.redirect('/admin/users/list/1');
                                }
                            }).catch(function (error) {
                                req.flash('errors', 'Something went wrong');
                            });
                        }).catch(function (error) {
                            req.flash('errors', 'Somethings went wrong');
                        });
                    }
                }
            });
    } catch (error) {
        await log.errorInformationLog(error, 'storeController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }

};

const deleteUser = async (req, res) => {
    try {
        var id = req.body.id;
        models.admins.destroy({
            where: { id: id },
        }).then((affected_rows) => {
            if (affected_rows > 0) {
                return res.status(200).send({ "success": true, "message": "User  deleted successfully!" });
            } else {
                return res.status(200).send({ "success": false, "message": "Failed to delete user !" });
            }
        }).catch((error) => {
            return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
        });
    } catch (error) {
        await log.errorInformationLog(error, 'userController/delete');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteUser
};