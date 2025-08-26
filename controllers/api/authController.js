const models = require("../../models");
const Sequelize = require("sequelize");
const path = require('path');
const fs = require("fs");
const Op = Sequelize.Op;
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
const moment = require('moment');
const mloyal = require("../../helpers/mloyal");
const { id } = require("date-fns/locale");
const sendSMS = require('../../helpers/sendSms');
const whatsappSMS = require('../../helpers/whatsappSms');
const { log } = require("util");
var imageHelper = require("../../helpers/uploadImage");
var validation = require("../../helpers/validation");
const sendOtpSms = require('../../helpers/sendOtpSms');
const moengageNotification = require('../../helpers/moengageNotification');
const sendEmail = require("../../helpers/sendMail");
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });
const { format } = require('date-fns');

const otpRequestTimestamps = {};

const loginWithOtp = async (req, res) => {
  const mobile = req.body.mobile?.toString().trim() || '';
  const countryCode = req.body.countryCode?.trim() || '';
  const token = req.headers["token"];
  const encryptedAppVersion = req.headers['appversion'];
  const encryptedDeviceId = req.headers['deviceid'];
  const encryptedDeviceName = req.headers['devicename'];
  const encryptedIp = req.headers['ip'];
  const encryptedPlatform = req.headers['platform'];

  try {
    if (!encryptedAppVersion && !encryptedDeviceId && !encryptedDeviceName && !encryptedIp && !encryptedPlatform) {
      return res.status(400).send({
        success: false,
        details: "",
        errorNode: { errorCode: 4, errorMsg: "Some headers are missing" }
      });
    }

    jwt.verify(token, SECRET, async (err, decoded) => {
      if (err) {
        res.json("Invalid Token");
      } else {
        if (!mobile || !countryCode) {
          return res.status(200).send({
            success: false,
            details: "",
            errorNode: { errorCode: 1, errorMsg: "Please provide mobile number and country code" }
          });
        }
        const checkHeaders = await validation.headerData(encryptedAppVersion, encryptedDeviceId, encryptedDeviceName, encryptedIp, encryptedPlatform)
        if (checkHeaders.success) {
          checkHeaders.data.Event = 'Login';
        } else {
          return res.status(200).send({
            success: false,
            details: "",
            errorNode: { errorCode: 1, errorMsg: "Wrong headers" }
          });
        }
        // Rate-limit check: Allow one request per 2 seconds
        const now = Date.now();
        if (otpRequestTimestamps[mobile] && now - otpRequestTimestamps[mobile] < 30000) {
          return res.status(200).send({
            success: false,
            details: "",
            errorNode: { errorCode: 2, errorMsg: "Please wait 30 seconds before requesting another OTP." }
          });
        }
        // Update the timestamp for the mobile number
        otpRequestTimestamps[mobile] = now;

        // For testing number
        if (mobile === '9999999998' || mobile === 9999999998) {
          return res.status(200).send({
            success: true,
            otp: 676039,
            isActiveCustomer: true,
            message: "Otp send to 9999999998",
            errorNode: { errorCode: 0, errorMsg: "No error" }
          });
        }

        const otp = Math.floor(100000 + Math.random() * 900000);

        const customer = await models.customers.findOne({
          attributes: ['id', 'status'],
          where: { mobile }
        });

        const message = `Your OTP for profile completion: ${otp}. Enter it on our website/app. Don't disclose it. Expires soon. Wow Eats.`;

        // Handle locked profile
        if (customer?.status === 'No') {
          return res.status(200).send({
            success: true,
            isActiveCustomer: false,
            message: "Your profile is locked, kindly contact to Customer support",
            errorNode: { errorCode: 0, errorMsg: "No Error" }
          });
        }

        // If customer exists and is active
        if (customer?.status === 'Yes') {
          saveHeaderData(customer.id, checkHeaders.data);
          await models.customers.update({ otp }, { where: { id: customer.id } });
          sendOtpSms(countryCode, mobile, message, 1);
          whatsappSMS.whatsappOtpSMS(mobile, otp, otp);

          return res.status(200).send({
            success: true,
            otp: '',
            isActiveCustomer: true,
            message: `Otp sent to ${mobile}`,
            errorNode: { errorCode: 0, errorMsg: "No Error" }
          });
        }

        // New customer creation
        const newCustomer = await models.customers.create({
          mobile,
          countryCode,
          otp
        });

        saveHeaderData(newCustomer.id, checkHeaders.data);

        sendOtpSms(countryCode, mobile, message, 2);
        whatsappSMS.whatsappOtpSMS(mobile, otp, otp);

        return res.status(200).send({
          success: true,
          otp: '',
          isActiveCustomer: true,
          message: `Otp sent to ${mobile}`,
          errorNode: { errorCode: 0, errorMsg: "No error" }
        });
      }
    });
  } catch (error) {
    return res.status(200).send({
      success: false,
      details: "",
      errorNode: { errorCode: 1, errorMsg: error.message || "Something went wrong" }
    });
  }
};

const verifyOtp = async (req, res) => {
  const mobile = req.body.mobile || "";
  const otp = req.body.otp || "";
  const encryptedAppVersion = req.headers['appversion'];
  const encryptedDeviceId = req.headers['deviceid'];
  const encryptedDeviceName = req.headers['devicename'];
  const encryptedIp = req.headers['ip'];
  const encryptedPlatform = req.headers['platform'];

  try {
    if (!encryptedAppVersion && !encryptedDeviceId && !encryptedDeviceName && !encryptedIp && !encryptedPlatform) {
      return res.status(400).send({
        success: false,
        details: "",
        errorNode: { errorCode: 4, errorMsg: "Some headers are missing" }
      });
    }
    if (!mobile || !otp) {
      return res.status(200).send({ success: false, message: "Mobile no and otp is required", errorNode: { errorCode: 1, errorMsg: "Mobile no and otp is required" } });
    }
    const checkHeaders = await validation.headerData(encryptedAppVersion, encryptedDeviceId, encryptedDeviceName, encryptedIp, encryptedPlatform)
    if (checkHeaders.success) {
      checkHeaders.data.Event = 'Verify Otp';
    } else {
      return res.status(200).send({
        success: false,
        details: "",
        errorNode: { errorCode: 1, errorMsg: "Wrong headers" }
      });
    }
    const customersDetails = await models.customers.findOne({ where: { mobile: mobile } });
    if (customersDetails) {
      if (customersDetails.otp == otp) {
        await models.customers.update({ status: 'Yes' }, { where: { id: customersDetails.id } });
        let customerStatus = 'newCustomer';
        if (customersDetails && customersDetails.fullName) {
          customerStatus = 'oldCustomer'
        }
        const details = {
          id: customersDetails.id,
          fullName: (customersDetails.fullName != null && customersDetails.fullName != '') ? customersDetails.fullName : "",
          email: (customersDetails.email != null && customersDetails.email != "") ? customersDetails.email : "",
          description: (customersDetails.description != null && customersDetails.description != "") ? customersDetails.description : "",
          dob: (customersDetails.dob != null && customersDetails.dob != "") ? customersDetails.dob : "",
          doa: (customersDetails.doa != null && customersDetails.doa != "") ? customersDetails.doa : "",
          gender: (customersDetails.gender != null && customersDetails.gender != "") ? customersDetails.gender : "",
          image: customersDetails.image
            ? `${req.app.locals.adminbaseurl}customers/${customersDetails.image}`
            : `${req.app.locals.adminbaseurl}noimage.png`,
          mobile: mobile,
          "customerType": customerStatus
        };
        saveHeaderData(customersDetails.id, checkHeaders.data);
        return res
          .status(200)
          .send({
            success: true, message: "Otp verified", customerType: customerStatus, details: details,
            errorNode: { errorCode: 0, errorMsg: "No error" },
          });
      } else {
        return res.status(200).send({ success: false, message: "OTP does not match", errorNode: { errorCode: 1, errorMsg: "OTP does not match" } });
      }
    } else {
      return res.status(200).send({ success: false, message: "Mobile no not found", errorNode: { errorCode: 1, errorMsg: "Mobile no not found" } });
    }
  } catch (error) {
    return res.status(200).send({
      success: false,
      details: "",
      errorNode: { errorCode: 1, errorMsg: error.message || "Something went wrong" }
    });
  }
}

const reSendOtp = async (req, res, next) => {
  const mobile = req.body.mobile || ""
  const countryCode = req.body.countryCode || "";
  const encryptedAppVersion = req.headers['appversion'];
  const encryptedDeviceId = req.headers['deviceid'];
  const encryptedDeviceName = req.headers['devicename'];
  const encryptedIp = req.headers['ip'];
  const encryptedPlatform = req.headers['platform'];

  try {
    if (!encryptedAppVersion && !encryptedDeviceId && !encryptedDeviceName && !encryptedIp && !encryptedPlatform) {
      return res.status(400).send({
        success: false,
        details: "",
        errorNode: { errorCode: 4, errorMsg: "Some headers are missing" }
      });
    }
    if (mobile == '' || mobile == undefined || countryCode == '' || countryCode == undefined) {
      return res.status(200).send({ success: false, details: "", errorNode: { errorCode: 1, errorMsg: "Please provide mobile number and country code" } });
    } else {
      const checkHeaders = await validation.headerData(encryptedAppVersion, encryptedDeviceId, encryptedDeviceName, encryptedIp, encryptedPlatform)
      if (checkHeaders.success) {
        checkHeaders.data.Event = 'Resend Otp';
      } else {
        return res.status(200).send({
          success: false,
          details: "",
          errorNode: { errorCode: 1, errorMsg: "Wrong headers" }
        });
      }
      const otp = Math.floor(100000 + Math.random() * 900000);
      const existingMobile = await models.customers.findOne({ attributes: ['id', 'status'], where: { mobile: mobile, countryCode: countryCode } });
      if (existingMobile) {
        await models.customers.update({ otp: otp }, { where: { id: existingMobile.id } });
        saveHeaderData(existingMobile.id, checkHeaders.data);
        let message = `Your OTP for profile completion: ${otp}. Enter it on our website/app. Don't disclose it. Expires soon. Wow Eats.`
        sendOtpSms(countryCode, mobile, message, 3);
        return res.status(200).send({ success: true, otp: otp, message: "Otp send to " + mobile, errorNode: { errorCode: 0, errorMsg: "No Error" } });
      } else {
        let customer = await models.customers.create({ mobile: mobile, countryCode: countryCode, otp: otp });
        saveHeaderData(customer.id, checkHeaders.data);
        let message = `Your OTP for profile completion: ${otp}. Enter it on our website/app. Don't disclose it. Expires soon. Wow Eats.`
        sendOtpSms(countryCode, mobile, message, 4);
        return res.status(200).send({ success: true, otp: otp, message: "Otp send to " + mobile, errorNode: { errorCode: 0, errorMsg: "No error" } });
      }
    }
  } catch (error) {
    return res.status(200).send({
      success: false,
      details: "",
      errorNode: { errorCode: 1, errorMsg: error.message || "Something went wrong" }
    });
  }
};

const logOut = async (req, res) => {
  const id = req.body.id || null;
  const storeId = req.body.storeId || null;
  if (!storeId)
    return res.status(200).send({
      data: { success: true, message: "storeId is required" },
      errorNode: { errorCode: 1, errorMsg: "storeId is required" },
    });
  const coustomerCheck = await models.customers.count({ where: { id: id } });
  if (coustomerCheck > 0) {
    return res.status(200).send({
      data: {
        success: true,
        message: "Customer Successfully Logout",
      },
      errorNode: {
        errorCode: 0,
        errorMsg: "No error",
      },
    });
  } else {
    return res.status(200).send({
      data: { success: false, message: "This customer is not registered" },
      errorNode: { errorCode: 1, errorMsg: "This customer is not registered" },
    });
  }
};

const signUp = async (req, res) => {
  const name = req.body.name || "";
  const email = req.body.email || "";
  const customerId = req.body.customerId || "";
  const platform = req.body.platform || 'Mobile';
  const useNewLoyality = req.body.useNewLoyality || null;
  const referralCode = req.body.referCode || null;
  const encryptedAppVersion = req.headers['appversion'];
  const encryptedDeviceId = req.headers['deviceid'];
  const encryptedDeviceName = req.headers['devicename'];
  const encryptedIp = req.headers['ip'];
  const encryptedPlatform = req.headers['platform'];
  try {
    if (!encryptedAppVersion && !encryptedDeviceId && !encryptedDeviceName && !encryptedIp && !encryptedPlatform) {
      return res.status(400).send({
        success: false,
        details: "",
        errorNode: { errorCode: 4, errorMsg: "Some headers are missing" }
      });
    }
    if (!name || !customerId) {
      return res.status(200).send({
        success: false,
        message: "Please fill all the required fields",
        errorNode: {
          errorCode: 1,
          errorMsg: "Please fill all the required fields"
        }
      });
    } else {
      const checkHeaders = await validation.headerData(encryptedAppVersion, encryptedDeviceId, encryptedDeviceName, encryptedIp, encryptedPlatform)
      if (checkHeaders.success) {
        checkHeaders.data.Event = 'Sign Up';
      } else {
        return res.status(200).send({
          success: false,
          details: "",
          errorNode: { errorCode: 1, errorMsg: "Wrong headers" }
        });
      }
      var customerEmailCheck = '';
      var customerCheck = '';
      if (email && email != null && email != '') {
        customerEmailCheck = await models.customers.findOne({ attributes: ['id'], where: { email: email, id: { [Op.ne]: customerId } } });
      }
      if (customerId && customerId != null && customerId != '') {
        customerCheck = await models.customers.findOne({ attributes: ['id'], where: { id: customerId } });
      }
      if (customerEmailCheck) {
        return res.status(200).send({
          success: false,
          message: "Email already exist",
          errorNode: {
            errorCode: 1,
            errorMsg: "Email already exist"
          }
        });
      } else if (customerCheck) {
        let referredBy = null;
        var isSpecialReferral = false;
        if (referralCode) {
          let checkReferrer = await models.customers.findOne({ where: { referralCode: referralCode } });
          if (checkReferrer) {
            referredBy = checkReferrer.id;
            await models.referrals.create({
              referrerId: checkReferrer.id,
              refereeId: customerId
            })
          } else {
            let specialReferralCodesArr = ["WOWQ01", "WOWQ02", "WOWQ03", "WOWQ04", "WOWQ05", "WOWQ06", "WOWQ07", "WOWQ08", "WOWQ09", "WOWQ10", "WOWQ11", "WOWQ12", "WOWQ13", "WOWQ14", "WOWQ15", "WOWQ16", "WOWQ17", "WOWQ18", "WOWQ19", "WOWQ20", "WOWQ21", "WOWQ22", "WOWQ23", "WOWQ24", "WOWQ25", "WOWQ26", "WOWQ27", "WOWQ28", "WOWQ29", "WOWQ30", "WOWQ31", "WOWQ32", "WOWQ33", "WOWQ34", "WOWQ35", "WOWQ36", "WOWQ37", "WOWQ38", "WOWQ39", "WOWQ40", "WOWQ41", "WOWQ42", "WOWQ43", "WOWQ44", "WOWQ45", "WOWQ46", "WOWQ47", "WOWQ48", "WOWQ49", "WOWQ50"]
            if (specialReferralCodesArr.includes(referralCode)) {
              referredBy = 1;
              isSpecialReferral = true;
            }
          }
        }
        await models.customers.update({
          fullName: name,
          email: email,
          useNewLoyality: (useNewLoyality && useNewLoyality == 'Yes') ? 'Yes' : 'No',
          referralCode: await generateAlphanumericReferralCode(),
          referredBy: referredBy,
          status: "Yes"
        }, { where: { id: customerId } }).then(async (value) => {
          if (value) {
            let customersDetails = await models.customers.findOne({ where: { id: customerId } });
            var mloyalBonusPointForNewCus = 100;
            if (referralCode && referralCode == 'TAAZATV') {
              mloyalBonusPointForNewCus = 200;
            } else if (isSpecialReferral == true) {
              mloyalBonusPointForNewCus = 150;
            }
            var storeCode = 'MOB_001';
            if (platform != 'Mobile') {
              storeCode = 'WEB_001';
            }
            if (customersDetails && customersDetails.useNewLoyality == 'Yes') {
              let expiryDate = null;
              let checkExpiry = await models.walletLifecycleConfig.findOne({ where: { transactionType: 'Welcome Bonus' } });
              if (checkExpiry && checkExpiry.expDays && checkExpiry.expDays > 0) {
                expiryDate = moment().add(checkExpiry.expDays, 'days').format('YYYY-MM-DD');
              }
              await mloyal.mloyalCusRegistrationNew(customersDetails, storeCode, platform);
              await mloyal.mloyalAddCustomerPointsNew(customersDetails.mobile, mloyalBonusPointForNewCus, storeCode, 'Welcome Bonus', null, expiryDate, 'Welcome Bonus');
              let templateId = '1707172112513547266';
              let message = `Woohoo! Rs.${mloyalBonusPointForNewCus} added to your wallet! Use it on orders Rs.200+ on Wow Eats App today. For details, call 9836198361. T%26C*`
              let countryCode = '91'
              sendSMS(countryCode, customersDetails.mobile, templateId, message);

              const appId = "JM148M7Y50DZSRAUPHZ80YC6";
              const campaignName = "Account Creation" + customerId;
              const apiSecret = "J246NK1TOBAC";

              const payload = {
                ANDROID: {
                  message: `Welcome to Wow! Eats 🎉 Get ₹100 in your wallet on your first order. Tap to explore delicious meals now!`,
                  title: "Account Creation"
                },
                IOS: {
                  message: `Welcome to Wow! Eats 🎉 Get ₹100 in your wallet on your first order. Tap to explore delicious meals now!`,
                  title: "Account Creation"
                },
                WEB: {
                  message: `Welcome to Wow! Eats 🎉 Get ₹100 in your wallet on your first order. Tap to explore delicious meals now!`,
                  title: "Account Creation",
                  iconURL: "https://your-icon-url.com/icon.png"
                }
              };

              const targetAudience = "User";
              const targetUserAttributes = {
                attribute: "USER_ATTRIBUTE_USER_MOBILE",
                comparisonParameter: "is",
                attributeValue: customersDetails.mobile
              };

              await moengageNotification.sendMoengagePush(appId, campaignName, apiSecret, payload, targetAudience, targetUserAttributes);
              const timestamp = Math.floor(new Date().getTime() / 1000.0);
              const action = 'First_Order_Incentive';
              const attributes = {
                product: 'momo',
                color: 'nothing',
                Brand: 'Wow! Eats'
              };
              const platformForMoengage = 'Android';
              const appVersion = '1.2.3';
              const currentTime = timestamp;
              const userTimezoneOffset = 1800;
              await moengageNotification.sendEventData(customerId, action, attributes, platformForMoengage, appVersion, currentTime, userTimezoneOffset)

            }

            whatsappSMS.whatsappRegistration(customersDetails.mobile);
            const details = {
              id: customersDetails.id,
              fullName: customersDetails.fullName,
              email: customersDetails.email,
              description: customersDetails.description,
              image: customersDetails.image ? `${req.app.locals.adminbaseurl}customers/${customersDetails.image}` : `${req.app.locals.adminbaseurl}noimage.png`,
              mobile: customersDetails.mobile,
              welcomeBonus: mloyalBonusPointForNewCus,
              customerType: 'oldCustomer'
            };
            saveHeaderData(customersDetails.id, checkHeaders.data);
            return res.status(200).send({
              success: true,
              message: "Successfully signup",
              customerType: 'oldCustomer',
              details: details,
              errorNode: {
                errorCode: 0,
                errorMsg: "No error"
              }
            });
          } else {
            return res.status(200).send({
              success: false,
              message: "Something went wrong",
              customerType: '',
              errorNode: {
                errorCode: 1,
                errorMsg: err
              }
            });
          }
        });
      } else {
        return res.status(200).send({
          success: false,
          message: "Customer dose not exist",
          errorNode: {
            errorCode: 1,
            errorMsg: "Customer dose not exist"
          }
        });
      }
    }
  } catch (error) {
    return res.status(200).send({
      success: false,
      details: "",
      errorNode: { errorCode: 1, errorMsg: error.message || "Something went wrong" }
    });
  }
};

const checkStoreDistance = async (req, res) => {
  const clientId = req.body.brandId || "";
  const state = req.body.state || "";
  const originsLat = req.body.originsLat || "";
  const originsLong = req.body.originsLong || "";
  const type = req.body.type || "Delivery";
  const searchText = req.body.searchText || "";
  const storeDistance = req.body.distance || "Near you";

  if (clientId && state && originsLat && originsLong && storeDistance) {
    const condition = {
      state: state,
      clientId: clientId,
      status: "Yes",
      storeName: { [Op.like]: `%${searchText}%` },
    };
    const [brandDetails, storeList, totalStoreCount] = await Promise.all([
      models.client.findOne({ attributes: ["id", "image", "name", "foodPreparationTime"], where: { id: clientId } }),
      models.stores.findAll({ where: condition }),
      models.stores.count({ where: condition }),
    ]);

    var imageUrl = '';
    var brandImage = '';
    if (brandDetails.image != '' && brandDetails.image != null) {
      imageUrl = await imageHelper.getUrl(brandDetails.image);
      if (imageUrl) {
        brandImage = imageUrl;
      }
    }
    let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
    let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;
    const dataArr = await Promise.all([
      storeList.reduce(async (storeArr, item) => {
        const storeArr2 = await storeArr;
        let storeDetails = item.dataValues;
        var myArray = (storeDetails.storeType != '' && storeDetails.storeType != null) ? storeDetails.storeType.split(",") : [];
        if (myArray.includes(type)) {
          if (storeDetails.latitude && storeDetails.longitude) {
            const distance = calculateDistance(originsLat, originsLong, storeDetails.latitude, storeDetails.longitude);
            let pushData = false;
            let productsCategoryList = await models.categories.findAll({ attributes: ['id', 'title', 'slug', 'imageUrl'], where: { storeId: storeDetails.id, status: 'Yes', parentCategoryId: null } });
            if (productsCategoryList.length > 0) {
              if (storeDistance && storeDistance == 'Near you') {
                if (distance == 0 || (distance && (Number(distance.toFixed(2))) <= Number(maxStrDistance))) {
                  pushData = true;
                }
              } else if (storeDistance && storeDistance == 'Available') {
                pushData = true;
              }
            }

            if (pushData == true) {
              let openStore = 'yes'
              if (storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
                let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
                if (checkStoreTime && checkStoreTime == true) {
                  openStore = 'yes'
                } else {
                  openStore = 'no'
                }
              }
              let foodPreparationTime = (brandDetails && brandDetails.foodPreparationTime != '' && brandDetails.foodPreparationTime != '') ? brandDetails.foodPreparationTime : 20;
              let deliveryTime = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery time per km in min" } });
              let deliveryTimePerKm = (deliveryTime && deliveryTime.value != '' && deliveryTime.value != null) ? deliveryTime.value : 10;
              let duration = Math.floor((Number(distance.toFixed(2)) * Number(deliveryTimePerKm)) + foodPreparationTime);

              storeArr2.push({
                storeId: storeDetails.id,
                storeRefId: storeDetails.refId,
                storeName: storeDetails.storeName,
                brandName: brandDetails.name,
                rating: storeDetails ? storeDetails.rating : "4.5",
                brandImage: brandImage != '' ? brandImage : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
                storeType: type,
                storeAddress: storeDetails.address,
                image: storeDetails?.logo?.trim() ? `${req.app.locals.baseurl}admin/stores/${storeDetails.logo.trim()}`
                  : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
                startHour: await formatTime(storeDetails.startHour),
                endHour: await formatTime(storeDetails.endHour),
                openStore: openStore,
                distance: Number(distance.toFixed(2)),
                duration: `${duration} min`
              });
            }
          }
        }
        return storeArr2;
      }, [])
    ]);

    return res.status(200).send({
      success: true,
      message: dataArr[0].length
        ? "Nearest store found"
        : "Don't have any nearest store in this state",
      details: dataArr[0],
      totalStoreCount: dataArr[0].length,
      errorNode: { errorCode: 0, errorMsg: "No Error" },

    });
  } else {
    res.status(400).send({
      success: false,
      message: "Brand Id, State, OriginsLat, OriginsLong and Store Distance are required",
      totalStoreCount: 0,
      errorNode: { errorCode: 1, errorMsg: "Brand Id, State, OriginsLat, OriginsLong and Store Distance are required" },
    });
  }
};

const storeListForAllBrand = async (req, res) => {
  const state = req.body.state || "";
  const originsLat = req.body.originsLat || "";
  const originsLong = req.body.originsLong || "";
  const type = req.body.type || "Delivery";
  const storeDistance = req.body.distance || "Near you";

  if (state && originsLat && originsLong && storeDistance) {
    const storeList = await checkNearestStoreForAllBrand(originsLat, originsLong, state, type);
    const dataArr = await Promise.all([
      storeList.reduce(async (storeArr, item) => {
        const storeArr2 = await storeArr;
        let storeDetails = item.dataValues;
        let productsCategoryList = await models.categories.findAll({ attributes: ['id', 'title', 'slug', 'imageUrl'], where: { storeId: storeDetails.id, status: 'Yes', parentCategoryId: null } });
        if (productsCategoryList.length > 0) {
          let openStore = 'yes'
          if (storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
            let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
            if (checkStoreTime && checkStoreTime == true) {
              openStore = 'yes'
            } else {
              openStore = 'no'
            }
          }
          if (openStore == 'yes') {
            let brandDetails = await models.client.findOne({ attributes: ["id", "image", "name", "foodPreparationTime"], where: { status: 'active', id: storeDetails.clientId } });
            var brandImage = '';
            if (brandDetails && brandDetails.id == 1) {
              brandImage = 'wowmomo.jpg';
            } else if (brandDetails && brandDetails.id == 2) {
              brandImage = 'wowchaina.jpg';
            } else if (brandDetails && brandDetails.id == 4) {
              brandImage = 'wowchicken.jpg';
            } else if (brandDetails && brandDetails.id == 11) {
              brandImage = 'wowkulfi.jpg';
            }

            let foodPreparationTime = (brandDetails && brandDetails.foodPreparationTime != '' && brandDetails.foodPreparationTime != '') ? brandDetails.foodPreparationTime : 20;
            let deliveryTime = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery time per km in min" } });
            let deliveryTimePerKm = (deliveryTime && deliveryTime.value != '' && deliveryTime.value != null) ? deliveryTime.value : 10;
            let duration = Math.floor((Number(storeDetails.distance.toFixed(2)) * Number(deliveryTimePerKm)) + foodPreparationTime);

            storeArr2.push({
              storeId: storeDetails.id,
              storeRefId: storeDetails.refId,
              storeName: storeDetails.storeName,
              brandName: brandDetails ? brandDetails.name : "",
              brandId: brandDetails ? brandDetails.id : "",
              rating: storeDetails ? storeDetails.rating : "4.5",
              brandImage: brandImage != '' ? `${req.app.locals.adminbaseurl}client/${brandImage}` : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
              storeType: type,
              storeAddress: storeDetails.address,
              image: storeDetails?.logo?.trim() ? `${req.app.locals.baseurl}admin/stores/${storeDetails.logo.trim()}`
                : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
              startHour: await formatTime(storeDetails.startHour),
              endHour: await formatTime(storeDetails.endHour),
              openStore: openStore,
              distance: Number(storeDetails.distance.toFixed(2)),
              duration: `${duration} min`
            });
          }
        }
        return storeArr2;
      }, [])
    ]);

    return res.status(200).send({
      success: true,
      message: dataArr[0].length
        ? "Nearest store found"
        : "Don't have any nearest store in this state",
      details: dataArr[0],
      totalStoreCount: dataArr[0].length,
      errorNode: { errorCode: 0, errorMsg: "No Error" },

    });
  } else {
    res.status(400).send({
      success: false,
      message: "Brand Id, State, OriginsLat, OriginsLong and Store Distance are required",
      totalStoreCount: 0,
      errorNode: { errorCode: 1, errorMsg: "Brand Id, State, OriginsLat, OriginsLong and Store Distance are required" },
    });
  }
};

const productWiseStoreList = async (req, res) => {
  const state = req.body.state || "";
  const originsLat = req.body.originsLat || "";
  const originsLong = req.body.originsLong || "";
  const productName = req.body.productName || "";
  const limit = req.body.limit ? req.body.limit : 10;
  const pageNumber = req.body.pageNumber ? req.body.pageNumber : 1;
  const storeDistance = req.body.distance || "Near you";
  const type = req.body.type || "Delivery";

  if (pageNumber == 1) {
    var offset = 0;
  } else {
    var offset = ((pageNumber) - 1) * limit;
  }

  if (state && state != "") {
    if (originsLat && originsLat != "" && originsLong && originsLong != "") {
      if (productName && productName != "") {
        var productDetails = await models.products.findAll({ attributes: ['id', 'storeId'], where: { title: productName } });
        var storeArr = [];
        if (productDetails.length > 0) {
          for (var j = 0, len = productDetails.length; j < len; j++) {
            storeArr.push(productDetails[j].storeId);
          }
          var storeList = await models.stores.findAll({ where: { state: state, clientId: clientId, status: 'Yes', id: { [Op.in]: storeArr } }, limit: limit, offset: offset });
          var totalStoreCount = await models.stores.count({ where: { state: state, clientId: clientId, status: 'Yes', id: { [Op.in]: storeArr } } });
          let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
          let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;
          let dataArr = [];
          if (storeList.length > 0) {
            for (var i = 0, len = storeList.length; i < len; i++) {
              var myArray = (storeList[i].storeType != '' && storeList[i].storeType != null) ? storeList[i].storeType.split(",") : [];
              if (myArray.includes(type)) {
                if (storeList[i].latitude != '' && storeList[i].longitude != null) {
                  const distance = calculateDistance(originsLat, originsLong, storeList[i].latitude, storeList[i].longitude);
                  let pushData = false;
                  let productsCategoryList = await models.categories.findAll({ attributes: ['id', 'title', 'slug', 'imageUrl'], where: { storeId: storeList[i].id, status: 'Yes', parentCategoryId: null } });
                  if (productsCategoryList.length > 0) {
                    if (storeDistance && storeDistance == 'Near you') {
                      if (distance && (Number(distance.toFixed(2))) <= Number(maxStrDistance)) {
                        pushData = true;
                      }
                    } else if (storeDistance && storeDistance == 'Available') {
                      pushData = true;
                    }
                  }
                  if (pushData == true) {
                    let openStore = 'yes'
                    if (storeList[i].startHour && storeList[i].startHour != null && storeList[i].startHour != '' && storeList[i].endHour && storeList[i].endHour != null && storeList[i].endHour != '') {
                      let checkStoreTime = await isStoreOpen(storeList[i].startHour, storeList[i].endHour);
                      if (checkStoreTime && checkStoreTime == true) {
                        openStore = 'yes'
                      } else {
                        openStore = 'no'
                      }
                    }
                    var brandDetails = await models.client.findOne({ attributes: ['id', 'name', 'image1', 'foodPreparationTime'], where: { id: storeList[i].clientId } });
                    let foodPreparationTime = (brandDetails && brandDetails.foodPreparationTime != '' && brandDetails.foodPreparationTime != '') ? brandDetails.foodPreparationTime : 20;
                    let deliveryTime = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery time per km in min" } });
                    let deliveryTimePerKm = (deliveryTime && deliveryTime.value != '' && deliveryTime.value != null) ? deliveryTime.value : 10;
                    let duration = Math.floor((Number(distance.toFixed(2)) * Number(deliveryTimePerKm)) + foodPreparationTime);
                    dataArr.push({
                      "storeId": storeList[i].id,
                      "storeType": type,
                      "storeName": type == 'Delivery' ? storeList[i].storeName : type == 'Dinein' ? `${storeList[i].storeName}(Dine-in)` : `${storeList[i].storeName}(${type})`,
                      "brandName": brandDetails.name,
                      "brandImage": brandDetails?.image1?.trim() ? `${req.app.locals.baseurl}admin/client/${brandDetails.image1.trim()}`
                        : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
                      "storeAddress": storeList[i].address,
                      "image": (storeList[i].logo != '' && storeList[i].logo != null) ? req.app.locals.baseurl + 'admin/stores/' + storeList[i].logo : req.app.locals.baseurl + 'admin/client/no_image.jpg',
                      "startHour": await formatTime(storeList[i].startHour),
                      "endHour": await formatTime(storeList[i].endHour),
                      "openStore": openStore,
                      "distance": Number(distance.toFixed(2)),
                      "duration": `${duration} min`
                    });
                  }
                }
              }
            }
          } else {
            return res.status(200).send({
              success: true,
              message: "Don't have any nearest store in this state",
              details: [],
              totalStoreCount: 0,
              errorNode: {
                errorCode: 0,
                errorMsg: "No Error"
              }
            });
          }
          return res.status(200).send({
            success: true,
            details: dataArr,
            totalStoreCount: totalStoreCount,
            errorNode: {
              errorCode: 0,
              errorMsg: "No Error"
            }
          });
        } else {
          return res.status(200).send({
            success: true,
            message: "Don't have any store for this product",
            details: [],
            totalStoreCount: 0,
            errorNode: {
              errorCode: 0,
              errorMsg: "No Error"
            }
          });
        }
      } else {
        res.status(400).send({
          success: false,
          message: 'Product Name is required',
          details: [],
          totalStoreCount: 0,
          errorNode: {
            errorCode: 1,
            errorMsg: "Product Name is required"
          }
        });
      }
    } else {
      res.status(400).send({
        success: false,
        message: 'OriginsLat & OriginsLong are required',
        details: [],
        totalStoreCount: 0,
        errorNode: {
          errorCode: 1,
          errorMsg: "OriginsLat & OriginsLong are required"
        }
      });
    }
  } else {
    res.status(400).send({
      success: false,
      message: 'State is required',
      details: [],
      totalStoreCount: 0,
      errorNode: {
        errorCode: 1,
        errorMsg: "State is required"
      }
    });
  }
};

const categoryWiseStoreList = async (req, res) => {
  const state = req.body.state || "";
  const originsLat = req.body.originsLat || "";
  const originsLong = req.body.originsLong || "";
  const categoryName = req.body.categoryName || "";
  const limit = req.body.limit ? req.body.limit : 10;
  const pageNumber = req.body.pageNumber ? req.body.pageNumber : 1;
  const storeDistance = req.body.distance || "Near you";
  const type = req.body.type || "Delivery";

  if (pageNumber == 1) {
    var offset = 0;
  } else {
    var offset = ((pageNumber) - 1) * limit;
  }

  if (state && state != "") {
    if (originsLat && originsLat != "" && originsLong && originsLong != "") {
      if (categoryName && categoryName != "") {
        var categoryDetails = await models.categories.findAll({ attributes: ['id', 'storeId'], where: { title: categoryName } });
        var storeArr = [];
        if (categoryDetails.length > 0) {
          for (var j = 0, len = categoryDetails.length; j < len; j++) {
            storeArr.push(categoryDetails[j].storeId);
          }
          var storeList = await models.stores.findAll({ where: { state: state, status: 'Yes', id: { [Op.in]: storeArr } } });
          var totalStoreCount = await models.stores.count({ where: { state: state, status: 'Yes', id: { [Op.in]: storeArr } } });
          let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
          let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;
          let dataArr = [];
          if (storeList.length > 0) {
            for (var i = 0, len = storeList.length; i < len; i++) {
              var myArray = (storeList[i].storeType != '' && storeList[i].storeType != null) ? storeList[i].storeType.split(",") : [];
              if (myArray.includes(type)) {
                if (storeList[i].latitude != '' && storeList[i].longitude != null) {
                  const distance = calculateDistance(originsLat, originsLong, storeList[i].latitude, storeList[i].longitude);
                  let productsCategoryList = await models.categories.findAll({ attributes: ['id', 'title', 'slug', 'imageUrl'], where: { storeId: storeList[i].id, status: 'Yes', parentCategoryId: null } });
                  if (productsCategoryList.length > 0) {
                    let pushData = false;
                    if (storeDistance && storeDistance == 'Near you') {
                      if (distance && (Number(distance.toFixed(2))) <= Number(maxStrDistance)) {
                        pushData = true;
                      }
                    } else if (storeDistance && storeDistance == 'Available') {
                      pushData = true;
                    }
                  }
                  if (pushData == true) {
                    let openStore = 'yes'
                    if (storeList[i].startHour && storeList[i].startHour != null && storeList[i].startHour != '' && storeList[i].endHour && storeList[i].endHour != null && storeList[i].endHour != '') {
                      let checkStoreTime = await isStoreOpen(storeList[i].startHour, storeList[i].endHour);
                      if (checkStoreTime && checkStoreTime == true) {
                        openStore = 'yes'
                      } else {
                        openStore = 'no'
                      }
                    }
                    var brandDetails = await models.client.findOne({ attributes: ['id', 'name', 'image1', 'foodPreparationTime'], where: { id: storeList[i].clientId } });
                    let foodPreparationTime = (brandDetails && brandDetails.foodPreparationTime != '' && brandDetails.foodPreparationTime != '') ? brandDetails.foodPreparationTime : 20;
                    let deliveryTime = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery time per km in min" } });
                    let deliveryTimePerKm = (deliveryTime && deliveryTime.value != '' && deliveryTime.value != null) ? deliveryTime.value : 10;
                    let duration = Math.floor((Number(distance.toFixed(2)) * Number(deliveryTimePerKm)) + foodPreparationTime); dataArr.push({
                      "brandId": brandDetails.id,
                      "storeId": storeList[i].id,
                      "storeType": type,
                      "storeAddress": storeList[i].address,
                      "storeName": type == 'Delivery' ? storeList[i].storeName : type == 'Dinein' ? `${storeList[i].storeName}(Dine-in)` : `${storeList[i].storeName}(${type})`,
                      "brandName": brandDetails.name,
                      "brandImage": brandDetails?.image1?.trim() ? `${req.app.locals.baseurl}admin/client/${brandDetails.image1.trim()}`
                        : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
                      "image": storeList?.logo?.trim() ? `${req.app.locals.baseurl}admin/stores/${storeList[i].logo.trim()}`
                        : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
                      "startHour": await formatTime(storeList[i].startHour),
                      "endHour": await formatTime(storeList[i].endHour),
                      "openStore": openStore,
                      "distance": Number(distance.toFixed(2)),
                      "duration": `${duration} min`
                    });
                  }
                }
              }
            }
          } else {
            return res.status(200).send({
              success: true,
              message: "Don't have any nearest store in this state",
              details: [],
              totalStoreCount: 0,
              errorNode: {
                errorCode: 0,
                errorMsg: "No Error"
              }
            });
          }
          return res.status(200).send({
            success: true,
            details: dataArr,
            totalStoreCount: totalStoreCount,
            errorNode: {
              errorCode: 0,
              errorMsg: "No Error"
            }
          });
        } else {
          return res.status(200).send({
            success: true,
            message: "Don't have any store for this category",
            details: [],
            totalStoreCount: 0,
            errorNode: {
              errorCode: 0,
              errorMsg: "No Error"
            }
          });
        }
      } else {
        res.status(400).send({
          success: false,
          message: 'Category Name is required',
          totalStoreCount: 0,
          errorNode: {
            errorCode: 1,
            errorMsg: "Category Name is required"
          }
        });
      }
    } else {
      res.status(400).send({
        success: false,
        message: 'OriginsLat & OriginsLong are required',
        totalStoreCount: 0,
        errorNode: {
          errorCode: 1,
          errorMsg: "OriginsLat & OriginsLong are required"
        }
      });
    }
  } else {
    res.status(400).send({
      success: false,
      message: 'State is required',
      totalStoreCount: 0,
      errorNode: {
        errorCode: 1,
        errorMsg: "State is required"
      }
    });
  }
};

const globalSearch = async (req, res) => {
  const state = req.body.state || "";
  const originsLat = req.body.originsLat || "";
  const originsLong = req.body.originsLong || "";
  const searchText = req.body.searchText || "";
  const type = req.body.type || "Delivery";
  const storeDistance = req.body.distance || "Near you";

  if (!state && !originsLat && !originsLong && !searchText) {
    return res.status(400).send({
      success: false,
      message: 'All fields are required',
      details: [],
      totalStoreCount: 0,
      selectedCategoryId: '',
      errorNode: {
        errorCode: 1,
        errorMsg: "All fields are required"
      }
    });
  }
  const cacheKey = `globalSearch_${state}_${originsLat}_${originsLong}_${searchText}_${type}_${storeDistance}`;
  const cachedData = cache.get(cacheKey);
  if (cachedData) {
    return res.status(200).send(cachedData);
  }
  const availableStore = await checkNearestStoreForAllBrand(originsLat, originsLong, state, type);

  let storeIds = [];
  if (availableStore.length > 0) {
    storeIds = availableStore.map(store => store.id);
  }
  if (storeIds.length > 0) {
    let availableStoreIdArr = await checkAvailableStore(searchText, storeIds);
    let dataArr = [];
    if (availableStore.length > 0) {
      for (var i = 0, len = availableStore.length; i < len; i++) {
        let storeDetails = availableStore[i].dataValues;
        if (availableStoreIdArr.includes(storeDetails.id)) {
          let openStore = 'yes'
          if (storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
            let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
            if (checkStoreTime && checkStoreTime == true) {
              openStore = 'yes'
            } else {
              openStore = 'no'
            }
          }
          var brandDetails = await models.client.findOne({ attributes: ['id', 'name', 'image', 'foodPreparationTime'], where: { id: storeDetails.clientId } });
          var brandImage = '';
          if (brandDetails && brandDetails.id == 1) {
            brandImage = 'wowmomo.jpg';
          } else if (brandDetails && brandDetails.id == 2) {
            brandImage = 'wowchaina.jpg';
          } else if (brandDetails && brandDetails.id == 4) {
            brandImage = 'wowchicken.jpg';
          } else if (brandDetails && brandDetails.id == 11) {
            brandImage = 'wowkulfi.jpg';
          }
          let foodPreparationTime = (brandDetails && brandDetails.foodPreparationTime != '' && brandDetails.foodPreparationTime != '') ? brandDetails.foodPreparationTime : 20;
          let deliveryTime = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery time per km in min" } });
          let deliveryTimePerKm = (deliveryTime && deliveryTime.value != '' && deliveryTime.value != null) ? deliveryTime.value : 10;
          let duration = Math.floor((Number(storeDetails.distance.toFixed(2)) * Number(deliveryTimePerKm)) + foodPreparationTime);
          dataArr.push({
            "brandId": brandDetails.id,
            "storeRefId": storeDetails.refId,
            "storeId": storeDetails.id,
            "storeType": storeDetails.storeType,
            "storeAddress": type,
            "storeName": type == 'Delivery' ? storeDetails.storeName : type == 'Dinein' ? `${storeDetails.storeName}(Dine-in)` : `${storeDetails.storeName}(${type})`,
            "brandName": brandDetails.name,
            "brandImage": brandImage != '' ? `${req.app.locals.adminbaseurl}client/${brandImage}` : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
            "image": (storeDetails.logo != '' && storeDetails.logo != null) ? req.app.locals.baseurl + 'admin/stores/' + storeDetails.logo : req.app.locals.baseurl + 'admin/client/no_image.jpg',
            "startHour": await formatTime(storeDetails.startHour),
            "endHour": await formatTime(storeDetails.endHour),
            "openStore": openStore,
            "distance": Number(storeDetails.distance.toFixed(2)),
            "duration": `${duration} min`
          });
        }
      }
      const response = {
        success: true,
        details: JSON.parse(JSON.stringify(dataArr)),
        totalStoreCount: dataArr.length,
        errorNode: {
          errorCode: 0,
          errorMsg: "No Error"
        }
      };
      cache.set(cacheKey, response);
      return res.status(200).send(response);
    } else {
      return res.status(200).send({
        success: true,
        message: "Don't have any nearest store in this state",
        details: [],
        totalStoreCount: 0,
        errorNode: {
          errorCode: 0,
          errorMsg: "No Error"
        }
      });
    }
  } else {
    return res.status(200).send({
      success: true,
      message: "Don't have any nearest store",
      details: [],
      totalStoreCount: 0,
      errorNode: {
        errorCode: 0,
        errorMsg: "No Error"
      }
    });
  }
}

const globalSearchNew = async (req, res) => {
  const brandId = req.body.brandId || "";
  const customerId = req.body.customerId || "";
  const originsLat = req.body.originsLat || "";
  const originsLong = req.body.originsLong || "";
  const searchText = req.body.searchText || "";
  const channel = req.body.channel || "Delivery";
  var nearestStoreId = req.body.storeId;

  const baseUrl = req.app.locals.baseurl;

  if (!brandId && !customerId && !originsLat && !originsLong && !searchText && !channel) {
    return res.status(400).send({
      success: false,
      message: 'All fields are required',
      details: [],
      totalStoreCount: 0,
      selectedCategoryId: '',
      errorNode: {
        errorCode: 1,
        errorMsg: "All fields are required"
      }
    });
  }
  let storeId = '';
  if (nearestStoreId && nearestStoreId != '' && nearestStoreId != null && nearestStoreId != -1) {
    storeId = nearestStoreId;
  } else {
    const availableStore = await checkAvailableNearestStore(originsLat, originsLong, brandId, channel);
    if (availableStore?.length) {
      for (let store of availableStore) {
        const { startHour, endHour } = store;
        if (startHour && endHour) {
          const checkStoreTime = await isStoreOpen(startHour, endHour, endHour);
          if (checkStoreTime) {
            const productsCategoryList = await models.categories.findAll({
              attributes: ['id', 'title', 'slug', 'imageUrl'],
              where: { storeId: store.id, status: 'Yes' }
            });

            if (productsCategoryList.length) {
              storeId = store.id;
              break;
            }
          }
        }
      }
    }
  }

  if (storeId && storeId !== '' && storeId !== null) {
    var storeDetails = await models.stores.findOne({ where: { id: storeId } });

    const tempSearchText = searchText.split(" ");

    // Conditions
    let productCondition = {
      storeId,
      status: 'active',
      inStock: 1,
      visibility: 'Catalog',
      title: { [Op.like]: `%${tempSearchText[0]}%` },
    };

    // Products Query
    const productsListRaw = await models.products.findAll({
      attributes: [
        [Sequelize.fn('ANY_VALUE', Sequelize.col('title')), 'title'],
        [Sequelize.fn('ANY_VALUE', Sequelize.col('id')), 'id'],
      ],
      group: ['title'],
      where: productCondition
    });

    // Convert to plain JSON
    let productsList = productsListRaw.map(item => item.get({ plain: true }));

    // Apply additional search text filtering (if more than one word)
    if (tempSearchText.length > 1) {
      const restSearchWords = tempSearchText.slice(1).map(word => word.toLowerCase());

      productsList = productsList.filter(item =>
        restSearchWords.every(word => item.title.toLowerCase().includes(word))
      );
    }

    const uniqueArray = Array.from(new Map(
      productsList.map(item => [`${item.id}_${item.type}`, item])
    ).values());

    const response = await checkPrductDetails(customerId, uniqueArray, baseUrl)

    // /////////// change for store details start ////////
    let checkStoreDetails = '';
    let isNearestStore = true;
    let successMessage = '';
    let storeItemIsInCart = false;
    let previousCartstoreDetails = '';

    let checkStore = await checkStoreData(originsLat, originsLong, storeId);
    checkStoreDetails = checkStore.dataValues;

    if (checkStoreDetails) {
      const selectedStoreId = checkStoreDetails.id;

      const netDistance = checkStoreDetails.distance;
      const storeDistance = netDistance > 0 ? Number(netDistance.toFixed(2)) : 0;
      let netDistanceInMeter = storeDistance * 1000
      let roundedDistanceInMeter = Math.floor(netDistanceInMeter);

      let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
      let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;

      if (channel == 'Dinein') {
        if (roundedDistanceInMeter > 50) {
          isNearestStore = false;
          successMessage = roundedDistanceInMeter >= 1000 ? `Your nearest dine in store is located approximately ${storeDistance} km away. Would you still like to dine in at this store?` : `Your nearest dine in store is located approximately ${roundedDistanceInMeter} meters away. Would you still like to dine in at this store?`
        }
      } else if (channel == 'Take-Away') {
        if (storeDistance > Number(maxStrDistance)) {
          isNearestStore = false;
          successMessage = `Your nearest take away store is located approximately ${storeDistance} km away. Would you still like to take away at this store?`
        }
      } else if (channel == 'Delivery') {
        if (storeDistance > Number(maxStrDistance)) {
          isNearestStore = false;
          successMessage = `Oops! Delivery not available. Location is beyond ${Number(maxStrDistance)} km limit.`
        }
      }

      const customerCartCheck = await models.carts.findOne({
        attributes: ['id', 'storeId', 'productId'],
        where: { storeId: { [Op.ne]: selectedStoreId }, customerId, status: "Not Executed" }
      });

      if (customerCartCheck) {
        previousCartstoreDetails = await models.stores.findOne({
          attributes: ['id', 'storeName'],
          where: { id: customerCartCheck.storeId }
        });
        storeItemIsInCart = true;
      }

    }

    storeDetails.dataValues.openStore = true;
    storeDetails.dataValues.deliveryServiceableLimit = 3;
    storeDetails.dataValues.ditaServiceableLimit = 6;
    storeDetails.dataValues.message = successMessage;
    storeDetails.dataValues.storeItemIsInCart = storeItemIsInCart;
    storeDetails.dataValues.isNearestStore = isNearestStore;
    storeDetails.dataValues.existingCartStoreName = previousCartstoreDetails?.storeName ?? null;
    // /////////// change store details end ////////

    return res.status(200).send({
      success: true,
      details: response,
      storeDetails: storeDetails,
      errorNode: { errorCode: 0, errorMsg: "No Error" }
    });
  } else {
    return res.status(200).send({ success: false, details: [], message: "NO store found", errorNode: { errorCode: 0, errorMsg: "NO store found" } });
  }
}

async function checkStoreData(latitude, longitude, storeId) {
  var availableStore = await models.stores.findOne({
    attributes: [
      "id",
      "clientId",
      "storeName",
      "address",
      "startHour",
      "endHour",
      "storeType",
      "rating",
      [
        Sequelize.literal(`
                    (6371 * acos(
                        cos(radians(${latitude})) * 
                        cos(radians(CAST(latitude AS DECIMAL(10, 8)))) * 
                        cos(radians(CAST(\longitude\ AS DECIMAL(10, 8))) - radians(${longitude})) + 
                        sin(radians(${latitude})) * 
                        sin(radians(CAST(latitude AS DECIMAL(10, 8))))
                    ))
                `),
        'distance',
      ],
    ],
    where: {
      status: 'Yes', id: storeId
    }
  });
  return availableStore;
};

const globalCategorySearch = async (req, res) => {
  const brandId = req.body.brandId || "";
  const originsLat = req.body.originsLat || "";
  const originsLong = req.body.originsLong || "";
  const channel = req.body.channel || "Delivery";
  var nearestStoreId = req.body.storeId;

  if (!brandId && !originsLat && !originsLong && !channel) {
    return res.status(400).send({
      success: false,
      message: 'All fields are required',
      details: [],
      totalStoreCount: 0,
      selectedCategoryId: '',
      errorNode: {
        errorCode: 1,
        errorMsg: "All fields are required"
      }
    });
  }
  let storeId = '';
  if (nearestStoreId && nearestStoreId != '' && nearestStoreId != null) {
    storeId = nearestStoreId;
  } else {
    const availableStore = await checkAvailableNearestStore(originsLat, originsLong, brandId, channel);
    if (availableStore?.length) {
      for (let store of availableStore) {
        const { startHour, endHour } = store;
        if (startHour && endHour) {
          const checkStoreTime = await isStoreOpen(startHour, endHour, endHour);
          if (checkStoreTime) {
            const productsCategoryList = await models.categories.findAll({
              attributes: ['id', 'title', 'slug', 'imageUrl'],
              where: { storeId: store.id, status: 'Yes' }
            });

            if (productsCategoryList.length) {
              storeId = store.id;
              break;
            }
          }
        }
      }
    }
  }

  if (storeId && storeId !== '' && storeId !== null) {

    let categoryCondition = {
      storeId,
      status: 'Yes',
    };
    const categoryListRaw = await models.categories.findAll({
      attributes: [
        [Sequelize.fn('ANY_VALUE', Sequelize.col('title')), 'title'],
        [Sequelize.fn('ANY_VALUE', Sequelize.col('imageUrl')), 'imageUrl'],
        [Sequelize.fn('ANY_VALUE', Sequelize.col('id')), 'id'],
        [Sequelize.literal(`'category'`), 'type'],
        [Sequelize.fn('MIN', Sequelize.col('position')), 'min_position'] // Add this
      ],
      group: ['title'],
      where: categoryCondition,
      order: [[Sequelize.literal('min_position'), 'ASC']] // Order by the calculated position
    });
    // Convert to plain JSON
    let categoryList = categoryListRaw.map(item => item.get({ plain: true }));

    let categoryListArr = [];
    if (categoryList.length > 0) {
      for (let cat of categoryList) {

        const parentCategoryList = await models.categories.findAll({
          attributes: ['id', 'title', 'slug', 'imageUrl'],
          where: { parentCategoryId: cat.id, status: 'Yes' },
          order: [['position', 'ASC']]
        });
        if (parentCategoryList.length > 0) {
          for (let parentCat of parentCategoryList) {
            let parentImageUrlData = parentCat.imageUrl;
            if (parentCat.imageUrl && parentCat.imageUrl != '' && parentCat.imageUrl != null) {
              parentImageUrlData = parentCat.imageUrl;
            } else {
              let productsDetails = await models.productCategory.findOne({ attributes: ['id', 'productId'], include: [{ model: models.products, attributes: ['upImageUrl'], required: true, where: { status: 'active', visibility: 'Catalog', inStock: 1 } }], where: { categoryId: parentCat.id } });
              parentImageUrlData = productsDetails?.product?.upImageUrl ? productsDetails.product.upImageUrl : '';
            }
            categoryListArr.push({
              "id": parentCat.id,
              "title": parentCat.title,
              "type": 'subCategory',
              "imageUrl": parentImageUrlData,
              "position": cat.min_position,
            });
          }
        } else {
          let imageUrlData = cat.imageUrl;
          if (cat.imageUrl && cat.imageUrl != '' && cat.imageUrl != null) {
            imageUrlData = cat.imageUrl;
          } else {
            let productsList = await models.productCategory.findOne({ attributes: ['id', 'productId'], include: [{ model: models.products, attributes: ['upImageUrl'], required: true, where: { status: 'active', visibility: 'Catalog', inStock: 1 } }], where: { categoryId: cat.id } });
            imageUrlData = productsList?.product?.upImageUrl ? productsList.product.upImageUrl : '';
          }
          categoryListArr.push({
            "id": cat.id,
            "title": cat.title,
            "type": cat.type,
            "imageUrl": imageUrlData,
            "position": cat.min_position,
          });
        }
      }
    }

    let finalArrayBysortedPosition = []
    if (categoryListArr.length > 0) {
      const uniqueArray = [
        ...new Map(categoryListArr.map(item => [item.id, item])).values()
      ];

      const sortedArray = uniqueArray.sort((a, b) => a.position - b.position);
      finalArrayBysortedPosition = sortedArray
    }

    return res.status(200).send({
      success: true,
      details: finalArrayBysortedPosition,
      errorNode: { errorCode: 0, errorMsg: "No Error" }
    });
  } else {
    return res.status(200).send({ success: false, details: [], message: "NO store found", errorNode: { errorCode: 0, errorMsg: "NO store found" } });
  }
}

const storeList = async (req, res) => {
  const city = req.body.city || "";
  const originsLat = req.body.originsLat || "";
  const originsLong = req.body.originsLong || "";
  const storeDistance = req.body.distance || "Near you";
  const type = req.body.type || "Delivery";

  if (city && originsLat && originsLong) {
    const condition = {
      city: city,
      status: 'Yes'
    };
    const [brandDetails, storeList, totalStoreCount] = await Promise.all([
      models.client.findOne({ attributes: ["id", "image1", "foodPreparationTime"], where: { id: clientId } }),
      models.stores.findAll({ where: condition }),
      models.stores.count({ where: condition }),
    ]);
    let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
    let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;

    const dataArr = await Promise.all([
      storeList.reduce(async (storeArr, item) => {
        const storeArr2 = await storeArr;
        let storeDetails = item.dataValues;
        var myArray = (storeDetails.storeType != '' && storeDetails.storeType != null) ? storeDetails.storeType.split(",") : [];
        if (myArray.includes(type)) {
          if (storeDetails.latitude && storeDetails.longitude) {
            const distance = calculateDistance(originsLat, originsLong, storeDetails.latitude, storeDetails.longitude);
            let pushData = false;
            let productsCategoryList = await models.categories.findAll({ attributes: ['id', 'title', 'slug', 'imageUrl'], where: { storeId: storeDetails.id, status: 'Yes', parentCategoryId: null } });
            if (productsCategoryList.length > 0) {
              if (storeDistance && storeDistance == 'Near you') {
                if (distance && (Number(distance.toFixed(2))) <= Number(maxStrDistance)) {
                  pushData = true;
                }
              } else if (storeDistance && storeDistance == 'Available') {
                pushData = true;
              }
            }
            if (pushData == true) {
              let openStore = 'yes'
              if (storeDetails.startHour && storeDetails.startHour != null && storeDetails.startHour != '' && storeDetails.endHour && storeDetails.endHour != null && storeDetails.endHour != '') {
                let checkStoreTime = await isStoreOpen(storeDetails.startHour, storeDetails.endHour);
                if (checkStoreTime && checkStoreTime == true) {
                  openStore = 'yes'
                } else {
                  openStore = 'no'
                }
              }
              let foodPreparationTime = (brandDetails && brandDetails.foodPreparationTime != '' && brandDetails.foodPreparationTime != '') ? brandDetails.foodPreparationTime : 20;
              let deliveryTime = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery time per km in min" } });
              let deliveryTimePerKm = (deliveryTime && deliveryTime.value != '' && deliveryTime.value != null) ? deliveryTime.value : 10;
              let duration = Math.floor((Number(distance.toFixed(2)) * Number(deliveryTimePerKm)) + foodPreparationTime);
              storeArr2.push({
                storeId: storeDetails.id,
                storeName: type == 'Delivery' ? storeDetails.storeName : type == 'Dinein' ? `${storeDetails.storeName}(Dine-in)` : `${storeDetails.storeName}(${type})`,
                storeType: type,
                storeAddress: storeDetails.address,
                image: brandDetails?.image1?.trim() ? `${req.app.locals.baseurl}admin/client/${brandDetails.image1.trim()}`
                  : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
                startHour: await formatTime(storeDetails.startHour),
                endHour: await formatTime(storeDetails.endHour),
                openStore: openStore,
                distance: Number(distance.toFixed(2)),
                duration: `${duration} min`
              });
            }
          }
        }
        return storeArr2;
      }, [])
    ]);
    return res.status(200).send({
      success: true,
      message: dataArr.length
        ? "Nearest store found"
        : "Don't have any nearest store in this city",
      details: dataArr,
      totalStoreCount: totalStoreCount,
      errorNode: { errorCode: 0, errorMsg: "No Error" },
    });
  } else {
    res.status(400).send({
      success: false,
      message: "Brand Id, City, OriginsLat and OriginsLong are required",
      totalStoreCount: 0,
      errorNode: { errorCode: 1, errorMsg: "Brand Id, City, OriginsLat and OriginsLong are required" },
    });
  }
};

const storeDetails = async (req, res) => {
  const { refId, originsLat, originsLong } = req.body;

  if (!refId || !originsLat || !originsLong) {
    return res.status(400).send({
      success: false,
      message: "refId, OriginsLat, and OriginsLong are required",
      totalStoreCount: 0,
      errorNode: { errorCode: 1, errorMsg: "Missing required parameters" },
    });
  }

  try {
    const condition = { refId: refId, status: 'Yes' };

    // Fetch store details and store count
    const [storeList, totalStoreCount] = await Promise.all([
      models.stores.findAll({ where: condition }),
      models.stores.count({ where: condition }),
    ]);

    if (!storeList.length) {
      return res.status(200).send({
        success: true,
        message: "No stores found for the given refId",
        details: [],
        totalStoreCount: totalStoreCount,
        errorNode: { errorCode: 0, errorMsg: "No Error" },
      });
    }

    // Get the maximum store distance
    // const config = await models.configuration.findOne({
    //   attributes: ["value"],
    //   where: { configurationType: "Maximum store distance near you" },
    // });
    // const maxStrDistance = config?.value ? Number(config.value) : 5;

    // Process store details
    const dataArr = await Promise.all(
      storeList.map(async (store) => {
        const storeDetails = store.dataValues;

        if (storeDetails.latitude && storeDetails.longitude) {
          const distance = calculateDistance(
            originsLat,
            originsLong,
            storeDetails.latitude,
            storeDetails.longitude
          );
          // let pushData = false;
          // if (storeDistance === "Near you" && distance <= maxStrDistance) {
          //   pushData = true;
          // } else if (storeDistance === "Available") {
          //   pushData = true;
          // }
          let openStore = "yes";
          if (storeDetails.startHour && storeDetails.endHour) {
            const isOpen = await isStoreOpen(
              storeDetails.startHour,
              storeDetails.endHour
            );
            openStore = isOpen ? "yes" : "no";
          }

          const foodPreparationTime = 20;
          const deliveryTimeConfig = await models.configuration.findOne({
            attributes: ["value"],
            where: { configurationType: "Delivery time per km in min" },
          });
          const deliveryTimePerKm = deliveryTimeConfig?.value
            ? Number(deliveryTimeConfig.value)
            : 10;
          const duration = Math.floor(distance * deliveryTimePerKm + foodPreparationTime);

          return {
            storeId: storeDetails.id,
            storeName: storeDetails.storeName,
            storeType: storeDetails.storeType,
            storeAddress: storeDetails.address,
            startHour: await formatTime(storeDetails.startHour),
            endHour: await formatTime(storeDetails.endHour),
            openStore: openStore,
            distance: Number(distance.toFixed(2)),
            duration: `${duration} min`,
          };
        }
        return null;
      })
    );

    const filteredDataArr = dataArr.filter((store) => store !== null);

    return res.status(200).send({
      success: true,
      message: filteredDataArr.length ? "Nearest store found" : "No nearest store found in this city",
      details: filteredDataArr,
      totalStoreCount: totalStoreCount,
      errorNode: { errorCode: 0, errorMsg: "No Error" },
    });
  } catch (error) {
    console.error("Error fetching store details:", error);
    return res.status(500).send({
      success: false,
      message: "Internal Server Error",
      errorNode: { errorCode: 2, errorMsg: error.message },
    });
  }
};

const productOrCategoryWiseStoreList = async (req, res) => {
  const state = req.body.state || "";
  const originsLat = req.body.originsLat || "";
  const originsLong = req.body.originsLong || "";
  const type = req.body.type || "";
  const name = req.body.name || "";
  const brandId = req.body.brandId || "";
  const storeType = req.body.storeType || "Delivery";
  const storeDistance = req.body.distance || "Near you";

  if (!state && !originsLat && !originsLong && !name && !type) {
    return res.status(400).send({
      success: false,
      message: 'All fields are required',
      details: [],
      totalStoreCount: 0,
      selectedCategoryId: '',
      errorNode: {
        errorCode: 1,
        errorMsg: "All fields are required"
      }
    });
  }
  const cacheKey = `productOrCategoryWiseStoreList_${state}_${originsLat}_${originsLong}_${type}_${name}_${brandId}_${storeType}_${storeDistance}`;
  const cachedData = cache.get(cacheKey);
  if (cachedData) {
    console.log("Serving from cache");
    return res.status(200).send(cachedData);
  }
  let itemList = await getItemList(req, brandId, type, name, state, originsLat, originsLong, storeDistance, storeType)
  if (itemList.length > 0) {
    const response = {
      success: true,
      details: JSON.parse(JSON.stringify(itemList)),
      totalStoreCount: itemList.length,
      errorNode: {
        errorCode: 0,
        errorMsg: "No Error"
      }
    };
    cache.set(cacheKey, response);
    return res.status(200).send(response);
  } else {
    return res.status(200).send({
      success: true,
      message: `Don't have any store for this ${type}`,
      details: [],
      totalStoreCount: 0,
      errorNode: {
        errorCode: 0,
        errorMsg: "No Error"
      }
    });
  }
};

const bannerOfferStoreList = async (req, res) => {
  const state = req.body.state || "";
  const originsLat = req.body.originsLat || "";
  const originsLong = req.body.originsLong || "";
  const storeType = req.body.storeType || "Delivery";
  const storeDistance = req.body.distance || "Near you";

  const brandId = req.body.brandId || "";
  const categoriesName = req.body.categoriesName || [];
  const productsName = req.body.productsName || [];

  if (state && state != "") {
    if (originsLat && originsLat != "" && originsLong && originsLong != "") {
      let categoryList = [];
      let productList = [];
      if (brandId) {
        let availableStore = await models.stores.findAll({ attributes: ['id', 'storeName', 'latitude', 'longitude'], where: { state: state, clientId: brandId, status: 'Yes' } });
        let storeIds1 = [];
        if (availableStore.length > 0) {
          let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
          let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;

          for (var i = 0; i < availableStore.length; i++) {
            if (availableStore[i].latitude != '' && availableStore[i].longitude != null) {
              const distance = calculateDistance(originsLat, originsLong, availableStore[i].latitude, availableStore[i].longitude);
              let productsCategoryList = await models.categories.findAll({ attributes: ['id', 'title', 'slug', 'imageUrl'], where: { storeId: availableStore[i].id, status: 'Yes', parentCategoryId: null } });
              if (productsCategoryList.length > 0) {
                if (storeDistance && storeDistance == 'Near you') {
                  if (distance && (Number(distance.toFixed(2))) <= Number(maxStrDistance)) {
                    storeIds1.push(
                      availableStore[i].id
                    )
                  }
                } else if (storeDistance && storeDistance == 'Available') {
                  storeIds1.push(
                    availableStore[i].id
                  )
                }
              }
            }
          }
          if (storeIds1.length > 0) {
            if (categoriesName.length > 0) {
              categoryList = await models.categories.findAll({ attributes: ['id', 'storeId'], where: { title: { [Op.in]: categoriesName }, storeId: { [Op.in]: storeIds1 } } });
            }
            if (productsName.length > 0) {
              productList = await models.products.findAll({ attributes: ['id', 'storeId'], where: { title: { [Op.in]: productsName }, storeId: { [Op.in]: storeIds1 } } });
            }
          }
        }
      } else {
        if (categoriesName.length > 0) {
          categoryList = await models.categories.findAll({ attributes: ['id', 'storeId'], where: { title: { [Op.in]: categoriesName } } });
        }
        if (productsName.length > 0) {
          productList = await models.products.findAll({ attributes: ['id', 'storeId'], where: { title: { [Op.in]: productsName } } });
        }
      }
      var allStoreArr = [];
      var selectedCategoryId = '';
      if (categoryList.length > 0) {
        for (var j = 0, len = categoryList.length; j < len; j++) {
          allStoreArr.push(categoryList[j].storeId);
        }
      }
      selectedCategoryId = categoriesName.length > 0 ? categoriesName[0] : '';
      if (productList.length > 0) {
        for (var k = 0, len = productList.length; k < len; k++) {
          allStoreArr.push(productList[k].storeId);
        }
      }
      if (allStoreArr.length > 0) {
        let storeArr = Array.from(new Set(allStoreArr))
        var storeList = await models.stores.findAll({ where: { state: state, status: 'Yes', id: { [Op.in]: storeArr } } });
        let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
        let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;

        let dataArr = [];
        if (storeList.length > 0) {
          for (var i = 0, len = storeList.length; i < len; i++) {
            var myArray = (storeList[i].storeType != '' && storeList[i].storeType != null) ? storeList[i].storeType.split(",") : [];
            if (myArray.includes(storeType)) {
              if (storeList[i].latitude != '' && storeList[i].longitude != null) {
                const distance = calculateDistance(originsLat, originsLong, storeList[i].latitude, storeList[i].longitude);
                let pushData = false;
                let productsCategoryList = await models.categories.findAll({ attributes: ['id', 'title', 'slug', 'imageUrl'], where: { storeId: storeList[i].id, status: 'Yes', parentCategoryId: null } });
                if (productsCategoryList.length > 0) {
                  if (storeDistance && storeDistance == 'Near you') {
                    if (distance && (Number(distance.toFixed(2))) <= Number(maxStrDistance)) {
                      pushData = true;
                    }
                  } else if (storeDistance && storeDistance == 'Available') {
                    pushData = true;
                  }
                }
                if (pushData == true) {
                  let openStore = 'yes'
                  if (storeList[i].startHour && storeList[i].startHour != null && storeList[i].startHour != '' && storeList[i].endHour && storeList[i].endHour != null && storeList[i].endHour != '') {
                    let checkStoreTime = await isStoreOpen(storeList[i].startHour, storeList[i].endHour);
                    if (checkStoreTime && checkStoreTime == true) {
                      openStore = 'yes'
                    } else {
                      openStore = 'no'
                    }
                  }
                  let brandDetails = await models.client.findOne({ attributes: ['id', 'name', 'image1', 'foodPreparationTime'], where: { id: storeList[i].clientId } });
                  let foodPreparationTime = (brandDetails && brandDetails.foodPreparationTime != '' && brandDetails.foodPreparationTime != '') ? brandDetails.foodPreparationTime : 20;
                  let deliveryTime = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery time per km in min" } });
                  let deliveryTimePerKm = (deliveryTime && deliveryTime.value != '' && deliveryTime.value != null) ? deliveryTime.value : 10;
                  let duration = Math.floor((Number(distance.toFixed(2)) * Number(deliveryTimePerKm)) + foodPreparationTime);
                  dataArr.push({
                    "storeId": storeList[i].id,
                    "brandId": brandDetails ? brandDetails.id : null,
                    "storeType": storeType,
                    "storeName": storeType == 'Delivery' ? storeList[i].storeName : storeType == 'Dinein' ? `${storeList[i].storeName}(Dine-in) ` : `${storeList[i].storeName}(${storeType})`,
                    "brandName": brandDetails.name,
                    "brandImage": brandDetails?.image1?.trim() ? `${req.app.locals.baseurl}admin/client/${brandDetails.image1.trim()}`
                      : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
                    "storeAddress": storeList[i].address,
                    "image": (storeList[i].logo != '' && storeList[i].logo != null) ? req.app.locals.baseurl + 'admin/stores/' + storeList[i].logo : req.app.locals.baseurl + 'admin/client/no_image.jpg',
                    "startHour": await formatTime(storeList[i].startHour),
                    "endHour": await formatTime(storeList[i].endHour),
                    "openStore": openStore,
                    "distance": Number(distance.toFixed(2)),
                    "duration": `${duration} min`
                  });
                }
              }
            }
          }
        } else {
          return res.status(200).send({
            success: true,
            message: "Don't have any nearest store in this state",
            details: [],
            totalStoreCount: 0,
            selectedCategoryId: '',
            errorNode: {
              errorCode: 0,
              errorMsg: "No Error"
            }
          });
        }
        return res.status(200).send({
          success: true,
          details: dataArr,
          totalStoreCount: dataArr.length,
          selectedCategoryId: selectedCategoryId,
          errorNode: {
            errorCode: 0,
            errorMsg: "No Error"
          }
        });
      } else {
        return res.status(200).send({
          success: true,
          message: `Don't have any store`,
          details: [],
          totalStoreCount: 0,
          selectedCategoryId: '',
          errorNode: {
            errorCode: 0,
            errorMsg: "No Error"
          }
        });
      }
    } else {
      res.status(400).send({
        success: false,
        message: 'OriginsLat & OriginsLong are required',
        details: [],
        totalStoreCount: 0,
        selectedCategoryId: '',
        errorNode: {
          errorCode: 1,
          errorMsg: "OriginsLat & OriginsLong are required"
        }
      });
    }
  } else {
    res.status(400).send({
      success: false,
      message: 'State is required',
      details: [],
      totalStoreCount: 0,
      selectedCategoryId: '',
      errorNode: {
        errorCode: 1,
        errorMsg: "State is required"
      }
    });
  }
};

const customerTokenGenerate = async (req, res) => {
  const { customerId } = req.body;
  if (!customerId) {
    return res.status(400).send({
      success: false,
      message: "Customer Id is required",
      errorNode: { errorCode: 1, errorMsg: "Customer Id is required" }
    });
  }
  try {
    const customerDetails = await models.customers.findOne({
      attributes: ['id', 'email', 'mobile', 'countryCode', 'status'],
      where: { id: customerId }
    });

    if (!customerDetails) {
      return res.status(404).send({
        success: false,
        message: "Customer not found",
        errorNode: { errorCode: 1, errorMsg: "Customer not found" }
      });
    }

    const token = jwt.sign({ customerDetails }, SECRET, { expiresIn: 18000 });
    await models.customers.update({ token: token }, { where: { id: customerId } });

    return res.status(200).send({
      success: true,
      token: token,
      message: "Token successfully update for this customer",
      errorNode: {
        errorCode: 0,
        errorMsg: "No error"
      }
    });

  } catch (error) {
    return res.status(500).send({
      success: false,
      message: "Internal server error",
      errorNode: { errorCode: 1, errorMsg: error.message }
    });
  }
};

const earthRadiusKm = 6371; // Radius of the Earth in kilometers

function calculateDistance(lat1, lon1, lat2, lon2) {
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = earthRadiusKm * c;
  return distance;
};

async function isStoreOpen(openHour, closeHour) {
  const startHour = openHour;   // Start hour in 24-hour format (11 AM)
  const endHour = closeHour;      // End hour in 24-hour format (1 AM next day)

  const currentHour = moment(Date.now()).format('HH:MM:SS');

  if (startHour < endHour) {
    // Case where end time is on the same calendar day
    if (currentHour >= startHour && currentHour < endHour) {
      return true;
    } else {
      return false;
    }
  } else {
    // Case where end time spans past midnight
    if (currentHour >= startHour || currentHour < endHour) {
      return true;
    } else {
      return false;
    }
  }
};

async function formatTime(timeString) {
  const [hourString, minute] = timeString.split(":");
  const hour = +hourString % 24;
  return (hour % 12 || 12) + ":" + minute + ' ' + (hour < 12 ? "AM" : "PM");
};

async function getItemList(req, brandId, type, name, state, originsLat, originsLong, storeDistance, storeType) {
  let availableStore = await models.stores.findAll({ where: { clientId: brandId, state: state, status: 'Yes' } });
  let dataArr = [];
  if (availableStore.length > 0) {
    let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
    let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;
    for (var i = 0; i < availableStore.length; i++) {
      if (availableStore[i].latitude != '' && availableStore[i].longitude != null) {
        const distance = calculateDistance(originsLat, originsLong, availableStore[i].latitude, availableStore[i].longitude);
        if (storeDistance && storeDistance == 'Near you') {
          if (distance && (Number(distance.toFixed(2))) <= Number(maxStrDistance)) {
            let storeDetails = await getStoreList(req, availableStore[i], type, name, storeType, distance);
            if (storeDetails && storeDetails != "") {
              dataArr.push(storeDetails);
            }
          }
        } else if (storeDistance && storeDistance == 'Available') {
          let storeDetails = await getStoreList(req, availableStore[i], type, name, storeType, distance);
          if (storeDetails && storeDetails != "") {
            dataArr.push(storeDetails);
          }
        }
      }
    }
  }
  return dataArr;
};

async function getStoreList(req, storeData, type, name, storeType, distance) {
  let storeDetails = "";
  let list = [];
  if (type == 'Category') {
    list = await models.categories.findAll({ attributes: ['id', 'storeId'], where: { title: { [Op.like]: `%${name}%` }, status: 'Yes', storeId: storeData.id } });
  } else if (type == 'Product') {
    list = await models.products.findAll({ attributes: ['id', 'storeId'], where: { title: name, status: 'active', inStock: 1, storeId: storeData.id } });
  }
  if (list.length > 0) {
    var myArray = (storeData.storeType != '' && storeData.storeType != null) ? storeData.storeType.split(",") : [];
    if (myArray.includes(storeType)) {
      let openStore = 'yes'
      if (storeData.startHour && storeData.startHour != null && storeData.startHour != '' && storeData.endHour && storeData.endHour != null && storeData.endHour != '') {
        let checkStoreTime = await isStoreOpen(storeData.startHour, storeData.endHour);
        if (checkStoreTime && checkStoreTime == true) {
          openStore = 'yes'
        } else {
          openStore = 'no'
        }
      }
      let brandDetails = await models.client.findOne({ attributes: ['id', 'name', 'image', 'image1', 'foodPreparationTime'], where: { id: storeData.clientId } });
      var imageUrl = '';
      var brandImage = '';
      if (brandDetails.image != '' && brandDetails.image != null) {
        imageUrl = await imageHelper.getUrl(brandDetails.image);
        if (imageUrl) {
          brandImage = imageUrl;
        }
      }
      let foodPreparationTime = (brandDetails && brandDetails.foodPreparationTime != '' && brandDetails.foodPreparationTime != '') ? brandDetails.foodPreparationTime : 20;
      let deliveryTime = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: "Delivery time per km in min" } });
      let deliveryTimePerKm = (deliveryTime && deliveryTime.value != '' && deliveryTime.value != null) ? deliveryTime.value : 10;
      let duration = Math.floor((Number(distance.toFixed(2)) * Number(deliveryTimePerKm)) + foodPreparationTime);
      storeDetails = {
        "storeId": storeData.id,
        "storeRefId": storeData.refId,
        "brandId": brandDetails ? brandDetails.id : null,
        "storeType": storeType,
        "storeName": storeType == 'Delivery' ? storeData.storeName : storeType == 'Dinein' ? `${storeData.storeName}(Dine-in)` : `${storeData.storeName}(${storeType})`,
        "brandName": brandDetails.name,
        "brandImage": brandImage != '' ? brandImage
          : `${req.app.locals.baseurl}admin/client/no_image.jpg`,
        "storeAddress": storeData.address,
        "image": (storeData.logo != '' && storeData.logo != null) ? req.app.locals.baseurl + 'admin/stores/' + storeData.logo : req.app.locals.baseurl + 'admin/client/no_image.jpg',
        "startHour": await formatTime(storeData.startHour),
        "endHour": await formatTime(storeData.endHour),
        "openStore": openStore,
        "distance": Number(distance.toFixed(2)),
        "duration": `${duration} min`
      };
    }
  }
  return storeDetails;
}

async function checkAvailableStore(searchText, storeIdsArr) {
  var text = searchText.split(" ");
  var storeDetails = await models.stores.findAll({ attributes: ['id', 'storeName'], where: { storeName: { [Op.like]: `%${text[0]}%` }, id: { [Op.in]: storeIdsArr } } });
  var productDetails = await models.products.findAll({ attributes: ['id', 'storeId', 'title'], where: { title: { [Op.like]: `%${searchText}%` }, storeId: { [Op.in]: storeIdsArr } } });
  var categoryDetails = await models.categories.findAll({ attributes: ['id', 'storeId', 'title'], where: { title: { [Op.like]: `%${searchText}%` }, storeId: { [Op.in]: storeIdsArr } } });

  var storeArr = [];
  if (storeDetails.length > 0) {
    if (text.length > 1) {
      for (var m = 1, len = text.length; m <= len; m++) {
        var search = text[m];
        if (search != undefined) {
          for (var i = 0, len = storeDetails.length; i < len; i++) {
            var storeName = storeDetails[i].storeName;
            if ((storeName.toLowerCase()).includes(search.toLowerCase())) {
              storeArr.push(storeDetails[i].id);
            }
          }
        }
      }
    } else {
      for (var i = 0, len = storeDetails.length; i < len; i++) {
        storeArr.push(storeDetails[i].id);
      }
    }
  }
  if (productDetails.length > 0) {
    for (var j = 0, len = productDetails.length; j < len; j++) {
      storeArr.push(productDetails[j].storeId);
    }
  } else if (text.length > 1) {
    var productDetailsAll = await models.products.findAll({ attributes: ['id', 'storeId', 'title'], where: { title: { [Op.like]: `%${text[0]}%` }, storeId: { [Op.in]: storeIdsArr } } });
    if (productDetailsAll.length > 0) {
      for (var j = 0, len = productDetailsAll.length; j < len; j++) {
        storeArr.push(productDetailsAll[j].storeId);
      }
    }
  }
  if (categoryDetails.length > 0) {
    for (var l = 0, len = categoryDetails.length; l < len; l++) {
      storeArr.push(categoryDetails[l].storeId);
    }
  } else {
    if (text.length > 1) {
      var categoryDetailsAll = await models.categories.findAll({ attributes: ['id', 'storeId', 'title'], where: { title: { [Op.like]: `%${text[0]}%` }, storeId: { [Op.in]: storeIdsArr } } });
      if (categoryDetailsAll.length > 0) {
        for (var l = 0, len = categoryDetailsAll.length; l < len; l++) {
          storeArr.push(categoryDetailsAll[l].storeId);
        }
      }
    }
  }
  const uniqueArray = [...new Set(storeArr)];
  return uniqueArray;
};

async function checkNearestStoreForAllBrand(latitude, longitude, state, storeType) {
  let configurationCheck = await models.configuration.findOne({ attributes: ["id", "value"], where: { configurationType: 'Maximum store distance near you' } });
  let maxStrDistance = (configurationCheck && configurationCheck.value != '' && configurationCheck.value != null) ? configurationCheck.value : 5;
  var availableStore = await models.stores.findAll({
    attributes: [
      "id",
      "refId",
      "clientId",
      "storeName",
      "startHour",
      "endHour",
      "rating",
      "logo",
      "address",
      [
        Sequelize.literal(`
                  (6371 * acos(
                      cos(radians(${latitude})) * 
                      cos(radians(CAST(latitude AS DECIMAL(10, 8)))) * 
                      cos(radians(CAST(\longitude\ AS DECIMAL(10, 8))) - radians(${longitude})) + 
                      sin(radians(${latitude})) * 
                      sin(radians(CAST(latitude AS DECIMAL(10, 8))))
                  ))
              `),
        'distance',
      ],
    ],
    where: {
      status: 'Yes', state: state, storeType: { [Op.like]: `%${storeType}%` }
    },
    order: [[Sequelize.literal('distance'), 'ASC']],
    having: { distance: { [Op.lt]: Number(maxStrDistance) } },
  });
  return availableStore;
};

const generateAlphanumericReferralCode = async () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let referralCode = '';
  let exists = true;

  while (exists) {
    referralCode = '';
    for (let i = 0; i < 6; i++) {
      referralCode += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    const existing = await models.customers.findOne({ where: { referralCode: referralCode } });
    if (!existing) exists = false;
  }

  return referralCode;
};
const saveHeaderData = (customerId, headerData) => {
  const folderPath = path.join(__dirname, '../../public', 'logs', 'HeaderData', String(customerId));
  const logFilePath = path.join(folderPath, 'headers.log');

  // Ensure the directory exists
  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }

  // Create log message
  const timestamp = format(new Date(), 'yyyy-MM-dd HH:mm:ss');
  const message = `${timestamp} : ${JSON.stringify(headerData)}\n`;

  // Write or append to the file
  fs.appendFile(logFilePath, message, (error) => {
    if (error) {
      console.error('Error writing header log:', error);
    } else {
      console.log('Header log written successfully.');
    }
  });
};

async function checkAvailableNearestStore(latitude, longitude, brandId, storeType) {
  var availableStore = await models.stores.findAll({
    attributes: [
      "id",
      "clientId",
      "storeName",
      "address",
      "startHour",
      "endHour",
      "storeType",
      "rating",
      [
        Sequelize.literal(`
                    (6371 * acos(
                        cos(radians(${latitude})) * 
                        cos(radians(CAST(latitude AS DECIMAL(10, 8)))) * 
                        cos(radians(CAST(\longitude\ AS DECIMAL(10, 8))) - radians(${longitude})) + 
                        sin(radians(${latitude})) * 
                        sin(radians(CAST(latitude AS DECIMAL(10, 8))))
                    ))
                `),
        'distance',
      ],
    ],
    where: {
      status: 'Yes', clientId: brandId, storeType: { [Op.like]: `%${storeType}%` }
    },
    order: [[Sequelize.literal('distance'), 'ASC']],
  });
  return availableStore;
};

async function checkPrductDetails(customerId, productArr, baseUrl) {

  let productListArr = [];
  let bestSellingProductCount = 0;
  let vegProductCount = 0;
  let nonVegProductCount = 0;
  let vegBestSellingProductCount = 0;
  let nonVegBestSellingProductCount = 0;
  if (productArr.length > 0) {
    for (var j = 0; j < productArr.length; j++) {
      let productData = await models.products.findOne({ where: { id: productArr[j].id } });
      if (productData) {
        let discountPercentResultForProduct = 0
        var productSpecialPrice = 0;
        var currentDate = moment(Date.now()).format("YYYY-MM-DD HH:mm:ss");
        var currentDay = moment().format('dddd').toLowerCase();
        if (productData.specialPrice != null && productData.specialPrice != '' && productData.specialPrice > 0) {
          if (productData.specialPriceFrom != null && productData.specialPriceTo != null) {
            if (moment(productData.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDate && moment(productData.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDate) {
              productSpecialPrice = productData.specialPrice;
            }
          } else if (productData.specialPriceFrom != null && productData.specialPriceTo == null) {
            if (moment(productData.specialPriceFrom).format("YYYY-MM-DD HH:mm:ss") <= currentDate) {
              productSpecialPrice = productData.specialPrice;
            }
          } else if (productData.specialPriceFrom == null && productData.specialPriceTo != null) {
            if (moment(productData.specialPriceTo).format("YYYY-MM-DD HH:mm:ss") >= currentDate) {
              productSpecialPrice = productData.specialPrice;
            }
          } else if (productData.specialPriceFrom == null && productData.specialPriceTo == null) {
            productSpecialPrice = productData.specialPrice;
          }
          let discountPercentForProduct = productData.price - productData.specialPrice;
          discountPercentResultForProduct = (discountPercentForProduct / productData.price) * 100
        }

        let isFavourite = false;
        let isInCart = false;
        let customerCartCheck = '';
        let cartItemQty = 0;
        if (customerId && customerId != '' && customerId != null) {
          customerCartCheck = await models.carts.findAll({ attributes: ['id', 'productId', 'itemQuantity'], where: { customerId: customerId, productId: productData.id, status: "Not Executed" } });
          if (customerCartCheck.length > 0) {
            for (let p = 0; p < customerCartCheck.length; p++) {
              cartItemQty += Number(customerCartCheck[p].itemQuantity)
            }
            isInCart = true;
          }
        }
        if (productData.inStock == 1) {
          let compressImage = baseUrl + 'admin/products/no_image.jpg';
          let originalImage = baseUrl + 'admin/products/no_image.jpg'
          if (productData && productData.upImageUrl != '' && productData.upImageUrl != null) {
            if (productData.upImageUrl.includes('imagekit')) {
              compressImage = productData.upImageUrl + '?tr=w-10,h-10';
              originalImage = productData.upImageUrl
            } else {
              compressImage = productData.upImageUrl + '?format=auto&width=10'
              originalImage = productData.upImageUrl
            }
          }
          if (productData.bestSellers == 'yes') {
            bestSellingProductCount = bestSellingProductCount + 1;
            if (productData.vegOnly == 'yes') {
              vegBestSellingProductCount = vegBestSellingProductCount + 1;
            } else {
              nonVegBestSellingProductCount = nonVegBestSellingProductCount + 1;
            }
          }
          if (productData.vegOnly == 'yes') {
            vegProductCount = vegProductCount + 1;
          } else {
            nonVegProductCount = nonVegProductCount + 1;
          }
          const specialPriceArray = productData.specialPriceFor != null ? productData.specialPriceFor.replace(/'/g, '').split(',').map(item => item.trim()) : [];

          let isAvailableTag = false;
          if (productData.tagOnMenu && productData.tagOnMenu != '' && productData.tagOnMenu != null) {
            isAvailableTag = await tagFromToDateCheck(productData, currentDate, currentDay);
          }
          productListArr.push({
            "id": productData.id,
            "title": productData.title,
            "slug": productData.slug,
            "sku": productData.sku,
            "description": productData.description,
            "shortDescription": productData.shortDescription,
            "bestSellers": productData.bestSellers,
            "newArrivals": productData.newArrivals,
            "price": Number(productData.price),
            "specialPrice": Number(productSpecialPrice),
            "specialPriceFor": specialPriceArray,
            "discountPercent": discountPercentResultForProduct,
            "thumbnailImage": compressImage,
            "originalImage": originalImage,
            "type": "product",
            "isConfigurable": false,
            "configurableProductArr": [],
            "isFavourite": isFavourite,
            "isInCart": isInCart,
            "cartId": isInCart == true ? customerCartCheck[0].id : 0,
            "cartItemQuantity": isInCart == true ? cartItemQty : 0,
            "isVeg": productData.vegOnly,
            "isAddon": productData.isAddon,
            "inStock": productData.inStock,
            "tagOnMenu": isAvailableTag == true ? productData.tagOnMenu : '',
            "tagChannels": (isAvailableTag == true && productData.tagChannels) ? productData.tagChannels.replace(/'/g, '').split(',').map(item => item.trim()) : []
          });
        }
      }
    }
  }

  return productListArr;
};

async function tagFromToDateCheck(productDetails, currentDate, currentDay) {

  let isAvailableTag = false;
  if (productDetails.tagOnMenuOfferBasedOn == "daysWise") {
    const daysObj = JSON.parse(productDetails.tagOnMenuDays);
    if (daysObj[currentDay]) {
      const currentTime = moment(currentDate).format('HH:mm:ss');
      if (productDetails.tagOnMenuStartTime != null && productDetails.tagOnMenuEndTime != null) {
        if (moment(productDetails.tagOnMenuStartTime, 'HH:mm:ss') <= moment(currentTime, 'HH:mm:ss') && moment(productDetails.tagOnMenuEndTime, 'HH:mm:ss') >= moment(currentTime, 'HH:mm:ss')) {
          isAvailableTag = true;
        }
      } else if (productDetails.tagOnMenuStartTime == null && productDetails.tagOnMenuEndTime != null) {
        if (moment(productDetails.tagOnMenuEndTime, 'HH:mm:ss') >= moment(currentTime, 'HH:mm:ss')) {
          isAvailableTag = true;
        }
      } else if (productDetails.tagOnMenuStartTime != null && productDetails.tagOnMenuEndTime == null) {
        if (moment(productDetails.tagOnMenuStartTime, 'HH:mm:ss') <= moment(currentTime, 'HH:mm:ss')) {
          isAvailableTag = true;
        }
      } else if (productDetails.tagOnMenuStartTime == null && productDetails.tagOnMenuEndTime == null) {
        isAvailableTag = true;
      } else {
        isAvailableTag = true;
      }
    }
  } else {
    if (productDetails.tagOnMenuOfferFrom != null && productDetails.tagOnMenuOfferTo != null) {
      if (moment(productDetails.tagOnMenuOfferFrom).format('YYYY-MM-DD HH:mm:ss') <= currentDate && moment(productDetails.tagOnMenuOfferTo).format('YYYY-MM-DD HH:mm:ss') >= currentDate) {
        isAvailableTag = true
      }
    } else if (productDetails.tagOnMenuOfferFrom == null && productDetails.tagOnMenuOfferTo != null) {
      if (moment(productDetails.tagOnMenuOfferTo).format('YYYY-MM-DD HH:mm:ss') >= currentDate) {
        isAvailableTag = true
      }
    } else if (productDetails.tagOnMenuOfferFrom != null && productDetails.tagOnMenuOfferTo == null) {
      if (moment(productDetails.tagOnMenuOfferFrom).format('YYYY-MM-DD HH:mm:ss') <= currentDate) {
        isAvailableTag = true
      }
    } else if (productDetails.tagOnMenuOfferFrom == null && productDetails.tagOnMenuOfferTo == null) {
      isAvailableTag = true
    }
  }
  return isAvailableTag;
};

module.exports = {
  loginWithOtp,
  verifyOtp,
  reSendOtp,
  logOut,
  signUp,
  checkStoreDistance,
  storeListForAllBrand,
  productWiseStoreList,
  categoryWiseStoreList,
  globalSearch,
  globalSearchNew,
  globalCategorySearch,
  storeList,
  storeDetails,
  productOrCategoryWiseStoreList,
  bannerOfferStoreList,
  customerTokenGenerate
};