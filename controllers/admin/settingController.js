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

        let data = await models.configuration.findAll({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { value: { [Op.like]: `%${search}%` } },
                ]
            }, order: [[column, order]], limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.configuration.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { value: { [Op.like]: `%${search}%` } },
                ]
            }
        });

        let pageCount = Math.ceil(listCount / pageSize);

        if (data) {

            return res.render('admin/configuration/list', {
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
            return res.render('admin/configuration/list', {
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
    var id = req.body.id;
    try {
        const storeZones = await models.stores.findAll({
            attributes: ['id', 'zone'],
            where: {
                zone: {
                    [Op.ne]: null
                }
            },
            raw: true
        });

        // Extract and filter out duplicate zones
        const uniqueStoreZones = Array.from(new Set(storeZones.map(zone => zone.zone)))
            .map(uniqueZone => {
                return storeZones.find(zone => zone.zone === uniqueZone);
            });

        let configurationDetails = await models.configuration.findOne({
            where: {
                id: id,
            }
        });
        const selectedZone = (configurationDetails && configurationDetails.storeZone) ? configurationDetails.storeZone.split(',') : [];

        res.json({ configurationDetails, storeZones: uniqueStoreZones, selectedZone: selectedZone });
    } catch (error) {
        await log.errorInformationLog(error, 'settingController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const updateDetails = async (req, res) => {
    let sessionUserId = req.session.user.id;
    try {
        let form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            const id = fields.updateId[0] || null
            await models.configuration.update({
                title: fields.configurationName[0],
                value: fields.value[0] ? fields.value[0] : 0,
                usePidgeCharges: fields.usePidgeCharges[0] ? fields.usePidgeCharges[0] : 'No',
                storeZone: fields.storeZone && fields.storeZone[0] !== '' ? fields.storeZone.join(',') : null,
                updatedBy: sessionUserId,
                updatedAt: Date.now()
            }, { where: { id: id } }).then(function (value) {
                if (value > 0) {
                    req.flash('info', 'Successfully our bonus percentage updated');
                    return res.redirect('/admin/setting/list/1');
                }
            });
        });
    } catch (error) {
        await log.errorInformationLog(error, 'settingController/updateDetails');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    updateDetails
};

