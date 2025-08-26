var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
var Sequelize = require("sequelize");
const Op = Sequelize.Op
const slugify = require("../../helpers/slugify");
const apiRolePermission = require("../../helpers/apiRolePermission");
const fs = require("fs");
const log = require("../../helpers/logErrorData");
var imageHelper = require("../../helpers/uploadImage");
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });

/**
* Description:  Category List
* @param req
* @param res user details with jwt token
* Developer:Susanta Kumar Das
**/

const categoryList = async (req, res, next) => {
    try {
        const clientId = req.body.brandId;
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (clientId && clientId != '' && clientId != null) {
                    let storeDetails = await models.stores.findAll({ attributes: ['id'], where: { clientId: clientId }, });
                    let storeIds = [];
                    if (storeDetails.length > 0) {
                        for (var i = 0; i < storeDetails.length; i++) {
                            storeIds.push(
                                storeDetails[i].id
                            )
                        }
                        let categories = await models.categories.findAll({ attributes: ['id', 'imageUrl', 'storeId', 'title', 'slug', 'url', 'description', 'image', 'includeInHome', 'includeInMenu', 'includeInFooter'], where: { storeId: { [Op.in]: storeIds }, status: 'Yes' }, order: [['position', 'ASC']] })
                        let list = [];
                        if (categories.length > 0) {
                            for (var j = 0; j < categories.length; j++) {
                                list.push({
                                    "id": categories[j].id,
                                    "storeId": categories[j].storeId,
                                    "title": categories[j].title,
                                    "slug": categories[j].slug,
                                    "url": categories[j].url,
                                    "description": categories[j].description,
                                    "includeInHome": categories[j].includeInHome,
                                    "includeInMenu": categories[j].includeInMenu,
                                    "includeInFooter": categories[j].includeInFooter,
                                    "image": (categories[j].imageUrl != '' && categories[j].imageUrl != null) ? categories[j].imageUrl : req.app.locals.baseurl + 'admin/category/no_image.jpg',
                                });
                            }
                            var users = arrayUnique(list);
                        }

                        if (list.length > 0) {
                            return res.status(200).send({ data: { success: true, details: users }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else {
                            return res.status(200).send({ data: { success: false, details: [], message: "NO category found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, details: [], message: "Dont have any store" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "Client id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }
            }
        });
    } catch (error) {
        console.error('Error in categoryList:', error);
        await log.errorInformationLog(error, 'categoriesController/categoryList');
        return res.status(500).send({ data: { success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } } });
    }
};

const storesCategoryList = async (req, res, next) => {
    try {
        const storeId = req.body.storeId;
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {
                    let categories = await models.categories.findAll({ attributes: ['id', 'imageUrl', 'storeId', 'title', 'slug', 'url', 'description', 'image', 'includeInHome', 'includeInMenu', 'includeInFooter'], where: { storeId: storeId, status: 'Yes' }, order: [['id', 'ASC']] })
                    let list = [];
                    if (categories.length > 0) {
                        for (var j = 0; j < categories.length; j++) {
                            var masterCategoryDetails = await models.masterCategories.findOne({
                                attributes: ['id', 'mobileImage'],
                                where: { title: categories[j].title, mobileImage: { [Op.ne]: null }, mobileImage: { [Op.ne]: '' } }
                            });
                            list.push({
                                "id": categories[j].id,
                                "storeId": categories[j].storeId,
                                "title": categories[j].title,
                                "slug": categories[j].slug,
                                "url": categories[j].url,
                                "description": categories[j].description,
                                "includeInHome": categories[j].includeInHome,
                                "includeInMenu": categories[j].includeInMenu,
                                "includeInFooter": categories[j].includeInFooter,
                                "image": (masterCategoryDetails && masterCategoryDetails.mobileImage != '' && masterCategoryDetails.mobileImage != null) ? masterCategoryDetails.mobileImage + '/tr:w-300,h-300,cm-pad_resize' : req.app.locals.baseurl + 'admin/category/no_image.jpg',
                            });
                        }
                        var data = arrayUnique(list);
                    }

                    if (list.length > 0) {
                        return res.status(200).send({ data: { success: true, details: data }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        return res.status(200).send({ data: { success: false, details: [], message: "NO category found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }
            }
        });
    } catch (error) {
        console.error('Error in categoryList:', error);
        await log.errorInformationLog(error, 'categoriesController/storesCategoryList');
        return res.status(500).send({ data: { success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } } });
    }
};

const categoryView = async (req, res, next) => {
    try {
        const storeId = req.body.storeId;
        const categoryId = req.body.categoryId;
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {
                    if (categoryId && categoryId != '' && categoryId != null) {

                        let categoryDetails = await models.categories.findOne({ attributes: { exclude: ['updatedAt', 'createdBy', 'updatedBy', 'metaImage'] }, where: { storeId: storeId, id: categoryId } })
                        categoryDetails.dataValues.imageFullPath = (categoryDetails.imageUrl != '' && categoryDetails.imageUrl != null) ? categoryDetails.imageUrl : req.app.locals.baseurl + 'admin/category/no_image.jpg';

                        if (categoryDetails) {
                            return res.status(200).send({ data: { success: true, details: categoryDetails }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else {
                            return res.status(200).send({ data: { success: false, details: [], message: "NO category found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, details: [], message: "Category id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }
            }
        });
    } catch (error) {
        console.error('Error in categoryView:', error);
        await log.errorInformationLog(error, 'categoriesController/categoryView');
        return res.status(500).send({ data: { success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } } });
    }
};

const categoryDelete = async (req, res, next) => {
    try {
        const storeId = req.body.storeId;
        const categoryId = req.body.categoryId;
        let token = req.headers["token"];
        const userId = req.body.userId || null;

        const userRolePermission = await apiRolePermission(userId, 'Product Category', storeId);
        if (userRolePermission == true) {

            jwt.verify(token, SECRET, async (err, decoded) => {
                if (err) {
                    res.json("Invalid Token");
                } else {
                    if (storeId && storeId != '' && storeId != null) {
                        if (categoryId && categoryId != '' && categoryId != null) {

                            var deleteCategory = await models.categories.update({
                                status: 'Archive'
                            }, { where: { storeId: storeId, id: categoryId } })
                            if (deleteCategory) {
                                return res.status(200).send({ data: { success: true, message: "Category successfully deleted" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                            } else {
                                return res.status(200).send({ data: { success: false, message: "Something went wrong" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                            }
                        } else {
                            return res.status(200).send({ data: { success: false, message: "Category id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                }
            });
        } else {
            return res.status(200).send({ data: { success: false, message: "Contact Your administrator for permission" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
        }
    } catch (error) {
        console.error('Error in categoryDelete:', error);
        await log.errorInformationLog(error, 'categoriesController/categoryDelete');
        return res.status(500).send({ data: { success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } } });
    }
};

const addEditCategory = async (req, res, next) => {
    try {
        const { storeId, categoryId, title, parentCategoryId, position, description, includeInHome, includeInMenu, includeInFooter, metaTitle, metaKey, metaDescription, url, status, featured, imageExt, image, createdBy } = req.body;
        let token = req.headers["token"];

        const userRolePermission = await apiRolePermission(createdBy, 'Product Category', storeId);
        if (userRolePermission == true) {

            jwt.verify(token, SECRET, async (err, decoded) => {
                if (err) {
                    res.json("Invalid Token");
                } else {
                    if (storeId && storeId != '' && storeId != null) {
                        if (title && title != '' && title != null) {
                            if (categoryId && categoryId != '' && categoryId != null) {
                                models.categories.update({
                                    title: title,
                                    storeId: storeId,
                                    parentCategoryId: parentCategoryId ? parentCategoryId : 0,
                                    position: position ? position : null,
                                    description: description ? description : null,
                                    includeInHome: includeInHome ? includeInHome : 'no',
                                    includeInMenu: includeInMenu ? includeInMenu : 'no',
                                    includeInFooter: includeInFooter ? includeInFooter : 'no',
                                    status: status ? status : 'Yes',
                                    featured: featured ? featured : 'yes',
                                    metaTitle: metaTitle ? metaTitle : null,
                                    metaKey: metaKey ? metaKey : null,
                                    metaDescription: metaDescription ? metaDescription : null,
                                    url: url ? url : null,
                                }, { where: { id: categoryId } })

                                if (imageExt && image) {
                                    const categoryImageAdd = imageCreate(image, imageExt, categoryId);
                                }
                                return res.status(200).send({ data: { success: true, message: "Category successfully updated" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                            } else {
                                const slugName = slugify(title);
                                var createCategory = await models.categories.create({
                                    title: title,
                                    storeId: storeId,
                                    slug: slugName,
                                    parentCategoryId: parentCategoryId ? parentCategoryId : 0,
                                    position: position ? position : null,
                                    description: description ? description : null,
                                    includeInHome: includeInHome ? includeInHome : 'no',
                                    includeInMenu: includeInMenu ? includeInMenu : 'no',
                                    includeInFooter: includeInFooter ? includeInFooter : 'no',
                                    status: status ? status : 'Yes',
                                    featured: featured ? featured : 'yes',
                                    metaTitle: metaTitle ? metaTitle : null,
                                    metaKey: metaKey ? metaKey : null,
                                    metaDescription: metaDescription ? metaDescription : null,
                                    url: url ? url : null,
                                })
                                models.categories.update({
                                    slug: slugName + "-" + createCategory.id,
                                }, { where: { storeId: storeId, id: createCategory.id } })
                                if (imageExt && image) {
                                    const categoryImageAdd = imageCreate(image, imageExt, createCategory.id);
                                }
                                return res.status(200).send({ data: { success: true, message: "Category successfully Created" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                            }
                        } else {
                            return res.status(200).send({ data: { success: false, message: "Title is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                }
            });
        } else {
            return res.status(200).send({ data: { success: false, message: "Contact Your administrator for permission" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
        }
    } catch (error) {
        console.error('Error in addEditCategory:', error);
        await log.errorInformationLog(error, 'categoriesController/addEditCategory');
        return res.status(500).send({ data: { success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } } });
    }
};

const categoryTree = async (req, res) => {
    try {
        const storeId = req.body.storeId || '';
        let token = req.headers["token"];

        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {
                    const categories = await models.categories.findAll({ attributes: ['id', 'parentCategoryId', 'title', 'slug', 'status'], where: { storeId: storeId } })
                    let categorieyList = []

                    if (categories.length > 0) {
                        const data = [];
                        for (let cat of categories) {
                            const count = await models.productCategory.count({ where: { storeId: storeId, categoryId: cat.id } })
                            data.push({ id: cat.id, parentCategoryId: cat.parentCategoryId, title: cat.title, slug: cat.slug, status: cat.status, totalProductCount: count })
                        }

                        const idMapping = data.reduce((acc, el, i) => {
                            acc[el.id] = i;
                            return acc;
                        }, {})

                        let root = [];
                        data.forEach((el) => {
                            if (el.parentCategoryId == 0)
                                root.push(el);
                            let parentEl = data[idMapping[el.parentCategoryId]]
                            if (parentEl) {
                                parentEl.subCategory = [...(parentEl.subCategory || []), el]
                            }
                        })

                        root.map(e => {
                            let count = 0
                            if (!e.subCategory) {
                                e.subCategory = []
                            } else {
                                e.subCategory.map(s => {
                                    count = count + s.totalProductCount
                                })
                            }
                            e.totalProductCount += count
                        })
                        categorieyList = root
                    }

                    if (categorieyList.length > 0) {
                        return res.status(200).send({ data: { success: true, details: categorieyList }, errorNode: { errorCode: 0, errorMsg: "No Error" } })
                    } else {
                        return res.status(200).send({ data: { success: true, details: [] }, errorNode: { errorCode: 0, errorMsg: "No Error" } })
                    }
                } else {
                    return res.status(400).send({ data: { success: false, details: [] }, errorNode: { errorCode: 1, errorMsg: "storeId is required" } })
                }
            }
        });
    } catch (error) {
        console.error('Error in categoryTree:', error);
        await log.errorInformationLog(error, 'categoriesController/categoryTree');
        return res.status(500).send({ data: { success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } } });
    }
};

const masterCategoryList = async (req, res) => {
    const { brandId } = req.body;
    try {
        if (!brandId) {
            return res.status(200).send({
                data: {
                    success: false,
                    details: [],
                    message: "Brand Id is required"
                },
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Brand Id is required"
                }
            });
        }
        const cacheKey = `masterCategoryList_${brandId}`;
        const cachedData = cache.get(cacheKey);
        if (cachedData) {
            return res.status(200).send(cachedData);
        }
        let masterCategories = await models.masterCategories.findAll({
            where: {
                status: 'Yes',
                brandId: brandId,
                position: {
                    [Op.ne]: null,
                    [Op.ne]: '',
                    [Op.ne]: 0,
                }
            },
            order: [['position', 'ASC']]
        })

        if (masterCategories.length < 6) {
            const remaining = 6 - masterCategories.length;

            const additionalCategories = await models.masterCategories.findAll({
                where: {
                    status: 'Yes',
                    brandId: brandId,
                    mobileImage: {
                        [Op.ne]: null,
                        [Op.ne]: ''
                    },
                    [Op.or]: [
                        { position: null },
                        { position: '' },
                        { position: 0 }
                    ]
                },
                limit: remaining,
                order: [['id', 'ASC']]
            });

            masterCategories = masterCategories.concat(additionalCategories);
        }
        let list = [];
        if (masterCategories.length > 0) {
            let brandlist = await models.client.findOne({ attributes: ['id', 'name'], where: { id: brandId } });

            let defaultCategoryImage = 'no_image.jpg';
            if (brandlist && brandlist.name != null && brandlist.name == 'Wow! Momo') {
                defaultCategoryImage = 'wowmomo_defaulf_category.jpg';
            } else if (brandlist && brandlist.name != null && brandlist.name == 'Wow! China') {
                defaultCategoryImage = 'wowchaina_default_category.jpg';
            } else if (brandlist && brandlist.name != null && brandlist.name == 'Wow! Chicken') {
                defaultCategoryImage = 'wowchicken_default_category.jpg';
            }
            for (var j = 0; j < masterCategories.length; j++) {
                var newS3MobileImageUrl = '';
                var mobileImage = '';
                if (masterCategories[j].newS3MobileImage != '' && masterCategories[j].newS3MobileImage != null) {
                    newS3MobileImageUrl = await imageHelper.getUrl(masterCategories[j].newS3MobileImage);
                    if (newS3MobileImageUrl != '') {
                        mobileImage = newS3MobileImageUrl;
                    } else {
                        mobileImage = (masterCategories[j].mobileImage != '' && masterCategories[j].mobileImage != null) ? masterCategories[j].mobileImage + '?format=auto&width=300' : '';
                    }
                } else if (masterCategories[j].mobileImage != '' && masterCategories[j].mobileImage != null) {
                    mobileImage = masterCategories[j].mobileImage + '?format=auto&width=300';
                }
                var newS3HomePageImageUrl = '';
                var homePageImage = '';
                if (masterCategories[j].newS3HomePageImage != '' && masterCategories[j].newS3HomePageImage != null) {
                    newS3HomePageImageUrl = await imageHelper.getUrl(masterCategories[j].newS3HomePageImage);
                    if (newS3HomePageImageUrl != '') {
                        homePageImage = newS3HomePageImageUrl;
                    }
                } else if (masterCategories[j].image2 != '' && masterCategories[j].image2 != null) {
                    homePageImage = masterCategories[j].image2 + '?format=auto&width=300';
                }
                let label = (masterCategories[j].label != '' && masterCategories[j].label != null) ? await toCamelCase(masterCategories[j].label) : await toCamelCase(masterCategories[j].title)
                list.push({
                    "id": masterCategories[j].id,
                    "title": masterCategories[j].title,
                    "label": label,
                    "slug": masterCategories[j].slug,
                    "url": masterCategories[j].url,
                    "description": masterCategories[j].description,
                    "image": homePageImage != '' ? homePageImage : mobileImage != '' ? mobileImage : req.app.locals.baseurl + `admin/category/${defaultCategoryImage}`,
                    "homePageImage": homePageImage != '' ? homePageImage : req.app.locals.baseurl + `admin/category/${defaultCategoryImage}`,
                });
            }
        }

        if (list.length > 0) {
            const response = {
                data: {
                    success: true,
                    details: JSON.parse(JSON.stringify(list))
                },
                errorNode: {
                    errorCode: 0,
                    errorMsg: "No Error"
                }
            };
            cache.set(cacheKey, response);
            return res.status(200).send(response);
        } else {
            return res.status(200).send({ data: { success: false, details: [], message: "NO category found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
        }
    } catch (error) {
        console.error('Error in masterCategoryList:', error);
        await log.errorInformationLog(error, 'categoriesController/masterCategoryList');
        return res.status(500).send({ data: { success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } } });
    }
};

async function imageCreate(image, imageExt, categoryId) {
    const dir = `public/admin/category/`;
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir);
    }
    const fileTitle = Date.now();
    const path = `public/admin/category/${fileTitle}.${imageExt}`;
    const normalfile = `${fileTitle}.${imageExt}`;
    const base64Data = image.replace(/^data:image\/(png|jpg|jpeg);base64,/, "");
    fs.writeFileSync(path, base64Data, { encoding: "base64" });
    await models.categories.update(
        { image: normalfile },
        { where: { id: categoryId } }
    );
};

async function toCamelCase(str) {
    str = str.toLowerCase();
    // Capitalize the first letter of each word
    return str.replace(/(?:^|\s)\S/g, function (a) { return a.toUpperCase(); });
};

function arrayUnique(array) {
    var a = array.concat();
    for (var i = 0; i < a.length; ++i) {
        for (var j = i + 1; j < a.length; ++j) {
            if (a[i].title === a[j].title)
                a.splice(j--, 1);
        }
    }
    return a;
};

module.exports = {
    categoryList,
    storesCategoryList,
    categoryView,
    categoryDelete,
    addEditCategory,
    categoryTree,
    masterCategoryList
};