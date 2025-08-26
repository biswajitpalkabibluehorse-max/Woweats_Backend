var models = require('../../models');
var multiparty = require('multiparty');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const Excel = require("exceljs");
const helper = require('../../helpers/helper_functions');
var formidable = require('formidable');
const csv = require('fast-csv');
const log = require("../../helpers/logErrorData");
const moment = require("moment");
const sendEmail = require('../../helpers/sendMail');
var ubPiperMenuSync = require("../../helpers/ubPiperMenuSync");
const fs = require('fs');
const path = require('path');
const logger = require("../../helpers/logEvents");


const listOld = async (req, res) => {
    const role = req.session.role;

    try {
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
        let storeList = await models.stores.findAll({
            order: [[column, orderByData]], where: {
                [Op.or]: [
                    { storeName: { [Op.like]: `%${search}%` } },
                    { storeCode: { [Op.like]: `%${search}%` } },
                    { refId: { [Op.like]: `%${search}%` } },
                    { id: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }, limit: pageSize, offset: (page - 1) * pageSize,
            include: [
                {
                    model: models.client,
                    attributes: ["id", "name"],
                },
            ],
        });

        let listCount = await models.stores.count({
            where: {
                [Op.or]: [
                    { storeName: { [Op.like]: `%${search}%` } },
                    { storeCode: { [Op.like]: `%${search}%` } },
                    { refId: { [Op.like]: `%${search}%` } },
                    { id: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (storeList.length > 0) {
            const data = {
                title: 'Store List',
                arrData: JSON.parse(JSON.stringify(storeList)),
                listCount: listCount,
                pageCount: pageCount,
                columnName: column,
                orderType: order,
                searchItem: search,
                pageSize: pageSize,
                currentPage: parseInt(page),
                messages: req.flash('info'),
                errors: req.flash('errors'),
            };

            return res.render('admin/stores/list', data);
        } else {
            const emptyData = {
                title: 'Store List',
                arrData: [],
                searchItem: search,
                messages: req.flash('info'),
                errors: req.flash('errors'),
                pageCount: pageCount,
                pageSize: pageSize,
                orderType: order,
                listCount: listCount,
                columnName: column,
            };
            return res.render('admin/stores/list', emptyData);
        }
    } catch (error) {
        await log.errorInformationLog(error, 'storeController/list');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const list = async (req, res) => {
    const role = req.session.role;

    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';
        let orderByData = 'ASC';
        if (column == 'id') {
            orderByData = 'DESC';
        }

        let storeList = await models.stores.findAll({
            order: [[column, orderByData]], where: {
                status: { [Op.ne]: 'Archive' },
                [Op.or]: [
                    { storeName: { [Op.like]: `%${search}%` } },
                    { storeCode: { [Op.like]: `%${search}%` } },
                    { refId: { [Op.like]: `%${search}%` } },
                    { id: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }, limit: pageSize, offset: (page - 1) * pageSize,
            include: [
                {
                    model: models.client,
                    attributes: ["id", "name"],
                },
            ],
        });

        let listCount = await models.stores.count({
            where: {
                status: { [Op.ne]: 'Archive' },
                [Op.or]: [
                    { storeName: { [Op.like]: `%${search}%` } },
                    { storeCode: { [Op.like]: `%${search}%` } },
                    { refId: { [Op.like]: `%${search}%` } },
                    { id: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (storeList.length > 0) {
            let list = [];
            for (var i = 0; i < storeList.length; i++) {
                list.push({
                    'id': storeList[i].id,
                    'refId': storeList[i].refId,
                    'brandName': storeList[i].client.name,
                    'storeName': storeList[i].storeName,
                    'status': storeList[i].status,
                    'menuSatatus': storeList[i].menuSyncSatus,
                });
            }

            const data = {
                arrData: list,
                listCount: listCount,
                pageCount: pageCount,
                columnName: column,
                orderType: order,
                searchItem: search,
                pageSize: pageSize,
                currentPage: parseInt(page),
                messages: req.flash('info'),
                errors: req.flash('errors'),
            }
            return res.render('admin/stores/list', data);
        } else {
            const emptyData = {
                arrData: [],
                listCount: listCount,
                pageCount: pageCount,
                columnName: column,
                orderType: order,
                searchItem: search,
                pageSize: pageSize,
                currentPage: parseInt(page),
                messages: req.flash('info'),
                errors: req.flash('errors'),
            };
            return res.render('admin/stores/list', emptyData);
        }
    } catch (error) {
        await log.errorInformationLog(error, 'storeController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    var id = req.params.id;
    const sessionUserId = req.session.user.id;
    const role = req.session.role;
    const currentPage = parseInt(req.query.page) || 1; // Store current page number
    let pageSize = parseInt(req.query.pagesize) || 10;
    try {
        let adminDetails = await models.admins.findOne({ where: { id: sessionUserId } });
        if (adminDetails.userProperty == 'company') {
            var companyList = await models.company.findAll({ where: { id: adminDetails.propertyId, status: { [Op.ne]: 'archive' } } });
            if (companyList.length > 0) {
                var clientList = await models.client.findAll({ where: { companyId: companyList[0].id, status: { [Op.ne]: 'archive' } } });
            }
        } else if (adminDetails.userProperty == 'client') {
            var clientList = await models.client.findAll({ where: { id: adminDetails.propertyId, status: { [Op.ne]: 'archive' } } });
            if (clientList.length > 0) {
                var companyList = await models.company.findAll({ where: { id: clientList[0].companyId, status: { [Op.ne]: 'archive' } } });
            }
        }
        let storeTypeList = ["Delivery", "Dinein", "Take-Away"]
        if (!id) {
            return res.render('admin/stores/addedit', {
                title: 'Add Store',
                arrData: '',
                helper: helper,
                companyList: companyList,
                storeTypeList: storeTypeList,
                clientList: clientList,
                currentPage: currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            var storeDetails = await models.stores.findOne({ where: { id: id } });
            if (storeDetails) {
                return res.render('admin/stores/addedit', {
                    title: 'Edit Store',
                    arrData: storeDetails,
                    helper: helper,
                    companyList: companyList,
                    storeTypeList: storeTypeList,
                    clientList: clientList,
                    currentPage: currentPage,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            }
        }
    } catch (error) {
        await log.errorInformationLog(error, 'storeController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    const sessionUserId = req.session.user.id;
    const role = req.session.role;
    let pageSize = parseInt(req.query.pagesize) || 10;
    try {
        var form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            var id = fields.updateId[0];
            let storeType = (fields.storeType && Array.isArray(fields.storeType)) ? fields.storeType.join(',') : fields.storeType;
            var currentPage = 1;
            if (id) {
                currentPage = fields.currentPage
            }
            if (!id) {
                let storeDetails = await models.stores.findOne({ where: { refId: fields.refId[0] } });
                if (storeDetails) {
                    let storeOldImage = storeDetails.logo
                    if (files.logo[0].originalFilename != '' && files.logo[0].originalFilename != null) {
                        let storeImage = Date.now() + files.logo[0].originalFilename;
                        let ImageExt = storeImage.split('.').pop();
                        let storeImageWithEXT = Date.now() + files.logo[0] + "." + ImageExt;
                        var finalstoreImage = storeImageWithEXT.replace("[object Object]", "");
                        await helper.createDirectory('public/admin/stores/');
                        let tempPath = files.logo[0].path;
                        let fileName = finalstoreImage;
                        let targetPath = fileName;
                        await helper.uploadLogoImage(tempPath, targetPath);
                    }
                    await models.stores.update({
                        clientId: fields.clientId[0],
                        storeCode: fields.storeCode[0],
                        startHour: fields.startHour[0],
                        endHour: fields.endHour[0],
                        cCode: fields.storeCode[0],
                        refId: fields.refId[0],
                        storeName: fields.storeName[0],
                        storeOwner: fields.storeOwner[0],
                        storeType: storeType,
                        email: fields.email[0],
                        mobile: fields.mobile[0],
                        address: fields.address[0],
                        city: fields.city[0],
                        state: fields.state[0].replace(/ /g, ""),
                        country: fields.country[0],
                        zone: fields.zone[0],
                        pincode: fields.pin[0],
                        latitude: fields.latitude[0],
                        longitude: fields.longitude[0],
                        rating: fields.rating[0],
                        facebookLink: fields.facebookLink[0],
                        instagramLink: fields.instagramLink[0],
                        twitterLink: fields.twitterLink[0],
                        youtubeLink: fields.youtubeLink[0],
                        otherLink: fields.otherLink[0],
                        status: 'Yes',
                        logo: finalstoreImage != '' ? finalstoreImage : storeOldImage,
                        updatedAt: Date.now(),
                        updatedBy: sessionUserId
                    }, { where: { id: storeDetails.id } }).then(async function (value) {
                        if (value) {
                            req.flash('info', 'Successfully store updated');
                            return res.redirect(`/admin/store/list/${currentPage}?pagesize=${pageSize}`);
                        }
                    }).catch(function (error) {
                        req.flash('errors', 'Somethings went wrong');
                    });
                } else {
                    await models.stores.create({
                        clientId: fields.clientId[0],
                        storeCode: fields.storeCode[0],
                        startHour: fields.startHour[0],
                        endHour: fields.endHour[0],
                        cCode: fields.storeCode[0],
                        refId: fields.refId[0],
                        storeName: fields.storeName[0],
                        storeOwner: fields.storeOwner[0],
                        storeType: storeType,
                        email: fields.email[0],
                        mobile: fields.mobile[0],
                        address: fields.address[0],
                        city: fields.city[0],
                        state: fields.state[0].replace(/ /g, ""),
                        country: fields.country[0],
                        zone: fields.zone[0],
                        pincode: fields.pin[0],
                        latitude: fields.latitude[0],
                        longitude: fields.longitude[0],
                        rating: fields.rating[0],
                        facebookLink: fields.facebookLink[0],
                        instagramLink: fields.instagramLink[0],
                        twitterLink: fields.twitterLink[0],
                        youtubeLink: fields.youtubeLink[0],
                        otherLink: fields.otherLink[0],
                        status: 'Yes',
                        createdAt: Date.now(),
                        createdBy: sessionUserId
                    }).then(async function (value) {
                        if (value) {
                            var storeImage = Date.now() + files.logo[0].originalFilename;
                            var ImageExt = storeImage.split('.').pop();
                            var storeImageWithEXT = Date.now() + files.logo[0] + "." + ImageExt;
                            var finalstoreImage = storeImageWithEXT.replace("[object Object]", "");
                            await helper.createDirectory('public/admin/stores/');
                            var tempPath = files.logo[0].path;
                            var fileName = finalstoreImage;
                            var targetPath = fileName;
                            await helper.uploadLogoImage(tempPath, targetPath);
                        }

                        await models.stores.update({
                            logo: finalstoreImage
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
                }
            } else {
                let storeOldImage = await models.stores.findOne({ attributes: ['logo'], where: { id: id } });
                if (files.logo[0].originalFilename != '' && files.logo[0].originalFilename != null) {
                    let storeImage = Date.now() + files.logo[0].originalFilename;
                    let ImageExt = storeImage.split('.').pop();
                    let storeImageWithEXT = Date.now() + files.logo[0] + "." + ImageExt;
                    var finalstoreImage = storeImageWithEXT.replace("[object Object]", "");
                    await helper.createDirectory('public/admin/stores/');
                    let tempPath = files.logo[0].path;
                    let fileName = finalstoreImage;
                    let targetPath = fileName;
                    await helper.uploadLogoImage(tempPath, targetPath);
                }
                let oldImage = storeOldImage.logo;
                await models.stores.update({
                    clientId: fields.clientId[0],
                    storeCode: fields.storeCode[0],
                    startHour: fields.startHour[0],
                    endHour: fields.endHour[0],
                    cCode: fields.storeCode[0],
                    refId: fields.refId[0],
                    storeName: fields.storeName[0],
                    storeOwner: fields.storeOwner[0],
                    storeType: storeType,
                    email: fields.email[0],
                    mobile: fields.mobile[0],
                    address: fields.address[0],
                    city: fields.city[0],
                    state: fields.state[0].replace(/ /g, ""),
                    country: fields.country[0],
                    zone: fields.zone[0],
                    pincode: fields.pin[0],
                    latitude: fields.latitude[0],
                    longitude: fields.longitude[0],
                    rating: fields.rating[0],
                    facebookLink: fields.facebookLink[0],
                    instagramLink: fields.instagramLink[0],
                    twitterLink: fields.twitterLink[0],
                    youtubeLink: fields.youtubeLink[0],
                    otherLink: fields.otherLink[0],
                    status: 'Yes',
                    logo: finalstoreImage != '' ? finalstoreImage : oldImage,
                    updatedAt: Date.now(),
                    updatedBy: sessionUserId
                }, { where: { id: id } }).then(async function (value) {
                    if (value) {
                        req.flash('info', 'Successfully store updated');
                        return res.redirect(`/admin/store/list/${currentPage}?pagesize=${pageSize}`);
                    }
                }).catch(function (error) {
                    req.flash('errors', 'Somethings went wrong');
                });
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'storeController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const deleteStore = async (req, res) => {
    try {
        const role = req.session.role;

        var id = req.body.id;
        await models.stores.update({
            status: 'Archive',
            menuSyncSatus: null
        }, {
            where: { id: id }
        }).then(async function (value) {
            if (value) {
                await customerCartDelete(id);
                await removeAllData(id);

                return res.status(200).send({ "success": true, "message": "Store deleted successfully!" });
            } else {
                return res.status(200).send({ "success": false, "message": "Failed to delete Store!" });
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'storeController/delete');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const storeMenuSync = async (req, res) => {
    const refId = req.params.refId;
    const { page, pagesize } = req.query;
    try {
        let storeDetails = await models.stores.findOne({
            attributes: ['id', 'refId', 'clientId'],
            where: { refId: refId },
            order: [['id', 'DESC']],
        });
        let fileName = `${refId}.json`;
        let jsonData = await getJsonData(fileName); // Ensure that data is fetched before continuing
        if (storeDetails && jsonData && jsonData.menu) {
            await ubPiperMenuSync.menuSync(jsonData.bill_components, jsonData.menu, storeDetails);
        }
        req.flash('info', 'Menu sync in  process');
        return res.redirect(`/admin/store/list/${page}?pageSize=${pagesize}`);
    } catch (error) {
        console.error('Error in processing request:', error);
        return res.status(500).send({
            data: { success: false, data: null },
            errorNode: {
                errorCode: 1,
                errorMsg: "Internal Server Error"
            }
        });
    }
};

const downloadCsvData = async (req, res) => {
    try {
        let search = req.query.searchText ? req.query.searchText : '';
        let column = req.query.column || 'id';
        let orderByData = 'ASC'
        if (column == 'id') {
            orderByData = 'DESC'
        }

        var workbook = new Excel.Workbook();

        workbook.creator = 'Me';
        workbook.lastModifiedBy = 'Her';
        workbook.created = new Date(1985, 8, 30);
        workbook.modified = new Date();
        workbook.lastPrinted = new Date(2016, 9, 27);
        workbook.properties.date1904 = true;

        workbook.views = [
            {
                x: 0, y: 0, width: 10000, height: 20000,
                firstSheet: 0, activeTab: 1, visibility: 'visible'
            }
        ];

        var worksheet = workbook.addWorksheet('My Sheet');
        worksheet.columns = [
            { header: 'id', key: 'id', width: 10 },
            { header: 'refId', key: 'refId', width: 10 },
            { header: 'brandName', key: 'brandId', width: 10 },
            { header: 'storeCode', key: 'storeCode', width: 10 },
            { header: 'storeName', key: 'storeName', width: 10 },
            { header: 'openingTime', key: 'openingTime', width: 10 },
            { header: 'closingTime', key: 'closingTime', width: 10 },
            { header: 'email', key: 'email', width: 10 },
            { header: 'mobile', key: 'mobile', width: 10 },
            { header: 'storeType', key: 'storeType', width: 10 },
            { header: 'city', key: 'city', width: 10 },
            { header: 'state', key: 'state', width: 10 },
            { header: 'country', key: 'country', width: 10 },
            { header: 'pincode', key: 'pincode', width: 10 },
            { header: 'latitude', key: 'latitude', width: 10 },
            { header: 'longitude', key: 'longitude', width: 10 },
            { header: 'address', key: 'address', width: 10 },
            { header: 'status', key: 'status', width: 10 },
            { header: 'syncStatus', key: 'menuSyncSatus', width: 10 },
        ];
        var form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            let storeList = await models.stores.findAll({
                order: [[column, orderByData]], where: {
                    [Op.or]: [
                        { storeName: { [Op.like]: `%${search}%` } },
                        { refId: { [Op.like]: `%${search}%` } },
                        { id: { [Op.like]: `%${search}%` } },
                        { email: { [Op.like]: `%${search}%` } },
                        { status: { [Op.like]: `%${search}%` } },
                    ]
                }
            });

            for (var i = 0; i < storeList.length; i++) {
                let brandName = await models.client.findOne({
                    attributes: ['id', 'name'],
                    where: { id: storeList[i].clientId }
                })
                worksheet.addRow({
                    id: storeList[i].id,
                    refId: storeList[i].refId,
                    brandId: brandName.name,
                    storeCode: storeList[i].storeCode,
                    storeName: storeList[i].storeName,
                    openingTime: moment(storeList[i].startHour, 'HH:mm').format('hh:mm A'),
                    closingTime: moment(storeList[i].endHour, 'HH:mm').format('hh:mm A'),
                    email: storeList[i].email,
                    mobile: storeList[i].mobile,
                    storeType: storeList[i].storeType,
                    city: storeList[i].city,
                    state: storeList[i].state,
                    country: storeList[i].country,
                    pincode: storeList[i].pincode,
                    latitude: storeList[i].latitude,
                    longitude: storeList[i].longitude,
                    address: storeList[i].address,
                    status: storeList[i].status,
                    menuSyncSatus: storeList[i].menuSyncSatus
                });
            }


            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader("Content-Disposition", "attachment; filename=" + "Filtered Store Data.csv");
            workbook.csv.write(res)
                .then(function (data) {
                    res.end();
                    console.log('File write done........');
                });
        });
    } catch {
        console.log(error);
        await log.errorInformationLog(error, 'storeController/downloadCsvData');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const uploadStoreData = async (req, res) => {
    try {
        var sessionUserId = req.session.user.id;
        var directory = '';
        var filePath = '';
        var formnew = new formidable.IncomingForm();
        formnew.parse(req);
        formnew.on('fileBegin', function (name, file) {
            if (file.name && file.name != '') {
                directory = __dirname + '/../../public/admin/storeUpload/';
                filePath = __dirname + '/../../public/admin/storeUpload/' + file.name;
                if (!fs.existsSync(directory)) {
                    fs.mkdirSync(directory, (err) => {
                        if (err) throw err;
                    });
                    file.path = __dirname + '/../../public/admin/storeUpload/' + file.name;
                } else {
                    file.path = __dirname + '/../../public/admin/storeUpload/' + file.name;
                }
            }
        });
        formnew.on('end', async function () {
            const fileRows = [];
            csv.parseFile(filePath).on("data", function (data) {
                fileRows.push(data); // push each row
            }).on("end", async function () {
                fs.unlinkSync(filePath);   // remove temp file
                const validationError = await validateCsvData(fileRows);
                if (validationError && validationError.length > 0) {
                    req.flash('errors', validationError);
                    return res.redirect('back');
                }
                var i = 0;
                for (j = 0; j < fileRows.length; j++) {
                    var element = fileRows[j];
                    if (j != 0) {
                        if (element[0] && element[0] != null && element[0] != '') {
                            let logo = '';
                            if (element[1] && element[1] != '' && element[1] == 1) {
                                logo = "Chicken Delight Chilli Momo CC.jpg";
                            } else if (element[1] && element[1] != '' && element[1] == 2) {
                                logo = "wow_chaina1.jpg";
                            } else if (element[1] && element[1] != '' && element[1] == 4) {
                                logo = "wow_chicken hot leg.jpg";
                            } else if (element[1] && element[1] != '' && element[1] == 11) {
                                logo = "Stick_Kulfi_Kesar_Pista.png";
                            }
                            await models.stores.findOne({ attributes: ['id', 'refId'], where: { refId: element[0] } }).then(async function (storeCheck) {
                                if (storeCheck) {
                                    await models.stores.update({
                                        refId: element[0] ? element[0] : null,
                                        clientId: element[1] ? element[1] : null,
                                        storeCode: element[2] ? element[2] : null,
                                        cCode: element[2] ? element[2] : null,
                                        storeName: element[3] ? element[3] : null,
                                        storeOwner: element[4] ? element[4] : null,
                                        email: element[5] ? element[5] : null,
                                        mobile: element[6] ? element[6] : null,
                                        storeType: element[7] ? element[7] : null,
                                        city: element[8] ? element[8] : null,
                                        state: element[9] ? element[9].replace(/ /g, "") : null,
                                        country: element[10] ? element[10] : null,
                                        pincode: element[11] ? element[11] : null,
                                        latitude: element[12] ? element[12] : null,
                                        longitude: element[13] ? element[13] : null,
                                        address: element[14] ? element[14] : null,
                                        startHour: element[15] ? element[15] : null,
                                        endHour: element[16] ? element[16] : null,
                                        status: element[17] ? element[17] : null,
                                        zone: element[18] ? element[18] : null,
                                        logo: logo,
                                        isNewStore: 'Yes',
                                        updatedAt: Date.now(),
                                        updatedBy: sessionUserId
                                    }, { where: { id: storeCheck.id } });
                                } else {
                                    await models.stores.create({
                                        refId: element[0] ? element[0] : null,
                                        clientId: element[1] ? element[1] : null,
                                        storeCode: element[2] ? element[2] : null,
                                        cCode: element[2] ? element[2] : null,
                                        storeName: element[3] ? element[3] : null,
                                        storeOwner: element[4] ? element[4] : null,
                                        email: element[5] ? element[5] : null,
                                        mobile: element[6] ? element[6] : null,
                                        storeType: element[7] ? element[7] : null,
                                        city: element[8] ? element[8] : null,
                                        state: element[9] ? element[9].replace(/ /g, "") : null,
                                        country: element[10] ? element[10] : null,
                                        pincode: element[11] ? element[11] : null,
                                        latitude: element[12] ? element[12] : null,
                                        longitude: element[13] ? element[13] : null,
                                        address: element[14] ? element[14] : null,
                                        startHour: element[15] ? element[15] : null,
                                        endHour: element[16] ? element[16] : null,
                                        status: element[17] ? element[17] : null,
                                        zone: element[18] ? element[18] : null,
                                        logo: logo,
                                        isNewStore: 'Yes',
                                        createdAt: Date.now(),
                                        createdBy: sessionUserId
                                    });
                                }
                            })
                        }
                    }

                    i++;
                    if (i == fileRows.length) {
                        req.flash("info", "CSV File Successfully Uploaded");
                        return res.redirect('back');
                    }
                };
            })
        });
    } catch {
        console.log(error);
        await log.errorInformationLog(error, 'storeController/uploadStoreData');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

async function validateCsvData(rows) {
    var headerArray = new Array('Ref Id', 'Brand Id', 'Store Code', 'Store Name', 'Store Owner', 'Email', 'Mobile', 'Store Type', 'City', 'State',
        'Country', 'Pincode', 'Latitude', 'Longitude', 'Address', 'Opening Time', 'Closing Time', 'Status', 'Zone');
    if (rows.length > 0) {
        if (!compare(rows[0], headerArray)) {
            let headerErrorData = []
            let headerError = `Header is not Present or correct. please look into sample csv`;
            headerErrorData.push(headerError);
            return headerErrorData;
        }
    } else {
        let emptyCsvErrorData = []
        let emptyCsvError = `Empty CSV File`;
        emptyCsvErrorData.push(emptyCsvError);
        return emptyCsvErrorData;
    }
};

function compare(arr1, arr2) {
    if (!arr1 || !arr2) return
    let result;
    if (JSON.stringify(arr1) === JSON.stringify(arr2)) {
        result = true;
    } else {
        result = false;
    }
    return result
};


const CustomerPrimaryAddressData = async () => {
    console.log('Running scheduled Customer data query...');

    const offset = moment.duration({ hours: 5, minutes: 30 });
    const yesterdayStart = moment().subtract(1, 'days').startOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');
    const yesterdayEnd = moment().subtract(1, 'days').endOf('day').subtract(offset).format('YYYY-MM-DD HH:mm:ss');

    try {
        // Fetch customers created within the given date range
        const customers = await models.customers.findAll({
            where: {
                createdAt: {
                    [Op.between]: [yesterdayStart, yesterdayEnd]
                }
            }
        });

        if (customers.length === 0) {
            console.log('No customers found for today.');
            return;
        }

        // Fetch primary addresses for the customers
        const manageAddresses = await models.manageAddresses.findAll({
            attributes: ['fullAddress', 'address', 'latitude', 'longitude', 'city', 'state', 'country', 'pinCode', 'customerId'],
            where: {
                isPrimary: 'Yes',
                customerId: {
                    [Op.in]: customers.map(customer => customer.id)
                }
            }
        });

        // Map customer addresses by customerId for easy lookup
        const addressMap = manageAddresses.reduce((acc, address) => {
            acc[address.customerId] = address;
            return acc;
        }, {});

        // Create Excel workbook & worksheet
        const workbook = new Excel.Workbook();
        const worksheet = workbook.addWorksheet('Customer Primary Addresses');

        // Add header row
        worksheet.columns = [
            { header: 'Customer ID', key: 'customerId', width: 15 },
            { header: 'Name', key: 'name', width: 25 },
            { header: 'Email', key: 'email', width: 30 },
            { header: 'Mobile', key: 'mobile', width: 20 },
            { header: 'Created At', key: 'createdAt', width: 25 },
            { header: 'full Address', key: 'fullAddress', width: 30 },
            { header: 'Address', key: 'address', width: 30 },
            { header: 'Latitude', key: 'latitude', width: 15 },
            { header: 'Longitude', key: 'longitude', width: 15 },
            { header: 'City', key: 'city', width: 20 },
            { header: 'State', key: 'state', width: 20 },
            { header: 'Country', key: 'country', width: 20 },
            { header: 'Pin Code', key: 'pinCode', width: 15 }
        ];

        // Add data rows, including address details
        customers.forEach(customer => {
            const address = addressMap[customer.id] || {};
            worksheet.addRow({
                customerId: customer.id,
                name: customer.name,
                email: customer.email,
                mobile: customer.mobile,
                createdAt: customer.createdAt,
                fullAddress: address.fullAddress || '',
                address: address.address || '',
                latitude: address.latitude || '',
                longitude: address.longitude || '',
                city: address.city || '',
                state: address.state || '',
                country: address.country || '',
                pinCode: address.pinCode || ''
            });
        });

        // Save the Excel file
        const filePath = './customer_primary_addresses.xlsx';
        await workbook.xlsx.writeFile(filePath);
        console.log('Excel file created. Sending Email...');

        // Send Email with attachment
        const senderName = "Wow Eats App Report";
        const senderEmail = "appsupport@wowmomo.com";
        const recipients = "abdul.barik@bluehorse.in";
        const subject = "Customer Registration And Primary Address Details";
        const textBody = "Attached is customer registration and primary addresses report in Excel format.";
        const htmlBody = '<p>Attached is <b>Customer Registration And Primary Addresses</b> report in Excel format.</p>';
        const attachments = [
            {
                filename: 'customer_primary_addresses.xlsx',
                path: filePath
            }
        ];

        await sendEmail(senderName, senderEmail, recipients, null, subject, textBody, htmlBody, attachments);

    } catch (error) {
        console.error('Query Error:', error);
    }
};

async function getJsonData(fileName) {
    const filePath = path.join(__dirname, '../../public/storeWiseMenu/', fileName);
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

async function customerCartDelete(storeId) {
    const cartItemCheck = await models.carts.findAll({
        attributes: ['customerId'],
        where: { storeId, status: "Not Executed" },
    });

    for (const { customerId } of cartItemCheck) {
        await models.mloyalApply.update(
            { status: "Removed" },
            { where: { customerId, status: "Not Executed" } }
        );
        await models.mloyalApplyPoints.update(
            { status: "Removed" },
            { where: { customerId, status: "Not Executed" } }
        );
    }
    await models.carts.destroy({ where: { storeId } });
}

async function removeAllData(storeId) {
    try {
        await Promise.all([
            models.productCategory.destroy({ where: { storeId } }),
            models.products.destroy({ where: { storeId } }),
            models.addons.destroy({ where: { storeId } }),
            models.addongroups.destroy({ where: { storeId } }),
            models.taxes.destroy({ where: { storeId } }),
            models.charges.destroy({ where: { storeId } }),
            models.categories.destroy({ where: { storeId } }),
        ]);
    } catch (error) {
        console.log("Error---------" + error.message)
    }
}

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteStore,
    downloadCsvData,
    uploadStoreData,
    storeMenuSync,
    CustomerPrimaryAddressData
};