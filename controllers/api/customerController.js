const models = require("../../models/index");
var Sequelize = require("sequelize");
const Op = Sequelize.Op
const distance = require("../../helpers/storeDistance");
const fs = require("fs");
const log = require("../../helpers/logErrorData");
const moment = require('moment');


const customerAddressList = async (req, res) => {
    try {
        const { customerId } = req.body;
        if (!customerId) {
            return res.status(400).send({
                success: false,
                message: "Customer Id is required",
                errorNode: { errorCode: 1, errorMsg: "Customer Id is required" }
            });
        }

        const customerCheck = await models.customers.findOne({
            where: { id: customerId }
        });

        if (!customerCheck) {
            return res.status(404).send({
                success: false,
                message: "Customer Id not found",
                errorNode: { errorCode: 1, errorMsg: "Customer Id not found" }
            });
        }

        const addressList = await models.manageAddresses.findAll({
            where: { customerId },
            order: [["id", "DESC"]]
        });

        if (addressList.length === 0) {
            return res.status(200).send({
                success: false,
                list: [],
                errorNode: { errorCode: 0, errorMsg: "No addresses found" }
            });
        }

        const primaryAddressIndex = addressList.findIndex(address => address.isPrimary === "Yes");
        if (primaryAddressIndex !== -1) {
            const [primaryAddress] = addressList.splice(primaryAddressIndex, 1);
            addressList.unshift(primaryAddress);
        }

        const formattedAddressList = addressList.map(address => ({
            id: address.id,
            customerId: address.customerId,
            customerMobile: address.customerMobile,
            customerName: address.customerName,
            isPrimary: address.isPrimary,
            address: address.address,
            addressType: address.addressType,
            fullAddress: address.fullAddress.trim(),
            locality: address.locality,
            landmark: address.landmark,
            city: address.city,
            state: address.state,
            pin: address.pin,
            country: address.country,
            type: address.type,
            latitude: Number(address.latitude),
            longitude: Number(address.longitude)
        }));

        return res.status(200).send({
            success: true,
            list: formattedAddressList,
            errorNode: { errorCode: 0, errorMsg: "No Error" }
        });

    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerAddressList');
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message }
        });
    }
};

const customerAddressCreateAndUpdate = async (req, res) => {
    try {
        const { id, customerId, customerMobile, customerName, fullAddress, address, address1, locality, landmark, city, state, pin, country, addressType, latitude, longitude } = req.body;
        const type = req.body.type ? req.body.type : 'shipping';
        let token = req.headers["token"];
        if (!token) {
            return res.status(200).send({
                success: false,
                message: "Header token not coming",
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Header token not coming"
                }
            });
        }
        if (!customerId && !customerName && !fullAddress) {
            return res.status(200).send({
                success: false,
                message: "Customer id and Customer Name and Full Address required",
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Customer id and Customer Name and Full Address required"
                }
            });
        }
        if (!address && !landmark && !city && !pin) {
            return res.status(200).send({
                success: false,
                message: "Address, Landmark, city and Pin required",
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Address, Landmark, city and Pin required"
                }
            });
        }
        if (!country && !addressType && !latitude && !longitude) {
            return res.status(200).send({
                success: false,
                message: "Country, Address type, Latitude and Longitude are required",
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Country, Address type, Latitude and Longitude are required"
                }
            });
        }
        const customerCheck = await models.customers.findOne({ attributes: ['id', 'email', 'token', 'mobile'], where: { id: customerId } });
        if (!customerCheck) {
            return res.status(200).send({
                success: false,
                message: "Customer not found",
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Customer not found"
                }
            });
        }
        if (customerCheck.token == token) {
            const addressPin = await distance.getPinCodeFromLatLng(latitude, longitude, pin);

            if (id && id != "") {
                var addressCheck = await models.manageAddresses.findAll({ where: { customerId: customerId } });
                if (addressCheck.length > 0) {
                    await models.manageAddresses.update({ isPrimary: 'No', }, { where: { customerId: customerId } });
                }
                var customerAddressIdCheck = await models.manageAddresses.findOne({ where: { id: id, customerId: customerId } });
                if (customerAddressIdCheck) {
                    await models.manageAddresses.update({
                        fullAddress: fullAddress,
                        customerMobile: customerMobile,
                        customerName: customerName,
                        address: address,
                        address1: address1,
                        locality: locality,
                        landmark: landmark,
                        city: city,
                        isPrimary: 'yes',
                        state: state,
                        pin: addressPin,
                        country: country,
                        addressType: addressType,
                        latitude: latitude,
                        longitude: longitude,
                        updatedAt: Date.now()
                    }, { where: { id: id } }).then(async function (updateAddress) {
                        if (updateAddress) {
                            return res.status(200).send({
                                success: true,
                                editAddress: updateAddress,
                                addressType: addressType,
                                message: "Address update successfully",
                                errorNode: {
                                    errorCode: 0,
                                    errorMsg: "No Error"
                                }
                            });
                        } else {
                            return res.status(200).send({
                                success: false,
                                message: "Something went wrong",
                                errorNode: {
                                    errorCode: 1,
                                    errorMsg: "Error"
                                }
                            });
                        }
                    }).catch(function (error) {
                        return res.status(200).send({
                            success: false,
                            errorNode: {
                                errorCode: 1,
                                errorMsg: "Error"
                            }
                        });
                    });
                } else {
                    return res.status(200).send({
                        success: false,
                        message: "Customer addrsess not found",
                        errorNode: {
                            errorCode: 1,
                            errorMsg: "Error"
                        }
                    });
                }
            } else {
                var addressCheck = await models.manageAddresses.findAll({ where: { customerId: customerId } });
                if (addressCheck.length > 0) {
                    await models.manageAddresses.update({ isPrimary: 'No', }, { where: { customerId: customerId } });
                }
                await models.manageAddresses.create({
                    customerId: customerId,
                    customerMobile: customerMobile,
                    customerName: customerName,
                    isPrimary: 'yes',
                    fullAddress: fullAddress,
                    address: address,
                    address1: address1,
                    locality: locality,
                    landmark: landmark,
                    city: city,
                    state: state,
                    pin: addressPin,
                    country: country,
                    addressType: addressType,
                    latitude: latitude,
                    longitude: longitude,
                    createdAt: Date.now()
                }).then(async function (addAddress) {
                    if (addAddress) {
                        return res.status(200).send({
                            success: true,
                            addressData: addAddress,
                            message: "Address added successfully",
                            errorNode: {
                                errorCode: 0,
                                errorMsg: " No Error"
                            }
                        });
                    } else {
                        return res.status(200).send({
                            success: false,
                            message: "Something went wrong",
                            errorNode: {
                                errorCode: 1,
                                errorMsg: "Error"
                            }
                        });
                    }
                }).catch(function (error) {
                    return res.status(200).send({
                        success: false,
                        errorNode: {
                            errorCode: 1,
                            errorMsg: error
                        }
                    });
                });

            }
        } else {
            return res.status(200).send({ success: false, message: "Invalid Token", errorNode: { errorCode: 1, errorMsg: "Invalid Token" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerAddressCreateAndUpdate');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerAddressDelete = async (req, res) => {
    try {
        var customerId = req.body.customerId;
        var addressId = req.body.addressId;
        let token = req.headers["token"];

        if (token && token != null && token != '') {
            if (customerId && customerId != "" && customerId != null) {

                const customerCheck = await models.customers.findOne({ attributes: ['id', 'email', 'token', 'mobile'], where: { id: customerId } });
                if (customerCheck) {
                    if (customerCheck.token == token) {

                        if (addressId && addressId != "" && addressId != null) {
                            const customerAddressCheck = await models.manageAddresses.findOne({ where: { id: addressId, customerId: customerId } });
                            if (customerAddressCheck) {
                                await models.manageAddresses.destroy({
                                    where: { id: addressId, customerId: customerId }
                                }).then(function (value) {
                                    if (value) {
                                        return res.status(200).send({ success: true, message: "Customer address deleted successfully.", errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                    } else {
                                        return res.status(200).send({ success: false, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                    }
                                }).catch(function (error) {
                                    return res.status(200).send({ success: false, details: "", errorNode: { errorCode: 1, errorMsg: error } });
                                });
                            } else {
                                return res.status(200).send({ success: false, message: "Address not found", errorNode: { errorCode: 1, errorMsg: "Address not found" } });
                            }

                        } else {
                            return res.status(200).send({ success: false, message: "Customer address Id is required", errorNode: { errorCode: 1, errorMsg: "Customer address Id is required" } });
                        }
                    } else {
                        return res.status(200).send({ success: false, message: "Invalid Token", errorNode: { errorCode: 1, errorMsg: "Invalid Token" } });
                    }
                } else {
                    return res.status(200).send({ success: false, message: "Customer not found", errorNode: { errorCode: 1, errorMsg: "Customer not found" } });
                }
            } else {
                return res.status(200).send({ success: false, message: "Customer Id is required", errorNode: { errorCode: 1, errorMsg: "Customer Id is required" } });
            }
        } else {
            return res.status(200).send({ success: false, message: "Header token not coming", errorNode: { errorCode: 1, errorMsg: "Header token not coming" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerAddressDelete');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerAddressPrime = async (req, res) => {
    try {
        var customerId = req.body.customerId ? req.body.customerId : "";
        var customerAddressId = req.body.customerAddressId ? req.body.customerAddressId : "";

        let token = req.headers["token"];
        if (token && token != null && token != '') {
            if (!customerId && customerId == "") {
                return res.status(200).send({ status: 200, success: false, message: "Customer Id not found" });
            } else {

                const customerCheck = await models.customers.findOne({ attributes: ['id', 'email', 'token', 'mobile'], where: { id: customerId } });
                if (customerCheck) {
                    if (customerCheck.token == token) {

                        if (!customerAddressId && customerAddressId == "") {
                            return res.status(200).send({ status: 200, success: false, message: "Customer Address Id not found" });
                        } else {
                            var existingItem = models.manageAddresses.findOne({ where: { id: customerAddressId } });
                            existingItem.then(async function (value) {
                                if (!value) {
                                    return res.status(200).send({ success: false, message: "Customer Address not found", errorNode: { errorCode: 1, errorMsg: "Customer Address not found" } });
                                } else {
                                    await models.manageAddresses.update({ isPrimary: 'No' }, { where: { customerId: customerId } }).then(async function (customer) {
                                        if (!customer || customer == 0) {
                                            return res.status(200).send({ success: false, message: "Customer not found", errorNode: { errorCode: 1, errorMsg: "Customer not found" } });
                                        } else {
                                            await models.manageAddresses.update({ isPrimary: 'Yes' }, { where: { id: customerAddressId } }).then(function (customer_address) {
                                                return res.status(200).send({ success: true, message: "success", errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                            }).catch(function (error) {
                                                return res.status(200).send({ success: false, errorNode: { errorCode: 1, errorMsg: error } });
                                            });
                                        }
                                    }).catch(function (error) {
                                        console.log(error);
                                        return res.status(200).send({ success: false, errorNode: { errorCode: 1, errorMsg: error } });
                                    });
                                }
                            });
                        }
                    } else {
                        return res.status(200).send({ success: false, message: "Invalid Token", errorNode: { errorCode: 1, errorMsg: "Invalid Token" } });
                    }
                } else {
                    return res.status(200).send({ success: false, message: "Customer not found", errorNode: { errorCode: 1, errorMsg: "Customer not found" } });
                }
            }
        } else {
            return res.status(200).send({ success: false, message: "Header token not coming", errorNode: { errorCode: 1, errorMsg: "Header token not coming" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerAddressPrime');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerDetails = async (req, res) => {
    try {
        const { customerId } = req.body;
        if (customerId && customerId != '') {
            let customerList = await models.customers.findOne({ attributes: { exclude: ["createdAt", "updatedAt"] }, where: { id: customerId } });

            if (customerList) {
                let subscriptionDetails = await models.subscription.findOne({ where: { customerId: customerId, status: 'Yes' } });
                let isPrimeMember = false;
                if (subscriptionDetails) {
                    var currentDate = moment(new Date()).format('YYYY-MM-DD');
                    if (subscriptionDetails.fromDate != null && subscriptionDetails.toDate != null) {
                        if (moment(subscriptionDetails.fromDate).format('YYYY-MM-DD') <= currentDate && moment(subscriptionDetails.toDate).format('YYYY-MM-DD') >= currentDate) {
                            isPrimeMember = true;
                        }
                    }
                }
                let obj = {
                    id: customerList.id,
                    fullName: customerList.fullName,
                    email: customerList.email,
                    mobile: customerList.mobile,
                    image: customerList.image ? `${req.app.locals.adminbaseurl}customers/${customerList.image} ` : `${req.app.locals.adminbaseurl}noimage.png`,
                    dob: customerList.dob,
                    doa: customerList.doa,
                    gender: customerList.gender,
                    isPrimeMember: isPrimeMember,
                    subscriptionExpDate: isPrimeMember == true ? subscriptionDetails.toDate : '',
                    razorpayCustomerId: customerList.razorpayCustomerId,
                }

                return res.status(200).send({ data: { success: true, details: obj }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
            } else {
                return res.status(200).send({ data: { success: false, details: "", message: 'User not found' }, errorNode: { errorCode: 0, errorMsg: "User not found" } });
            }
        } else {
            res.status(200).send({ data: { success: false, message: 'User Id required' } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerDetails');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerEdit = async (req, res) => {
    try {
        const { storeId, id, fullName, email, mobile } = req.body;
        let token = req.headers["token"];
        if (token && token != null && token != '') {
            if (storeId && storeId != "" && id && id != "" && fullName && fullName != "" && mobile && mobile != "") {
                if (id) {
                    var customerCheck = await models.customers.findOne({ where: { id: id } });
                    if (customerCheck) {
                        if (customerCheck.token == token) {
                            await models.customers.update({
                                fullName: fullName,
                                mobile: mobile,
                            }, { where: { id: id } }).then(async function (updateCustomer) {
                                if (updateCustomer) {
                                    return res.status(200).send({ success: true, editCustomer: updateCustomer, message: "Customer updated successfully", errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                } else {
                                    return res.status(200).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: "Error" } });
                                }
                            }).catch(function (error) {
                                return res.status(400).send({ success: false, errorNode: { errorCode: 1, errorMsg: "Error" } });
                            });
                        } else {
                            return res.status(200).send({ success: false, message: "Invalid Token", errorNode: { errorCode: 1, errorMsg: "Invalid Token" } });
                        }
                    } else {
                        return res.status(200).send({ success: false, message: "Customer not found", errorNode: { errorCode: 1, errorMsg: "Error" } });
                    }
                } else {
                    return res.status(200).send({ success: false, message: "Id is required!", errorNode: { errorCode: 1, errorMsg: "Error" } });
                }
            } else {
                return res.status(200).send({ success: false, message: "All fields required!", errorNode: { errorCode: 1, errorMsg: "Error" } });
            }
        } else {
            return res.status(200).send({ success: false, message: "Header token not coming", errorNode: { errorCode: 1, errorMsg: "Header token not coming" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerEdit');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const billingShippingAddressList = async (req, res) => {
    try {
        const storeId = req.body.storeId;
        const customerId = req.body.customerId;
        const type = req.body.type;
        let token = req.headers["token"];
        if (token && token != null && token != '') {
            if (storeId && storeId != "" && customerId && customerId != "") {
                if (type && type != null && type != '') {
                    const customerCheck = await models.customers.findOne({ where: { id: customerId } });
                    if (customerCheck) {
                        if (customerCheck.token == token) {
                            let list;
                            if (type == "shipping") {
                                list = await models.customerAddresses.findAll({ attributes: { exclude: ["createdAt", "updatedAt", "label", "middleName", "createdBy", "updatedBy", "isBoth"] }, where: { customerId: customerId, storeId: storeId, [Op.or]: [{ type: 'both' }, { type: 'shipping' }] }, order: [["id", "DESC"]] });
                            } else if (type == "billing") {
                                list = await models.customerAddresses.findAll({ attributes: { exclude: ["createdAt", "updatedAt", "label", "middleName", "createdBy", "updatedBy", "isBoth"] }, where: { customerId: customerId, storeId: storeId, [Op.or]: [{ type: 'both' }, { type: 'billing' }] }, order: [["id", "DESC"]] });
                            } else if (type == "both") {
                                list = await models.customerAddresses.findAll({ attributes: { exclude: ["createdAt", "updatedAt", "label", "middleName", "createdBy", "updatedBy", "isBoth"] }, where: { customerId: customerId, storeId: storeId, type: "both" }, order: [["id", "DESC"]] });
                            } else {
                                list = await models.customerAddresses.findAll({ attributes: { exclude: ["createdAt", "updatedAt", "label", "middleName", "createdBy", "updatedBy", "isBoth"] }, where: { customerId: customerId, storeId: storeId }, order: [["id", "DESC"]] });
                            }
                            if (list.length > 0) {
                                return res.status(200).send({ success: true, list: list, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                            } else {
                                return res.status(200).send({ success: false, list: [], errorNode: { errorCode: 0, errorMsg: "No Error" } });
                            }
                        } else {
                            return res.status(200).send({ success: false, message: "Invalid Token", errorNode: { errorCode: 1, errorMsg: "Invalid Token" } });
                        }
                    } else {
                        return res.status(200).send({ success: false, message: "Customer not found", errorNode: { errorCode: 1, errorMsg: "Customer Id not found" } });
                    }
                } else {
                    return res.status(200).send({ success: false, message: "Type is require", errorNode: { errorCode: 1, errorMsg: "Type is require" } });
                }
            } else {
                return res.status(200).send({ success: false, message: "All Fields are require!", errorNode: { errorCode: 1, errorMsg: "All Fields are require!" } });
            }
        } else {
            return res.status(200).send({ success: false, message: "Header token not coming", errorNode: { errorCode: 1, errorMsg: "Header token not coming" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/billingShippingAddressList');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerAccountView = async (req, res) => {
    try {
        const { storeId, customerId } = req.body;
        let token = req.headers["token"];

        if (token && token != null && token != '') {
            if (storeId && storeId != '' && storeId != null) {
                if (customerId && customerId != '' && customerId != null) {
                    let customerDetails = await models.customers.findOne({ attributes: ["fullName", "email", "mobile", "gender", "token"], where: { id: customerId } });

                    if (customerDetails) {
                        if (customerDetails.token == token) {
                            return res.status(200).send({ data: { success: true, details: customerDetails }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
                        } else {
                            return res.status(200).send({ success: false, message: "Invalid Token", errorNode: { errorCode: 1, errorMsg: "Invalid Token" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, details: {}, message: "No customer found" }, errorNode: { errorCode: 1, errorMsg: "No customer found" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: {}, message: "Customer id is required" }, errorNode: { errorCode: 1, errorMsg: "Customer id is required" } });
                }
            } else {
                return res.status(200).send({ data: { success: false, details: {}, message: "Store id is required" }, errorNode: { errorCode: 1, errorMsg: "Store id is required" } });
            }
        } else {
            return res.status(200).send({ success: false, message: "Header token not coming", errorNode: { errorCode: 1, errorMsg: "Header token not coming" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerAccountView');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerAccountUpdate = async (req, res) => {
    try {
        const { storeId, customerId, name, gender } = req.body;
        let token = req.headers["token"];

        if (token && token != null && token != '') {
            if (storeId && storeId != "" && storeId != null) {
                if (customerId && customerId != "" && customerId != null) {
                    if (name && name != "" && name != "") {
                        if (gender && gender != "" && gender != null) {
                            var customerCheck = await models.customers.findOne({ where: { id: customerId } });
                            if (customerCheck) {
                                if (customerCheck.token == token) {
                                    await models.customers.update({
                                        fullName: name,
                                        gender: gender,
                                    }, { where: { id: customerCheck.id } }).then(async function (updateCustomer) {
                                        if (updateCustomer) {
                                            return res.status(200).send({ success: true, message: "Customer updated successfully", errorNode: { errorCode: 0, errorMsg: "No Error" } });
                                        } else {
                                            return res.status(200).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: "Error" } });
                                        }
                                    }).catch(function (error) {
                                        return res.status(400).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: error } });
                                    });
                                } else {
                                    return res.status(200).send({ success: false, message: "Invalid Token", errorNode: { errorCode: 1, errorMsg: "Invalid Token" } });
                                }
                            } else {
                                return res.status(200).send({ success: false, message: "Customer not found", errorNode: { errorCode: 1, errorMsg: "Customer not found" } });
                            }
                        } else {
                            return res.status(200).send({ data: { success: false, details: {}, message: "Gender is required" }, errorNode: { errorCode: 1, errorMsg: "Gender id is required" } });
                        }
                    } else {
                        return res.status(200).send({ data: { success: false, details: {}, message: "Name is required" }, errorNode: { errorCode: 1, errorMsg: "Name id is required" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, details: {}, message: "Customer id is required" }, errorNode: { errorCode: 1, errorMsg: "Customer id is required" } });
                }
            } else {
                return res.status(200).send({ data: { success: false, details: {}, message: "Store id is required" }, errorNode: { errorCode: 1, errorMsg: "Store id is required" } });
            }
        } else {
            return res.status(200).send({ success: false, message: "Header token not coming", errorNode: { errorCode: 1, errorMsg: "Header token not coming" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerAccountUpdate');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerProfile = async (req, res) => {
    try {
        const { customerId } = req.body;
        if (customerId && customerId != '') {
            let customerList = await models.customers.findOne({ attributes: { exclude: ["createdAt", "updatedAt"] }, where: { id: customerId } });
            if (customerList) {
                let obj = {
                    id: customerList.id,
                    fullName: customerList.fullName,
                    email: customerList.email,
                    mobile: customerList.mobile,
                    dob: customerList.dob,
                    doa: customerList.doa,
                    gender: customerList.gender,
                    referral: customerList.referral,
                    image: customerList.image ? `${req.app.locals.adminbaseurl}customers/${customerList.image}` : `${req.app.locals.adminbaseurl}noimage.png`,
                }

                return res.status(200).send({ data: { success: true, details: obj }, errorNode: { errorCode: 0, errorMsg: "No Error" } });
            } else {
                return res.status(200).send({ data: { success: false, details: "", message: 'User not found' }, errorNode: { errorCode: 0, errorMsg: "User not found" } });
            }
        } else {
            res.status(200).send({ data: { success: false, message: 'User Id required' } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerProfile');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const profileImageUpdate = async (req, res) => {
    try {
        const customerId = req.body.customerId || null
        const imageExt = req.body.imageExt || null
        const image = req.body.image || null
        if (customerId && customerId != null && customerId != '') {
            if (image && image != null && image != '' && imageExt && imageExt != null && imageExt != '') {
                try {
                    const customerDetails = await models.customers.findAll({ attributes: ['id', 'fullName'], where: { id: customerId } });
                    if (customerDetails.length > 0) {
                        const dir = "./public/admin/customers/";
                        if (!fs.existsSync(dir)) {
                            fs.mkdirSync(dir);
                        }

                        const imageTitle = Date.now();
                        const path = "./public/admin/customers/" + imageTitle + "." + imageExt;
                        const normalImage = imageTitle + "." + imageExt;
                        fs.writeFileSync(path, image, { encoding: 'base64' });
                        await models.customers.update({ image: normalImage }, { where: { id: customerId } });

                        return res.status(200).send({
                            success: true,
                            message: "Successfully updated",
                            errorNode: {
                                errorCode: 0,
                                errorMsg: 'No Error'
                            }
                        });

                    } else {
                        return res.status(400).send({
                            success: false,
                            message: 'Customer not found',
                            errorNode: {
                                errorCode: 1,
                                errorMsg: 'Store id is required'
                            }
                        });
                    }
                } catch (error) {
                    return res.status(500).send({
                        success: false,
                        message: "Something went wrong",
                        errorNode: {
                            errorCode: 1,
                            errorMsg: error
                        }
                    });
                }
            } else {
                return res.status(400).send({
                    success: false,
                    message: 'Image and imageExt is required',
                    errorNode: {
                        errorCode: 1,
                        errorMsg: 'Store id is required'
                    }
                });
            }

        } else {
            return res.status(400).send({
                success: false, message: 'Customer id is required',
                errorNode: {
                    errorCode: 1,
                    errorMsg: 'Store id is required'
                }
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/profileImageUpdate');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerProfileUpdate = async (req, res) => {
    try {
        const customerId = req.body.customerId || null;
        const customerName = req.body.customerName || null;
        const customerEmail = req.body.customerEmail || null;
        const dob = req.body.dob || null;
        const doa = req.body.doa || null;
        const gender = req.body.gender || null;
        if (customerId && customerId != null && customerId != '') {
            if (customerName && customerName != null && customerName != '') {
                try {
                    const customerDetails = await models.customers.findOne({ attributes: ['id', 'fullName'], where: { id: customerId } });
                    if (customerDetails) {

                        const mcustomerdetails = {
                            name: customerName,
                            email: customerEmail,
                            doa: doa,
                            dob: dob,
                            gender: gender
                        };
                        await models.customers.update({
                            fullName: customerName,
                            email: customerEmail,
                            dob: dob,
                            doa: doa,
                            gender: gender
                        }, { where: { id: customerId } }).then(async function (updateCustomer) {
                            if (updateCustomer) {
                                return res.status(200).send({
                                    success: true,
                                    message: "Successfully updated",
                                    errorNode: {
                                        errorCode: 0,
                                        errorMsg: 'No Error'
                                    }
                                });
                            }
                        });
                    } else {
                        return res.status(400).send({
                            success: false,
                            message: 'Customer not found',
                            errorNode: {
                                errorCode: 1,
                                errorMsg: 'Customer not found'
                            }
                        });
                    }
                } catch (error) {
                    return res.status(500).send({
                        success: false,
                        message: "Something went wrong",
                        errorNode: {
                            errorCode: 1,
                            errorMsg: error
                        }
                    });
                }
            } else {
                return res.status(400).send({
                    success: false,
                    message: 'Customer Name is required',
                    errorNode: {
                        errorCode: 1,
                        errorMsg: 'Customer Name is required'
                    }
                });
            }

        } else {
            return res.status(400).send({
                success: false, message: 'Customer id is required',
                errorNode: {
                    errorCode: 1,
                    errorMsg: 'Customer id is required'
                }
            });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerProfileUpdate');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerDistanceCheck = async (req, res) => {
    try {
        const customerId = req.body.customerId;
        const originsLat = req.body.originsLat;
        const originsLng = req.body.originsLng;

        let token = req.headers["token"];
        if (token && token != null && token != '') {
            if (customerId && customerId != '' && originsLat && originsLat != '' && originsLng && originsLng != '') {

                const customerCheck = await models.customers.findOne({ attributes: ['id', 'email', 'token', 'mobile'], where: { id: customerId } });
                if (customerCheck) {
                    // if (customerCheck.token == token) {

                    let cartDetails = await models.carts.findOne({ attributes: { include: ['storeId'] }, where: { customerId: customerId, status: 'Not Executed' } });

                    if (cartDetails) {
                        let storeId = cartDetails.storeId;
                        let response = await distance.checkStoreDistance(storeId, originsLat, originsLng);
                        if (response) {
                            return res.status(200).send({
                                success: true,
                                details: response,
                                errorNode: {
                                    errorCode: 0,
                                    errorMsg: "No Error"
                                }
                            });
                        }
                    } else {
                        return res.status(200).send({
                            success: false,
                            details: "",
                            message: 'Cart list is empty',
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "No Error"
                            }
                        });
                    }

                    // } else {
                    //     return res.status(200).send({ success: false, message: "Invalid Token", errorNode: { errorCode: 1, errorMsg: "Invalid Token" } });
                    // }
                } else {
                    return res.status(200).send({ success: false, message: "Customer not found", errorNode: { errorCode: 1, errorMsg: "Customer not found" } });
                }
            } else {
                res.status(200).send({
                    success: false,
                    message: 'All fields require!'
                });
            }
        } else {
            return res.status(200).send({ success: false, message: "Header token not coming", errorNode: { errorCode: 1, errorMsg: "Header token not coming" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerDistanceCheck');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

// const customerRefreshToken = async (req, res) => {
//     try {
//         const { customerId } = req.body;
//         let token = req.headers["token"];
//         if (token && token != null && token != '') {
//             if (customerId && customerId != '') {
//                 let customerDetails = await models.customers.findOne({ attributes: ['id', 'refreshToken', 'amazonClientId', 'token'], where: { id: customerId } });

//                 if (customerDetails.token == token) {

//                     if (customerDetails && customerDetails.refreshToken != '' && customerDetails.refreshToken != null) {
//                         return res.status(200).send({ success: true, refreshToken: customerDetails.refreshToken, clientId: customerDetails.amazonClientId, errorNode: { errorCode: 0, errorMsg: "No Error" } });
//                     } else {
//                         return res.status(200).send({ success: false, refreshToken: '', errorNode: { errorCode: 1, errorMsg: "Customer dose not exist" } });
//                     }

//                 } else {
//                     return res.status(200).send({ success: false, message: "Invalid Token", errorNode: { errorCode: 1, errorMsg: "Invalid Token" } });
//                 }
//             } else {
//                 res.status(200).send({ data: { success: false, message: 'User Id required' } });
//             }
//         } else {
//             return res.status(200).send({ success: false, message: "Header token not coming", errorNode: { errorCode: 1, errorMsg: "Header token not coming" } });
//         }
//     } catch (error) {
//         await log.errorInformationLog(error, 'customerController/customerRefreshToken');
//         return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
//     }
// };

const addCustomerToken = async (req, res) => {
    try {
        const { customerId, pushToken, platform } = req.body;
        if (customerId && customerId != '' && pushToken && pushToken != '') {
            let customerDetails = await models.customers.findOne({ attributes: ['id', 'pushWebToken', 'pushAndroidToken', 'pushIosToken'], where: { id: customerId } });
            if (customerDetails) {
                if (platform == 'Web') {
                    await models.customers.update({
                        pushWebToken: pushToken
                    }, { where: { id: customerId } });
                    return res.status(200).send({ success: true, message: 'Update token successfully', errorNode: { errorCode: 0, errorMsg: "No Error" } });
                } else if (platform == 'Android') {
                    await models.customers.update({
                        pushAndroidToken: pushToken
                    }, { where: { id: customerId } });
                    return res.status(200).send({ success: true, message: 'Update token successfully', errorNode: { errorCode: 0, errorMsg: "No Error" } });
                } else if (platform == 'Ios') {
                    await models.customers.update({
                        pushIosToken: pushToken
                    }, { where: { id: customerId } });
                    return res.status(200).send({ success: true, message: 'Update token successfully', errorNode: { errorCode: 0, errorMsg: "No Error" } });
                }
            } else {
                return res.status(200).send({ success: false, message: 'Customer dose not exist', errorNode: { errorCode: 1, errorMsg: "Customer dose not exist" } });
            }
        } else {
            res.status(200).send({ data: { success: false, message: 'All fields are required' } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/addCustomerToken');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const customerAccountDelete = async (req, res) => {
    try {
        const { customerId } = req.body;
        let token = req.headers["token"];

        if (token && token != null && token != '') {
            if (customerId && customerId != '' && customerId != null) {
                let customerDetails = await models.customers.findOne({ attributes: ["id", "token"], where: { id: customerId } });

                if (customerDetails) {
                    if (customerDetails.token == token) {
                        await models.customers.update({
                            status: 'No'
                        }, { where: { id: customerId } }).then(async function (updateCustomer) {
                            if (updateCustomer) {
                                return res.status(200).send({ success: true, message: "Customer delete successfully", errorNode: { errorCode: 0, errorMsg: "No Error" } });
                            } else {
                                return res.status(200).send({ success: false, message: "Something went wrong", errorNode: { errorCode: 1, errorMsg: "Error" } });
                            }
                        });
                    } else {
                        return res.status(200).send({ success: false, message: "Invalid Token", errorNode: { errorCode: 1, errorMsg: "Invalid Token" } });
                    }
                } else {
                    return res.status(200).send({ data: { success: false, message: "customer not found" }, errorNode: { errorCode: 1, errorMsg: "No customer found" } });
                }
            } else {
                return res.status(200).send({ data: { success: false, message: "Customer id is required" }, errorNode: { errorCode: 1, errorMsg: "Customer id is required" } });
            }
        } else {
            return res.status(200).send({ success: false, message: "Header token not coming", errorNode: { errorCode: 1, errorMsg: "Header token not coming" } });
        }
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/customerAccountDelete');
        return res.status(500).send({ success: false, message: "Internal server error", errorNode: { errorCode: 1, errorMsg: error.message } });
    }
};

const referralTransactions = async (req, res) => {
    try {
        const { customerId } = req.body;

        // Validation for customerId
        if (!customerId) {
            return res.status(200).send({
                success: false,
                details: "",
                message: 'Customer id is required',
                errorNode: { errorCode: 0, errorMsg: "Customer id is required" }
            });
        }

        // Find customer by ID
        const customerCheck = await models.customers.findOne({
            attributes: ["id", "fullName", "referralCode"],
            where: { id: customerId }
        });

        if (!customerCheck) {
            return res.status(200).send({
                success: false,
                details: "",
                message: 'User not found',
                errorNode: { errorCode: 0, errorMsg: "User not found" }
            });
        }

        // Fetch referral details for the customer
        const referDetailsCheck = await models.referrals.findAll({
            where: { referrerId: customerId }
        });

        // If no referral details are found, return early
        if (referDetailsCheck.length === 0) {
            return res.status(200).send({
                success: true,
                details: {
                    id: customerCheck.id,
                    fullName: customerCheck.fullName,
                    referralCode: customerCheck.referralCode,
                    totalEarnAmount: 0,
                    referalPaidCount: 0,
                    referalTotalCount: 0,
                    transactionHistory: []
                },
                errorNode: { errorCode: 0, errorMsg: "No Error" }
            });
        }

        // Fetch all referees in parallel to minimize DB calls
        const refereeIds = referDetailsCheck.map(referral => referral.refereeId);
        const referees = await models.customers.findAll({
            attributes: ["id", "fullName", "mobile", "referralCode"],
            where: { id: refereeIds }
        });

        // Organize referees by their ID for faster lookup
        const refereesMap = referees.reduce((map, referee) => {
            map[referee.id] = referee;
            return map;
        }, {});

        // Process the referral details and calculate earnings
        let totalEarnAmount = 0;
        let referalPaidCount = 0;
        const transactionHistoryArr = referDetailsCheck.map(referral => {
            const referee = refereesMap[referral.refereeId];

            if (referee) {
                if (referral.rewardCredited) {
                    referalPaidCount += 1;
                    totalEarnAmount += referral.rewardAmount;
                }

                return {
                    name: referee.fullName,
                    mobile: referee.mobile,
                    rewardCredited: referral.rewardCredited,
                    rewardAmount: referral.rewardAmount
                };
            }
            return null;
        }).filter(item => item !== null);

        // Prepare the response data
        const data = {
            id: customerCheck.id,
            fullName: customerCheck.fullName,
            referralCode: customerCheck.referralCode,
            totalEarnAmount,
            referalPaidCount,
            referalTotalCount: transactionHistoryArr.length,
            transactionHistory: transactionHistoryArr
        };

        return res.status(200).send({
            success: true,
            details: data,
            errorNode: { errorCode: 0, errorMsg: "No Error" }
        });

    } catch (error) {
        await log.errorInformationLog(error, 'customerController/referralTransactions');
        return res.status(500).send({
            success: false,
            message: "Internal server error",
            errorNode: { errorCode: 1, errorMsg: error.message }
        });
    }
};

module.exports = {
    customerAddressList,
    customerAddressCreateAndUpdate,
    customerAddressDelete,
    customerAddressPrime,
    customerDetails,
    customerEdit,
    billingShippingAddressList,
    customerAccountView,
    customerAccountUpdate,
    customerProfile,
    profileImageUpdate,
    customerProfileUpdate,
    customerDistanceCheck,
    // customerRefreshToken,
    addCustomerToken,
    customerAccountDelete,
    referralTransactions
};