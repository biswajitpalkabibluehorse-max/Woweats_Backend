var models = require('../../models');
var jwt = require('jsonwebtoken');
const SECRET = process.env.SECRET;
const log = require("../../helpers/logErrorData");

const customerReviewAdd = async (req, res) => {
    const { storeId, orderId, itemId, customerId, reviewTitle, reviewText, ratings } = req.body;
    try {
        if (storeId && storeId != '' && storeId != null) {
            if (itemId && itemId != '' && itemId != null) {
                if (customerId && customerId != '' && customerId != null) {
                    if (orderId && orderId != '' && orderId != null) {
                        let orderDetails = await models.orderItems.findOne({ attributes: ['id', 'productId'], where: { storeId: storeId, orderId: orderId } });
                        let customerReviewCheck = await models.customerReview.findAll({ attributes: ['id'], where: { productId: itemId, storeId: storeId, orderId: orderId, customerId: customerId } });
                        if (customerReviewCheck.length <= 0) {
                            const customerReviewCreate = await models.customerReview.create({
                                storeId: storeId,
                                orderId: orderId,
                                productId: orderDetails? orderDetails.productId : itemId,
                                customerId: customerId,
                                title: reviewTitle,
                                reviewText: reviewText,
                                ratings: ratings,
                                createdAt: Date.now()
                            });
                            if (customerReviewCreate) {
                                return res.status(200).send({
                                    success: true,
                                    message: "Customer review created successfully",
                                    errorNode: {
                                        errorCode: 0,
                                        errorMsg: "No error"
                                    }
                                });
                            }
                        } else {
                            return res.status(200).send({
                                success: false,
                                message: "This item already reviewed by you",
                                errorNode: {
                                    errorCode: 1,
                                    errorMsg: "Error"
                                }
                            });
                        }
                    } else {
                        return res.status(200).send({
                            success: false,
                            message: "Order id is required",
                            errorNode: {
                                errorCode: 1,
                                errorMsg: "Error"
                            }
                        });
                    }
                } else {
                    return res.status(200).send({
                        success: false,
                        message: "CustomerId is required",
                        errorNode: {
                            errorCode: 1,
                            errorMsg: "Error"
                        }
                    });
                }
            } else {
                return res.status(200).send({
                    success: false,
                    message: "Item id required",
                    errorNode: {
                        errorCode: 1,
                        errorMsg: "Error"
                    }
                });
            }
        } else {
            return res.status(200).send({
                success: false,
                message: "Store id is required",
                errorNode: {
                    errorCode: 1,
                    errorMsg: "Error"
                }
            });
        }
    } catch (error) {
        console.log(error);
        await log.errorInformationLog(error, 'reviewController/customerReviewAdd');
        return res.status(500).send({
            success: false,
            message: "Something went wrong",
            errorNode: {
                errorCode: 1,
                errorMsg: error
            }
        });
    }
}

module.exports = {
    customerReviewAdd
};