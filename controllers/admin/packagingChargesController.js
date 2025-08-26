const models = require('../../models/index');
const multiparty = require('multiparty');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const moment = require('moment');
const log = require("../../helpers/logErrorData");

const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'ASC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';

        let data = await models.packagingChargesConfig.findAll({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { value: { [Op.like]: `%${search}%` } },
                ]
            }, order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.packagingChargesConfig.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { value: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (data) {

            return res.render('admin/packagingCharges/list', {
                arrData: data,
                listCount: listCount,
                pageCount: pageCount,
                columnName: column,
                orderType: order,
                searchItem: search,
                pageSize: pageSize,
                currentPage: parseInt(page),
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        } else {
            return res.render('admin/packagingCharges/list', {
                arrData: [],
                sessionStoreId: sessionStoreId,
                messages: req.flash('info'),
                errors: req.flash('errors'),
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'settingController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    const id = req.body.id;
    console.log("Received ID from AJAX POST:", id);
    try {

        const brandlist = await models.client.findAll({
            attributes: ['id', 'name'],
            order: [['id', 'ASC'], ['name', 'ASC']],
            where: { status: 'active' },
            raw: true
        });

        // Map brands with their storeCodes
        for (let i = 0; i < brandlist.length; i++) {
            const storeZones = await models.stores.findAll({
                attributes: ['id', 'clientId', 'storeCode'],
                where: {
                    clientId: brandlist[i].id,
                    status: 'Yes'
                },
                raw: true
            });
            brandlist[i].storeZones = storeZones;
        }

        // Fetch configuration details
        const configurationDetails = await models.packagingChargesConfig.findOne({
            where: { id: id },
            raw: true
        });
        console.log("Fetched configuration details:", configurationDetails);


        if (!configurationDetails) {
            return res.json({ error: 'Configuration details missing in response!' });
        }

        // Extract selected brands and store codes if available
        const selectedBrand = configurationDetails.brandId
            ? configurationDetails.brandId.split(',')
            : [];

        const selectedStoreCode = configurationDetails.storeCode
            ? configurationDetails.storeCode.split(',')
            : [];

        // Include available configuration types
        const configurationTypes = Object.values(models.packagingChargesConfig.rawAttributes.configurationType.values);
        console.log("Available configuration types:", configurationTypes);
        const selectStoreTypes = Object.values(models.packagingChargesConfig.rawAttributes.selectStoreType.values);

        res.json({
            brandlist,
            configurationDetails,
            selectedBrand,
            selectedStoreCode,
            configurationTypes,
            selectStoreTypes
        });
    } catch (error) {
        await log.errorInformationLog(error, 'packagingChargesController/view');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};



const updateDetails = async (req, res) => {
    const sessionUserId = req.session.user.id;
    try {
        const form = new multiparty.Form();
        form.parse(req, async (err, fields, files) => {
            if (err) {
                await log.errorInformationLog(err, 'packagingChargesController/updateDetails');
                req.flash('errors', 'Failed to parse form data');
                return res.redirect('back');
            }

            const id = fields.updateId?.[0] || null;

            if (!id) {
                req.flash('errors', 'Missing configuration ID');
                return res.redirect('back');
            }

            const updatedValues = {
                value: fields.value?.[0] || 0,
                configurationType: fields.configurationType?.[0] || 'fixed',
                selectStoreType: fields.selectStoreType?.[0] || 'include',
                brandId: fields.brandId && fields.brandId[0] !== '' ? fields.brandId.join(',') : null,
                storeCode: fields.storeCode && fields.storeCode[0] !== '' ? fields.storeCode.join(',') : null,
                updatedBy: sessionUserId,
                updatedAt: Date.now()
            };

            const [affectedRows] = await models.packagingChargesConfig.update(updatedValues, { where: { id } });

            if (affectedRows > 0) {
                req.flash('info', 'Successfully updated configuration details');
                return res.redirect('/admin/packagingCharges/list/1');
            } else {
                req.flash('errors', 'No changes made or invalid configuration ID');
                return res.redirect('back');
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'packagingChargesController/updateDetails');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};


module.exports = {
    list,
    view,
    updateDetails
};

