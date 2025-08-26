const models = require('../models');
const slugify = require("../helpers/slugify");
const logger = require("../helpers/logEvents");
const Sequelize = require("sequelize");
const Op = Sequelize.Op;
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });

async function menuSync(bill_components, menu, storeDetails) {
    try {
        const cartDeleteResponse = await customerCartDelete(storeDetails.id);
        if (cartDeleteResponse.success == false) {
            return { success: false, message: cartDeleteResponse.message }
        }
        const removeAllDataResponse = await removeAllData(storeDetails.id);
        if (removeAllDataResponse.success == false) {
            return { success: false, message: removeAllDataResponse.message }
        }
        if (bill_components) {
            const { charges, taxes } = bill_components;
            if (taxes) {
                const taxesCreateUpdateResponse = await taxesCreateUpdate(taxes, storeDetails.id, storeDetails.refId);
                if (taxesCreateUpdateResponse.success == false) {
                    return { success: false, message: taxesCreateUpdateResponse.message }
                }
            }
            if (charges) {
                const chargesCreateUpdateResponse = await chargesCreateUpdate(charges, storeDetails.id, storeDetails.refId);
                if (chargesCreateUpdateResponse.success == false) {
                    return { success: false, message: chargesCreateUpdateResponse.message }
                }
            }
        }

        const { categories } = menu;
        if (categories?.length > 0) {
            for (const category of categories) {
                await categoryCreateUpdate(category, storeDetails.id, storeDetails.refId);
            }
        }

        await models.stores.update({
            status: 'Yes',
            menuSyncSatus: 'Done'
        }, { where: { id: storeDetails.id } });

        const bestSellingData = await getBestSellingProduct(storeDetails.clientId);
        if (bestSellingData.length > 0) {
            await models.products.update(
                { bestSellers: 'no' },
                {
                    where: {
                        storeId: storeDetails.id
                    }
                }
            )
            await models.products.update(
                { bestSellers: 'yes' },
                {
                    where: {
                        storeId: storeDetails.id,
                        title: { [Op.in]: bestSellingData }
                    }
                }
            );
        }
        return { success: true, message: '' }
    } catch (error) {
        return { success: false, message: error.message }
    }
}

// Helper functions

async function customerCartDelete(storeId) {
    try {
        const cartItemCheck = await models.carts.findAll({
            attributes: ['customerId'],
            where: { storeId, status: "Not Executed" },
        });

        for (const { customerId } of cartItemCheck) {
            await models.mloyalApply.update(
                { status: "Removed" },
                { where: { customerId, status: "Not Executed" } }
            );

            await models.mloyalApplyPoints.update(
                { status: "Removed" },
                { where: { customerId, status: "Not Executed" } }
            );
        }

        await models.carts.destroy({ where: { storeId } });

        return { success: true, message: '' }
    } catch (error) {
        return { success: false, message: error.message }
    }
}

async function removeAllData(storeId) {
    try {
        await models.stores.update({
            status: 'No',
            menuSyncSatus: 'Inprogress'
        }, { where: { id: storeId } });

        await Promise.all([
            models.productCategory.destroy({ where: { storeId } }),
            models.products.destroy({ where: { storeId } }),
            models.addons.destroy({ where: { storeId } }),
            models.addongroups.destroy({ where: { storeId } }),
            models.taxes.destroy({ where: { storeId } }),
            models.charges.destroy({ where: { storeId } }),
            models.categories.destroy({ where: { storeId } }),
        ]);
        return { success: true, message: '' }
    } catch (error) {
        return { success: false, message: error.message }
    }
}

async function taxesCreateUpdate(taxes, storeId, storeRefId) {
    try {
        for (const tax of taxes) {
            const { title, description, value, ref_id } = tax;
            await models.taxes.create({
                title,
                storeId,
                storeRefId,
                description: description || null,
                value: value || 0,
                refId: ref_id
            });
        }
        return { success: true, message: '' }
    } catch (error) {
        return { success: false, message: error.message }
    }
}

async function chargesCreateUpdate(charges, storeId, storeRefId) {
    try {
        for (const charge of charges) {
            const { title, description, fulfillment_modes, value, ref_id, taxes, type } = charge;
            await models.charges.create({
                title,
                storeId,
                storeRefId,
                description: description || null,
                value: value || 0,
                refId: ref_id,
                fulfillmentModes: fulfillment_modes?.join() || '',
                taxIds: taxes?.join() || '',
                type: type.toLowerCase()
            });
        }
        return { success: true, message: '' }
    } catch (error) {
        return { success: false, message: error.message }
    }
}

async function categoryCreateUpdate(category, storeId, storeRefId, rootcategory = null) {
    try {
        const { subcategories, description, title, items, ref_id, sort_order, image_url } = category;
        const slugName = slugify(title);

        const createdCategory = await models.categories.create({
            title,
            storeId,
            slug: slugName,
            description: description || null,
            position: sort_order,
            refId: ref_id,
            imageUrl: image_url,
            parentCategoryId: rootcategory
        });

        if (subcategories?.length > 0) {
            for (const subcat of subcategories) {
                await categoryCreateUpdate(subcat, storeId, storeRefId, createdCategory.id);
            }
        }

        if (items?.length > 0) {
            await productCreateUpdate(items, createdCategory.id, storeId, storeRefId);
        }
        return { success: true, message: '' }
    } catch (error) {
        return { success: false, message: error.message }
    }
}

async function productCreateUpdate(items, catId, storeId, storeRefId) {
    try {
        for (const item of items) {
            const {
                merchant_ref_id, description, title, ref_id, category_ref_id, canonical_id, image_url,
                bill_components, food_type, in_stock, price, sub_category_ref_id, add_on_groups
            } = item;

            let taxstring = '';
            let chargestring = '';
            let isAddon = 'no';
            let vegOnly = food_type == 1 ? 'yes' : 'no';
            const slugName = slugify(title);

            if (bill_components) {
                const { charges, taxes } = bill_components;
                if (taxes) taxstring = taxes.join();
                if (charges) chargestring = charges.join();
            }

            if (add_on_groups?.length > 0) {
                isAddon = 'yes';
            }

            const product = await models.products.create({
                storeId,
                storeRefId,
                refId: ref_id,
                merchantRefId: merchant_ref_id,
                title,
                status: 'active',
                sku: slugName,
                slug: slugName,
                description,
                foodType: food_type,
                vegOnly,
                upImageUrl: image_url,
                categoryRefId: category_ref_id,
                subCategoryRefId: sub_category_ref_id,
                canonicalId: canonical_id,
                mobileImage: image_url,
                inStock: in_stock,
                visibility: 'Catalog',
                isAddon,
                price,
                taxIds: taxstring,
                chargeIds: chargestring
            });

            if (product?.id) {
                await productCategoryCreate(catId, product.id, storeId);
                if (add_on_groups?.length > 0) {
                    await addOnGroupsCreateUpdate(add_on_groups, storeId, storeRefId, ref_id, product.id);
                }
            }
        }
        return { success: true, message: '' }
    } catch (error) {
        return { success: false, message: error.message }
    }
}

async function productCategoryCreate(categoryId, productId, storeId) {
    try {
        await models.productCategory.create({
            storeId,
            categoryId,
            productId
        });
        return { success: true, message: '' }
    } catch (error) {
        return { success: false, message: error.message }
    }
}

async function addOnGroupsCreateUpdate(add_on_groups, storeId, storeRefId, productRefId, productId) {
    try {
        for (const group of add_on_groups) {
            const { maximum_allowed, addons, title, minimum_needed, ref_id } = group;

            if (!ref_id) continue;

            const addOnGroup = await models.addongroups.create({
                title,
                storeId,
                storeRefId,
                refId: ref_id,
                productRefId,
                productId,
                maximumAllowed: maximum_allowed,
                minimumNeeded: minimum_needed
            });

            if (addOnGroup && addons?.length > 0) {
                await addUpdateAddons(addons, addOnGroup.id, ref_id, storeId, storeRefId);
            }
        }
        return { success: true, message: '' }
    } catch (error) {
        return { success: false, message: error.message }
    }
}

async function addUpdateAddons(addons, aGroupId, aGroupRefId, storeId, storeRefId) {
    try {
        for (const addon of addons) {
            const { price, title, in_stock, food_type, ref_id } = addon;
            const vegOnly = food_type === 1 ? 'yes' : 'no';

            await models.addons.create({
                productRefId: ref_id,
                aGroupsId: aGroupId,
                aGroupsRefId: aGroupRefId,
                storeId,
                storeRefId,
                productTitle: title,
                productPrice: price,
                status: 'active',
                inStock: in_stock,
                vegOnly
            });
        }
        return { success: true, message: '' }
    } catch (error) {
        return { success: false, message: error.message }
    }
}

async function getBestSellingProduct(brandId) {
    const cacheKey = `getBestSellingProduct_${brandId}`;
    const cachedData = cache.get(cacheKey);
    if (cachedData) return cachedData;

    const result = await models.masterProducts.findAll({
        attributes: ['title'],
        where: { clientId: brandId, status: 'Active', bestSellers: 'yes' }
    });

    const titles = result.map(row => row.title);
    cache.set(cacheKey, titles);
    return titles;
}

module.exports = {
    menuSync
};