const models = require('../../models/index');
var multiparty = require('multiparty');
var helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
var imageHelper = require("../../helpers/uploadImage");
const log = require("../../helpers/logErrorData");

const list = async (req, res) => {
    try {
        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pagesizes = req.query.pagesize || 10;
        let pageSize = parseInt(pagesizes);
        let page = req.params.page || 1;
        let search = req.query.searchText ? req.query.searchText : '';
        let banners = await models.banner.findAll({
            attributes: ['id', 'title', 'image', 'status'], order: [[column, order]], where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { image: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }, limit: pageSize, offset: (page - 1) * pageSize
        });

        let listCount = await models.banner.count({
            where: {
                [Op.or]: [
                    { title: { [Op.like]: `%${search}%` } },
                    { image: { [Op.like]: `%${search}%` } },
                    { status: { [Op.like]: `%${search}%` } }
                ]
            }
        });

        let itemArr = [];
        if (banners && banners.length > 0) {
            for (var i = 0; i < banners.length; i++) {
                var imageUrl = '';
                var image = '';
                if (banners[i].image != '' && banners[i].image != null) {
                    imageUrl = await imageHelper.getUrl(banners[i].image);
                    if (imageUrl) {
                        image = imageUrl;
                    }
                }
                
                itemArr.push({
                    "id": banners[i].id,
                    "title": banners[i].title,
                    "image": image,
                    "status": banners[i].status
                })
            }
        }
        let pageCount = Math.ceil(listCount / pageSize);
        if (banners) {
            return res.render('admin/banner/list', {
                title: 'Banner List',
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
            return res.render('admin/banner/list', {
                title: 'Banner List',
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
        let id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        let pageSize = parseInt(req.query.pagesize) || 10;
        var brand = await models.client.findAll({
            attributes: ['id', 'name'],
            where: { status: 'active' }
        });

        let categoryList = [];

        for (let data of brand) {
            const categories = await models.masterCategories.findAll({
                attributes: ['id', 'title', 'refId'],
                where: { status: 'Yes', brandId: data.id },
            });
            categoryList = categoryList.concat(categories);
        }

        if (!id) {
            return res.render('admin/banner/addedit', {
                title: 'Add Banner',
                arrData: '',
                categoryList: categoryList,
                productList: [],
                bannerSection: [],
                bannerDisplay: [],
                helper: helper,
                brand: brand,
                selectedBrand: '',
                currentPage: currentPage,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            let banners = await models.banner.findOne({
                where: { id: id }
            }).then(async function (banner) {
                if (banner) {
                    var dataArr = [];
                    var imageUrl = '';
                    var image = '';
                    if (banner.image != '' && banner.image != null) {
                        imageUrl = await imageHelper.getUrl(banner.image);
                        if (imageUrl != '') {
                            image = imageUrl;
                        }
                    }
                    
                    dataArr.push({
                        "id": banner.id,
                        "title": banner.title,
                        "image": image,
                        "status": banner.status,
                        "sequence": banner.sequence,
                        "type": banner.type,
                        "description": banner.description,
                        "brandIds": banner.brandIds,
                        "categoryIds": banner.categoryIds,
                        "productIds": banner.productIds,
                    })
                    var selectedBrand = (banner.brandId && banner.brandId != '' && banner.brandId != null) ? banner.brandId.split(',') : [];
                    var selectedCategory = (banner.categoryIds && banner.categoryIds != '' && banner.categoryIds != null) ? banner.categoryIds.split(',') : [];
                    var selectedProduct = (banner.productIds && banner.productIds != '' && banner.productIds != null) ? banner.productIds.split(',') : [];

                    const productList = await models.masterProductCategory.findAll({
                        attributes: ['id', 'productId'],
                        include: [{
                            model: models.masterProducts,
                            attributes: ['id', 'title', 'slug'],
                            required: true,
                            where: { status: 'active' }
                        }],
                        where: { categoryId: { [Sequelize.Op.in]: selectedCategory } }
                    });
                    if (banner) {
                        return res.render('admin/banner/addedit', {
                            title: 'Edit Banner',
                            arrData: dataArr.length > 0 ? dataArr[0] : [],
                            categoryList: categoryList,
                            productList: productList,
                            bannerSection: [],
                            bannerDisplay: [],
                            helper: helper,
                            brand: brand,
                            selectedBrand: selectedBrand,
                            selectedCategory: selectedCategory,
                            selectedProduct: selectedProduct,
                            currentPage: currentPage,
                            messages: req.flash('info'),
                            errors: req.flash('errors')
                        });
                    }
                }
            });
        }

    } catch (error) {
        await log.errorInformationLog(error, 'bannerController/view');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const getCategories = async (req, res) => {
    try {
        // Retrieve the selected brand from the request
        const { selectedBrand } = req.query;

        // Parse the selected brand IDs into an array
        const brandIds = selectedBrand.split(',');

        // Fetch categories based on the selected brand IDs using the "in" operator
        const categoryList = await models.masterCategories.findAll({
            attributes: ['id', 'title'],
            where: { status: 'Yes', brandId: { [Sequelize.Op.in]: brandIds } }, // Use Sequelize's "in" operator here
        });

        // Send the category list as a response
        res.status(200).json({ dataList: categoryList });
    } catch (error) {
        console.error('Error fetching categories:', error);
        // Send an error response if something goes wrong
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
};

const getProducts = async (req, res) => {
    try {
        // Extract the selected category IDs from the request query
        const { selectedCategory } = req.query;

        // Parse the selected category IDs into an array
        const categoryIds = selectedCategory.split(',');

        // Find products based on the selected category IDs
        const productList = await models.masterProductCategory.findAll({
            attributes: ['productId'],
            where: { categoryId: { [Sequelize.Op.in]: categoryIds } },
            raw: true // Fetch only as array of IDs
        });

        // Extract the list of product IDs from the fetched product list
        const productIds = productList.map(product => product.productId);

        // Fetch the product details based on the product IDs
        const products = await models.masterProducts.findAll({
            attributes: ['id', 'title'],
            where: { status: 'active', id: { [Sequelize.Op.in]: productIds } },
            raw: true // Fetch only as array of objects
        });

        // Send the fetched product list as a JSON response
        res.json({ productList: products });
    } catch (error) {
        // Handle errors
        console.error("Error fetching products:", error);
        res.status(500).json({ error: "Error fetching products" });
    }
};

const addOrUpdate = async (req, res) => {
    try {
        let sessionUserId = req.session.user.id;
        let pageSize = parseInt(req.query.pagesize) || 10;
        let form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            let id = fields.updateId[0];
            let title = fields.title[0];
            let type = fields.type[0];
            let sequence = fields.sequence[0] && fields.sequence[0] != '' ? fields.sequence[0] : null;
            let status = fields.status[0];
            let brands = (fields.brand && Array.isArray(fields.brand)) ? fields.brand.join(',') : fields.brand;
            let productId = fields.productTitle ? fields.productTitle.join(",") : null;
            let categoryIds = fields.categoryTitle ? fields.categoryTitle.join(",") : null;
            var currentPage = 1;
            if (id) {
                currentPage = fields.currentPage
            }
            let imageName = `Banner/banner${title}_web.jpg`;
            if (!id) {
                // Create new banner
                if (title != '' && type != '' && sequence != '') {
                    await models.banner.create({
                        title: title,
                        productIds: productId,
                        categoryIds: categoryIds, // Store comma-separated category IDs
                        type: type,
                        sequence: sequence,
                        status: status,
                        brandIds: brands,
                        createdBy: sessionUserId
                    }).then(async (value) => {
                        if (value) {
                            if (files.image[0].originalFilename != '' && files.image[0].originalFilename != null) {
                                let uploadimageResponse = await imageHelper.awsImageUpload(files.image[0], imageName);
                                if (uploadimageResponse == true) {
                                    await models.banner.update({
                                        image: imageName,
                                    }, { where: { id: value.id } });
                                }
                            }                            
                            req.flash('info', 'Successfully our banner created');
                            return res.redirect(`/admin/banner/list/1`);
                        } else {
                            req.flash('info', 'Successfully our banner created');
                            return res.redirect(`/admin/banner/list/1`);
                        }
                    })
                }


            } else {
                // Update existing banner
                if (title != '' && type != '' && sequence != '') {
                    let bannerImageList = await models.banner.findOne({ attributes: ['image'], where: { id: id } });
                    let uploadimageResponse = false;
                    let uploadcoverImageResponse = false;

                    if (files.image[0].originalFilename != '' && files.image[0].originalFilename != null) {
                        uploadimageResponse = await imageHelper.awsImageUpload(files.image[0], imageName);
                    }                   
                    let oldImageUrl = bannerImageList.image
                    // Update banner details
                    await models.banner.update({
                        title: title,
                        productIds: productId,
                        categoryIds: categoryIds, // Store comma-separated category IDs
                        type: type,
                        sequence: sequence,
                        status: status,
                        brandIds: brands,
                        updatedBy: sessionUserId,
                        image: uploadimageResponse == true ? imageName : oldImageUrl,
                    }, { where: { id: id } }).then((value) => {
                        if (value) {
                            req.flash('info', 'Successfully banner updated');
                            return res.redirect(`/admin/banner/list/${currentPage}?pagesize=${pageSize}`);
                        }
                    }).catch((error) => {
                        req.flash('errors', 'Something went wrong');
                        return res.redirect('back');
                    });
                } else {
                    req.flash('errors', 'Please fill the required fields.')
                    return res.redirect('back')
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'bannerController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const deleteBanner = async (req, res) => {
    var id = req.body.id;
    await models.banner.destroy({
        where: { id: id },
    }).then((affected_rows) => {
        if (affected_rows > 0) {
            return res.status(200).send({ "success": true, "message": "Banner  deleted successfully!" });
        } else {
            return res.status(200).send({ "success": false, "message": "Failed to delete Banner !" });
        }
    }).catch((error) => {
        return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
    });
};

module.exports = {
    list,
    view,
    getCategories,
    getProducts,
    addOrUpdate,
    deleteBanner
};
