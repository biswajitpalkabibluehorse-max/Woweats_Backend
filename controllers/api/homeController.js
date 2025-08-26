var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
var Sequelize = require("sequelize");
const Op = Sequelize.Op
const fs = require("fs");
const moment = require('moment');
const log = require("../../helpers/logErrorData");
const sendEmail = require("../../helpers/sendMail");
var imageHelper = require("../../helpers/uploadImage");
const mloyal = require("../../helpers/mloyal");
const cartHelper = require("../../helpers/cartHelper");
const dealCodeMaster = require("../../helpers/dealCodeMaster");
const sendOtpSms = require('../../helpers/sendOtpSms');
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });
const moengageNotification = require('../../helpers/moengageNotification');
const { list } = require('pdfkit');


/**
* Description:  Category List
* @param req
* @param res user details with jwt token
* Developer: Biswajit Pal
**/

const bannerListAA = async (req, res, next) => {
    const brandId = req.body.brandId || "";
    try {
        let token = req.headers["token"];
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (brandId && brandId != '' & brandId != null) {
                    let bannerList = await models.banner.findAll({ attributes: ['id', 'brandIds', 'productIds', 'title', 'image', 'categoryIds'], where: { status: 'Yes' }, order: [['sequence', 'ASC']] });
                    let list = [];

                    if (bannerList.length > 0) {
                        for (var j = 0; j < bannerList.length; j++) {
                            const myArray = (bannerList[j].brandIds != '' && bannerList[j].brandIds != null) ? bannerList[j].brandIds.split(",") : [];
                            let brandCheck = false;
                            if (myArray.length > 0) {
                                for (var l = 0; l < myArray.length; l++) {
                                    if (myArray[l] == brandId) {
                                        brandCheck = true;
                                        break;
                                    }
                                }
                            }

                            let bannerBrandIds = [];
                            if (myArray.length > 0) {
                                let brandlist = await models.client.findAll({ attributes: ['id', ['name', 'title']], where: { id: { [Op.in]: myArray } } });
                                if (brandlist.length > 0) {
                                    for (var w = 0; w < brandlist.length; w++) {
                                        bannerBrandIds.push(
                                            brandlist[w].id
                                        )
                                    }
                                }
                            }
                            let categoriesName = [];
                            const myCategoryArray = (bannerList[j].categoryIds != '' && bannerList[j].categoryIds != null) ? bannerList[j].categoryIds.split(",") : [];
                            if (myCategoryArray.length > 0) {
                                let categorylist = await models.masterCategories.findAll({ attributes: ['id', 'title', 'slug'], where: { id: { [Op.in]: myCategoryArray } } });
                                if (categorylist.length > 0) {
                                    for (var x = 0; x < categorylist.length; x++) {
                                        categoriesName.push(
                                            categorylist[x].title
                                        )
                                    }
                                }
                            }
                            let productsName = [];
                            const myProductArray = (bannerList[j].productIds != '' && bannerList[j].productIds != null) ? bannerList[j].productIds.split(",") : [];
                            if (myProductArray.length > 0) {
                                let productlist = await models.masterProducts.findAll({ attributes: ['id', 'title', 'slug'], where: { id: { [Op.in]: myProductArray } } });
                                if (productlist.length > 0) {
                                    for (var y = 0; y < productlist.length; y++) {
                                        productsName.push(
                                            productlist[y].title
                                        )
                                    }
                                }
                            }

                            var imageUrl = '';
                            var image = '';
                            if (bannerList[j].image != '' && bannerList[j].image != null) {
                                imageUrl = await imageHelper.getUrl(bannerList[j].image);
                                if (imageUrl) {
                                    image = imageUrl;
                                }
                            }
                            if (brandCheck == true) {
                                list.push({
                                    "id": bannerList[j].id,
                                    "title": bannerList[j].title,
                                    "mobileImage": (image != '' && image != null) ? image : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                                    "brandIds": bannerBrandIds,
                                    "categoriesName": categoriesName,
                                    "productsName": productsName,
                                    "type": "banner",
                                });
                            }
                        }
                    }

                    // Fetch Coupon List
                    let couponList = [];
                    let couponData = await models.dealCode.findAll({ attributes: ['id', 'dealCode', 'description', 'title', 'brandids', 'discountType', 'discountValue', 'minCartvalue', 'status', 'generic'], where: { brandids: brandId, status: 'Yes', generic: 'Yes' } });
                    if (couponData.length > 0) {
                        for (var k = 0; k < couponData.length; k++) {
                            couponList.push({
                                "couponCode": couponData[k].dealCode,
                                "couponTitle": couponData[k].title,
                                "couponDescription": couponData[k].description,
                                "couponDiscountType": couponData[k].discountType,
                                "couponDiscountValue": couponData[k].discountValue,
                                "couponMinCartvalue": couponData[k].minCartvalue,
                                "type": "coupon"
                            });
                        }
                    }

                    // Merge banners & coupons into response
                    let finalList = [...list, ...couponList];

                    if (finalList.length > 0) {
                        return res.status(200).send({
                            data: {
                                success: true,
                                details: finalList
                            },
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "No Error"
                            }
                        });
                    } else {
                        return res.status(200).send({
                            data: {
                                success: false,
                                details: [],
                                message: "No banners or coupons found"
                            },
                            errorNode: {
                                errorCode: 1,
                                errorMsg: "No banners or coupons found"
                            }
                        });
                    }
                } else {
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
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/bannerList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const bannerList = async (req, res, next) => {
    const brandId = req.body.brandId || "";
    const customerId = req.body.customerId || "";
    const currentDate = moment(Date.now()).format('YYYY-MM-DD HH:mm:ss');
    try {
        if (!brandId) {
            return res.status(200).send({
                data: { success: false, details: [], message: "Brand Id is required" },
                errorNode: { errorCode: 1, errorMsg: "Brand Id is required" }
            });
        }
        let couponList = [];
        let responseData = {
            "Delivery": [],
            "Dinein": [],
            "Take-Away": []
        };
        var customerBrandVisitCoupon = await models.brandVisitCoupon.findAll({ attributes: ['title', 'description', 'couponCode', 'createdAt', 'assignDealCode'], where: { customerId: customerId, status: 'Active', assignDate: { [Op.lte]: currentDate }, expDate: { [Op.gte]: currentDate } } });
        if (customerBrandVisitCoupon.length > 0) {
            for (var k = 0; k < customerBrandVisitCoupon.length; k++) {
                let checkdealCode = await models.dealCode.findOne({
                    attributes: ['id', 'brandids', 'channels', 'offerFrom', 'offerTo'],
                    where: { status: 'Yes', dealCode: customerBrandVisitCoupon[k].assignDealCode }
                });
                if (checkdealCode) {
                    const brandIdsArr = checkdealCode.brandids ? checkdealCode.brandids.split(",") : [];
                    if (brandIdsArr.includes(brandId.toString())) {
                        let offerCheck = await offerFromOfferToCheck(checkdealCode.offerFrom, checkdealCode.offerTo, currentDate);
                        if (offerCheck == true) {
                            couponList.push({
                                "channels": checkdealCode.channels,
                                "couponCode": customerBrandVisitCoupon[k].couponCode,
                                "couponTitle": customerBrandVisitCoupon[k].title,
                                "couponDescription": customerBrandVisitCoupon[k].description,
                                "visitDetails": "Get this exclusive reward!",
                                "couponDiscountType": "",
                                "couponDiscountValue": "",
                                "couponMinCartvalue": null,
                                "type": "coupon"
                            })
                        }
                    }
                }
            }
        }
        let couponData = await models.dealCode.findAll({
            attributes: ['id', 'brandids', 'dealCode', 'channels', 'description', 'title', 'brandids', 'discountType', 'discountValue', 'minCartvalue', 'status', 'generic', 'offerFrom', 'offerTo'],
            where: { status: 'Yes', generic: 'Yes' }
        });
        if (couponData.length > 0) {
            for (var l = 0; l < couponData.length; l++) {
                const brandIdsArr = couponData[l].brandids ? couponData[l].brandids.split(",") : [];
                if (brandIdsArr.includes(brandId.toString())) {
                    let offerCheck = await offerFromOfferToCheck(couponData[l].offerFrom, couponData[l].offerTo, currentDate);
                    if (offerCheck == true) {
                        couponList.push({
                            "channels": couponData[l].channels,
                            "couponCode": couponData[l].dealCode,
                            "couponTitle": couponData[l].title,
                            "couponDescription": couponData[l].description,
                            "visitDetails": "Get this exclusive reward!",
                            "couponDiscountType": couponData[l].discountType,
                            "couponDiscountValue": couponData[l].discountValue,
                            "couponMinCartvalue": couponData[l].minCartvalue,
                            "type": "coupon"
                        });
                    }
                }
            }
        }
        if (couponList.length > 0) {
            for (let coupon of couponList) {
                const channels = coupon.channels ? coupon.channels.split(",") : [];
                channels.forEach(channel => {
                    if (responseData[channel]) {
                        responseData[channel].push(coupon);
                    }
                });
            }
            for (let channelKey of Object.keys(responseData)) {
                if (responseData[channelKey].length === 0) {
                    responseData[channelKey] = [...couponList];
                }
            }
        }
        return res.status(200).send({
            data: { success: true, details: responseData, message: couponList.length > 0 ? "" : "No coupons, or visit info found" },
            errorNode: { errorCode: couponList.length > 0 ? 0 : 1, errorMsg: couponList.length > 0 ? "No Error" : "No data found" }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/bannerList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const bannerListNew = async (req, res) => {
    const brandId = req.body.brandId || "";
    const customerId = req.body.customerId || "";
    const currentDate = moment().format('YYYY-MM-DD HH:mm:ss');

    if (!brandId) {
        return res.status(200).send({
            data: { success: false, details: [], message: "Brand Id is required" },
            errorNode: { errorCode: 1, errorMsg: "Brand Id is required" }
        });
    }

    try {
        let responseData = {
            "Delivery": [],
            "Dinein": [],
            "Take-Away": []
        };

        const couponList = [];

        // 1. Fetch customer visit coupons
        const customerVisitCoupons = await models.brandVisitCoupon.findAll({
            attributes: ['title', 'description', 'couponCode', 'createdAt', 'assignDealCode'],
            where: {
                customerId,
                status: 'Active',
                assignDate: { [Op.lte]: currentDate },
                expDate: { [Op.gte]: currentDate }
            }
        });

        if (customerVisitCoupons.length > 0) {
            const dealCodeChecks = await Promise.all(
                customerVisitCoupons.map(coupon =>
                    models.dealCode.findOne({
                        attributes: ['id', 'brandids', 'channels', 'offerFrom', 'offerTo'],
                        where: { status: 'Yes', dealCode: coupon.assignDealCode }
                    })
                )
            );

            for (let i = 0; i < dealCodeChecks.length; i++) {
                const deal = dealCodeChecks[i];
                const coupon = customerVisitCoupons[i];

                if (deal && deal.brandids?.split(",").includes(brandId.toString())) {
                    const isValid = await offerFromOfferToCheck(deal.offerFrom, deal.offerTo, currentDate);
                    if (isValid) {
                        couponList.push({
                            channels: deal.channels,
                            couponCode: coupon.couponCode,
                            couponTitle: coupon.title,
                            couponDescription: coupon.description,
                            visitDetails: "Get this exclusive reward!",
                            couponDiscountType: "",
                            couponDiscountValue: "",
                            couponMinCartvalue: null,
                            type: "coupon"
                        });
                    }
                }
            }
        }

        // 2. Fetch generic coupons
        const genericCoupons = await models.dealCode.findAll({
            attributes: ['id', 'dealCode', 'channels', 'description', 'title', 'brandids', 'discountType', 'discountValue', 'minCartvalue', 'offerFrom', 'offerTo'],
            where: { status: 'Yes', generic: 'Yes' }
        });

        for (const coupon of genericCoupons) {
            const brandIdsArr = coupon.brandids?.split(",") || [];
            if (brandIdsArr.includes(brandId.toString())) {
                const isValid = await offerFromOfferToCheck(coupon.offerFrom, coupon.offerTo, currentDate);
                if (isValid) {
                    couponList.push({
                        channels: coupon.channels,
                        couponCode: coupon.dealCode,
                        couponTitle: coupon.title,
                        couponDescription: coupon.description,
                        visitDetails: "Get this exclusive reward!",
                        couponDiscountType: coupon.discountType,
                        couponDiscountValue: coupon.discountValue,
                        couponMinCartvalue: coupon.minCartvalue,
                        type: "coupon"
                    });
                }
            }
        }

        // 3. Organize by channels
        if (couponList.length > 0) {
            for (const coupon of couponList) {
                const channels = coupon.channels ? coupon.channels.split(",") : [];
                let added = false;

                channels.forEach(channel => {
                    if (responseData[channel]) {
                        responseData[channel].push(coupon);
                        added = true;
                    }
                });

                // If no specific channels matched, distribute to all
                if (!added) {
                    Object.keys(responseData).forEach(channel => responseData[channel].push(coupon));
                }
            }
        }

        return res.status(200).send({
            data: {
                success: couponList.length > 0,
                details: responseData,
                message: couponList.length > 0 ? "" : "No coupons or visit info found"
            },
            errorNode: {
                errorCode: couponList.length > 0 ? 0 : 1,
                errorMsg: couponList.length > 0 ? "No Error" : "No data found"
            }
        });

    } catch (error) {
        await log.errorInformationLog(error, 'homeController/bannerList');
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message }
        });
    }
};


const fetchBrandVisitData = async (customerId) => {
    const customer = await models.customers.findOne({ attributes: ['mobile', 'useNewLoyality'], where: { id: customerId } });
    if (!customer || !customer.mobile) throw new Error('Customer or mobile number not found');

    const mobile = customer.mobile;
    let transInfo = '';
    if (customer && customer.useNewLoyality == 'Yes') {
        transInfo = await mloyal.mloyalCusBrandVisitInfoNew(mobile);
    }

    let mloyalVisitCount = transInfo?.data?.Table?.[0]?.Total_Visit || 0;

    let offerDetails = await models.visitedOffer.findAll({
        attributes: ['id', 'brandId', 'title', 'visitCount', 'description'],
        where: { status: 'Yes', brandId: 1 },
        order: [['visitCount', 'ASC']]
    });

    let selectedOffer = null;

    for (const offer of offerDetails) {
        if (offer.visitCount === mloyalVisitCount) {
            selectedOffer = {
                id: offer.id,
                brandId: offer.brandId,
                title: offer.title,
                visitCount: offer.visitCount,
                totalVisit: mloyalVisitCount,
                description: offer.description,
                isActiveOffer: true,
                message: "Get this exclusive reward!"
            };
            break;
        } else if (offer.visitCount > mloyalVisitCount) {
            selectedOffer = {
                id: offer.id,
                brandId: offer.brandId,
                title: offer.title,
                visitCount: offer.visitCount,
                totalVisit: mloyalVisitCount,
                description: offer.description,
                isActiveOffer: false,
                message: `Place ${offer.visitCount - mloyalVisitCount} more orders to unlock the exclusive reward!`
            };
            break;
        }
    }
    return {
        brandName: "Wow! Eats",
        mloyalVisitCount,
        offerDetails: selectedOffer ? [selectedOffer] : []
    };
};

const homePageOfferListOld = async (req, res, next) => {
    const brandId = req.body.brandId ? req.body.brandId.toString() : "";
    const channel = req.body.channel ? req.body.channel.toString() : "";
    const type = req.body.type;

    try {
        if (!brandId || !type || !channel) {
            return res.status(200).send({
                data: { success: false, details: [], message: "Brand Id and Type are required" },
                errorNode: { errorCode: 1, errorMsg: "Brand Id and Type are required" },
            });
        }

        // const cacheKey = `homePageOfferList_${brandId}_${type}`;
        // const cachedData = cache.get(cacheKey);
        // if (cachedData) {
        //   return res.status(200).send(cachedData);
        // }
        const typeArr = type.split(",").map((e) => e.trim());
        const today = moment().format("dddd").toLowerCase(); // e.g., "monday"
        const nowTime = moment().format("HH:mm:ss"); // e.g., "14:30:00"

        const offers = await models.homePageOffer.findAll({
            attributes: ["id", "brandIds", "channels", "productIds", "title", "image", "coverImage", "categoryIds", "allDays", "status"],
            where: {
                [Op.and]: [
                    Sequelize.where(Sequelize.fn("lower", Sequelize.col("status")), "yes"),
                    { type: { [Op.in]: typeArr } },
                ],
            },
            order: [["sequence", "ASC"]],
        });

        let priorityList = []; // For offers currently active (isPrime: "Yes")
        let normalList = []; // For offers not currently active (isPrime: "No")
        let globalIsPrimeFlag = false; // New flag to track if ANY offer is active

        // --- 5. Process Each Offer ---
        // Iterate through each fetched offer to determine its active status and gather related details.
        for (const offer of offers) {
            const brandIdsArray = offer.brandIds ? offer.brandIds.split(",") : [];
            const channelsArray = offer.channels ? offer.channels.split(",") : [];

            // Skip this offer if it's not associated with the requested brandId.
            if (!brandIdsArray.includes(brandId)) {
                continue;
            }
            if (!channelsArray.includes(channel)) {
                continue;
            }
            // Determine if the current offer is active based on its date configurations.
            let isActiveNow = false;
            const offerDays = await models.offerDateConfig.findAll({
                attributes: ["id", "offerId", "startTime", "endTime", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"],
                where: { offerId: offer.id }, // Fetch configurations specific to this offer
            });

            // Check each date configuration for the offer.
            for (const config of offerDays) {
                // If the current day is marked "yes" in the configuration.
                if (config[today] && config[today].toLowerCase() === "yes") {
                    // If start and end times are defined, check if current time is within the range.
                    if (config.startTime && config.endTime) {
                        if (nowTime >= config.startTime && nowTime <= config.endTime) {
                            isActiveNow = true; // Offer is active.
                            break; // No need to check other configs for this offer once active.
                        }
                    } else {
                        // If no specific time range is defined, the offer is active for the entire day.
                        isActiveNow = true;
                        break;
                    }
                }
            }

            // If this offer is active, set the global flag to true.
            if (isActiveNow) {
                globalIsPrimeFlag = true;
            }

            // Prepare image URLs for mobile and web.
            const mobileImage = offer.image
                ? await imageHelper.getUrl(offer.image)
                : req.app.locals.baseurl + "admin/products/no_image.jpg";

            const webImage = offer.coverImage
                ? await imageHelper.getUrl(offer.coverImage)
                : req.app.locals.baseurl + "admin/products/no_image.jpg";

            // Fetch titles of associated categories.
            const categoryIdsArray = offer.categoryIds ? offer.categoryIds.split(",") : [];
            let categoriesName = [];
            if (categoryIdsArray.length) {
                const categoryList = await models.masterCategories.findAll({
                    attributes: ["id", "title"],
                    where: { id: { [Op.in]: categoryIdsArray } },
                });
                categoriesName = categoryList.map((c) => c.title);
            }

            // Fetch titles of associated products.
            const productIdsArray = offer.productIds ? offer.productIds.split(",") : [];
            let productsName = [];
            if (productIdsArray.length) {
                const productList = await models.masterProducts.findAll({
                    attributes: ["id", "title"],
                    where: { id: { [Op.in]: productIdsArray } },
                });
                productsName = productList.map((p) => p.title);
            }

            // Determine if the banner is clickable (if it links to categories or products).
            const clickAble = categoriesName.length > 0 || productsName.length > 0 ? "Yes" : "No";

            // Fetch actual brand IDs associated with the banner (from client table).
            let bannerBrandIds = [];
            if (brandIdsArray.length) {
                const brandList = await models.client.findAll({
                    attributes: ["id"],
                    where: { id: { [Op.in]: brandIdsArray } },
                });
                bannerBrandIds = brandList.map((b) => b.id);
            }

            // Construct the final offer item object.
            const offerItem = {
                id: offer.id,
                title: offer.title,
                mobileImage,
                webImage,
                brandIds: bannerBrandIds,
                categoriesName,
                productsName,
                clickAble,
                isPrime: isActiveNow ? "Yes" : "No", // "Yes" if currently active, "No" otherwise.
            };

            // Add the offer to the appropriate list based on its active status.
            if (isActiveNow) {
                priorityList.push(offerItem);
            } else {
                normalList.push(offerItem);
            }
        }

        // --- 6. Combine and Send Response ---
        // Combine priority offers first, followed by normal offers.
        const finalList = [...priorityList, ...normalList];

        // If offers are found, send a success response and cache the result.
        if (finalList.length > 0) {
            const response = {
                data: {
                    success: true,
                    isPrime: globalIsPrimeFlag ? "Yes" : "No", // Global isPrime flag
                    details: finalList,
                },
                errorNode: { errorCode: 0, errorMsg: "No Error" },
            };
            //   cache.set(cacheKey, response);
            return res.status(200).send(response);
        } else {
            // If no banners are found, send a specific "NO banner found" response.
            return res.status(200).send({
                data: {
                    success: false,
                    isPrime: "No", // If no banners, then no banners are prime.
                    details: [],
                    message: "NO banner found",
                },
                errorNode: { errorCode: 1, errorMsg: "NO banner found" },
            });
        }
    } catch (error) {
        // --- 7. Error Handling ---
        // Log any unexpected errors and send a 500 Internal Server Error response.
        await log.errorInformationLog(error, "homeController/homePageOfferList");
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message },
        });
    }
};

const homePageOfferList = async (req, res, next) => {
    const brandId = req.body.brandId?.toString() || "";
    const channel = req.body.channel?.toString() || "";
    const type = req.body.type;

    try {
        if (!brandId || !type || !channel) {
            return res.status(200).send({
                data: { success: false, details: [], message: "Brand Id and Type are required" },
                errorNode: { errorCode: 1, errorMsg: "Brand Id and Type are required" },
            });
        }

        const typeArr = type.split(",").map(e => e.trim());
        const todayDay = moment().format("dddd").toLowerCase();
        const nowTime = moment().format("HH:mm:ss");
        const nowMoment = moment(nowTime, "HH:mm:ss");

        const offers = await models.homePageOffer.findAll({
            attributes: [
                "id", "brandIds", "channels", "productIds", "title",
                "image", "coverImage", "categoryIds", "allDays",
                "status", "timer", "startDate", "endDate", "startTime", "endTime"
            ],
            where: {
                [Op.and]: [
                    Sequelize.where(Sequelize.fn("lower", Sequelize.col("status")), "yes"),
                    { type: { [Op.in]: typeArr } },
                ],
            },
            order: [["sequence", "ASC"]],
        });

        const priorityList = [];
        const normalList = [];
        let globalIsPrimeFlag = false;

        for (const offer of offers) {
            const brandIdsArray = offer.brandIds?.split(",") || [];
            const channelsArray = offer.channels?.split(",") || [];

            if (!brandIdsArray.includes(brandId) || !channelsArray.includes(channel)) {
                continue;
            }

            let isActiveNow = false;

            if (offer.timer === "yes") {
                if (
                    offer.startDate && offer.endDate &&
                    offer.startTime && offer.endTime
                ) {
                    const today = moment().format("YYYY-MM-DD");
                    const nowMoment = moment();

                    const startDate = moment(offer.startDate, "YYYY-MM-DD");
                    const endDate = moment(offer.endDate, "YYYY-MM-DD");

                    if (moment(today).isBetween(startDate, endDate, null, "[]")) {
                        const offerStart = moment(`${today} ${offer.startTime}`, "YYYY-MM-DD HH:mm:ss");
                        let offerEnd = moment(`${today} ${offer.endTime}`, "YYYY-MM-DD HH:mm:ss");

                        if (offerEnd.isBefore(offerStart)) {
                            offerEnd.add(1, "day");
                        }
                        
                        if (nowMoment.isAfter(offerEnd)) {
                            continue;
                        }

                        if (nowMoment.isBetween(offerStart, offerEnd, null, "[]")) {
                            isActiveNow = true;
                        } else {
                            continue;
                        }
                    } else {
                        continue; 
                    }
                } else {
                    continue; 
                }
            } else {
                const offerDays = await models.offerDateConfig.findAll({
                    attributes: ["id", "offerId", "startTime", "endTime",
                        "sunday", "monday", "tuesday", "wednesday",
                        "thursday", "friday", "saturday"
                    ],
                    where: { offerId: offer.id }
                });

                for (const config of offerDays) {
                    if (config[todayDay]?.toLowerCase() === "yes") {
                        if (config.startTime && config.endTime) {
                            if (nowTime >= config.startTime && nowTime <= config.endTime) {
                                isActiveNow = true;
                                break;
                            }
                        } else {
                            isActiveNow = true;
                            break;
                        }
                    }
                }
            }

            if (isActiveNow) globalIsPrimeFlag = true;

            let duration = null;
            if (offer.timer === "yes" && offer.startTime && offer.endTime) {
                const start = moment(offer.startTime, "HH:mm:ss");
                let end = moment(offer.endTime, "HH:mm:ss");
                if (end.isBefore(start)) end.add(1, "day");
                duration = moment.duration(end.diff(start)).asMinutes();
            }

            const mobileImage = offer.image
                ? await imageHelper.getUrl(offer.image)
                : `${req.app.locals.baseurl}admin/products/no_image.jpg`;

            const webImage = offer.coverImage
                ? await imageHelper.getUrl(offer.coverImage)
                : `${req.app.locals.baseurl}admin/products/no_image.jpg`;

            const categoryIdsArray = offer.categoryIds?.split(",") || [];
            let categoriesName = [];
            if (categoryIdsArray.length) {
                const categoryList = await models.masterCategories.findAll({
                    attributes: ["id", "title"],
                    where: { id: { [Op.in]: categoryIdsArray } },
                });
                categoriesName = categoryList.map(c => c.title);
            }

            const productIdsArray = offer.productIds?.split(",") || [];
            let productsName = [];
            if (productIdsArray.length) {
                const productList = await models.masterProducts.findAll({
                    attributes: ["id", "title"],
                    where: { id: { [Op.in]: productIdsArray } },
                });
                productsName = productList.map(p => p.title);
            }

            const clickAble = categoriesName.length || productsName.length ? "Yes" : "No";

            const brandList = await models.client.findAll({
                attributes: ["id"],
                where: { id: { [Op.in]: brandIdsArray } },
            });
            const bannerBrandIds = brandList.map(b => b.id);

            const offerItem = {
                id: offer.id,
                title: offer.title,
                timer: offer.timer,
                startDate: offer.startDate,
                endDate: offer.endDate,
                startTime: offer.startTime,
                endTime: offer.endTime,
                duration: duration !== null ? duration : null,
                mobileImage,
                webImage,
                brandIds: bannerBrandIds,
                categoriesName,
                productsName,
                clickAble,
                isPrime: isActiveNow ? "Yes" : "No"
            };

            if (isActiveNow) {
                priorityList.push(offerItem);
            } else {
                normalList.push(offerItem);
            }
        }

        priorityList.sort((a, b) => {
            const t1 = moment(a.startTime, "HH:mm:ss");
            const t2 = moment(b.startTime, "HH:mm:ss");
            return t1.diff(t2);
        });

        const finalList = [...priorityList, ...normalList];

        if (finalList.length > 0) {
            return res.status(200).send({
                data: {
                    success: true,
                    isPrime: globalIsPrimeFlag ? "Yes" : "No",
                    details: finalList,
                },
                errorNode: { errorCode: 0, errorMsg: "No Error" },
            });
        } else {
            return res.status(200).send({
                data: {
                    success: false,
                    isPrime: "No",
                    details: [],
                    message: "NO banner found",
                },
                errorNode: { errorCode: 1, errorMsg: "NO banner found" },
            });
        }

    } catch (error) {
        await log.errorInformationLog(error, "homeController/homePageOfferList");
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message },
        });
    }
};

const searchNameSuggestion = async (req, res) => {
    try {
        const { storeId, searchText, type } = req.body;

        let token = req.headers["token"];
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {

                if (storeId && storeId != '' && storeId != null) {
                    if (searchText && searchText != '' && searchText != null) {
                        if (type && type != '' && type != null) {

                            let searchDataList = [];
                            if (type == 'product') {
                                searchDataList = await models.products.findAll({ attributes: ['id', 'title', 'slug'], where: { storeId: storeId, title: { [Op.like]: '%' + searchText + '%' } } });

                            } else if (type == 'product_category') {
                                searchDataList = await models.categories.findAll({ attributes: ['id', 'title', 'slug'], where: { storeId: storeId, title: { [Op.like]: '%' + searchText + '%' } } });

                            } else if (type == 'product_brand') {
                                searchDataList = await models.brands.findAll({ attributes: ['id', 'title', 'slug'], where: { storeId: storeId, title: { [Op.like]: '%' + searchText + '%' } } });

                            } else if (type == 'service') {
                                searchDataList = await models.service.findAll({ attributes: ['id', ['name', 'title'], 'slug'], where: { storeId: storeId, name: { [Op.like]: '%' + searchText + '%' } } });

                            } else if (type == 'service_category') {
                                searchDataList = await models.serviceCategory.findAll({ attributes: ['id', ['name', 'title'], 'slug'], where: { storeId: storeId, name: { [Op.like]: '%' + searchText + '%' } } });

                            } else {
                                return res.status(200).send({ data: { success: false, message: "Type is wrong" }, errorNode: { errorCode: 1, errorMsg: "Type is wrong" } });
                            }

                            if (searchDataList.length > 0) {
                                return res.status(200).send({ data: { success: true, searchDataList: searchDataList, type: type, message: "Data found" }, errorNode: { errorCode: 0, errorMsg: "No error" } });
                            } else {
                                return res.status(200).send({ data: { success: true, searchDataList: [], message: "No data found" }, errorNode: { errorCode: 0, errorMsg: "No data found" } });
                            }
                        } else {
                            return res.status(200).send({ data: { success: false, message: "Type is required" }, errorNode: { errorCode: 1, errorMsg: "Type is required" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, message: "Search text is required" }, errorNode: { errorCode: 1, errorMsg: "Search text is required" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, message: "Store id is required" }, errorNode: { errorCode: 1, errorMsg: "Store id is required" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/searchNameSuggestion');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const brandList = async (req, res, next) => {
    try {
        const storeId = req.body.storeId;
        let token = req.headers["token"];
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {

                    let brandsList = await models.brands.findAll({ attributes: ['id', 'title', 'slug', 'image'], where: { storeId: storeId, status: 'Yes' }, order: [['id', 'DESC']], include: [{ model: models.vendor, attributes: ['id', 'name', 'email', 'image', 'logo'] }] })
                    let list = [];
                    if (brandsList.length > 0) {

                        for (var j = 0; j < brandsList.length; j++) {

                            let brandImage = req.app.locals.baseurl + 'admin/products/no_image.jpg';
                            if (brandsList[j].vendor && brandsList[j].vendor.image && brandsList[j].vendor.image != null && brandsList[j].vendor.image != '') {
                                brandImage = req.app.locals.baseurl + 'admin/vendors/' + brandsList[j].vendor.image;
                            }

                            let brandLogo = req.app.locals.baseurl + 'admin/products/no_image.jpg';
                            if (brandsList[j].vendor && brandsList[j].vendor.logo && brandsList[j].vendor.logo != null && brandsList[j].vendor.logo != '') {
                                brandLogo = req.app.locals.baseurl + 'admin/vendors/' + brandsList[j].vendor.logo;
                            }

                            list.push({
                                "id": brandsList[j].id,
                                "title": brandsList[j].title,
                                "slug": brandsList[j].slug,
                                "image": brandImage,
                                "logo": brandLogo,
                            });
                        }
                    }
                    if (list.length > 0) {
                        return res.status(200).send({ data: { success: true, details: list }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        return res.status(200).send({ data: { success: false, details: [], message: "No brand found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/brandList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const corporateList = async (req, res, next) => {
    try {
        const storeId = req.body.storeId;
        let token = req.headers["token"];
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {

                    let corporateList = await models.corporate.findAll({ attributes: ['id', 'name', 'image', 'numberOfUser', 'galfCoin'], where: { storeId: storeId, status: 'Yes' }, order: [['id', 'DESC']] })
                    let list = [];
                    if (corporateList.length > 0) {

                        for (var j = 0; j < corporateList.length; j++) {

                            list.push({
                                "id": corporateList[j].id,
                                "name": corporateList[j].name,
                                "numberOfUser": corporateList[j].numberOfUser,
                                "galfCoin": corporateList[j].galfCoin,
                                "image": (corporateList[j].image != '' && corporateList[j].image != null) ? req.app.locals.baseurl + 'admin/corporate/' + corporateList[j].image : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                            });
                        }
                    }
                    if (list.length > 0) {
                        return res.status(200).send({ data: { success: true, details: list }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        return res.status(200).send({ data: { success: false, details: [], message: "No corporate found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/bannerList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const testimonialList = async (req, res, next) => {
    const storeId = req.body.storeId;
    let token = req.headers["token"];
    try {
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {

                    let testimonialList = await models.testimonials.findAll({ attributes: ['id', 'title', 'company', 'image', 'designation', 'description', 'facebook', 'twitter', 'linkedin', 'instagram', 'youtube'], where: { storeId: storeId, status: 'Yes' }, order: [['id', 'DESC']] })
                    let list = [];
                    if (testimonialList.length > 0) {

                        for (var j = 0; j < testimonialList.length; j++) {

                            list.push({
                                "id": testimonialList[j].id,
                                "title": testimonialList[j].title,
                                "company": testimonialList[j].company,
                                "designation": testimonialList[j].designation,
                                "description": testimonialList[j].description,
                                "facebook": testimonialList[j].facebook,
                                "twitter": testimonialList[j].twitter,
                                "linkedin": testimonialList[j].linkedin,
                                "instagram": testimonialList[j].instagram,
                                "youtube": testimonialList[j].youtube,
                                "image": (testimonialList[j].image != '' && testimonialList[j].image != null) ? req.app.locals.baseurl + 'admin/testimonial/' + testimonialList[j].image : req.app.locals.baseurl + 'admin/products/no_image.jpg',
                            });
                        }
                    }
                    if (list.length > 0) {
                        return res.status(200).send({ data: { success: true, details: list }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        return res.status(200).send({ data: { success: false, details: [], message: "No testimonial found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "Store id is required" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/testimonialList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const eventsList = async (req, res) => {
    let storeId = req.body.storeId;
    let token = req.headers["token"];
    try {
        jwt.verify(token, SECRET, async (err, decoded) => {
            console.log(err);
            if (err) {
                res.json("Invalid Token");
            } else {
                if (storeId && storeId != '' && storeId != null) {
                    let currentDate = moment(Date.now()).format('yyyy-mm-dd');
                    const eventsList = await models.events.findAll({ attributes: ["id", "eventType", "type", "paymentType", "amount", "title", "slug", "banner", "mobileBanner", "eventDate", "eventTime", "eventDuration", "venue", "gst", "description", "terms"], where: { storeId: storeId, status: 'Yes', eventDate: { [Op.gte]: currentDate } }, order: [['eventDate', 'ASC']] });

                    if (eventsList.length > 0) {
                        let itemArr = [];
                        for (var i = 0; i < eventsList.length; i++) {
                            itemArr.push({
                                "id": eventsList[i].id,
                                "eventType": eventsList[i].eventType,
                                "type": eventsList[i].type,
                                "paymentType": eventsList[i].paymentType,
                                "amount": eventsList[i].amount,
                                "title": eventsList[i].title,
                                "slug": eventsList[i].slug,
                                "banner": eventsList[i].banner ? `${req.app.locals.adminbaseurl}events/${eventsList[i].banner}` : `${req.app.locals.adminbaseurl}noimage.png`,
                                "mobileBanner": eventsList[i].mobileBanner ? `${req.app.locals.adminbaseurl}events/${eventsList[i].mobileBanner}` : `${req.app.locals.adminbaseurl}noimage.png`,
                                "eventDate": eventsList[i].eventDate,
                                "eventTime": eventsList[i].eventTime,
                                "eventDuration": eventsList[i].eventDuration,
                                "gst": eventsList[i].gst,
                                "venue": eventsList[i].venue,
                                "description": eventsList[i].description,
                                "terms": eventsList[i].terms,
                            });
                        }
                        return res.status(200).send({ data: { success: true, details: itemArr, message: "Event found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                    } else {
                        return res.status(200).send({ data: { success: false, details: [], message: "No event found" }, errorNode: { errorCode: 1, errorMsg: "No Data Found" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "Store id is required" }, errorNode: { errorCode: 1, errorMsg: "Store id is required" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/eventsList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const nearestStore = async (req, res) => {
    let token = req.headers["token"];
    try {
        jwt.verify(token, SECRET, async (err, decoded) => {
            console.log(err);
            if (err) {
                res.json("Invalid Token");
            } else {
                const storeList = await models.stores.findAll({ attributes: ["id", "storeCode", "email", "mobile", "location", "latitude", "longitude"], where: { storeId: storeId, status: 'Yes', eventDate: { [Op.gte]: currentDate } } });

                if (storeList.length > 0) {
                    for (var i = 0; i < storeList.length; i++) {
                    }
                    return res.status(200).send({ data: { success: true, details: itemArr, message: "Event found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                } else {
                    return res.status(200).send({ data: { success: false, details: [], message: "No event found" }, errorNode: { errorCode: 1, errorMsg: "No Data Found" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/nearestStore');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const createSupport = async (req, res) => {
    try {
        const { customerId, name, email, mobile, issueType, issue } = req.body;
        let token = req.headers["token"];
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (customerId && customerId != "" && name && name != "" && email && email != "" && mobile && mobile != "" && issueType && issueType != "" && issue && issue != "") {
                    var customerCheck = await models.customers.findOne({ where: { id: customerId } });
                    if (customerCheck) {
                        await models.contactUs.create({
                            customerId: customerId,
                            name: name,
                            email: email,
                            mobile: mobile,
                            issueType: issueType,
                            issue: issue,
                            status: 'Pending'
                        }).then(async function (response) {
                            if (response) {
                                let brandDetails = "";
                                let storeDetails = "";

                                let ordersDetails = await models.orders.findOne({ attributes: ['id', 'storeId', 'customerId', 'orderStatus', 'paymentStatus', 'createdAt'], where: { customerId: response.customerId }, order: [['id', 'DESC']], });
                                if (ordersDetails) {
                                    storeDetails = await models.stores.findOne({ attributes: ['id', 'storeName', 'storeCode', 'clientId'], where: { id: ordersDetails.storeId } });
                                }
                                if (storeDetails) {
                                    brandDetails = await models.client.findOne({ attributes: ['name'], where: { id: storeDetails.clientId } });
                                }
                                const senderName = "Wow Eats App Feedback";
                                const senderEmail = "appsupport@wowmomo.com";
                                const recipients = "crmsupport@wowmomo.com";
                                const subject = response.issueType;
                                const textBody = "Dear Team,We have received the below given query via mobile app. Please connect with customer asap.";

                                // Read email content from a file
                                const staticEmailContent = fs.readFileSync('public/emailContents/support.html', 'utf8');

                                // Replace placeholders in the email content
                                const emailContentCustomerName = staticEmailContent.replace('{{customerMobile}}', response.mobile);
                                const emailContentImage = emailContentCustomerName.replace('{{customerName}}', response.name);
                                const emailContentMailId = emailContentImage.replace('{{customerEmail}}', response.email);
                                const emailContentProductName = storeDetails ? emailContentMailId.replace('{{Store Name}}', storeDetails.storeName) : "";
                                const emailContentStoreCode = storeDetails ? emailContentProductName.replace('{{Store Code}}', storeDetails.storeCode) : "";
                                const emailContentItemQuantity = ordersDetails ? emailContentStoreCode.replace('{{Order Date}}', moment(ordersDetails.createdAt).format("MMM Do YYYY")) : "";
                                const emailContentBrandName = brandDetails ? emailContentItemQuantity.replace('{{brandName}}', brandDetails.name) : "";
                                const emailContentItemUnit = emailContentBrandName.replace('{{issueType}}', response.issueType);
                                const emailContentdetails = emailContentItemUnit.replace('{{issue}}', response.issue);
                                const htmlBody = emailContentdetails.replace('{{date}}', moment(response.createdAt).format("MMM Do YYYY"));

                                // Send the email
                                sendEmail(senderName, senderEmail, recipients, email, subject, textBody, htmlBody);
                                const timestamp = Math.floor(new Date().getTime() / 1000.0);
                                const action = 'Chat_Started';
                                const attributes = {
                                    product_price: ordersDetails.total,
                                    total_item_price: ordersDetails.grandTotal,
                                    shipping_price: ordersDetails.shippingAmount,
                                    total_payment: ordersDetails.amountPaid,
                                    payment_type: 'ordersDetails.paymentMethod',
                                    shipping_type: 'ordersDetails.orderType',
                                    chat_query1: 'response.issueType',
                                    chat_query2: 'response.issue',
                                    Brand: 'Wow! Eats'
                                };
                                const platform = 'Android';
                                const appVersion = '1.2.3';
                                const currentTime = timestamp;
                                const userTimezoneOffset = 1800;
                                await moengageNotification.sendEventData(response.customerId, action, attributes, platform, appVersion, currentTime, userTimezoneOffset)

                                return res.status(200).send({ success: true, message: "Thank you for your feedback", errorNode: { errorCode: 0, errorMsg: "No Error" } });
                            } else {
                                return res.status(200).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: "Error" } });
                            }
                        })
                    } else {
                        return res.status(200).send({ success: false, message: "Customer not found with this id", errorNode: { errorCode: 1, errorMsg: "Error" } });
                    }
                } else {
                    return res.status(200).send({ success: false, message: "All fields required!", errorNode: { errorCode: 1, errorMsg: "Error" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/createSupport');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const instantCashbackList = async (req, res) => {
    let token = req.headers["token"];
    try {
        jwt.verify(token, SECRET, async (err, decoded) => {
            console.log(err);
            if (err) {
                res.json("Invalid Token");
            } else {
                const instantCashbackList = await models.instantCashback.findAll({ attributes: ["id", "cashbackValue", "minPurchaseLimit", "maxPurchaseLimit"], where: { status: 'Yes' }, order: [['sequence', 'ASC']] });

                if (instantCashbackList.length > 0) {
                    return res.status(200).send({ data: { success: true, list: instantCashbackList, message: "Instant Cashback found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                } else {
                    return res.status(200).send({ data: { success: false, list: [], message: "No Instant Cashback found" }, errorNode: { errorCode: 1, errorMsg: "No Data Found" } });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/instantCashbackList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const referAndEarnAmount = async (req, res) => {
    try {
        const referAndEarnList = await models.referAndEarn.findAll({
            attributes: ["cashbackValue"],
            where: { status: 'Yes' },
            order: [['sequence', 'DESC']]
        });

        if (referAndEarnList && referAndEarnList.length > 0) {
            const totalCashbackValue = referAndEarnList.reduce((sum, item) => {
                return sum + parseFloat(item.cashbackValue || 0);
            }, 0);

            return res.status(200).send({
                data: {
                    success: true,
                    cashbackValue: totalCashbackValue,
                    message: "Refer and earn amount total found"
                },
                errorNode: { errorCode: 0, errorMsg: "No Error" }
            });
        } else {
            return res.status(200).send({
                data: {
                    success: false,
                    cashbackValue: 0,
                    message: "No refer and earn amount found"
                },
                errorNode: { errorCode: 1, errorMsg: "No Data Found" }
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/referAndEarnAmount');
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message }
        });
    }
};


const referAndEarnList = async (req, res) => {

    try {
        const referAndEarnList = await models.referAndEarn.findAll({ attributes: ["id", "title", "cashbackValue", "minReferelLimit"], where: { status: 'Yes' }, order: [['sequence', 'ASC']] });

        if (referAndEarnList.length > 0) {
            return res.status(200).send({ data: { success: true, list: referAndEarnList, message: "Refer and earn found" }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
        } else {
            return res.status(200).send({ data: { success: false, list: [], message: "No Refer and earn found" }, errorNode: { errorCode: 1, errorMsg: "No Data Found" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/referAndEarnList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const highestEarnAmountList = async (req, res) => {
    let token = req.headers["token"];
    try {
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                console.log(err);
                return res.json("Invalid Token");
            } else {
                // Fetch the last cashbackValue based on the sequence
                const referAndEarn = await models.referAndEarn.findOne({
                    attributes: ["cashbackValue"],
                    where: { status: 'Yes' },
                    order: [['sequence', 'DESC']]
                });

                if (referAndEarn) {
                    return res.status(200).send({
                        data: {
                            success: true,
                            cashbackValue: referAndEarn.cashbackValue,
                            message: "Highest earn amount found"
                        },
                        errorNode: { errorCode: 0, errorMsg: "No Error" }
                    });
                } else {
                    return res.status(200).send({
                        data: {
                            success: false,
                            cashbackValue: null,
                            message: "No earn amount found"
                        },
                        errorNode: { errorCode: 1, errorMsg: "No Data Found" }
                    });
                }
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/HighestEarnAmountList');
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message }
        });
    }
};

const getLoaderImage = async (req, res) => {
    try {
        const image = `${req.app.locals.adminbaseurl}splash/loader.gif`;
        const times = 250;

        return res.json({ success: true, image, times });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/getLoaderImage');
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message }
        });
    }
};

const getAppOffer = async (req, res) => {
    const brandId = req.body.brandId ? req.body.brandId.toString() : "";
    const city = req.body.city ? req.body.city.toString() : "";
    const page = req.body.page || "";
    const userType = req.body.userType || "";

    let list = [];

    try {
        let whereCondition = { status: 'Yes' };

        if (brandId) {
            whereCondition.brandId = { [Op.like]: `%${brandId}%` };
        }

        if (city) {
            whereCondition.city = { [Op.like]: `%${city}%` };
        }

        if (page) {
            whereCondition.page = page;
        }

        if (userType) {
            whereCondition.userType = userType;
        }

        let appOfferList = await models.appOffer.findAll({
            attributes: ['id', 'image', 'brandId', 'city', 'page', 'userType', 'status'],
            where: whereCondition,
        });

        if (appOfferList.length > 0) {
            list = appOfferList.map(offer => ({
                "id": offer.id,
                "image": `${req.app.locals.adminbaseurl}appOffer/${offer.image}`
            }));
        }

        return res.json({ success: true, details: list });
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/getLoaderImage');
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message }
        });
    }
};

const visitedCoupon = async (req, res) => {
    const customerId = req.body.customerId || "";
    const visitCount = req.body.visitCount || "";
    try {
        const customerDetails = await models.customers.findOne({
            attributes: ['id', 'mobile'],
            where: { id: customerId, status: 'Yes' }
        });

        if (customerDetails && customerDetails.mobile) {
            const brandVisitCouponDetails = await models.brandVisitCoupon.findOne({
                attributes: ['id'],
                where: { customerId: customerDetails.id, visitCount: visitCount }
            });

            let visitOfferCount = Number(visitCount);
            let assignDealCode = '';
            if (!brandVisitCouponDetails) {
                if (visitCount == 5) {
                    assignDealCode = 'WMEAT001';
                } else if (visitCount == 10) {
                    assignDealCode = 'WMEAT002';
                } else if (visitCount == 14) {
                    assignDealCode = 'WMEAT003';
                } else if (visitCount == 18) {
                    assignDealCode = 'WMEAT004';
                }
            } else {
                return res.status(200).send({ success: false, message: `Coupon already claimed for visit count ${visitCount}`, errorNode: { errorCode: 1, errorMsg: "Error" } });
            }

            if (visitOfferCount > 0 && assignDealCode !== '') {
                const couponCode = await generateCouponCode('WM', 4, `BV${visitOfferCount}`);
                const currentDate = new Date();
                const expDate = moment(currentDate).add(30, 'days');

                await models.brandVisitCoupon.create({
                    customerId: customerDetails.id,
                    title: 'Get any dish free across all brands',
                    description: 'Get any dish free across all brands',
                    couponCode: couponCode,
                    assignDealCode: assignDealCode,
                    visitCount: visitOfferCount,
                    assignDate: currentDate,
                    expDate: expDate,
                    status: 'Active'
                });

                const countryCode = '+91';
                let message = '';

                if (visitOfferCount === 5) {
                    message = `Boom! You’ve just completed your 5th visit on Wow! Use code: ${couponCode}, Valid for 30days for a FREE dish across all brands on the Wow! Eats app. Questions? Ring us at 9836198361. T%26C* Download App : https://vm.ltd/WowEat/Wcipqf`;
                } else if (visitOfferCount === 10) {
                    message = `You did it! Your 10th visit on the Wow! is complete! Grab a FREE dish with code ${couponCode},Valid for 30days across all brands on the Wow! Eats app. For any queries, give us a call at 9836198361! T%26C* Download App : https://vm.ltd/WowEat/Wcipqf`;
                } else if (visitOfferCount === 14) {
                    message = `You’ve hit a milestone! 14th visit completed. Here's a special treat: a FREE dish with code ${couponCode}!,Valid for 30days on all brands via the Wow! Eats app. For assistance, call us at 9836198361! T%26C* Download App : https://vm.ltd/WowEat/Wcipqf`;
                } else if (visitOfferCount === 18) {
                    message = `You're on fire! You've just completed your 18th visit with Wow! Use the code ${couponCode} Valid for 30days for a FREE dish on us! Exclusively on the Wow! Eats app. Need help? Call us at 9836198361. Enjoy! T%26C* Download App : https://vm.ltd/WowEat/Wcipqf`;
                }
                sendOtpSms(countryCode, customerDetails.mobile, message);
                return res.status(200).send({ success: true, details: "", message: "Success", errorNode: { errorCode: 0, errorMsg: "No Error" } });
            }
        } else {
            return res.status(200).send({ success: false, message: "Customer not found", errorNode: { errorCode: 1, errorMsg: "Error" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'homeController/visitedCoupon');
        return res.status(500).json({ success: false, message: 'Internal Server Error' });
    }
};

async function generateCouponCode(codePrefix, codeLength, codeSuffix) {
    let chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let generatedCode = '';
    for (let j = 0; j < codeLength; j++) {
        generatedCode += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    codeCodeData = codePrefix + generatedCode + codeSuffix;
    return codeCodeData;
};

async function offerFromOfferToCheck(offerFrom, offerTo, currentDate) {
    let isAvaiableOffer = false;
    if (offerFrom != null && offerTo != null) {
        if (moment(offerFrom).format('YYYY-MM-DD HH:mm:ss') <= currentDate && moment(offerTo).format('YYYY-MM-DD HH:mm:ss') >= currentDate) {
            isAvaiableOffer = true
        }
    } else if (offerFrom == null && offerTo != null) {
        if (moment(offerTo).format('YYYY-MM-DD HH:mm:ss') >= currentDate) {
            isAvaiableOffer = true
        }
    } else if (offerFrom != null && offerTo == null) {
        if (moment(offerFrom).format('YYYY-MM-DD HH:mm:ss') <= currentDate) {
            isAvaiableOffer = true
        }
    } else if (offerFrom == null && offerTo == null) {
        isAvaiableOffer = true
    }
    return isAvaiableOffer;
};

module.exports = {
    bannerList,
    bannerListNew,
    homePageOfferList,
    searchNameSuggestion,
    brandList,
    corporateList,
    testimonialList,
    eventsList,
    nearestStore,
    createSupport,
    instantCashbackList,
    referAndEarnList,
    highestEarnAmountList,
    getLoaderImage,
    getAppOffer,
    visitedCoupon,
    referAndEarnAmount,
};