const models = require('../../models/index');
const fs = require("fs");
const helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const slugify = require("../../helpers/slugify");
// const adminRolePermission = require("../../helpers/adminRolePermission");
const log = require("../../helpers/logErrorData");

const list = async (req, res) => {
    const role = req.session.role;

    try {        
            let column = req.query.column || 'id';
            let order = req.query.order || 'ASC';
            let pagesizes = req.query.pagesize || 10;
            let pageSize = parseInt(pagesizes);
            let page = req.params.page || 1;
            let search = req.query.searchText || '';
            var brandIds = req.query.brandIds ? req.query.brandIds : '';
            var storeIds = req.query.storeIds ? req.query.storeIds : '';

            let orderByDate = 'ASC'
            if (column == 'id') {
                orderByDate = 'DESC'
            }

            let brandIdsArr = [];
            if (brandIds != '' && brandIds != null) {
                brandIdsArr = brandIds.split(',');
            }
            let storeIdsArr = [];
            if (storeIds != '' && storeIds != null) {
                storeIdsArr = storeIds.split(',');
            }
            let brandList = await models.client.findAll({ attributes: ['id', 'name'], where: { status: 'active' } });
            let whereCondition
            let storeDetails = [];
            if (storeIdsArr.length > 0 && brandIdsArr.length > 0) {
                whereCondition = {
                    [Op.or]: [
                        { title: { [Op.like]: `%${search}%` } },
                        { status: { [Op.like]: `%${search}%` } },
                    ], storeId: { [Op.in]: storeIdsArr }
                }
                storeDetails = await models.stores.findAll({ attributes: ['id', 'storeName'], where: { clientId: { [Op.in]: brandIdsArr } } });
            } else if (brandIdsArr.length > 0) {
                storeDetails = await models.stores.findAll({ attributes: ['id', 'storeName'], where: { clientId: { [Op.in]: brandIdsArr } } });
                let storeIds1 = [];
                if (storeDetails.length > 0) {
                    for (var i = 0; i < storeDetails.length; i++) {
                        storeIds1.push(
                            storeDetails[i].id
                        )
                    }
                    whereCondition = {
                        [Op.or]: [
                            { title: { [Op.like]: `%${search}%` } },
                            { status: { [Op.like]: `%${search}%` } },
                        ], storeId: { [Op.in]: storeIds1 }
                    }
                } else {
                    whereCondition = {
                        [Op.or]: [
                            { title: { [Op.like]: `%${search}%` } },
                            { status: { [Op.like]: `%${search}%` } },
                        ], storeId: null
                    }
                }
            } else {
                whereCondition = {
                    [Op.or]: [
                        { title: { [Op.like]: `%${search}%` } },
                        { status: { [Op.like]: `%${search}%` } },
                    ], storeId: null
                }
            }
            let categoryList
            let listCount
            categoryList = await models.categories.findAll({
                where: whereCondition, order: [[column, orderByDate]], limit: pageSize, offset: (page - 1) * pageSize,
                include: [
                    {
                        model: models.stores,
                        attributes: ['storeName'],
                        required: false
                    }
                ]
            });

            listCount = await models.categories.count({
                where: whereCondition
            });

            let pageCount = Math.ceil(listCount / pageSize);

            if (categoryList) {
                const data = {
                    title: 'Category List',
                    arrData: JSON.parse(JSON.stringify(categoryList)),
                    brandList: JSON.parse(JSON.stringify(brandList)),
                    selectedBrand: JSON.parse(JSON.stringify(brandIdsArr)),
                    storeDetails: JSON.parse(JSON.stringify(storeDetails)),
                    selectedStore: JSON.parse(JSON.stringify(storeIdsArr)),
                    listCount: listCount,
                    pageCount: pageCount,
                    columnName: column,
                    orderType: order,
                    searchItem: search,
                    pageSize: pageSize,
                    role: role,
                    currentPage: parseInt(page),
                    messages: req.flash('info'),
                    errors: req.flash('errors'),
                }
                return res.render('admin/categories/list', data);
            } else {
                const emptyData = {
                    title: 'Category List',
                    arrData: [],
                    brandList: JSON.parse(JSON.stringify(brandList)),
                    selectedBrand: JSON.parse(JSON.stringify(brandIdsArr)),
                    storeDetails: JSON.parse(JSON.stringify(storeDetails)),
                    selectedStore: JSON.parse(JSON.stringify(storeIdsArr)),
                    searchItem: search,
                    role: role,
                    messages: req.flash('info'),
                    errors: req.flash('errors'),
                }
                return res.render('admin/categories/list', emptyData);
            }
    } catch (error) {
        await log.errorInformationLog(error, 'categoryController/list');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        var id = req.params.id;
        var sessionStoreId = req.session.user.storeId;
        const role = req.session.role;

            let storeId = ''
            if (sessionStoreId == null) {
                storeId = ''
                var stores = await models.stores.findAll({ attributes: ['id', 'storeName'], where: { status: 'Yes' } });
            } else {
                storeId = sessionStoreId
                var stores = await models.stores.findAll({ attributes: ['id', 'storeName'], where: { id: sessionStoreId, status: 'Yes' } });
            }
            var categoryList = await models.categories.findAll({
                attributes: ['id', 'title'],
                where: {
                    storeId: sessionStoreId,
                    status: 'Yes'
                },
                order: [
                    ['position', 'ASC'],
                ]
            });
            if (!id) {
                return res.render('admin/categories/addedit', {
                    title: 'Add Category',
                    arrData: '',
                    stores: stores,
                    sessionStoreId: storeId,
                    categoryList: categoryList,
                    helper: helper,
                    role: role,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            } else {
                var categoryDetails = models.categories.findOne({
                    attributes: ['id', 'storeId', 'parentCategoryId', 'position', 'title', 'slug', 'url', 'description', 'image', 'includeInHome', 'includeInMenu', 'includeInFooter', 'metaTitle', 'metaKey', 'metaDescription', 'status', 'featured', 'couponDescription'],
                    where: {
                        id: id,
                        storeId: sessionStoreId
                    },
                }).then(async (categories) => {
                    if (categories) {
                        return res.render('admin/categories/addedit', {
                            title: 'Edit Category',
                            arrData: categories,
                            sessionStoreId: storeId,
                            categoryList: categoryList,
                            stores: stores,
                            helper: helper,
                            role: role,
                            messages: req.flash('info'),
                            errors: req.flash('errors')
                        });
                    }
                });
            }

    } catch (error) {
        await log.errorInformationLog(error, 'categoryController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addOrUpdate = async (req, res) => {
    var sessionStoreId = req.session.user.storeId;
    var sessionUserId = req.session.user.id;
    try {

        const role = req.session.role;     

            const id = req.body.updateId || null
            const title = req.body.title || null
            const parentCategoryId = req.body.parentCategoryId || null
            const position = req.body.position || null
            const description = req.body.description || null
            const includeInHome = req.body.includeInHome || null
            const includeInMenu = req.body.includeInMenu || null
            const includeInFooter = req.body.includeInFooter || null
            const metaTitle = req.body.metaTitle || null
            const metaKey = req.body.metaKey || null
            const metaDescription = req.body.metaDescription || null
            const url = req.body.url || null
            const status = req.body.status || null
            const featured = req.body.featured || null
            const imageExt = req.body.imageExt || null
            const image = req.body.image || null
            const couponDescription = req.body.couponDescription || null

            let includeInFooterData = 'no';
            let includeInMenuData = 'no';
            let includeInHomeData = 'no';
            let featuredData = 'no';
            if (includeInFooter && includeInFooter == 'yes') {
                includeInFooterData = 'yes';
            }
            if (includeInMenu && includeInMenu == 'yes') {
                includeInMenuData = 'yes';
            }
            if (includeInHome && includeInHome == 'yes') {
                includeInHomeData = 'yes';
            }
            if (featured && featured == 'yes') {
                featuredData = 'yes';
            }

            if (!id) {
                const slugName = slugify(title);

                const categories = await models.categories.create({
                    title: title,
                    storeId: sessionStoreId,
                    slug: slugName,
                    parentCategoryId: parentCategoryId,
                    position: position,
                    description: description,
                    includeInHome: includeInHomeData,
                    includeInMenu: includeInMenuData,
                    includeInFooter: includeInFooterData,
                    status: status,
                    featured: featuredData,
                    metaTitle: metaTitle,
                    metaKey: metaKey,
                    metaDescription: metaDescription,
                    couponDescription: couponDescription,
                    url: url,
                    createdBy: sessionUserId
                })

                if (
                    imageExt &&
                    image
                ) {
                    const dir = `public/admin/category/`;
                    if (!fs.existsSync(dir)) {
                        fs.mkdirSync(dir);
                    }
                    const fileTitle = Date.now();
                    const path = `public/admin/category/${fileTitle}.${imageExt}`;
                    const normalfile = `${fileTitle}.${imageExt}`;
                    const base64Data = image.replace(
                        /^data:image\/(png|jpg|jpeg);base64,/,
                        ""
                    );
                    fs.writeFileSync(path, base64Data, { encoding: "base64" });
                    await models.categories.update(
                        { image: normalfile },
                        { where: { id: categories.id } }
                    );
                }

                req.flash('info', 'Successfully our lab created');
                return res.redirect('/admin/category/list/1');
            } else {

                const categories = await models.categories.update({
                    title: title,
                    storeId: sessionStoreId,
                    parentCategoryId: parentCategoryId,
                    position: position,
                    description: description,
                    includeInHome: includeInHomeData,
                    includeInMenu: includeInMenuData,
                    includeInFooter: includeInFooterData,
                    metaTitle: metaTitle,
                    metaKey: metaKey,
                    metaDescription: metaDescription,
                    couponDescription: couponDescription,
                    url: url,
                    status: status,
                    featured: featuredData,
                    createdBy: sessionUserId
                }, { where: { id: id } })

                if (
                    imageExt &&
                    image
                ) {
                    const dir = `public/admin/category/`;
                    if (!fs.existsSync(dir)) {
                        fs.mkdirSync(dir);
                    }
                    const fileTitle = Date.now();
                    const path = `public/admin/category/${fileTitle}.${imageExt}`;
                    const normalfile = `${fileTitle}.${imageExt}`;
                    const base64Data = image.replace(
                        /^data:image\/(png|jpg|jpeg);base64,/,
                        ""
                    );
                    fs.writeFileSync(path, base64Data, { encoding: "base64" });
                    await models.categories.update(
                        { image: normalfile },
                        { where: { id: id } }
                    );
                }
                req.flash('info', 'Successfully our lab updated');
                return res.redirect('/admin/category/list/1');
            }
    } catch (error) {
        await log.errorInformationLog(error, 'categoryController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const deleteCategory = async (req, res) => {
    var sessionStoreId = req.session.user.storeId;
    try {
        const role = req.session.role;       
            var id = req.params.id;
            await models.categories.destroy({
                where: { id: id, storeId: sessionStoreId }
            }).then(function (value) {
                if (value) {
                    req.flash('info', 'Category successfully deleted');
                    res.redirect('back');
                } else {
                    req.flash('errors', 'Something went wrong');
                    res.redirect('back');
                }
            });

    } catch (error) {
        await log.errorInformationLog(error, 'categoryController/delete');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    addOrUpdate,
    deleteCategory
};