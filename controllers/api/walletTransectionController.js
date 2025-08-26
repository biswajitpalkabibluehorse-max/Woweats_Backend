const models = require("../../models/index");
const mloyal = require("../../helpers/mloyal");
const { error } = require("winston");

const getWalletTransectionDetails = async (req, res) => {
    const customerId = req.body.customerId;
    const mobile = req.body.mobile;
    var transectionDetails = await models.walletTransection.findAll({ where: { customerId: customerId }, order: [['id', 'DESC']] });
    var data = "";
    if (transectionDetails.length > 0) {
        let availableBalance = transectionDetails[0].closingBalance;
        return res.status(200).send({
            data: {
                success: true,
                data: data,
                availableBalance: availableBalance,
                transectionDetails: transectionDetails,
                message: 'Successfully get details1'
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
                availableBalance: 0,
                transectionDetails: [],
                message: "Don't have any transection details"
            },
            errorNode: {
                errorCode: 0,
                errorMsg: "No Error"
            }
        });
    }
}

const addWalletTransection = async (req, res) => {
    const customerId = req.body.customerId;
    const transactionType = req.body.transactionType;
    const transactionAmount = req.body.transactionAmount;
    const availableBalance = req.body.availableBalance;

    if (!customerId && !transactionType && !transactionAmount && !availableBalance) {
        return res.status(200).send({
            data: {
                success: false,
                message: 'All fields are require'
            },
            errorNode: {
                errorCode: 1,
                errorMsg: "All fields are require"
            }
        });
    } else {
        let discountValue = await models.configuration.findOne({ where: { configurationType: 'Bonus percentage' } });

        var discounAamount = 10;

        if (discountValue && discountValue.value !== 0) {
            discounAamount = Number(discountValue.value);
        }

        if (transactionType == 'cr') {
            var totalTransectionAmount = (discounAamount / 100) * Number(transactionAmount);
            totalTransectionAmount += transactionAmount;

            var closingBalance = Number(availableBalance) + totalTransectionAmount;
        } else {
            var closingBalance = Number(availableBalance) + transactionAmount;
        }

        let finalAmount = transactionType == 'cr' ? totalTransectionAmount : transactionAmount;
        var customerDetails = await models.customers.findOne({
            attributes: ["id", "mobile"],
            where: {
                id: customerId
            }
        });
        await models.walletTransection.create({
            customerId: customerId,
            transactionAmount: finalAmount,
            transactionType: transactionType,
            closingBalance: closingBalance
        }).then(async function (value) {
            if (value) {
                return res.status(200).send({
                    data: {
                        success: true,
                        message: 'Add transaction successfully'
                    },
                    errorNode: {
                        errorCode: 0,
                        errorMsg: "No Error"
                    }
                });
            }
        });
    }
};

module.exports = {
    getWalletTransectionDetails,
    addWalletTransection
};