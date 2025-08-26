var models = require("../../models/index");
var multiparty = require("multiparty");
const paginate = require("express-paginate");
var helper = require("../../helpers/helper_functions");
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const literal = Sequelize.literal;
const log = require("../../helpers/logErrorData");
var imageHelper = require("../../helpers/uploadImage");
const moment = require('moment');
const { date } = require("joi");

const productList = async (req, res, next) => {
  var token = req.session.token;
  var currPage = req.query.page ? req.query.page : 0;
  var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;
  var offset = currPage != 0 ? currPage * limit - limit : 0;
  var keyword = req.query.search ? req.query.search.trim() : "";
  var brandIds = req.query.brandIds ? req.query.brandIds : '';
  let searchStore = req.query.storeSearchText ? req.query.storeSearchText : '';

  let userPermission = true;

  let brandIdsArr = [];
  if (brandIds != '' && brandIds != null) {
    brandIdsArr = brandIds.split(',');
  }
  if (userPermission == false) {
    req.flash('errors', 'Contact Your administrator for permission');
    res.redirect('/admin/dashboard');
  } else {
    try {
      let brandList = await models.client.findAll({ attributes: ['id', 'name'], where: { status: 'active' } });
      let whereCondition
      let storeDetails = [];
      if (brandIdsArr.length > 0) {
        whereCondition = { visibility: 'Catalog', title: { [Op.like]: `%${keyword}%` }, clientId: { [Op.in]: brandIdsArr }, isConfigurable: { [Op.in]: [0, null] } }
      } else {
        whereCondition = { visibility: 'Catalog', title: { [Op.like]: `%${keyword}%` }, clientId: null, isConfigurable: { [Op.in]: [0, null] } }
      }
      await models.masterProducts.count({
        where: whereCondition
      }).then(async productCount => {
        if (productCount) {
          await models.masterProducts.findAll({
            where: whereCondition,
            order: [['id', 'DESC']],
            offset: offset,
            limit: limit,
          }).then(async (value) => {
            let productValues = []
            for (let productv of value) {
              let pv = productv.dataValues

              productValues.push(pv)
            }

            await models.masterProductCategory.findAll({
              attributes: ['id', 'categoryId', 'productId'],
              include: [{
                attributes: ['title'],
                model: models.masterCategories,
              }], where: { clientId: { [Op.in]: brandIdsArr } }
            }).then(async productCategory => {
              const itemCount = productCount > 0 ? productCount : 0;
              const pageCount = productCount > 0 ? Math.ceil(productCount / limit) : 1;
              const previousPageLink = paginate.hasNextPages(req)(pageCount);
              const startItemsNumber = currPage == 0 || currPage == 1 ? 1 : (currPage - 1) * limit + 1;
              const endItemsNumber = pageCount == currPage || pageCount == 1 ? itemCount : currPage * limit;
              return res.render("admin/masterProduct/list", {
                title: "Master Product",
                arrSearchData: keyword,
                arrData: productValues,
                brandList: brandList,
                selectedBrand: brandIdsArr,
                storeDetails: storeDetails,
                arrProductCategory: productCategory,
                helper: helper,
                messages: req.flash("info"),
                errors: req.flash("errors"),
                pageCount,
                itemCount,
                pageSize: limit,
                currentPage: currPage,
                searchStore: searchStore,
                previousPage: previousPageLink,
                startingNumber: startItemsNumber,
                endingNumber: endItemsNumber,
                pages: paginate.getArrayPages(req)(
                  limit,
                  pageCount,
                  currPage
                ),
              });
            });
          })
        } else {
          return res.render("admin/masterProduct/list", {
            title: "Master Product",
            arrSearchData: '',
            arrData: '',
            brandList: brandList,
            selectedBrand: brandIdsArr,
            storeDetails: storeDetails,
            arrproductCategory: '',
            helper: helper,
            messages: req.flash("info"),
            errors: req.flash("errors"),
            pageCount: 0,
            itemCount: 0,
            pageSize: limit,
            currentPage: currPage,
            searchStore: searchStore,
            previousPage: '',
            startingNumber: '',
            endingNumber: '',
            pages: paginate.getArrayPages(req)(
              limit,
              0,
              currPage,
              keyword
            ),
          });
        }
      });
    } catch (error) {
      req.flash('errors', 'something went wrong');
      return res.redirect('back');
    }
  }
};

const view = async (req, res) => {
  const currPage = req.query.page ? req.query.page : 0;
  const limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;

  try {
    const id = req.params.id;

    const storeRefId = await models.stores.findAll({
      attributes: ['id', 'refId', 'clientId', 'storeCode'],
      where: {
        status: 'Yes'
      },
      raw: true
    });

    // 👉 ADD PRODUCT FLOW
    if (!id) {
      return res.render('admin/masterProduct/addedit', {
        title: 'Add Product',
        arrData: '',
        specialPriceFromDateTime: '',
        specialPriceToDateTime: '',
        storeRefId,
        helper,
        pageSize: limit,
        currentPage: currPage,
        messages: req.flash('info'),
        errors: req.flash('errors')
      });
    }

    // 👉 EDIT PRODUCT FLOW
    const product = await models.masterProducts.findOne({ where: { id }, raw: true });

    if (!product) {
      req.flash('errors', 'Product not found');
      return res.redirect('back');
    }

    // Format storeRefIds for EJS
    product.storeRefIds = product.storeRefId || '';

    const offerFrom = moment(product.specialPriceFrom).format('YYYY-MM-DDTHH:mm:ss');
    const offerTo = moment(product.specialPriceTo).format('YYYY-MM-DDTHH:mm:ss');

    return res.render('admin/masterProduct/addedit', {
      title: 'Edit Product',
      arrData: product,
      specialPriceFromDateTime: offerFrom,
      specialPriceToDateTime: offerTo,
      storeRefId,
      helper,
      pageSize: limit,
      currentPage: currPage,
      messages: req.flash('info'),
      errors: req.flash('errors')
    });

  } catch (error) {
    console.log(error);
    await log.errorInformationLog(error, 'masterProductsController/view');
    req.flash('errors', 'Something went wrong');
    return res.redirect('back');
  }
};



const addOrUpdate = async (req, res) => {
  var currPage = req.query.page ? req.query.page : 0;
  var pagesize = req.query.pagesize ? parseInt(req.query.pagesize) : 10;

  try {
    let sessionUserId = req.session.user.id;
    let form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      let id = fields.updateId[0];
      let title = fields.title[0];
      let sequence = fields.sequence[0] != '' ? fields.sequence[0] : null;
      let inStock = fields.inStock[0];
      let shortDescription = fields.shortDescription[0];
      let description = fields.description[0];
      let vegOnly = fields.vegOnly[0];
      let price = fields.price[0];
      let specialPrice = (fields.specialPrice && fields.specialPrice[0]) ? fields.specialPrice[0] : 0.00;
      let bestSellers = fields.bestSellers ? fields.bestSellers[0] : 'no';
      let newArrivals = fields.newArrivals ? fields.newArrivals[0] : 'no';
      let spicey = fields.spicey ? fields.spicey[0] : 'no';
      let featured = fields.featured ? fields.featured[0] : 'no';
      let isAddon = fields.isAddon ? fields.isAddon[0] : 'no';
      let refId = fields.refId[0];
      let merchantRefId = fields.merchantRefId[0];
      let categoryRefId = fields.categoryRefId[0];
      let subCategoryRefId = fields.subCategoryRefId[0] != '' ? fields.subCategoryRefId[0] : null;
      let status = fields.status[0];
      let specialPriceForArr = fields.specialPriceFor ? fields.specialPriceFor : "";

      let specialPriceFrom = (fields.specialPriceFrom && fields.specialPriceFrom[0] != '' && fields.specialPriceFrom[0] != null && fields.specialPriceFrom[0] != 'Invalid date') ? fields.specialPriceFrom[0] + ':00' : null;
      let specialPriceTo = (fields.specialPriceTo && fields.specialPriceTo[0] != '' && fields.specialPriceTo[0] != null && fields.specialPriceTo[0] != 'Invalid date') ? fields.specialPriceTo[0] + ':00' : null;
      let storeRefId = fields.storeRefIds && fields.storeRefIds[0] !== '' ? fields.storeRefIds.join(',') : null;
      let calories = (fields.calories && fields.calories[0] != '') ? fields.calories[0] : null;

      let specialPriceFor = null;
      let storeTypeCondition = [];
      if (specialPriceForArr != "" && specialPriceForArr.length > 0) {
        for (let i = 0; i < specialPriceForArr.length; i++) {
          storeTypeCondition.push(literal(`FIND_IN_SET('${specialPriceForArr[i]}', storeType)`));
        }
        specialPriceFor = specialPriceForArr.join(', ');
      }
      let storeIdsArr = [];

      var storeDetails = '';
      if (fields.storeRefIds && fields.storeRefIds.length > 0) {
        if (storeTypeCondition.length > 0) {
          storeDetails = await models.stores.findAll({
            attributes: ['id'],
            where: {
              status: 'Yes',
              refId: { [Op.in]: fields.storeRefIds },
              [Op.or]: storeTypeCondition
            }
          });
        } else {
          storeDetails = await models.stores.findAll({
            attributes: ['id'],
            where: {
              status: 'Yes',
              refId: { [Op.in]: fields.storeRefIds }
            }
          });
        }
      } else {
        storeDetails = await models.stores.findAll({ attributes: ['id'], where: { status: 'Yes' } });
      }
      if (storeDetails.length > 0) {
        storeIdsArr = storeDetails.map(store => store.id);
      }
      if (!id) {
        if (title != '' && sequence != '' && status != '') {
          await models.masterProducts.create({
            title: title,
            slug: title,
            sequence: sequence,
            inStock: inStock,
            shortDescription: shortDescription,
            description: description,
            vegOnly: vegOnly,
            price: price,
            specialPrice: specialPrice,
            specialPriceFrom: specialPriceFrom,
            specialPriceTo: specialPriceTo,
            bestSellers: bestSellers,
            newArrivals: newArrivals,
            spicey: spicey,
            featured: featured,
            isAddon: isAddon,
            status: status,
            calories: calories,
            specialPriceFor: specialPriceFor,
            storeRefId: storeRefId,
            createdBy: sessionUserId,
          }).then(async (value) => {
            if (value) {
              if (files.imageUrl[0].originalFilename != '' && files.imageUrl[0].originalFilename != null) {
                uploadImageResponse = await imageHelper.uploadAdminImage(files.imageUrl[0], 'wowmomo/masterProduct');
              }
              await models.products.update({
                calories: calories,
                bestSellers: bestSellers,
                newArrivals: newArrivals
              }, {
                where: { title: title }
              });
              await models.masterProducts.update({
                imageUrl: (uploadImageResponse && uploadImageResponse.url != null) ? uploadImageResponse.url : ''
              }, { where: { id: value.id } }).then(async function (val) {
                if (val) {
                  if (storeIdsArr.length > 0) {
                    let productDetails = await models.products.findAll({ attributes: ["id", 'title'], where: { title: title, status: 'active', storeId: { [Op.in]: storeIdsArr } } });
                    if (productDetails && productDetails.length > 0) {
                      let productIdsArray = productDetails.map(products => products.id);

                      if (productIdsArray.length > 0) {
                        await models.products.update({
                          specialPrice: specialPrice,
                          specialPriceFrom: specialPriceFrom,
                          specialPriceTo: specialPriceTo,
                          specialPriceFor: specialPriceFor
                        }, {
                          where: { id: { [Op.in]: productIdsArray } }
                        });
                      }
                    }
                  }
                  req.flash('info', 'Successfully  master product created');
                  return res.redirect(`/admin/masterProduct`);
                }
              })
            }
          }).catch((error) => {
            req.flash('errors', 'Something went wrong');
          });
        } else {
          req.flash('errors', 'Please fill the required fields.')
          return res.redirect('back')
        }
      } else {
        if (title != '' && status != '') {
          let uploadImageResponse = '';
          let productImage = await models.masterProducts.findOne({ attributes: ['imageUrl'], where: { id: id } });
          if (files.imageUrl[0].originalFilename != '' && files.imageUrl[0].originalFilename != null) {
            uploadImageResponse = await imageHelper.uploadAdminImage(files.imageUrl[0], 'wowmomo/masterProduct');
          }
          let oldImageUrl = productImage.imageUrl
          await models.masterProducts.update({
            title: title,
            slug: title,
            sequence: sequence,
            inStock: inStock,
            shortDescription: shortDescription,
            description: description,
            vegOnly: vegOnly,
            price: price,
            specialPrice: specialPrice,
            specialPriceFrom: specialPriceFrom,
            specialPriceTo: specialPriceTo,
            bestSellers: bestSellers,
            newArrivals: newArrivals,
            spicey: spicey,
            featured: featured,
            isAddon: isAddon,
            refId: refId,
            merchantRefId: merchantRefId,
            categoryRefId: categoryRefId,
            subCategoryRefId: subCategoryRefId,
            status: status,
            calories: calories,
            specialPriceFor: specialPriceFor,
            storeRefId: storeRefId,
            updatedBy: sessionUserId,
            imageUrl: (uploadImageResponse && uploadImageResponse.url != null) ? uploadImageResponse.url : oldImageUrl
          }, { where: { id: id } }).then(async (value) => {
            if (value) {
              await models.products.update({
                calories: calories,
                bestSellers: bestSellers,
                newArrivals: newArrivals
              }, {
                where: { title: title }
              });
              if (storeIdsArr.length > 0) {
                let productsCount = await models.products.findAll({ attributes: ["id", 'title'], where: { title: title, status: 'active', storeId: { [Op.in]: storeIdsArr } } });
                if (productsCount && productsCount.length > 0) {
                  let productIdsArray = productsCount.map(products => products.id);
                  if (productIdsArray.length > 0) {
                    await models.products.update({
                      specialPrice: specialPrice,
                      specialPriceFrom: specialPriceFrom,
                      specialPriceTo: specialPriceTo,
                      specialPriceFor: specialPriceFor
                    }, {
                      where: { status: 'active', id: { [Op.in]: productIdsArray } }
                    });
                  }
                }
              }
              req.flash('info', 'Successfully master products updated');
              return res.redirect(`/admin/masterProduct?page=${currPage}&pagesize=${pagesize}&brandIds=${req?.query?.brandIds}`);
            }
          }).catch((error) => {
            req.flash('errors', 'Something went wrong');
          });
        } else {
          req.flash('errors', 'Please fill the required fields.')
          return res.redirect('back')
        }
      }
    });
  } catch {
    console.log(error);
    await log.errorInformationLog(error, 'masterProductsController/addOrUpdate');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

module.exports = {
  productList,
  view,
  addOrUpdate
};