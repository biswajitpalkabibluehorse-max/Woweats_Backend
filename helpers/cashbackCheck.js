var models = require('../models');
const mloyal = require("../helpers/mloyal");


async function cashbackCheck(orderAmount, customerMobile) {
    var mloyalBonusPointForOrder = 0;
    var chasbackCheck = await models.instantCashback.findAll({ attributes: ["id", "cashbackValue", "minPurchaseLimit", "maxPurchaseLimit"], where: { status: 'Yes' } });
    let visitCount = await mloyal.mloyalCusBrandVisitInfoNew(customerMobile);
    if (visitCount && visitCount.data && visitCount.data.Table[0].visit_count) {
        if (visitCount.data.Table[0].visit_count < 5) {
            if (Math.abs(orderAmount) >= 200) {
                if (chasbackCheck && chasbackCheck.length > 0) {
                    for (var q = 0; q < chasbackCheck.length; q++) {
                        if ((chasbackCheck[q].minPurchaseLimit != '' || chasbackCheck[q].minPurchaseLimit != null) && (chasbackCheck[q].maxPurchaseLimit != '' || chasbackCheck[q].maxPurchaseLimit != null)) {
                            if (Math.abs(orderAmount) >= Math.abs(chasbackCheck[q].minPurchaseLimit) && Math.abs(orderAmount) <= Math.abs(chasbackCheck[q].maxPurchaseLimit)) {
                                let discountValue = (Math.abs(orderAmount) * Number(chasbackCheck[q].cashbackValue)) / 100;
                                if (Math.abs(discountValue) <= 100) {
                                    mloyalBonusPointForOrder = 100;
                                } else {
                                    mloyalBonusPointForOrder = discountValue
                                }
                            }
                        }
                    }
                }
            } else {
                for (var q = 0; q < chasbackCheck.length; q++) {
                    if ((chasbackCheck[q].minPurchaseLimit != '' || chasbackCheck[q].minPurchaseLimit != null) && (chasbackCheck[q].maxPurchaseLimit != '' || chasbackCheck[q].maxPurchaseLimit != null)) {
                        if (Math.abs(orderAmount) >= Math.abs(chasbackCheck[q].minPurchaseLimit) && Math.abs(orderAmount) <= Math.abs(chasbackCheck[q].maxPurchaseLimit)) {
                            mloyalBonusPointForOrder = (Math.abs(orderAmount) * Number(chasbackCheck[q].cashbackValue)) / 100;
                        }
                    } else if (chasbackCheck[q].minPurchaseLimit != '' && chasbackCheck[q].minPurchaseLimit != null && (chasbackCheck[q].maxPurchaseLimit == '' || chasbackCheck[q].maxPurchaseLimit == null)) {
                        if (Math.abs(chasbackCheck[q].minPurchaseLimit) <= Math.abs(orderAmount)) {
                            mloyalBonusPointForOrder = (Math.abs(orderAmount) * Number(chasbackCheck[q].cashbackValue)) / 100;
                        }
                    }
                }
            }
        } else {
            for (var q = 0; q < chasbackCheck.length; q++) {
                if ((chasbackCheck[q].minPurchaseLimit != '' || chasbackCheck[q].minPurchaseLimit != null) && (chasbackCheck[q].maxPurchaseLimit != '' || chasbackCheck[q].maxPurchaseLimit != null)) {
                    if (Math.abs(orderAmount) >= Math.abs(chasbackCheck[q].minPurchaseLimit) && Math.abs(orderAmount) <= Math.abs(chasbackCheck[q].maxPurchaseLimit)) {
                        mloyalBonusPointForOrder = (Math.abs(orderAmount) * Number(chasbackCheck[q].cashbackValue)) / 100;
                    }
                } else if (chasbackCheck[q].minPurchaseLimit != '' && chasbackCheck[q].minPurchaseLimit != null && (chasbackCheck[q].maxPurchaseLimit == '' || chasbackCheck[q].maxPurchaseLimit == null)) {
                    if (Math.abs(chasbackCheck[q].minPurchaseLimit) <= Math.abs(orderAmount)) {
                        mloyalBonusPointForOrder = (Math.abs(orderAmount) * Number(chasbackCheck[q].cashbackValue)) / 100;
                    }
                }
            }
        }
    } else {
        for (var q = 0; q < chasbackCheck.length; q++) {
            if ((chasbackCheck[q].minPurchaseLimit != '' || chasbackCheck[q].minPurchaseLimit != null) && (chasbackCheck[q].maxPurchaseLimit != '' || chasbackCheck[q].maxPurchaseLimit != null)) {
                if (Math.abs(orderAmount) >= Math.abs(chasbackCheck[q].minPurchaseLimit) && Math.abs(orderAmount) <= Math.abs(chasbackCheck[q].maxPurchaseLimit)) {
                    mloyalBonusPointForOrder = (Math.abs(orderAmount) * Number(chasbackCheck[q].cashbackValue)) / 100;
                }
            } else if (chasbackCheck[q].minPurchaseLimit != '' && chasbackCheck[q].minPurchaseLimit != null && (chasbackCheck[q].maxPurchaseLimit == '' || chasbackCheck[q].maxPurchaseLimit == null)) {
                if (Math.abs(chasbackCheck[q].minPurchaseLimit) <= Math.abs(orderAmount)) {
                    mloyalBonusPointForOrder = (Math.abs(orderAmount) * Number(chasbackCheck[q].cashbackValue)) / 100;
                }
            }
        }
    }
    return { success: true, mloyalBonusPointForOrder }
}

module.exports = {
    cashbackCheck: cashbackCheck
};