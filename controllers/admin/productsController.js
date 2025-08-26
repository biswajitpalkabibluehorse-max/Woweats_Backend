var models = require("../../models/index");
const Excel = require("exceljs");
var fs = require("fs");
var multiparty = require("multiparty");
const paginate = require("express-paginate");
var helper = require("../../helpers/helper_functions");
const sequelize = require("../../config/db.connection")
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const moment = require('moment');
const csv = require('fast-csv');
// const adminRolePermission = require("../../helpers/adminRolePermission");
const { execFileSync } = require("child_process");
const log = require("../../helpers/logErrorData");
const formidable = require('formidable');


const productList = async (req, res) => {

  try {
    // Check user permission
    const userPermission = true;
    if (!userPermission) {
      req.flash('errors', 'Contact Your administrator for permission');
      return res.redirect('/admin/dashboard');
    }
    // Extracting query parameters
    const currPage = req.query.page ? parseInt(req.query.page) : 0;
    const limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;
    const offset = currPage > 0 ? (currPage - 1) * limit : 0;
    const keyword = req.query.search ? req.query.search.trim() : "";
    const brandIds = req.query.brandIds ? req.query.brandIds.split(',') : [];
    const categoryIds = req.query.categoryIds ? req.query.categoryIds.split(',') : [];
    const storeIds = req.query.storeIds ? req.query.storeIds.split(',') : [];
    const catFilter = req.query.filter || "";
    const storeFilter = req.query.storeId || "101";
    const searchStore = req.query.storeSearchText || "";
    const searchCategory = req.query.categorySearchText || "";

    // Fetch brand list and category list
    const brandList = await models.client.findAll({
      attributes: ['id', 'name'],
      where: { status: 'active' }
    });

    let storeList = [];
    for (let data of brandList) {
      const stores = await models.stores.findAll({
        attributes: ['id', 'clientId', 'storeName', 'refId'],
        where: { status: 'Yes', clientId: data.id },
      });
      storeList = storeList.concat(stores);
    }

    let categoryList = [];

    // Show category list only when storeIds are selected (after brand/store selection)
    if (storeIds.length > 0) {
      const category = await models.categories.findAll({
        attributes: ['id', 'title', 'storeId'],
        where: {
          status: 'Yes',
          ...(storeIds.length > 0 && { storeId: { [Op.in]: storeIds } }),
          ...(searchCategory && { title: { [Op.like]: `%${searchCategory}%` } }),
        },
      });
      categoryList = categoryList.concat(category);
    }



    // Build where condition for product search
    let whereCondition = {
      visibility: 'Catalog',
      title: { [Op.like]: `%${keyword}%` },
      isConfigurable: { [Op.in]: [0, null] }
    };

    // Handle filtering by brand or store
    let storeDetails = [];
    if (brandIds.length > 0) {
      storeDetails = await models.stores.findAll({
        attributes: ['id', 'storeName'],
        where: {
          status: 'Yes',
          clientId: { [Op.in]: brandIds },
          storeName: { [Op.like]: `%${searchStore}%` },
        }
      });
      const storeIdsFromBrand = storeDetails.map(store => store.id);
      console.log(whereCondition);
      if (storeIdsFromBrand.length > 0) {
        whereCondition.storeId = { [Op.in]: storeIdsFromBrand };
      }
      if (storeIds.length > 0) {
        whereCondition.storeId = { [Op.in]: storeIds };
        if (categoryIds.length > 0) {
          const productDetails = await models.productCategory.findAll({
            attributes: ['productId'],
            where: {
              categoryId: { [Op.in]: categoryIds },
              storeId: { [Op.in]: storeIds }
            }
          });
          const filteredProductIds = productDetails.map(product => product.productId);
          whereCondition.id = { [Op.in]: filteredProductIds };
        }
      }
    } else {
      whereCondition.storeId = null;
    }

    try {
      // Fetch product count and products
      const productCount = await models.products.count({ where: whereCondition });
      let products = [];
      if (productCount > 0) {
        products = await models.products.findAll({
          where: whereCondition,
          order: [['id', 'DESC']],
          offset: offset,
          limit: limit,
          include: [
            {
              model: models.stores,
              attributes: ['storeName'],
              required: false
            }
          ]
        });
        // console.log("22222222222222222222222222222222222222");
        // console.log(JSON.stringify(products));
        // console.log("33333333333333333333333333333333333333");
        // Fetch product categories
        const productCategory = await models.productCategory.findAll({
          attributes: ['id', 'categoryId', 'productId'],
          include: [{
            model: models.categories,
            attributes: ['title']
          }],
          where: { productId: products.map(product => product.id) }
        });

        const itemCount = productCount;
        const pageCount = Math.ceil(productCount / limit);
        const previousPageLink = paginate.hasNextPages(req)(pageCount);
        const startItemsNumber = currPage === 0 || currPage === 1 ? 1 : (currPage - 1) * limit + 1;
        const endItemsNumber = pageCount === currPage || pageCount === 1 ? itemCount : currPage * limit;

        const data = {
          title: "Product",
          arrCatFilter: catFilter ? 'all' : '',
          arrSearchData: keyword,
          arrData: products,
          brandList,
          categoryList,
          selectedBrand: brandIds,
          selectedCategory: categoryIds,
          storeDetails,
          selectedStore: storeIds,
          arrProductCategory: productCategory,
          helper: helper,
          messages: req.flash("info"),
          errors: req.flash("errors"),
          pageCount,
          itemCount,
          pageSize: limit,
          currentPage: currPage,
          searchStore,
          searchCategory,
          previousPage: previousPageLink,
          startingNumber: startItemsNumber,
          endingNumber: endItemsNumber,
          pages: paginate.getArrayPages(req)(limit, pageCount, currPage)
        }
        let tempData = JSON.parse(JSON.stringify(data))
        return res.render('admin/products/list', tempData);
      } else {
        const emptyData = {
          title: "Product",
          arrCatFilter: catFilter ? 'all' : '',
          arrSearchData: '',
          arrData: '',
          brandList,
          categoryList,
          selectedBrand: brandIds,
          selectedCategory: categoryIds,
          storeDetails,
          selectedStore: storeIds,
          arrProductCategory: '',
          helper: helper,
          messages: req.flash("info"),
          errors: req.flash("errors"),
          pageCount: 0,
          itemCount: 0,
          pageSize: limit,
          currentPage: currPage,
          searchStore,
          searchCategory,
          previousPage: '',
          startingNumber: '',
          endingNumber: '',
          pages: paginate.getArrayPages(req)(limit, 0, currPage, keyword)
        }
        let tmpEmptyData = JSON.parse(JSON.stringify(emptyData))
        return res.render('admin/products/list', tmpEmptyData);
      }
    } catch (error) {
      req.flash('errors', 'Something went wrong');
      return res.redirect('back');
    }
  } catch (error) {
    await log.errorInformationLog(error, 'productsController/productList');
    req.flash('errors', 'Something went wrong');
    return res.redirect('back');
  }
};

const view = async (req, res) => {
  try {
    let id = req.params.id;
    if (!id) {
      return res.render('admin/products/addedit', {
        title: 'Add  Product',
        arrData: '',
        specialPriceFrom: '',
        specialPriceTo: '',
        helper: helper,
        messages: req.flash('info'),
        errors: req.flash('errors')
      });
    } else {
      
      let product = await models.products.findOne({ where: { id: id } });
      const offerFrom = moment(product.specialPriceFrom).format('YYYY-MM-DDTHH:mm:ss');
      const offerTo = moment(product.specialPriceTo).format('YYYY-MM-DDTHH:mm:ss');
      if (product) {
        return res.render('admin/products/addedit', {
          title: 'Edit  Product ',
          arrData: product,
          specialPriceFrom: offerFrom,
          specialPriceTo: offerTo,
          helper: helper,
          messages: req.flash('info'),
          errors: req.flash('errors')
        });
      }
    }
  } catch {
    await log.errorInformationLog(error, 'productsController/view');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addOrUpdate = async (req, res) => {
  try {
    let sessionUserId = req.session.user.id;
    let form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      let id = fields.updateId[0];
      let title = fields.title[0];
      let sequence = fields.sequence[0] ? fields.sequence[0] : null;
      let inStock = fields.inStock[0];
      let shortDescription = fields.shortDescription[0];
      let description = fields.description[0];
      let vegOnly = fields.vegOnly[0];
      let price = fields.price[0];
      let specialPrice = fields.specialPrice[0] ? fields.specialPrice[0] : null;
      let specialPriceFrom = (fields.specialPriceFrom && fields.specialPriceFrom[0] != '' && fields.specialPriceFrom[0] != null && fields.specialPriceFrom[0] != 'Invalid date') ? fields.specialPriceFrom[0] + ':00' : null;
      let specialPriceTo = (fields.specialPriceTo && fields.specialPriceTo[0] != '' && fields.specialPriceTo[0] != null && fields.specialPriceTo[0] != 'Invalid date') ? fields.specialPriceTo[0] + ':00' : null;

      let bestSellers = fields.bestSellers ? fields.bestSellers[0] : 'no';
      let newArrivals = fields.newArrivals ? fields.newArrivals[0] : 'no';
      let spicey = fields.spicey ? fields.spicey[0] : 'no';
      let featured = fields.featured ? fields.featured[0] : 'no';
      let isAddon = fields.isAddon ? fields.isAddon[0] : 'no';
      let storeId = fields.storeId[0];
      let storeRefId = fields.storeRefId[0];
      let refId = fields.refId[0];
      let merchantRefId = fields.merchantRefId[0];
      let categoryRefId = fields.categoryRefId[0];
      let subCategoryRefId = fields.subCategoryRefId[0];
      let specialPriceForArr = fields.specialPriceFor ? fields.specialPriceFor : "";
      let status = fields.status[0];

      let specialPriceFor = null;
      if (specialPriceForArr != "" && specialPriceForArr.length > 0) {
        specialPriceFor = specialPriceForArr.join(', ');
      }
      if (!id) {
        if (title != '' && status != '') {
          await models.products.create({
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
            specialPriceFor: specialPriceFor,
            bestSellers: bestSellers,
            newArrivals: newArrivals,
            spicey: spicey,
            featured: featured,
            isAddon: isAddon,
            status: status,
            createdBy: sessionUserId,
          }).then(async (value) => {
            if (value) {
              if (files.imageUrl[0].originalFilename != '' && files.imageUrl[0].originalFilename != null) {
                let ProductImage = Date.now() + files.imageUrl[0].originalFilename;
                let ImageExt = ProductImage.split('.').pop();
                let productImageWithEXT = Date.now() + files.imageUrl[0] + "." + ImageExt;
                var userFinalimageUrl = productImageWithEXT.replace("[object Object]", "");
                await helper.createDirectory('public/admin/product/');
                let tempPath = files.imageUrl[0].path;
                let fileName = userFinalimageUrl;
                let targetPath = fileName;
                await helper.uploadProductImageFiles(tempPath, targetPath);
              }
              await models.products.update({
                imageUrl: userFinalimageUrl
              }, { where: { id: value.id } }).then(function (val) {
                if (val) {
                  req.flash('info', 'Successfully  product created');
                  return res.redirect(`/admin/products`);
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
          let productImage = await models.products.findOne({ attributes: ['imageUrl'], where: { id: id } });
          if (files.imageUrl[0].originalFilename != '' && files.imageUrl[0].originalFilename != null) {
            let ProductImage = Date.now() + files.imageUrl[0].originalFilename;
            let ImageExt = ProductImage.split('.').pop();
            let productImageWithEXT = Date.now() + files.imageUrl[0] + "." + ImageExt;
            var userFinalimageUrl = productImageWithEXT.replace("[object Object]", "");
            await helper.createDirectory('public/admin/product/');
            let tempPath = files.imageUrl[0].path;
            let fileName = userFinalimageUrl;
            let targetPath = fileName;
            await helper.uploadProductImageFiles(tempPath, targetPath);
          }
          let oldImageUrl = productImage.imageUrl
          await models.products.update({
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
            specialPriceFor: specialPriceFor,
            bestSellers: bestSellers,
            newArrivals: newArrivals,
            spicey: spicey,
            featured: featured,
            isAddon: isAddon,
            storeId: storeId,
            storeRefId: storeRefId,
            refId: refId,
            merchantRefId: merchantRefId,
            categoryRefId: categoryRefId,
            subCategoryRefId: subCategoryRefId,
            status: status,
            updatedBy: sessionUserId,
            imageUrl: userFinalimageUrl ? userFinalimageUrl : oldImageUrl,
          }, { where: { id: id } }).then(function (value) {
            console.log("ppppppppppppppppppppppppppppppp");

            if (value) {
              console.log("sssssssssssssssss" + value);

              req.flash('info', 'Successfully products updated');
              return res.redirect(`/admin/products?brandIds=${req?.query?.brandIds}&storeIds=${req?.query?.storeIds}`);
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
    await log.errorInformationLog(error, 'productsController/addOrUpdate');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addGenInfo = async (req, res) => {
  var sessionUserId = req.session.user.id;
  const role = req.session.role;
  const permissions = req.session.permissions;
  try {
    // const userRolePermission = await adminRolePermission(role, permissions, 'Products');
    // if (userRolePermission == false) {
    //   req.flash('errors', 'Contact Your administrator for permission');
    //   res.redirect('/admin/dashboard');
    // } else {

    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var productSku = fields.sku[0];
      var storeIds = fields.storeIds[0];
      var productId = fields.updateId[0];
      var hiddenCategoryIds = JSON.parse(storeIds);
      var sessionStoreId = req.session.user.storeId;
      let hiddenTagIdArr = [];
      if (fields.hiddenTagIds && fields.hiddenTagIds[0] != '' && fields.hiddenTagIds[0] != null) {
        hiddenTagIdArr = fields.hiddenTagIds[0].split(',');
      }
      let hiddenRelatedProductIdArr = [];
      if (fields.hiddenRelatedProductIds && fields.hiddenRelatedProductIds[0] != '' && fields.hiddenRelatedProductIds[0] != null) {
        hiddenRelatedProductIdArr = fields.hiddenRelatedProductIds[0].split(',');
      }
      let vegOnly = 'no';
      if (fields.vegOnly == 'yes') {
        vegOnly = 'yes';
      }
      let bestSellers = 'no';
      if (fields.bestSellers == 'yes') {
        bestSellers = 'yes';
      }
      let newArrivals = 'no';
      if (fields.newArrivals == 'yes') {
        newArrivals = 'yes';
      }
      let isConfigurable = 0;
      if (fields.type[0] == 'Addon') {
        isConfigurable = null;
      }
      let specialPrice = fields.specialPrice;
      if (fields.specialPrice == '') {
        specialPrice = 0.00;
      }
      let countryOriginData = null;
      if (fields.countryOrigin && fields.countryOrigin[0] != '') {
        countryOriginData = fields.countryOrigin[0];
      }
      let brandData = null;
      if (fields.brand && fields.brand[0] != '') {
        brandData = fields.brand[0];
      }
      if (productSku != '' && productSku != null) {
        if (productId != '' && productId != null) {
          models.products.update({
            status: 'active',
            vegOnly: vegOnly,
            bestSellers: bestSellers,
            newArrivals: newArrivals,
            storeId: sessionStoreId,
            title: fields.title[0],
            sku: fields.sku[0],
            slug: fields.slug[0],
            price: fields.price[0],
            specialPrice: specialPrice ? specialPrice : null,
            specialPriceFrom: fields.specialPriceFrom[0] ? fields.specialPriceFrom[0] : null,
            specialPriceTo: fields.specialPriceTo[0] ? fields.specialPriceTo[0] : null,
            weight: fields.weight[0] ? fields.weight[0] : null,
            visibility: 'Catalog',
            couponDescription: fields.couponDescription[0] ? fields.couponDescription[0] : null,
            isConfigurable: isConfigurable,
            headerTitle: fields.headerTitle[0],
            countryOrigin: countryOriginData,
            updatedBy: sessionUserId
          }, { where: { id: productId } }).then(async function (product) {
            if (product) {
              const stock = fields.stock[0] || ''
              await models.inventory.create({
                productId: productId,
                storeId: sessionStoreId,
                stock: stock,
                remarks: `${stock} new quantity added`
              })
              if (hiddenCategoryIds.length > 0) {
                var deletecapPro = await models.productCategory.destroy({ where: { productId: productId, storeId: sessionStoreId } });
                for (var i = 0; i < hiddenCategoryIds.length; i++) {
                  await models.productCategory.create({
                    storeId: sessionStoreId,
                    categoryId: hiddenCategoryIds[i].id,
                    productId: productId,
                  })
                }
              }

              var deletecTagPro = await models.productTags.destroy({ where: { productId: productId, storeId: sessionStoreId } });
              if (hiddenTagIdArr.length > 0) {
                for (var i = 0; i < hiddenTagIdArr.length; i++) {
                  await models.productTags.create({
                    storeId: sessionStoreId,
                    tagId: hiddenTagIdArr[i],
                    productId: productId,
                  })
                }
              }

              var deletecRelatedProduct = await models.relatedProduct.destroy({ where: { productId: productId, storeId: sessionStoreId } });
              if (hiddenRelatedProductIdArr.length > 0) {
                for (var i = 0; i < hiddenRelatedProductIdArr.length; i++) {
                  await models.relatedProduct.create({
                    storeId: sessionStoreId,
                    selectedProductId: hiddenRelatedProductIdArr[i],
                    type: 'Related',
                    productId: productId,
                  })
                }
              }

              req.flash("info", "Successfully Updated");
              return res.redirect("/admin/products/addedit/" + productId);
            } else {
              req.flash("errors", "Something Worng! Please try again.");
              return res.redirect("back");
            }
          })
        } else {
          var skuCheck = await models.products.findAll({ attributes: ['id', 'title', 'sku'], where: { storeId: sessionStoreId, sku: productSku } });
          if (skuCheck.length > 0) {
            req.flash("errors", "Sku already exit.");
            return res.redirect("back");
          } else {
            models.products.create({
              status: 'active',
              vegOnly: vegOnly,
              bestSellers: bestSellers,
              newArrivals: newArrivals,
              storeId: sessionStoreId,
              title: fields.title[0],
              sku: fields.sku[0],
              slug: fields.slug[0],
              price: fields.price[0],
              specialPrice: specialPrice,
              specialPriceFrom: fields.specialPriceFrom[0] ? fields.specialPriceFrom[0] : null,
              specialPriceTo: fields.specialPriceTo[0] ? fields.specialPriceTo[0] : null,
              weight: fields.weight[0] ? fields.weight[0] : null,
              visibility: 'Catalog',
              couponDescription: fields.couponDescription[0] ? fields.couponDescription[0] : null,
              isConfigurable: isConfigurable,
              headerTitle: fields.headerTitle[0],
              countryOrigin: countryOriginData,
              createdBy: sessionUserId
            }).then(async function (product) {
              if (product) {
                const stock = fields.stock[0] || ''
                await models.inventory.create({
                  productId: product.id,
                  storeId: sessionStoreId,
                  stock: stock
                })
                if (hiddenCategoryIds.length > 0) {
                  var deletecapPro = await models.productCategory.destroy({ where: { productId: product.id } });
                  for (var i = 0; i < hiddenCategoryIds.length; i++) {
                    models.productCategory.create({
                      storeId: sessionStoreId,
                      categoryId: hiddenCategoryIds[i].id,
                      productId: product.id,
                    })
                  }
                }

                if (hiddenTagIdArr.length > 0) {
                  for (var i = 0; i < hiddenTagIdArr.length; i++) {
                    await models.productTags.create({
                      storeId: sessionStoreId,
                      tagId: hiddenTagIdArr[i],
                      productId: product.id,
                    })
                  }
                }

                if (hiddenRelatedProductIdArr.length > 0) {
                  for (var i = 0; i < hiddenRelatedProductIdArr.length; i++) {
                    await models.relatedProduct.create({
                      storeId: sessionStoreId,
                      selectedProductId: hiddenRelatedProductIdArr[i],
                      type: 'Related',
                      productId: product.id,
                    })
                  }
                }

                req.flash("info", "Successfully Updated");
                return res.redirect("/admin/products/addedit/" + product.id);
              } else {
                req.flash("errors", "Something Worng! Please try again.");
                return res.redirect("back");
              }
            })
          }
        }
      } else {
        req.flash("errors", "Product sku is required.");
        return res.redirect("back");
      }
    });
    // }
  } catch (error) {
    await log.errorInformationLog(error, 'productsController/addGenInfo');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addAttrInfo = async (req, res) => {
  try {
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var productId = fields.updateId[0];
      if (productId != '' && productId != null) {

        delete fields.updateId;
        Object.keys(fields).forEach((item, index) => {
          sequelize.query(`UPDATE products SET ${item}='${fields[item]}' WHERE id=${productId}`)
        })
        req.flash('info', 'Successfully updated');
        res.redirect('back');
      } else {
        let query = `INSERT INTO products (`
        let value = '';
        delete fields.updateId;
        Object.keys(fields).forEach((item, index) => {
          if (index === Object.keys(fields).length - 1) {
            query += `${item} `;
            value += `'${fields[item]}'`
          } else {
            query += `${item}, `;
            value += `'${fields[item]}',`
          }
        })
        query += ') VALUES (' + value + ');';
        sequelize.query(query).then((success) => {
          req.flash('info', 'Successfully created');
          res.redirect('back');
        }).catch((error) => {
          req.flash('errors', 'Something went wrong');
          res.redirect('back');
        })
      }
    })
  } catch {
    await log.errorInformationLog(error, 'productsController/addAttrInfo');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }

}

const addFile = async (req, res) => {
  try {
    var sessionStoreId = req.session.user.storeId;
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var productImages = files?.image ? files?.image : [];

      let productThumbnailImage = ''
      if (files && files != null && files != '') {
        if (files?.thumbnailImage && files?.thumbnailImage != null && files?.thumbnailImage != '') {
          if (files?.thumbnailImage[0]?.originalFilename && files?.thumbnailImage[0]?.originalFilename != null && files?.thumbnailImage[0]?.originalFilename != '') {
            productThumbnailImage = files?.thumbnailImage[0]?.originalFilename ? files?.thumbnailImage[0]?.originalFilename : '';
          }
        }
      }
      var productId = fields.updateIdForFile[0];
      if (productId && productId != null && productId != '') {

        if (productThumbnailImage != '' && productImages.length > 0) {

          var productThumbnailImageDetails = await models.productImages.findOne({ attributes: ['id', 'file'], where: { productId: productId, isPrimary: 'Yes', storeId: sessionStoreId, } });

          var proThumbImage = Date.now() + files.thumbnailImage[0].originalFilename;
          var proThumbImageExt = proThumbImage.split('.').pop();
          var proThumbWithEXT = Date.now() + files.thumbnailImage[0] + "." + proThumbImageExt;
          var finalProThumbImage = proThumbWithEXT.replace("[object Object]", "");
          helper.createDirectory('public/admin/products/image/');
          var proThumbTempPath = files.thumbnailImage[0].path;
          var proThumbFileName = finalProThumbImage;
          var proThumbTargetPath = proThumbFileName;
          helper.uploadProductThumbnailImageFiles(proThumbTempPath, proThumbTargetPath);

          if (productThumbnailImageDetails && productThumbnailImageDetails?.id != '' && productThumbnailImageDetails?.id != null) {
            await models.productImages.update({ productId: productId, storeId: sessionStoreId, file: finalProThumbImage, isPrimary: 'Yes' }, { where: { id: productThumbnailImageDetails.id } });
          } else {
            await models.productImages.create({ productId: productId, storeId: sessionStoreId, file: finalProThumbImage, isPrimary: 'Yes' });
          }
          if (files?.image[0] && files?.image[0].originalFilename != '' && files?.image[0].originalFilename != null) {
            for (var i = 0; i < productImages.length; i++) {

              var tempPath = productImages[i].path;
              var fileName = productImages[i].originalFilename;
              var targetPath = fileName;
              helper.uploadProductImage(tempPath, targetPath);

              await models.productImages.create({ productId: productId, storeId: sessionStoreId, file: productImages[i].originalFilename });
            };
          }
          req.flash("info", "Product Images Saved Successfully.");
          return res.redirect("/admin/products/addedit/" + productId);

        } else if (productThumbnailImage && productThumbnailImage != '' && productThumbnailImage != null && productImages.length <= 0) {

          var productThumbnailImageDetails = await models.productImages.findOne({ attributes: ['id', 'file'], where: { productId: productId, isPrimary: 'Yes', storeId: sessionStoreId, } });

          var proThumbImage = Date.now() + files.thumbnailImage[0].originalFilename;
          var proThumbImageExt = proThumbImage.split('.').pop();
          var proThumbWithEXT = Date.now() + files.thumbnailImage[0] + "." + proThumbImageExt;
          var finalProThumbImage = proThumbWithEXT.replace("[object Object]", "");
          helper.createDirectory('public/admin/products/image/');
          var proThumbTempPath = files.thumbnailImage[0].path;
          var proThumbFileName = finalProThumbImage;
          var proThumbTargetPath = proThumbFileName;
          helper.uploadProductThumbnailImageFiles(proThumbTempPath, proThumbTargetPath);

          if (productThumbnailImageDetails && productThumbnailImageDetails?.id != '' && productThumbnailImageDetails?.id != null) {
            await models.productImages.update({ productId: productId, storeId: sessionStoreId, file: finalProThumbImage, isPrimary: 'Yes' }, { where: { id: productThumbnailImageDetails.id } });
          } else {
            await models.productImages.create({ productId: productId, storeId: sessionStoreId, file: finalProThumbImage, isPrimary: 'Yes' });
          }
          req.flash("info", "Product Images Saved Successfully.");
          return res.redirect("/admin/products/addedit/" + productId);

        } else if (productImages.length > 0 && productThumbnailImage == '') {

          helper.createDirectory('public/admin/products/image/');
          for (var i = 0; i < productImages.length; i++) {

            var tempPath = productImages[i].path;
            var fileName = productImages[i].originalFilename;
            var targetPath = fileName;
            helper.uploadProductImage(tempPath, targetPath);

            await models.productImages.create({ productId: productId, storeId: sessionStoreId, file: productImages[i].originalFilename });
          };
          req.flash("info", "Product Images Saved Successfully.");
          return res.redirect("/admin/products/addedit/" + productId);
        } else {
          req.flash("info", "No Images Found.");
          return res.redirect("/admin/products/addedit/" + productId);
        }
      } else {
        req.flash("info", "Product Images Not Upload.");
        return res.redirect("/admin/products/addedit/" + productId);
      }
    })
  } catch {
    await log.errorInformationLog(error, 'productsController/addFile');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addContentInfo = async (req, res) => {
  try {
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var productId = fields.updateId[0];
      if (productId != '') {
        models.products.update({
          description: fields.description[0],
          shortDescription: fields.shortDescription[0],
        }, { where: { id: productId } }).then(function (upd) {
          req.flash("info", "Successfully Updated");
          return res.redirect("/admin/products/addedit/" + productId);
        })
      } else {
        models.products.create({
          description: fields.description[0],
          shortDescription: fields.shortDescription[0],
        }).then(function (product) {
          req.flash("info", "Successfully Created");
          return res.redirect("/admin/products/addedit/" + product.id);
        })
      }
    });
  } catch {
    await log.errorInformationLog(error, 'productsController/addContentInfo');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addSeoInfo = async (req, res) => {
  try {
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var productId = fields.updateId[0];
      if (productId != '') {
        models.products.update({
        }, { where: { id: productId } }).then(function (upd) {
          req.flash("info", "Successfully Updated");
          return res.redirect("/admin/products/addedit/" + productId);
        })
      } else {
        models.products.create({
        }).then(function (product) {
          req.flash("info", "Successfully Created");
          return res.redirect("/admin/products/addedit/" + product.id);
        })
      }
    });
  } catch {
    await log.errorInformationLog(error, 'productsController/addSeoInfo');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const removeImages = async (req, res) => {
  try {
    var productId = req.params.productId;
    var imgId = req.params.imgId;
    if (productId != '' && imgId != '') {
      var productImageDetails = await models.productImages.findOne({ where: { id: imgId, productId: productId } });
      var fileName = productImageDetails.file;
      fs.unlink('public/admin/products/image/' + fileName, function (err) {
      });
      models.productImages.destroy({ where: { id: imgId, productId: productId } }).then(function (dst) {
        if (dst) {
          req.flash("info", "Image Successfully Removed");
          return res.redirect("/admin/products/addedit/" + productId);
        } else {
          req.flash("errors", "Something Worng! Please try again.");
          return res.redirect("/admin/products/addedit/" + productId);
        }
      })
    }
  } catch {
    await log.errorInformationLog(error, 'productsController/removeImages');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addRelPro = async (req, res) => {
  try {
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var selectProduct = fields.selectProduct[0];
      var arrSelectProduct = selectProduct.split(',');
      var productId = fields.productId[0];
      var storeId = fields.storeId[0];
      if (selectProduct != '' && productId != '') {
        for (var i = 0; i < arrSelectProduct.length; i++) {
          models.relatedProduct.create({
            productId: productId,
            storeId: storeId,
            selectedProductId: arrSelectProduct[i],
            type: 'Related',
            createdAt: Date.now()
          }).then(function (crt) {
            req.flash("info", "Related Product Added Successfully");
            return res.redirect("/admin/products/addedit/" + productId);
          })
        }
      } else {
        req.flash("errors", "Please try again.");
        return res.redirect("/admin/products/addedit/" + productId);
      }
    })
  } catch {
    await log.errorInformationLog(error, 'productsController/addRelPro');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addUpSellPro = async (req, res) => {
  try {
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var selectProduct = fields.selectProduct[0];
      var arrSelectProduct = selectProduct.split(',');
      var productId = fields.productId[0];
      var storeId = fields.storeId[0];
      if (selectProduct != '' && productId != '') {
        for (var i = 0; i < arrSelectProduct.length; i++) {
          models.relatedProduct.create({
            productId: productId,
            storeId: storeId,
            selected_id: arrSelectProduct[i],
            type: 'Up-Sells',
            createdAt: Date.now()
          }).then(function (crt) {
            req.flash("info", "Up-Sells Product Added Successfully");
            return res.redirect("/admin/products/addedit/" + productId);
          })
        }
      } else {
        req.flash("errors", "Please try again.");
        return res.redirect("/admin/products/addedit/" + productId);
      }
    })
  } catch {
    await log.errorInformationLog(error, 'productsController/addUpSellPro');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addCrossSellsPro = async (req, res) => {
  try {
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var selectProduct = fields.selectProduct[0];
      var arrSelectProduct = selectProduct.split(',');
      var productId = fields.productId[0];
      var storeId = fields.storeId[0];
      if (selectProduct != '' && productId != '') {
        for (var i = 0; i < arrSelectProduct.length; i++) {
          models.relatedProduct.create({
            productId: productId,
            storeId: storeId,
            selected_id: arrSelectProduct[i],
            type: 'Cross-Sells',
            createdAt: Date.now()
          }).then(function (crt) {
            req.flash("info", "Cross-Sells Product Added Successfully");
            return res.redirect("/admin/products/addedit/" + productId);
          })
        }
      } else {
        req.flash("errors", "Please try again.");
        return res.redirect("/admin/products/addedit/" + productId);
      }
    })
  } catch {
    await log.errorInformationLog(error, 'productsController/addCrossSellsPro');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addAddonPro = async (req, res) => {
  try {
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var selectProduct = fields.selectProduct[0];
      var arrSelectProduct = selectProduct.split(',');
      var productId = fields.productId[0];
      var storeId = fields.storeId[0];
      if (selectProduct != '' && p_id != '') {
        for (var i = 0; i < arrSelectProduct.length; i++) {
          models.relatedProduct.create({
            productId: productId,
            storeId: arrSelectProduct[i],
            type: 'Add-on',
            createdAt: Date.now()
          }).then(function (crt) {
            req.flash("info", "Add-on Product Added Successfully");
            return res.redirect("/admin/products/addedit/" + productId);
          })
        }
      } else {
        req.flash("errors", "Please try again.");
        return res.redirect("/admin/products/addedit/" + productId);
      }
    })
  } catch {
    await log.errorInformationLog(error, 'productsController/addAddonPro');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const configProduct = async (req, res) => {
  try {
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var org_product_id = fields.mailProductId[0];
      var productDetails = await models.products.findOne({ where: { id: org_product_id } });
      var conf_pro_size = JSON.parse(JSON.stringify(fields.conf_pro_size));
      var conf_pro_price = JSON.parse(JSON.stringify(fields.conf_pro_price));
      var conf_pro_spl_price = JSON.parse(JSON.stringify(fields.conf_pro_spl_price));
      var conf_pro_qty = JSON.parse(JSON.stringify(fields.conf_pro_qty));
      var conf_product_id = JSON.parse(JSON.stringify(fields.conf_id));
      for (var i = 0; i < conf_pro_size.length; i++) {
        if (conf_product_id[i] == '') {
          models.products.create({
            title: productDetails.title,
            storeId: productDetails.storeId,
            sku: productDetails.sku + '-' + conf_pro_size[i],
            headerTitle: productDetails.headerTitle,
            slug: productDetails.slug + '-' + conf_pro_size[i],
            countryOrigin: productDetails.countryOrigin,
            shortDescription: productDetails.shortDescription,
            description: productDetails.description,
            price: conf_pro_price[i],
            specialPrice: conf_pro_spl_price[i],
            specialPriceFrom: null,
            specialPriceTo: null,
            bestSellers: productDetails.bestSellers,
            newArrivals: productDetails.newArrivals,
            spicey: productDetails.spicey,
            trending: productDetails.trending,
            featured: productDetails.featured,
            vegOnly: productDetails.vegOnly,
            onSale: productDetails.onSale,
            weight: productDetails.weight,
            isConfigurable: productDetails.id,
            visibility: productDetails.visibility,
            inventory: productDetails.inventory,
            sequence: productDetails.sequence,
            createdBy: productDetails.createdBy,
            createdAt: Date.now()
          }).then(async function (value) {
            await models.inventory.create({
              productId: value.id,
              storeId: value.storeId,
              stock: conf_pro_qty[i - 1],
              status: 'Yes',
              remarks: 'new quantity added',
              createdBy: value.createdBy,
              createdAt: Date.now()
            }).then(function (val) {
              if (val) {
                req.flash("info", "Configurable Product Added Successfully");
                return res.redirect("/admin/products/addedit/" + org_product_id);
              }
            }).catch(function (error) {
              req.flash('errors', 'Something went wrong');
            });
          })
        } else {
          models.products.update({
            title: productDetails.title,
            sku: productDetails.sku,
            short_description: productDetails.short_description,
            description: productDetails.description,
            keyword: productDetails.keyword,
            price: conf_pro_price[i],
            specialPrice: conf_pro_spl_price[i],
            is_configurable: productDetails.id,
            inventory: productDetails.inventory,
            veg_only: productDetails.veg_only,
            best_sellers: productDetails.best_sellers,
            new_arrivals: productDetails.new_arrivals,
          }, { where: { id: conf_product_id[i], isConfigurable: org_product_id } }).then(function (upd) {
            req.flash("info", "Configurable Product Added Successfully");
            return res.redirect("/admin/products/addedit/" + org_product_id);
          })
        }
      }
    })
  } catch {
    await log.errorInformationLog(error, 'productsController/configProduct');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addcustomeOption = async (req, res) => {
  try {
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var value = '';
      var page_product_id = fields.page_product_id[0];
      var page_option_id = fields.page_option_id ? fields.page_option_id[0] : '';
      var option_title = fields.option_title[0];
      var option_type = fields.option_type[0];
      var is_required = fields.is_required[0];
      var option_text_price = fields.option_text_price ? fields.option_text_price[0] : '';
      var option_sel_title = fields.option_sel_title ? fields.option_sel_title[0] : '';
      var option_sel_price = fields.option_sel_price ? fields.option_sel_price[0] : '';
      if (option_text_price != '' && option_text_price != null) {
        value = { "title": "", "price": option_text_price };
      } else {
        value = { "title": option_sel_title, "price": option_sel_price };
      }
      if (!page_option_id) {
        models.option.create({
          title: option_title,
          type: option_type,
          is_required: is_required
        }).then(function (crt) {
          models.option_value.create({
            option_id: crt.id,
            value: JSON.stringify(value)
          }).then(function (crt2) {
            models.option_product.create({
              option_id: crt.id,
              product_id: page_product_id
            })
          })
        })
        req.flash("info", "Custom Option Added Successfully");
        return res.redirect("/admin/products/addedit/" + page_product_id);
      } else {
        models.option.update({
          title: option_title,
          type: option_type,
          is_required: is_required
        }, { where: { id: page_option_id } }).then(function (crt) {
          models.option_value.update({
            option_id: page_option_id,
            value: JSON.stringify(value)
          }, { where: { option_id: page_option_id } }).then(function (crt2) {
            models.option_product.update({
              option_id: page_option_id,
              product_id: page_product_id
            }, { where: { option_id: page_option_id } })
          })
        })
        req.flash("info", "Custom Option Updated Successfully");
        return res.redirect("/admin/products/addedit/" + page_product_id);
      }

    });
  } catch {
    await log.errorInformationLog(error, 'productsController/addcustomeOption');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const deleteCustomeOption = async (req, res) => {
  try {
    var option_id = req.params.optionId;
    if (option_id != '') {
      models.option.destroy({ where: { id: option_id } }).then(function (val) {
        models.option_value.destroy({ where: { option_id: option_id } }).then(function (dst) {
          models.option_product.destroy({ where: { option_id: option_id } });
        })
      })
      req.flash("info", "Successfully Deleted");
      res.redirect("back");
    }
  } catch {
    await log.errorInformationLog(error, 'productsController/deleteCustomeOption');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const deleteConfigProduct = async (req, res) => {
  try {
    var productId = req.params.productId;
    var confId = req.params.confId;
    if (productId != '' || confId != '') {
      models.products.destroy({ where: { id: confId, is_configurable: productId } }).then(function (dst) {
        models.relatedProduct.destroy({ where: { p_id: confId } });
        if (dst) {
          req.flash("info", "Configurable Product Successfully removed");
          return res.redirect("/admin/products/addedit/" + productId);
        } else {
          req.flash("errors", "Something worng! Please try again.");
          return res.redirect("/admin/products/addedit/" + productId);
        }
      })
    } else {
      req.flash("errors", "Something worng! Please try again.");
      return res.redirect("/admin/products/addedit/" + productId);
    }
  } catch {
    await log.errorInformationLog(error, 'productsController/deleteConfigProduct');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const deleteProduct = async (req, res) => {
  try {
    var token = req.session.token;
    var role = req.session.role;
    let userPermission = true;
    if (userPermission == false) {
      res.redirect('/admin/dashboard');
    } else {
      var productId = req.body.id;
      var storeId = req.body.storeId;
      var productImagesDetails = await models.productImages.findAll({ attributes: ["file", "id"], where: { storeId: storeId, productId: productId } });
      if (productImagesDetails.length > 0) {
        for (var j = 0; j < productImagesDetails.length; j++) {
          if (productImagesDetails[j].file && productImagesDetails[j].file != '' && productImagesDetails[j].file != null) {
            if (fs.existsSync(__dirname + '/../../public/admin/products/image/' + productImagesDetails[j].file)) {
              fs.unlink(__dirname + '/../../public/admin/products/image/' + productImagesDetails[j].file, (err) => {
                if (err) throw err;
              });
            }
            await models.productImages.destroy({
              where: { id: productImagesDetails[j].id }
            })
          }
        }
      }

      let productTags = await models.productTags.destroy({ where: { storeId: storeId, productId: productId } });
      let relatedProduct = await models.relatedProduct.destroy({ where: { storeId: storeId, productId: productId } });
      let inventory = await models.inventory.destroy({ where: { storeId: storeId, productId: productId } });
      let productCategory = await models.productCategory.destroy({ where: { storeId: storeId, productId: productId } });
      let products = await models.products.destroy({ where: { storeId: storeId, id: productId } }).then(function (data) {
        if (data) {
          return res.status(200).send({ "success": true, "message": "product  deleted successfully!" });
        }
      });
    }
  } catch {
    await log.errorInformationLog(error, 'productsController/deleteProduct');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const downloadReport = async (req, res) => {
  try {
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
      { header: 'Product name', key: 'proName', width: 10 },
      { header: 'orderbook-qty', key: 'orderBookqty', width: 10 },
      { header: 'stock review-qty', key: 'stockReviewqty', width: 10 },
      { header: 'stock return', key: 'stockReturn', width: 10 },
      { header: 'Sample', key: 'sample', width: 10 },
    ];
    var sessionStoreId = req.session.user.storeId;
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {

      var product = await models.products.findAll({ attributes: ['id', 'title', 'price'] });


      for (var i = 0; i < product.length; i++) {
        var pid = product[i].id;
        var orderbookid = '';
        var orderBook = await models.orderBook.findAll({ attributes: [[sequelize.fn('sum', sequelize.col('quantity')), 'total_quantity']], where: { productId: pid } });
        var stockReview = await models.stockReview.findAll({
          attributes: [[sequelize.fn('sum', sequelize.col('quantity')), 'total_reviewquantity']], where: { productId: pid },
        });
        var stockReturn = await models.stockReturn.findAll({ attributes: [[sequelize.fn('sum', sequelize.col('quantity')), 'total_returnquantity']], where: { productId: pid }, });
        var sample = await models.sample.findAll({ attributes: [[sequelize.fn('sum', sequelize.col('quantity')), 'total_sample']], where: { productId: pid }, });
        worksheet.addRow({
          SlNo: i + 1,
          proName: product[i].title,
          orderBookqty: orderBook[0].dataValues.total_quantity == null ? '0' : orderBook[0].dataValues.total_quantity,
          stockReviewqty: stockReview[0].dataValues.total_reviewquantity == null ? '0' : stockReview[0].dataValues.total_reviewquantity,
          stockReturn: stockReturn[0].dataValues.total_returnquantity == null ? '0' : stockReturn[0].dataValues.total_returnnquantity,
          sample: sample[0].dataValues.total_sample == null ? '0' : sample[0].dataValues.total_sample,


        })

      }

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader("Content-Disposition", "attachment; filename=" + "Product Report.csv");
      workbook.csv.write(res)
        .then(function (data) {
          res.end();
        });
    });
  } catch {
    await log.errorInformationLog(error, 'productsController/productList');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const productStatusChange = (req, res) => {
  var id = req.params.id;
  var sessionStoreId = req.session.user.storeId;
  var orderStatusData = req.params.data;
  if (!id) {
    res.status(200).send({ status: 205, message: "Id not found" });
  } else {

    models.products.update({
      status: orderStatusData,
    }, { where: { id: id, storeId: sessionStoreId } })

  }
  return res.redirect("/admin/products");

};

const addBusinessInfo = async (req, res) => {
  try {
    var sessionStoreId = req.session.user.storeId;

    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {
      var productId = fields.productDetailsUpdateId[0];

      req.flash("info", "Successfully Updated");
      return res.redirect("/admin/products/addedit/" + productId);
    })
  } catch {
    await log.errorInformationLog(error, 'productsController/addBusinessInfo');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const downloadCsvData = async (req, res) => {
  try {
    var titleSearch = req.query.productTitle ? req.query.productTitle : '';
    var brandSearch = req.query.productBrand ? req.query.productBrand : '';
    var categorySearch = req.query.productCategory ? req.query.productCategory : '';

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
      { header: 'Product Name', key: 'title', width: 10 },
      { header: 'Header Title', key: 'headerTitle', width: 10 },
      { header: 'Short Description', key: 'shortDescription', width: 10 },
      { header: 'Description', key: 'description', width: 10 },
      { header: 'Category Id', key: 'categoryId', width: 10 },
      { header: 'sku', key: 'sku', width: 10 },
      { header: 'Price', key: 'price', width: 10 },
      { header: 'Featured', key: 'featured', width: 10 },
      { header: 'Best Sellers', key: 'bestSellers', width: 10 },
      { header: 'New Arrivals', key: 'newArrivals', width: 10 },
      { header: 'Tags Id', key: 'tagId', width: 10 },
      { header: 'Inventory', key: 'inventory', width: 10 },
      { header: 'Weight', key: 'weight', width: 10 },
    ];

    let categoryList = await models.categories.findAll({ attributes: ['id'], where: { title: { [Op.like]: `%${categorySearch}%` } } });

    let categoryId = [];
    categoryList.forEach(function (category) {
      categoryId.push(category.id);
    });

    let productList = await models.productCategory.findAll({ attributes: ['productId'], where: { categoryId: { [Op.in]: categoryId } } });

    let productId = [];
    productList.forEach(function (product) {
      productId.push(product.productId);
    });

    let whereCondition
    if (titleSearch == '' && brandSearch == '' && categorySearch == '') { // All blank
      whereCondition = {}
    } else if (titleSearch != '' && brandSearch == '' && categorySearch == '') { //for title
      whereCondition = { title: { [Op.like]: `%${titleSearch}%` } }
    } else if (titleSearch == '' && brandSearch == '' && categorySearch != '') { //for category
      whereCondition = { id: { [Op.in]: productId } }
    } else if (titleSearch != '' && brandSearch != '' && categorySearch != '') { //for title,brand & category
      whereCondition = { title: { [Op.like]: `%${titleSearch}%` }, id: { [Op.in]: productId } }
    } else if (titleSearch != '' && brandSearch != '' && categorySearch == '') { //for title & brand
      whereCondition = { title: { [Op.like]: `%${titleSearch}%` } }
    } else if (titleSearch != '' && brandSearch == '' && categorySearch != '') { //for title & category
      whereCondition = { title: { [Op.like]: `%${titleSearch}%` }, id: { [Op.in]: productId } }
    } else if (titleSearch == '' && brandSearch != '' && categorySearch != '') { //for brand & category
      whereCondition = { id: { [Op.in]: productId } }
    }
    var attendanceList = '';
    var form = new multiparty.Form();
    form.parse(req, async function (err, fields, files) {

      var productList = await models.products.findAll({
        attributes: ['id', 'sku', 'title', 'headerTitle', 'slug', 'countryOrigin', 'shortDescription', 'description', 'price', 'specialPrice'
          , 'specialPriceFrom', 'specialPriceTo', 'bestSellers', 'newArrivals', 'spicey', 'trending', 'featured', 'onSale', 'weight', 'isConfigurable',
          , 'visibility', 'status', 'inventory'
          , 'sequence'],
        where: whereCondition
      });

      for (var i = 0; i < productList.length; i++) {

        var tagList = await models.productTags.findAll({
          include: [
            {
              model: models.tags,
              attributes: ['id', 'name'],
            }
          ],
          where: { productId: productList[i].id }
        });

        let tagId = [];
        tagList.forEach(function (productTag) {
          tagId.push(productTag.tag.name);
        });

        let categoryList = await models.productCategory.findAll({
          include: [
            {
              model: models.categories,
              attributes: ['id', 'title', 'parentCategoryId'],
            }
          ],
          where: { productId: productList[i].id }
        });
        let categoryId = [];

        for (var j = 0; j < categoryList.length; j++) {

          if (categoryList[j].category.parentCategoryId != 0) {

            let categoryName = await models.categories.findOne({ attributes: ['id', 'title', 'parentCategoryId'], where: { id: categoryList[j].category.parentCategoryId } });

            if (categoryName.parentCategoryId != 0) {
              let categoryName1 = await models.categories.findOne({ attributes: ['id', 'title', 'parentCategoryId'], where: { id: categoryName.parentCategoryId } });
              if (categoryName1.parentCategoryId != 0) {
                let categoryName2 = await models.categories.findOne({ attributes: ['id', 'title', 'parentCategoryId'], where: { id: categoryName1.parentCategoryId } });
                if (categoryName2.parentCategoryId != 0) {
                  let categoryName3 = await models.categories.findOne({ attributes: ['id', 'title', 'parentCategoryId'], where: { id: categoryName2.parentCategoryId } });
                  if (categoryName3.parentCategoryId != 0) {
                    let categoryName4 = await models.categories.findOne({ attributes: ['id', 'title', 'parentCategoryId'], where: { id: categoryName3.parentCategoryId } });
                    if (categoryName4.parentCategoryId != 0) {
                      let categoryName5 = await models.categories.findOne({ attributes: ['id', 'title', 'parentCategoryId'], where: { id: categoryName4.parentCategoryId } });
                    } else {
                      categoryId.push(categoryName4.title + '/' + categoryName3.title + '/' + categoryName2.title + '/' + categoryName1.title + '/' + categoryName.title + '/' + categoryList[j].category.title);
                    }
                  } else {
                    categoryId.push(categoryName3.title + '/' + categoryName2.title + '/' + categoryName1.title + '/' + categoryName.title + '/' + categoryList[j].category.title);
                  }
                } else {
                  categoryId.push(categoryName2.title + '/' + categoryName1.title + '/' + categoryName.title + '/' + categoryList[j].category.title);
                }
              } else {
                categoryId.push(categoryName1.title + '/' + categoryName.title + '/' + categoryList[j].category.title);
              }
            } else {
              categoryId.push(categoryName.title + '/' + categoryList[j].category.title);
            }
          } else {
            categoryId.push(categoryList[j].category.title);
          }
        };

        worksheet.addRow({
          title: productList[i].title,
          headerTitle: productList[i].headerTitle,
          shortDescription: productList[i].shortDescription,
          description: productList[i].description,
          categoryId: categoryId.toString(),
          sku: productList[i].sku,
          price: productList[i].price,
          featured: productList[i].featured,
          bestSellers: productList[i].bestSellers,
          newArrivals: productList[i].newArrivals,
          tagId: tagId.toString(),
          inventory: productList[i].inventory,
          weight: productList[i].weight,
        });
      }


      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader("Content-Disposition", "attachment; filename=" + "Filtered Product Data.csv");
      workbook.csv.write(res).then(function (data) {
        res.end();
      });
    });
  } catch {
    await log.errorInformationLog(error, 'productsController/downloadCsvData');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const productSkuCheck = async (req, res) => {
  try {
    var sessionUserId = req.session.user.id;
    var sessionStoreId = req.session.user.storeId;
    var productSku = req.params.productSku;
    var updatedProId = req.params.updatedProId;

    let skuCheck = [];
    if (updatedProId != 0) {
      skuCheck = await models.products.findAll({ attributes: ['id', 'title', 'sku'], where: { storeId: sessionStoreId, sku: productSku, id: { [Op.ne]: updatedProId } } });
    } else {
      skuCheck = await models.products.findAll({ attributes: ['id', 'title', 'sku'], where: { storeId: sessionStoreId, sku: productSku } });
    }

    if (skuCheck.length > 0) {
      res.status(200).send({ status: "false", message: "This Sku already exiest" });
    } else {
      res.status(200).send({ status: "true" });
    }
  } catch {
    await log.errorInformationLog(error, 'productsController/productSkuCheck');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

const addonsProductList = async (req, res) => {
  try {
    var currPage = req.query.page ? req.query.page : 0;
    var limit = req.query.limit ? req.query.limit : 10;
    var offset = currPage != 0 ? currPage * limit - limit : 0;
    var keyword = req.query.search ? req.query.search.trim() : "";
    var sessionStoreId = req.session.user.storeId;
    let titleSearch = req.query.productTitle || '';
    let brandSearch = req.query.productBrand || '';
    let categorySearch = req.query.productCategory || '';

    var catFilter = req.query.filter ? req.query.filter : "";
    var storeFilter = req.query.storeId ? req.query.storeId : "";

    let userPermission = true;

    if (storeFilter && storeFilter != '') {
      var selectedStoreId = storeFilter
      var storeNameFilter = storeFilter;
    } else {
      var selectedStoreId = 101
      var storeNameFilter = sessionStoreId;
    }

    if (userPermission == false) {
      req.flash('errors', 'Contact Your administrator for permission');
      res.redirect('/admin/dashboard');
    } else {

      var storeList = await models.stores.findAll({ attributes: ['id', 'storeName'], where: { status: 'Yes' } });

      var productImages = await models.products.findAll({
        attributes: ['id'],
        include: [{
          model: models.productImages,
          attributes: ['id', 'file', 'isPrimary', 'imageTitle', 'productId'],
          where: {
            id: {
              [Op.ne]: null
            }
          },
          required: false,
        }],
        where: {
          storeId: selectedStoreId,
        }
      }).then(products => {
        const productList = products.map(product => {
          return Object.assign(
            {},
            {
              productId: product.id,
              image: product.productImages.file,
              isVideo: product.productImages.isVideo,
              isPrimary: product.productImages.isPrimary,
              imageTitle: product.productImages.imageTitle,
              imageId: product.productImages.id,
              imageProductId: product.productImages.productId
            }
          )
        });
        return productList;
      });

      try {
        if (catFilter && catFilter != "") {
          var arrCatFilter = 'all';
        } else {
          var arrCatFilter = '';
        }

        let categoryList = await models.categories.findAll({ attributes: ['id'], where: { title: { [Op.like]: `%${categorySearch}%` } } });

        let categoryId = [];
        categoryList.forEach(function (category) {
          categoryId.push(category.id);
        });

        let productList = await models.productCategory.findAll({ attributes: ['productId'], where: { categoryId: { [Op.in]: categoryId } } });

        let productId = [];
        productList.forEach(function (product) {
          productId.push(product.productId);
        });


        models.products.count({
          where: {
            isConfigurable: {
              [Op.in]: [0, null]
            },
            storeId: selectedStoreId,
          },
        }).then(productCount => {
          let whereCondition
          if (titleSearch == '' && brandSearch == '' && categorySearch == '') { // All blank
            whereCondition = { visibility: 'Not Visible Individually', storeId: selectedStoreId, isConfigurable: { [Op.in]: [0, null] } }
          } else if (titleSearch != '' && brandSearch == '' && categorySearch == '') { //for title
            whereCondition = { visibility: 'Not Visible Individually', storeId: selectedStoreId, isConfigurable: { [Op.in]: [0, null] }, title: { [Op.like]: `%${titleSearch}%` } }
          } else if (titleSearch == '' && brandSearch != '' && categorySearch == '') { //for brand
            whereCondition = { visibility: 'Not Visible Individually', storeId: selectedStoreId, isConfigurable: { [Op.in]: [0, null] } }
          } else if (titleSearch == '' && brandSearch == '' && categorySearch != '') { //for category
            whereCondition = { visibility: 'Not Visible Individually', storeId: selectedStoreId, isConfigurable: { [Op.in]: [0, null] }, id: { [Op.in]: productId } }
          } else if (titleSearch != '' && brandSearch != '' && categorySearch != '') { //for title,brand & category
            whereCondition = { visibility: 'Not Visible Individually', storeId: selectedStoreId, isConfigurable: { [Op.in]: [0, null] }, title: { [Op.like]: `%${titleSearch}%` }, id: { [Op.in]: productId } }
          } else if (titleSearch != '' && brandSearch != '' && categorySearch == '') { //for title & brand
            whereCondition = { visibility: 'Not Visible Individually', storeId: selectedStoreId, isConfigurable: { [Op.in]: [0, null] }, title: { [Op.like]: `%${titleSearch}%` } }
          } else if (titleSearch != '' && brandSearch == '' && categorySearch != '') { //for title & category
            whereCondition = { visibility: 'Not Visible Individually', storeId: selectedStoreId, isConfigurable: { [Op.in]: [0, null] }, title: { [Op.like]: `%${titleSearch}%` }, id: { [Op.in]: productId } }
          } else if (titleSearch == '' && brandSearch != '' && categorySearch != '') { //for brand & category
            whereCondition = { visibility: 'Not Visible Individually', storeId: selectedStoreId, isConfigurable: { [Op.in]: [0, null] }, id: { [Op.in]: productId } }
          }


          if (productCount) {
            models.products.findAll({
              where: whereCondition,
              order: [['id', 'DESC']],
              offset: offset,
              limit: limit,
            }).then(async (value) => {
              let productValues = []
              for (let productv of value) {
                let pv = productv.dataValues
                if (productv.imageUrl && productv.imageUrl != null && productv.imageUrl != '') {
                  pv.image = productv.imageUrl;
                } else {
                  pv.image = ''
                }
                productValues.push(pv)
              }

              await models.productCategory.findAll({
                attributes: ['id', 'categoryId', 'productId'],
                include: [{
                  attributes: ['title'],
                  model: models.categories,
                  where: {
                    storeId: selectedStoreId,
                  }
                }],
              }).then(async productCategory => {
                await models.categories.findAll({
                  where: {
                    status: "Yes",
                    storeId: selectedStoreId
                  }
                }).then(category => {
                  const itemCount = productCount > 0 ? productCount : 0;
                  const pageCount = productCount > 0 ? Math.ceil(productCount / limit) : 1;
                  const previousPageLink = paginate.hasNextPages(req)(pageCount);
                  const startItemsNumber = currPage == 0 || currPage == 1 ? 1 : (currPage - 1) * limit + 1;
                  const endItemsNumber = pageCount == currPage || pageCount == 1 ? itemCount : currPage * limit;
                  return res.render("admin/products/addonsProductList", {
                    title: "Addons Product",
                    arrCatFilter: arrCatFilter,
                    arrSearchData: keyword,
                    arrData: productValues,
                    titleSearch: titleSearch,
                    brandSearch: brandSearch,
                    categorySearch: categorySearch,
                    arrProductCategory: productCategory,
                    helper: helper,
                    arrCategory: category,
                    messages: req.flash("info"),
                    errors: req.flash("errors"),
                    pageCount,
                    itemCount,
                    productImages: productImages,
                    currentPage: currPage,
                    previousPage: previousPageLink,
                    startingNumber: startItemsNumber,
                    endingNumber: endItemsNumber,
                    storeList: storeList,
                    storeNameFilter: storeNameFilter,
                    pages: paginate.getArrayPages(req)(
                      limit,
                      pageCount,
                      currPage
                    ),
                  });
                });
              });
            })
          } else {
            return res.render("admin/products/addonsProductList", {
              title: "Addons Product",
              arrCatFilter: arrCatFilter,
              arrSearchData: '',
              arrData: '',
              titleSearch: '',
              brandSearch: '',
              categorySearch: '',
              arrproductCategory: '',
              helper: helper,
              arrCategory: '',
              messages: req.flash("info"),
              errors: req.flash("errors"),
              pageCount: 0,
              itemCount: 0,
              productImages: productImages,
              currentPage: currPage,
              previousPage: '',
              startingNumber: '',
              endingNumber: '',
              storeList: storeList,
              storeNameFilter: storeNameFilter,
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
  } catch {
    await log.errorInformationLog(error, 'productsController/addonsProductList');
    req.flash('errors', 'something went wrong');
    return res.redirect('back');
  }
};

function unflatten(arr) {
  var tree = [],
    mappedArr = {},
    arrElem,
    mappedElem;

  for (var i = 0, len = arr.length; i < len; i++) {
    arrElem = arr[i];
    mappedArr[arrElem.id] = arrElem;
    mappedArr[arrElem.id]['subs'] = [];
  }
  for (var id in mappedArr) {
    if (mappedArr.hasOwnProperty(id)) {
      mappedElem = mappedArr[id];
      if (mappedElem.parent) {
        mappedArr[mappedElem['parent']]['subs'].push(mappedElem);
      }
      else {
        tree.push(mappedElem);
      }
    }
  }
  return tree;
};

// const uploadProductData = async (req, res) => {
//     try {
//         var sessionUserId = req.session.user.id;
//         var directory = '';
//         var filePath = '';
//         var formnew = new formidable.IncomingForm();
//         formnew.parse(req);
//         formnew.on('fileBegin', function (name, file) {
//             if (file.name && file.name != '') {
//                 directory = __dirname + '/../../public/admin/productUpload/';
//                 filePath = __dirname + '/../../public/admin/productUpload/' + file.name;
//                 if (!fs.existsSync(directory)) {
//                     fs.mkdirSync(directory, (err) => {
//                         if (err) throw err;
//                     });
//                     file.path = __dirname + '/../../public/admin/productUpload/' + file.name;
//                 } else {
//                     file.path = __dirname + '/../../public/admin/productUpload/' + file.name;
//                 }
//             }
//         });
//         formnew.on('end', async function () {
//             const fileRows = [];
//             csv.parseFile(filePath).on("data", function (data) {
//                 fileRows.push(data); // push each row
//             }).on("end", async function () {
//                 fs.unlinkSync(filePath);   // remove temp file
//                 const validationError = await validateCsvData(fileRows);
//                 if (validationError && validationError.length > 0) {
//                     req.flash('errors', validationError);
//                     return res.redirect('back');
//                 }
//                 var i = 0;
//                 for (j = 0; j < fileRows.length; j++) {
//                     var element = fileRows[j];
//                     if (j != 0) {
//                         if (element[0] && element[0] != null && element[0] != '') {

//                             await models.products.findOne({ attributes: ['id', 'storeRefId','refId'], where: { storeRefId: element[0] } }).then(async function (productCheck) {
//                                 if (productCheck) {
//                                     await models.products.update({
//                                         storeRefId: element[0] ? element[0] : null,
//                                         refId: element[1] ? element[1] : null,
//                                         specialPrice: element[2] ? element[2] : null,
//                                         specialPriceFrom: element[3] ? element[3] : null,
//                                         specialPriceTo: element[4] ? element[4] : null,
//                                         updatedAt: Date.now(),
//                                         updatedBy: sessionUserId
//                                     }, { where: { id: productCheck.id } });
//                                 } else {
//                                     await models.products.create({
//                                         storeRefId: element[0] ? element[0] : null,
//                                         refId: element[1] ? element[1] : null,
//                                         specialPrice: element[2] ? element[2] : null,
//                                         specialPriceFrom: element[3] ? element[3] : null,
//                                         specialPriceTo: element[4] ? element[4] : null,
//                                         createdAt: Date.now(),
//                                         createdBy: sessionUserId
//                                     });
//                                 }
//                             })
//                         }
//                     }

//                     i++;
//                     if (i == fileRows.length) {
//                         req.flash("info", "CSV File Successfully Uploaded");
//                         return res.redirect('back');
//                     }
//                 };
//             })
//         });
//     } catch {       
//         req.flash('errors', 'something went wrong');
//         return res.redirect('back');
//     }
// };

const uploadProductData = async (req, res) => {
  // try {
  const sessionUserId = req.session.user.id;
  const directory = __dirname + '/../../public/admin/productUpload/';
  let filePath = '';

  const formnew = new formidable.IncomingForm();
  formnew.parse(req);

  formnew.on('fileBegin', (name, file) => {
    if (file.name) {
      if (!fs.existsSync(directory)) fs.mkdirSync(directory);
      filePath = directory + file.name;
      file.path = filePath;
    }
  });

  formnew.on('end', async () => {
    const fileRows = [];

    csv.parseFile(filePath)
      .on("data", (data) => fileRows.push(data))
      .on("end", async () => {
        fs.unlinkSync(filePath);

        const validationError = await validateCsvData(fileRows);
        if (validationError && validationError.length > 0) {
          req.flash('errors', validationError);
          return res.redirect('back');
        }

        for (let j = 1; j < fileRows.length; j++) { // skip header row
          const element = fileRows[j];
          if (element[0]) {
            const productCheck = await models.products.findOne({
              attributes: ['id'],
              where: {
                storeRefId: element[0],
                refId: element[1]
              }
            });

            if (productCheck) {
              await models.products.update({
                specialPrice: element[2] || null,
                specialPriceFrom: element[3] || null,
                specialPriceTo: element[4] || null,
                specialPriceFor: element[5] || null,
                updatedAt: Date.now(),
                updatedBy: sessionUserId
              }, {
                where: { id: productCheck.id }
              });
            } else {
              await models.products.create({
                storeRefId: element[0],
                refId: element[1],
                specialPrice: element[2] || null,
                specialPriceFrom: element[3] || null,
                specialPriceTo: element[4] || null,
                specialPriceFor: element[5] || null,
                createdAt: Date.now(),
                createdBy: sessionUserId
              });
            }
          }
        }

        req.flash("info", "CSV File Successfully Uploaded");
        return res.redirect('back');
      });
  });

  // } catch (error) {
  //   console.error(error);
  //   req.flash('errors', 'Something went wrong');
  //   return res.redirect('back');
  // }
};


async function validateCsvData(rows) {
  var headerArray = new Array('Store Ref Id', 'Ref Id', 'Special Price', 'Special Price From', 'Special Price To', 'Special Price For');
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

module.exports = {
  productList,
  view,
  addOrUpdate,
  addGenInfo,
  addAttrInfo,
  addFile,
  addContentInfo,
  addSeoInfo,
  removeImages,
  addRelPro,
  addUpSellPro,
  addCrossSellsPro,
  addAddonPro,
  configProduct,
  addcustomeOption,
  deleteCustomeOption,
  deleteConfigProduct,
  deleteProduct,
  downloadReport,
  productStatusChange,
  addBusinessInfo,
  downloadCsvData,
  productSkuCheck,
  addonsProductList,
  uploadProductData
};