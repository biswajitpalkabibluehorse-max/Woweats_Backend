const models = require('../../models/index');
var flash = require('connect-flash');
var multiparty = require('multiparty');
var helper = require('../../helpers/helper_functions');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const moment = require('moment');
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
    let homePageOffers = await models.homePageOffer.findAll({
      attributes: ['id', 'title', 'image', 'coverImage', 'brandIds', 'channels', 'status'], order: [[column, order]], where: {
        [Op.or]: [
          { title: { [Op.like]: `%${search}%` } },
          { image: { [Op.like]: `%${search}%` } },
          { coverImage: { [Op.like]: `%${search}%` } },
          { status: { [Op.like]: `%${search}%` } }
        ]
      }, limit: pageSize, offset: (page - 1) * pageSize
    });

    let listCount = await models.homePageOffer.count({
      where: {
        [Op.or]: [
          { title: { [Op.like]: `%${search}%` } },
          { image: { [Op.like]: `%${search}%` } },
          { coverImage: { [Op.like]: `%${search}%` } },
          { status: { [Op.like]: `%${search}%` } }
        ]
      }
    });

    let itemArr = [];
    if (homePageOffers && homePageOffers.length > 0) {
      for (var i = 0; i < homePageOffers.length; i++) {

        var imageUrl = '';
        var image = '';
        var coverImageUrl = '';
        var coverImage = '';
        if (homePageOffers[i].image != '' && homePageOffers[i].image != null) {
          imageUrl = await imageHelper.getUrl(homePageOffers[i].image);
          if (imageUrl) {
            image = imageUrl;
          }
        }
        if (homePageOffers[i].coverImage != '' && homePageOffers[i].coverImage != null) {
          coverImageUrl = await imageHelper.getUrl(homePageOffers[i].coverImage);
          if (coverImageUrl) {
            coverImage = coverImageUrl;
          }
        }
        itemArr.push({
          "id": homePageOffers[i].id,
          "title": homePageOffers[i].title,
          "image": image,
          "brandIds": homePageOffers[i].brandIds,
          "channels": homePageOffers[i].channels,
          "coverImage": coverImage,
          "status": homePageOffers[i].status
        })
      }
    }
    const brandList = await models.client.findAll({
      attributes: ['id', 'name'],
      where: { status: 'active' }
    });

    let pageCount = Math.ceil(listCount / pageSize);
    if (homePageOffers) {
      return res.render('admin/homePageOffer/list', {
        title: 'homePageOffer List',
        arrData: itemArr,
        brandList: brandList,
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
      return res.render('admin/homePageOffer/list', {
        title: 'homePageOffer List',
        arrData: '',
        brandList: [],
        messages: req.flash('info'),
        errors: req.flash('errors'),
        helper: helper
      });
    }
  } catch (error) {
    await log.errorInformationLog(error, 'homePageOfferController/list');
    return res.redirect('back');
  }
};

const view = async (req, res) => {
  try {
    let id = req.params.id;
    const currentPage = parseInt(req.query.page) || 1;
    let pageSize = parseInt(req.query.pagesize) || 10;

    const brand = await models.client.findAll({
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

    // If no ID → render Add Page
    if (!id) {
      const selectedChannel = ['Delivery', 'Dinein', 'Take-Away']
      return res.render('admin/homePageOffer/addedit', {
        title: 'Add homePageOffer',
        arrData: '',
        categoryList: categoryList,
        productList: [],
        brand: brand,
        selectedBrand: '',
        selectedChannel,
        currentPage: currentPage,
        messages: req.flash('info'),
        errors: req.flash('errors'),
        offerDateConfigs: [] // empty for add case
      });
    } else {
      // Fetch offer details along with offerDateConfigs
      let offer = await models.homePageOffer.findOne({
        where: { id: id },
        include: [{
          model: models.offerDateConfig, // associate offerDateConfig here
          as: 'offerDateConfigs', // alias if used in association, else remove `as`
        }]
      });

      if (offer) {
        // Process offer images
        const imageUrl = offer.image ? await imageHelper.getUrl(offer.image) : '';
        const coverImageUrl = offer.coverImage ? await imageHelper.getUrl(offer.coverImage) : '';

        let dataArr = {
          id: offer.id,
          title: offer.title,
          image: imageUrl,
          coverImage: coverImageUrl,
          status: offer.status,
          sequence: offer.sequence,
          type: offer.type,
          description: offer.description,
          allDays: offer.allDays,
          brandIds: offer.brandIds,
          categoryIds: offer.categoryIds,
          productIds: offer.productIds,
          timer: offer.timer,
          startDate: offer.startDate,
          endDate: offer.endDate,
          startTime: offer.startTime,
          endTime: offer.endTime,
        };

        // Process selected brand/category/product
        const selectedBrand = offer.brandIds ? offer.brandIds.split(',') : [];
        const selectedChannel = offer.channels ? offer.channels.split(',') : [];
        const selectedCategory = offer.categoryIds ? offer.categoryIds.split(',') : [];
        const selectedProduct = offer.productIds ? offer.productIds.split(',') : [];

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

        // Fetch related offerDateConfigs for this offer
        const offerDateConfigs = await models.offerDateConfig.findAll({
          where: { offerId: offer.id },
          order: [['id', 'ASC']] // optional ordering
        });

        return res.render('admin/homePageOffer/addedit', {
          title: 'Edit homePageOffer',
          arrData: dataArr,
          categoryList: categoryList,
          productList: productList,
          brand: brand,
          selectedBrand: selectedBrand,
          selectedChannel,
          selectedCategory: selectedCategory,
          selectedProduct: selectedProduct,
          currentPage: currentPage,
          messages: req.flash('info'),
          errors: req.flash('errors'),
          offerDateConfigs: offerDateConfigs // pass to view here
        });
      } else {
        req.flash('errors', 'Offer not found');
        return res.redirect('back');
      }
    }

  } catch (error) {
    await log.errorInformationLog(error, 'homePageOfferController/view');
    req.flash('errors', 'Something went wrong');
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
      const rows = [];

      Object.keys(fields).forEach((key) => {
        const match = key.match(/^rows\[(\d+)\]\[(.+)\]$/);
        if (match) {
          const index = parseInt(match[1]);
          const field = match[2];
          if (!rows[index]) rows[index] = {};
          const rawValue = fields[key];
          if (Array.isArray(rawValue)) {
            if (field === "startTime" || field === "endTime") {
              rows[index][field] = rawValue[0];
            } else {
              rows[index][field] = rawValue.includes("yes") ? "yes" : "no";
            }
          } else {
            rows[index][field] = rawValue;
          }
        }
      });

      const cleanRows = rows.filter(r => r);     

      let id = fields.updateId ? fields.updateId[0] : null;
      let title = fields.title[0];
      let type = fields.type[0];
      let sequence = fields.sequence[0] && fields.sequence[0] !== '' ? fields.sequence[0] : null;
      let status = fields.status[0];
      let description = fields.description[0];
      let brands = fields.brand && Array.isArray(fields.brand) ? fields.brand.join(',') : fields.brand;
      let channels = fields.channels && Array.isArray(fields.channels) ? fields.channels.join(',') : fields.channels;
      let productIds = fields.productTitle ? fields.productTitle.join(",") : null;
      let allDays = 'no';
      let timer = (fields.timer && fields.timer.length > 1) ? fields.timer[fields.timer.length - 1] : 'no';
      let startDate = (fields.timer && fields.timer.length > 1) ? (fields.startDate[0] ? fields.startDate[0] : null) : null;
      let endDate = (fields.timer && fields.timer.length > 1) ? (fields.endDate[0] ? fields.endDate[0] : null) : null;
      let startTime = (fields.timer && fields.timer.length > 1) ? (fields.startTime[0] ? fields.startTime[0] : null) : null;
      let endTime = (fields.timer && fields.timer.length > 1) ? (fields.endTime[0] ? fields.endTime[0] : null) : null;
      let categoryIds = fields.categoryTitle ? fields.categoryTitle.join(",") : null;
      let currentPage = id ? fields.currentPage : 1;

      let imageName = `Offer/offer${id}_mobile.jpg`;
      let coverImageName = `Offer/offer${id}_web.jpg`;
      
      if (!id) {
        if (title !== '' && type !== '') {
          await models.homePageOffer.create({
            title,
            productIds,
            categoryIds,
            type,
            sequence,
            status,
            description,
            brandIds: brands,
            channels,
            allDays: "no",
            timer,
            startDate,
            endDate,
            startTime,
            endTime,
            createdBy: sessionUserId,
          }).then(async (value) => {
            if (value) {
              id = value.id;
              imageName = `Offer/offer${id}_mobile.jpg`;
              coverImageName = `Offer/offer${id}_web.jpg`;

              if (files.image && files.image[0].originalFilename) {
                let uploadRes = await imageHelper.awsImageUpload(files.image[0], imageName);
                if (uploadRes) {
                  await models.homePageOffer.update({ image: imageName }, { where: { id } });
                }
              }
              if (files.coverImage && files.coverImage[0].originalFilename) {
                let uploadCoverRes = await imageHelper.awsImageUpload(files.coverImage[0], coverImageName);
                if (uploadCoverRes) {
                  await models.homePageOffer.update({ coverImage: coverImageName }, { where: { id } });
                }
              }

              for (let row of cleanRows) {
                await models.offerDateConfig.create({
                  offerId: id,
                  sunday: row.sunday,
                  monday: row.monday,
                  tuesday: row.tuesday,
                  wednesday: row.wednesday,
                  thursday: row.thursday,
                  friday: row.friday,
                  saturday: row.saturday,
                  startTime: row.startTime,
                  endTime: row.endTime,
                  createdBy: sessionUserId,
                  createdAt: new Date(),
                });
              }

              req.flash('info', 'Successfully created offer.');
              return res.redirect(`/admin/homePageOffer/list/1`);
            } else {
              req.flash('info', 'Offer created.');
              return res.redirect(`/admin/homePageOffer/list/1`);
            }
          });
        }
      } else {
        if (title !== '' && type !== '') {
          let homePageOfferImageList = await models.homePageOffer.findOne({
            attributes: ['image', 'coverImage'],
            where: { id }
          });

          let uploadImageRes = false;
          let uploadCoverImageRes = false;

          if (files.image && files.image[0].originalFilename) {
            uploadImageRes = await imageHelper.awsImageUpload(files.image[0], imageName);
          }
          if (files.coverImage && files.coverImage[0].originalFilename) {
            uploadCoverImageRes = await imageHelper.awsImageUpload(files.coverImage[0], coverImageName);
          }

          let oldImage = homePageOfferImageList.image;
          let oldCoverImage = homePageOfferImageList.coverImage;

          await models.homePageOffer.update({
            title,
            productIds,
            categoryIds,
            type,
            sequence,
            status,
            description,
            brandIds: brands,
            channels,
            allDays: "no",
            timer,
            startDate,
            endDate,
            startTime,
            endTime,
            updatedBy: sessionUserId,
            image: uploadImageRes ? imageName : oldImage,
            coverImage: uploadCoverImageRes ? coverImageName : oldCoverImage,
            updatedAt: new Date()
          }, { where: { id } });

          if (allDays === 'yes') {
            await models.offerDateConfig.destroy({ where: { offerId: id } });
          }

          if (id) {
            await models.offerDateConfig.destroy({ where: { offerId: id } });
          }

          if (allDays === 'no') {
            for (let row of cleanRows) {
              await models.offerDateConfig.create({
                offerId: id,
                sunday: row.sunday,
                monday: row.monday,
                tuesday: row.tuesday,
                wednesday: row.wednesday,
                thursday: row.thursday,
                friday: row.friday,
                saturday: row.saturday,
                startTime: row.startTime,
                endTime: row.endTime,
                createdBy: sessionUserId,
                createdAt: new Date(),
              });
            }
          }

          req.flash('info', 'Successfully updated offer.');
          return res.redirect(`/admin/homePageOffer/list/${currentPage}?pagesize=${pageSize}`);
        } else {
          req.flash('errors', 'Please fill the required fields.');
          return res.redirect('back');
        }
      }
    });
  } catch (error) {
    await log.errorInformationLog(error, 'homePageOfferController/addOrUpdate');
    req.flash('errors', 'Something went wrong.');
    return res.redirect('back');
  }
};

const deleteOffer = async (req, res) => {
  var id = req.body.id;
  await models.homePageOffer.destroy({
    where: { id: id },
  }).then((affected_rows) => {
    if (affected_rows > 0) {
      return res.status(200).send({ "success": true, "message": "homePageOffer  deleted successfully!" });
    } else {
      return res.status(200).send({ "success": false, "message": "Failed to delete homePageOffer !" });
    }
  }).catch(async (error) => {
    await log.errorInformationLog(error, 'homePageOfferController/delete');
    return res.status(500).send({ "success": false, error: error, message: "We are facing some technical issue! Please try again." })
  });
};

module.exports = {
  list,
  view,
  getCategories,
  getProducts,
  addOrUpdate,
  deleteOffer
};
