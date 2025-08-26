var models = require('../models');

async function itemRemove(orderId) {
    try {
        await models.orders.findOne({
            where: {
                id: orderId
            }
        }).then(async function (orders) {
            var cartitems = await models.carts.findAll({
                where: { customerId: orders.customerId, status: "Not Executed" }
            });
            for (var i = 0; i < cartitems.length; i++) {
                await models.carts.update({
                    status: 'Executed'
                }, { where: { id: cartitems[i].id } })

                await models.cartAddonsItem.update({
                    status: 'Executed'
                }, { where: { cartId: cartitems[i].id } })
            }
            return 1;
        })
    } catch (err) {
        return 0;
    }
}

module.exports = {
    itemRemove: itemRemove

};