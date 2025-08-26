const models = require('../../models/index');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const log = require("../../helpers/logErrorData");
const multiparty = require('multiparty');
const mloyal = require("../../helpers/mloyal");
const helper = require('../../helpers/helper_functions');
const Excel = require("exceljs");
const moment = require('moment');
const checkRolePermission = require('../../helpers/checkPermission');

const list = async (req, res) => {
    const role = req.session.role;

    try {

        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pageSize = parseInt(req.query.pagesize) || 10;
        let page = parseInt(req.params.page) || 1;
        let search = req.query.searchText || '';
        let orderByData = column === 'id' ? 'DESC' : 'ASC';

        let dateRange = req.query.dateRange || null;
        let whereCondition = {
            [Op.or]: [
                { id: { [Op.like]: `%${search}%` } },
                { fullName: { [Op.like]: `%${search}%` } },
                { mobile: { [Op.like]: `%${search}%` } },
                { status: { [Op.like]: `%${search}%` } },
            ]
        };

        if (dateRange) {
            const dates = dateRange.split(' to ');

            if (dates.length === 2) {
                const fromDate = new Date(dates[0].trim());
                const toDate = new Date(dates[1].trim());
                toDate.setHours(23, 59, 59, 999);

                whereCondition.createdAt = {
                    [Op.between]: [fromDate, toDate]
                };
            } else {
                const singleDate = new Date(dateRange.trim());
                whereCondition.createdAt = {
                    [Op.between]: [
                        new Date(singleDate.setHours(0, 0, 0, 0)),
                        new Date(singleDate.setHours(23, 59, 59, 999))
                    ]
                };
            }
        }

        let customerList = await models.customers.findAll({
            order: [[column, orderByData]],
            where: whereCondition,
            limit: pageSize,
            offset: (page - 1) * pageSize
        });

        let listCount = await models.customers.count({ where: whereCondition });
        let pageCount = Math.ceil(listCount / pageSize);

        let list = [];
        for (let customer of customerList) {
            let customerAddressDetails = await models.manageAddresses.findOne({
                where: { customerId: customer.id, isPrimary: 'Yes' }
            });
            // let customerOrdersCount = await models.orders.count({
            //     where: { customerId: customer.id, paymentStatus: 'Done', orderStatus: { [Op.notIn]: ["cancelled", "Cancelled"] } }
            // });
            let customerVisitCount = {};

            if (customer.useNewLoyality === 'Yes') {
                customerVisitCount = await mloyal.mloyalCusBrandVisitInfoNew(customer.mobile);
            }
            const customerOrdersCount = customerVisitCount?.data?.Table?.[0]?.Total_Visit || 0;

            list.push({
                id: customer.id,
                fullName: customer.fullName,
                status: customer.status,
                email: customer.email,
                mobile: customer.mobile,
                useNewLoyality: customer.useNewLoyality === 'Yes' ? 'Yes' : 'No',
                city: customerAddressDetails ? customerAddressDetails.city : '',
                state: customerAddressDetails ? customerAddressDetails.state : '',
                address: customerAddressDetails ? customerAddressDetails.address : '',
                orderCount: customerOrdersCount,
            });
        }

        const type = await models.walletLifecycleConfig.findAll({});

        return res.render('admin/customers/list', {
            arrData: list,
            type: type,
            listCount,
            pageCount,
            columnName: column,
            orderType: order,
            searchItem: search,
            dateRange,
            pageSize,
            role,
            currentPage: page,
            messages: req.flash('info'),
            errors: req.flash('errors'),
        });

    } catch (error) {
        await log.errorInformationLog(error, 'customerController/list');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const view = async (req, res) => {
    try {
        let id = req.params.id;
        const currentPage = parseInt(req.query.page) || 1;
        let pageSize = parseInt(req.query.pagesize) || 10;
        if (!id) {
            return res.render('admin/customers/addedit', {
                title: 'Add Customer ',
                arrData: '',
                helper: helper,
                currentPage: currentPage,
                pageSize: pageSize,
                messages: req.flash('info'),
                errors: req.flash('errors')
            });
        } else {
            let customer = await models.customers.findOne({ where: { id: id } });
            if (customer) {
                return res.render('admin/customers/addedit', {
                    title: 'Edit customer  ',
                    arrData: customer,
                    helper: helper,
                    currentPage: currentPage,
                    pageSize: pageSize,
                    messages: req.flash('info'),
                    errors: req.flash('errors')
                });
            }
        }
    } catch {
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const customerDetails = async (req, res) => {
    const role = req.session.role;
    try {
        const id = req.params.id;
        if (!id) throw new Error("Customer ID is required");

        const customerData = await models.customers.findOne({
            attributes: ['id', 'fullName', 'email', 'countryCode', 'mobile', 'image', 'status', 'dob', 'doa', 'gender', 'createdAt','updatedAt', 'useNewLoyality'],
            where: { id }
        });

        if (!customerData) throw new Error("Customer not found");

        customerData.createdAtFormatted = moment(customerData.createdAt).format('DD-MM-YYYY hh:mm A');
        customerData.updatedAtFormatted = moment(customerData.updatedAt).format('DD-MM-YYYY hh:mm A');

        const [
            customerAddressList,
            cartList,
            orders,
        ] = await Promise.all([            
            models.manageAddresses.findAll({ where: { customerId: id }, attributes: ['id', 'fullAddress', 'addressType', 'isPrimary'] }),
            models.carts.findAll({
                where: { customerId: id, status: 'Not Executed' },
                attributes: ['productId', 'itemQuantity'],
                include: [{ model: models.products, attributes: ['id', 'title', 'price', 'imageUrl'] }]
            }),
            models.orders.findAll({
                where: { customerId: id, paymentStatus: 'Done', orderStatus: { [Op.notIn]: ["cancelled", "Cancelled"] } },
                attributes: ['id', 'storeId', 'orderStatus', 'createdAt', 'grandTotal', 'orderNo', 'platform', 'paymentMethod', 'orderType', 'paymentStatus'],
                include: [{ model: models.stores, attributes: ['storeName'] }],
                order: [['id', 'DESC']]
            }),

        ]);
        let customerVisitCount = {};

        if (customerData.useNewLoyality === 'Yes') {
        customerVisitCount = await mloyal.mloyalCusBrandVisitInfoNew(customerData.mobile);
        }
        const customerVisitCountValue = customerVisitCount?.data?.Table?.[0]?.Total_Visit || 0;
        
        var customerWalletTranCount = {};
        if (customerData.useNewLoyality == 'Yes') {
            customerWalletTranCount = await mloyal.mloyalCusTrnsInfoNew(customerData.mobile, customerData.id);
        }
        const loyaltyPointsValue = customerWalletTranCount?.data?.customerdetails?.[0]?.LoyalityPointsValue || 0;
        const watlletTransHist = customerWalletTranCount?.data?.mloyalTransactionHistory || [];

        // Identify Favourite Store
        const storeFrequency = orders.reduce((acc, { storeId }) => {
            acc[storeId] = (acc[storeId] || 0) + 1;
            return acc;
        }, {});

        const favoriteStoreId = Object.keys(storeFrequency).sort((a, b) => storeFrequency[b] - storeFrequency[a])[0];
        const favoriteStoreDetails = favoriteStoreId
            ? await models.stores.findOne({
                where: { id: favoriteStoreId },
                attributes: ['storeName', 'address', 'state', 'country']
            })
            : null;

        // Identify Favourite Products
        const orderIds = orders.map(order => order.id);

        const orderItems = orderIds.length
            ? await models.orderItems.findAll({
                where: { orderId: orderIds },
                attributes: ['name'],
                group: ['name']
            })
            : [];

        const productFrequency = orderItems.reduce((acc, { name }) => {
            acc[name] = (acc[name] || 0) + 1;
            return acc;
        }, {});

        const topProducts = Object.keys(productFrequency)
            .sort((a, b) => productFrequency[b] - productFrequency[a])
            .slice(0, 5);

        const favouriteProducts = topProducts.length
            ? await models.products.findAll({
                where: { title: { [Op.in]: topProducts } },
                attributes: [
                    [Sequelize.fn('ANY_VALUE', Sequelize.col('id')), 'id'],
                    'title',
                    [Sequelize.fn('ANY_VALUE', Sequelize.col('price')), 'price'],
                    [Sequelize.fn('ANY_VALUE', Sequelize.col('imageUrl')), 'imageUrl']
                ],
                group: ['title'],
                order: [[Sequelize.fn('MAX', Sequelize.col('price')), 'DESC']],
                limit: 5
            })
            : [];

        // Process Cart Products
        const addToCartProducts = cartList.map(cart => ({
            id: cart.product?.id,
            title: cart.product?.title,
            price: cart.product?.price,
            imageUrl: cart.product?.imageUrl,
            itemQuantity: cart.itemQuantity,
        }));

        const customerAddresses = customerAddressList.map(address => ({
            id: address.id,
            fullAddress: address.fullAddress,
            addressType: address.addressType,
            isPrimary: address.isPrimary,
        }));
        const walletTransactionHist = watlletTransHist.map(wth => ({
            Amount: wth.Points,
            Type: wth.Detail,
            TransactionId: wth.BillNo,
            Reason: wth.Reason,
            ClosingBalance: wth.ClosingBalance,
            Date: wth.BillDate,
        }));
        const customerOrders = orders.map(order => ({
            id: order.id,
            orderNo: order.orderNo,
            platform: order.platform,
            grandTotal: order.grandTotal,
            orderType: order.orderType,
            orderStatus: order.orderStatus,
            paymentStatus: order.paymentStatus,
            orderDate: moment(order.createdAt).format('DD-MM-YYYY hh:mm A')

        }));
        const type = await models.walletLifecycleConfig.findAll({});

        return res.render('admin/customers/details', {
            title: 'Show Customer Details',
            customerData,
            totalOrder: customerVisitCountValue || 0,
            totalWalletTrans: loyaltyPointsValue.toFixed(2),
            watlletTransHist: walletTransactionHist,
            addressList: customerAddressList,
            favouriteStore: favoriteStoreDetails && favoriteStoreId
                ? {
                    id: parseInt(favoriteStoreId),
                    name: favoriteStoreDetails.storeName,
                    address: `${favoriteStoreDetails.address}, ${favoriteStoreDetails.state}, ${favoriteStoreDetails.country}`
                }
                : null,
            favouriteProducts: favouriteProducts.map(product => ({
                id: product.id,
                name: product.title,
                price: product.price,
                imageUrl: product.imageUrl
            })),
            addToCartProducts,
            role,
            customerAddresses,
            customerOrders,
            type:type
        });

    } catch (error) {
        console.error("Error fetching customer details:", error);
        return res.status(500).send({ error: error.message });
    }
};

const addOrUpdate = async (req, res) => {
    try {
        let sessionUserId = req.session.user.id;
        let pageSize = parseInt(req.query.pagesize) || 10;
        let form = new multiparty.Form();
        form.parse(req, async (err, fields) => {
            let id = fields.updateId[0];
            let fullName = fields.fullName[0];
            let email = fields.email[0];
            let mobile = fields.mobile[0];
            let dob = (fields.dob && fields.dob[0] != '' && fields.dob[0] != null) ? fields.dob[0] : null;
            let doa = (fields.doa && fields.doa[0] != '' && fields.doa[0] != null) ? fields.doa[0] : null;
            let gender = fields.gender[0];
            let status = fields.status[0]
            var currentPage = 1;
            if (id) {
                currentPage = fields.currentPage
            }
            if (!id) {
                if (fullName != '' && mobile != '') {
                    await models.customers.create({
                        fullName: fullName,
                        email: email,
                        mobile: mobile,
                        dob: dob,
                        doa: doa,
                        gender: gender,
                        status: status,
                        createdBy: sessionUserId,
                    }).then((value) => {
                        if (value) {
                            req.flash('info', 'Successfully customer created');
                            return res.redirect('/admin/customer/list/1');
                        }
                    }).catch((error) => {
                        req.flash('errors', 'Something went wrong');
                    });
                } else {
                    req.flash('errors', 'Please fill the required fields.')
                    return res.redirect('back')
                }
            } else {
                if (fullName != '' && mobile != '') {
                    await models.customers.update({
                        fullName: fullName,
                        email: email,
                        mobile: mobile,
                        dob: dob,
                        doa: doa,
                        gender: gender,
                        status: status,
                        updatedBy: sessionUserId,
                    }, { where: { id: id } }).then((value) => {
                        if (value) {
                            req.flash('info', 'Successfully customer updated');
                            return res.redirect(`/admin/customer/list/${currentPage}?pagesize=${pageSize}`);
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
    } catch (error) {
        await log.errorInformationLog(error, 'visitedOfferController/addOrUpdate');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const addMloyalPoints = async (req, res) => {
    var currPage = req.query.currentPage ? req.query.currentPage : 0;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;
    try {
        let form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            const id = fields.updateId[0] || null
            const reason = fields.reason[0] || null
            const transactionType = fields.transactionType[0] || null;
            const mloyalPoints = Number(fields.points[0]);
            const storeCode = 'Web_001'

            if (id) {
                var customerDetails = await models.customers.findOne({ where: { id: id } });
                if (customerDetails) {
                    let expiryDate = null;
                    let checkExpiry = await models.walletLifecycleConfig.findOne({ where: { transactionType: transactionType } });
                    if (checkExpiry && checkExpiry.expDays && checkExpiry.expDays > 0) {
                        expiryDate = moment().add(checkExpiry.expDays, 'days').format('YYYY-MM-DD');
                    }
                    if (customerDetails.useNewLoyality == 'Yes') {
                        await mloyal.mloyalAddCustomerPointsNew(customerDetails.mobile, mloyalPoints, storeCode, reason, null, expiryDate, transactionType);
                    }
                    // let templateId = '1707172112513547266';
                    // let message = `Woohoo! Rs.${mloyalPoints} added to your wallet! Use it on orders Rs.200+ on Wow Eats App today. For details, call 9836198361. T%26C*`
                    // let countryCode = '91'
                    // sendSMS(countryCode, customerDetails.mobile, templateId, message);
                    // const senderName = "Wow Eats Wallet Money Add";
                    // const senderEmail = "appsupport@wowmomo.com";
                    // const recipients = "Pankaj@wowmomo.co.in";
                    // const subject = "Wallet point add";
                    // const textBody = "We have add an wallet bonus via mobile app. Please check the status.";
                    // // Read email content from a file
                    // const staticEmailContent = fs.readFileSync('public/emailContents/addWallet.html', 'utf8');

                    // // Replace placeholders in the email content
                    // const emailContentCustomerName = staticEmailContent.replace('{{customerName}}', customerDetails.fullName);
                    // const emailContentMobile = emailContentCustomerName.replace('{{customerMobile}}', customerDetails.mobile);
                    // const emailContentMailId = emailContentMobile.replace('{{customerEmail}}', customerDetails.email);
                    // const htmlBody = emailContentMailId.replace('{{points}}', mloyalPoints);

                    // sendEmail(senderName, senderEmail, recipients, subject, textBody, htmlBody);
                }
            }
            req.flash('info', 'Add Customer Points Successfully');
            return res.redirect(`/admin/customer/list/${currPage}?pageSize=${limit}`);
        });
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/updateDetails');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const pointhistory = async (req, res) => {
    let customerId = req.params.id;
    if (!customerId) {
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    } else {
        try {
            let column = req.query.column || 'id';
            let order = req.query.order || 'DESC';
            let pagesizes = req.query.pagesize || 10;
            let pageSize = parseInt(pagesizes);
            let page = req.query.page || 1; console.log(req.query);
            let search = req.query.searchText ? req.query.searchText : '';
            let searchalue = search;
            if (search.startsWith("cr")) {
                search = "cr";
            }
            if (search.startsWith("de")) {
                search = "de";
            }

            // const role = req.session.role;
            // const permissions = req.session.permissions;
            // const userRolePermission = await adminRolePermission(role, permissions, 'Customers');
            // if (userRolePermission == false) {
            //     req.flash('errors', 'Contact Your administrator for permission');
            //     res.redirect('/admin/dashboard');
            // } else {
            let walletTransection = await models.walletTransection.findAll({
                where: {
                    [Op.and]: [
                        { customerId: customerId }, // Replace 'specificCustomerId' with the actual ID
                        {
                            [Op.or]: [
                                { id: { [Op.like]: `%${searchalue}%` } },
                                { transactionType: { [Op.like]: `%${search}%` } },
                                { transactionAmount: { [Op.like]: `%${searchalue}%` } },
                                { reason: { [Op.like]: `%${searchalue}%` } },
                            ]
                        }
                    ]
                },
                order: [[column, order]],
                limit: pageSize,
                offset: (page - 1) * pageSize
            });

            let listCount = await models.walletTransection.count({
                where: {
                    [Op.and]: [
                        { customerId: customerId }, // Replace 'specificCustomerId' with the actual ID
                        {
                            [Op.or]: [
                                { id: { [Op.like]: `%${searchalue}%` } },
                                { transactionType: { [Op.like]: `%${search}%` } },
                                { transactionAmount: { [Op.like]: `%${searchalue}%` } },
                                { reason: { [Op.like]: `%${searchalue}%` } },
                            ]
                        }
                    ]
                }
            });

            let pageCount = Math.ceil(listCount / pageSize);
            let customerDetails = await models.customers.findOne({ attributes: ['fullName', 'walletBalance'], where: { id: customerId } });
            if (walletTransection.length > 0) {


                return res.render('admin/customers/pointhistory', {
                    arrData: walletTransection,
                    customerDetails: customerDetails,
                    listCount: listCount,
                    pageCount: pageCount,
                    columnName: column,
                    orderType: order,
                    searchItem: searchalue,
                    customerId: customerId,
                    pageSize: pageSize,
                    currentPage: parseInt(page),
                    messages: req.flash('info'),
                    errors: req.flash('errors'),
                });
            } else {
                return res.render('admin/customers/pointhistory', {
                    arrData: [],
                    customerDetails: customerDetails,
                    listCount: listCount,
                    pageCount: pageCount,
                    columnName: column,
                    orderType: order,
                    searchItem: search,
                    customerId: customerId,
                    pageSize: pageSize,
                    currentPage: parseInt(page),
                    messages: req.flash('info'),
                    errors: req.flash('errors'),
                });
            }
            // }
        } catch (error) {
            await log.errorInformationLog(error, 'customerController/pointhistory');
            req.flash('errors', 'something went wrong');
            return res.redirect('back');
        }
    }
};

const switchToWowLoyality = async (req, res) => {
    const id = req.params.id;
    let customerDetails = await models.customers.findOne({
        where: {
            id: id
        },
    });
    let storeCode = 'MOB_001';
    let source = 'android'
    let resons = "Previous Balance";
    if (customerDetails && customerDetails.mobile) {
        await mloyal.mloyalCusRegistrationNew(customerDetails, storeCode, source);

        await models.customers.update({
            useNewLoyality: 'Yes',
        }, { where: { id: customerDetails.id } });
    }

    return res.redirect('back');
};

const customerAjaxList = async (req, res) => {
    const role = req.session.role;
    let adminbaseurlData = req.app.locals.adminbaseurl;
    const permission = req.session.rolePermissions;
    try {

        let column = req.query.column || 'id';
        let order = req.query.order || 'DESC';
        let pageSize = parseInt(req.query.pagesize) || 10;
        let page = parseInt(req.query.page) || 1;
        let search = req.query.searchText || '';
        let dateRange = req.query.dateRange || '';

        let orderByData = column === 'id' ? 'DESC' : 'ASC';

        let whereClause = {
            [Op.or]: [
                { id: { [Op.like]: `%${search}%` } },
                { fullName: { [Op.like]: `%${search}%` } },
                { mobile: { [Op.like]: `%${search}%` } },
                { status: { [Op.like]: `%${search}%` } },
            ]
        };
        let updateCustomer = false;
        let addWallet = false;
        let removeWallet = false;
        let viewDetails = false;

        if (role == 'superAdmin') {
            updateCustomer = true;
            addWallet = true;
            removeWallet = true;
            viewDetails = true;
        } else {
            const permissionStr = JSON.stringify(permission);

            if (await checkRolePermission(permissionStr, 1, 2)) {
                updateCustomer = true;
            }
            if (await checkRolePermission(permissionStr, 1, 3)) {
                addWallet = true;
            }
            if (await checkRolePermission(permissionStr, 1, 3)) {
                removeWallet = true;
            }
            if (await checkRolePermission(permissionStr, 1, 4)) {
                viewDetails = true;
            }
        }

        if (dateRange) {
            let dates = dateRange.split(" to ");

            if (dates.length === 2) {
                let fromDate = new Date(dates[0].trim());
                let toDate = new Date(dates[1].trim());
                toDate.setHours(23, 59, 59, 999);
                whereClause.createdAt = { [Op.between]: [fromDate, toDate] };
            } else {
                let singleDate = new Date(dateRange.trim());
                whereClause.createdAt = {
                    [Op.between]: [
                        new Date(singleDate.setHours(0, 0, 0, 0)),
                        new Date(singleDate.setHours(23, 59, 59, 999))
                    ]
                };
            }
        }

        let customerList = await models.customers.findAll({
            order: [[column, orderByData]],
            where: whereClause,
            limit: pageSize,
            offset: (page - 1) * pageSize
        });

        let listCount = await models.customers.count({ where: whereClause });
        let pageCount = Math.ceil(listCount / pageSize);

        let list = [];
        for (let customer of customerList) {
            let customerAddressDetails = await models.manageAddresses.findOne({
                where: { customerId: customer.id, isPrimary: 'Yes' }
            });
            let customerVisitCount = {};

            if (customer.useNewLoyality === 'Yes') {
                customerVisitCount = await mloyal.mloyalCusBrandVisitInfoNew(customer.mobile);
            }
            const customerOrdersCount = customerVisitCount?.data?.Table?.[0]?.Total_Visit || 0;

            list.push({
                id: customer.id,
                fullName: customer.fullName,
                status: customer.status,
                email: customer.email,
                mobile: customer.mobile,
                useNewLoyality: (customer.useNewLoyality == null || customer.useNewLoyality == '' || customer.useNewLoyality != 'Yes') ? 'No' : 'Yes',
                city: customerAddressDetails ? customerAddressDetails.city : '',
                state: customerAddressDetails ? customerAddressDetails.state : '',
                address: customerAddressDetails ? customerAddressDetails.address : '',
                orderCount: customerOrdersCount,
            });
        }

        res.status(200).json({
            dataList: {
                arrData: list,
                listCount,
                pageCount,
                columnName: column,
                orderType: order,
                searchItem: search,
                pageSize,
                role: role,
                updateCustomer,
                addWallet,
                removeWallet,
                viewDetails,
                currentPage: page,
                adminbaseurl: adminbaseurlData,
                messages: req.flash('info'),
                errors: req.flash('errors'),
            }
        });

    } catch (error) {
        await log.errorInformationLog(error, 'customerController/list');
        req.flash('errors', 'Something went wrong');
        return res.redirect('back');
    }
};

const downloadCsvData = async (req, res) => {
    try {
        const search = req.query.searchText || '';
        const dateRange = req.query.dateRange || '';
        const column = req.query.column || 'id';
        const orderByData = column === 'id' ? 'DESC' : 'ASC';

        let whereCondition = {
            [Op.or]: [
                { fullName: { [Op.like]: `%${search}%` } },
                { mobile: { [Op.like]: `%${search}%` } },
                { email: { [Op.like]: `%${search}%` } },
                { status: { [Op.like]: `%${search}%` } },
            ],
        };

        // 🔹 Handle Date Range & Single Date
        if (dateRange) {
            if (dateRange.includes(' to ')) {
                // Date range case: "YYYY-MM-DD to YYYY-MM-DD"
                let [startDate, endDate] = dateRange.split(" to ");
                whereCondition.createdAt = {
                    [Op.between]: [
                        moment(startDate, "YYYY-MM-DD").startOf('day').toDate(),
                        moment(endDate, "YYYY-MM-DD").endOf('day').toDate()
                    ]
                };
            } else {
                // Single date case: "YYYY-MM-DD"
                whereCondition.createdAt = {
                    [Op.between]: [
                        moment(dateRange, "YYYY-MM-DD").startOf('day').toDate(),
                        moment(dateRange, "YYYY-MM-DD").endOf('day').toDate()
                    ]
                };
            }
        }

        console.log('Final whereCondition:', whereCondition); // Debugging

        const customerList = await models.customers.findAll({
            order: [[column, orderByData]],
            where: whereCondition,
        });

        const workbook = new Excel.Workbook();
        const worksheet = workbook.addWorksheet('Filtered Customers');
        worksheet.columns = [
            { header: 'ID', key: 'id', width: 10 },
            { header: 'Full Name', key: 'fullName', width: 15 },
            { header: 'Email', key: 'email', width: 20 },
            { header: 'Mobile', key: 'mobile', width: 15 },
            { header: 'Date Of Birth', key: 'dob', width: 15 },
            { header: 'Gender', key: 'gender', width: 15 },
            { header: 'Status', key: 'status', width: 15 },
            { header: 'Total Orders', key: 'totalOrders', width: 15 },
            { header: 'Success Orders', key: 'successOrders', width: 15 },
            { header: 'Created At', key: 'createdAt', width: 20 },
        ];

        if (customerList.length === 0) {
            worksheet.addRow(['No data available for the selected filters']);
        } else {
            for (let customer of customerList) {
                let customerTotalOrdersCount = await models.orders.count({
                    where: { customerId: customer.id }
                });

                let customerSuccessOrdersCount = await models.orders.count({
                    where: { customerId: customer.id, paymentStatus: 'Done' }
                });

                worksheet.addRow({
                    id: customer.id,
                    fullName: customer.fullName,
                    email: customer.email,
                    mobile: customer.mobile,
                    dob: customer.dob || 'N/A',
                    gender: customer.gender || 'N/A',
                    status: customer.status || 'N/A',
                    totalOrders: customerTotalOrdersCount,
                    successOrders: customerSuccessOrdersCount,
                    createdAt: moment(customer.createdAt).format('DD MMM YYYY HH:mm:ss'),
                });
            }
        }

        // 🔹 Export as Excel File
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=Filtered_Customer_Data.xlsx');
        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error('Error exporting CSV:', error);
        req.flash('errors', 'Something went wrong while exporting the CSV.');
        res.redirect('back');
    }
};

const removeMloyalPoints_old = async (req, res) => {
    var currPage = req.query.currentPage ? req.query.currentPage : 0;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;
    try {
        let form = new multiparty.Form();
        form.parse(req, async function (err, fields, files) {
            const id = fields.updateId[0] || null
            const reason = fields.reason[0] || null
            const mloyalPoints = Number(fields.points[0]);
            const storeCode = 'Web_001'

            if (id) {
                var customerDetails = await models.customers.findOne({ where: { id: id } });
                if (customerDetails) {                    
                    if (customerDetails.useNewLoyality == 'Yes') {
                        await mloyal.mloyalRemoveCustomerPointsNew(customerDetails.mobile, mloyalPoints, storeCode, reason, null, reason);
                    }
                }
            }
            req.flash('info', 'Remove Customer Points Successfully');
            return res.redirect(`/admin/customer/list/${currPage}?pageSize=${limit}`);
        });
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/updateDetails');
        req.flash('errors', 'something went wrong');
        return res.redirect('back');
    }
};

const removeMloyalPoints = async (req, res) => {
    var currPage = req.query.currentPage ? req.query.currentPage : 0;
    var limit = req.query.pagesize ? parseInt(req.query.pagesize) : 10;

    try {
        let form = new multiparty.Form();

        form.parse(req, async function (err, fields, files) {
            if (err) {
                const msg = 'Invalid form data.';
                if (req.xhr) return res.status(400).json({ success: false, message: msg });
                req.flash('errors', msg);
                return res.redirect('back');
            }

            const id = fields.updateId?.[0] || null;
            const reason = fields.reason?.[0] || null;
            const mloyalPoints = Number(fields.points?.[0] || 0);
            const storeCode = 'Web_001';

            if (!id) {
                const msg = 'Customer not found.';
                if (req.xhr) return res.status(404).json({ success: false, message: msg });
                req.flash('errors', msg);
                return res.redirect('back');
            }

            // Get customer details
            const customerDetails = await models.customers.findOne({ where: { id } });

            if (!customerDetails) {
                const msg = 'Customer not found.';
                if (req.xhr) return res.status(404).json({ success: false, message: msg });
                req.flash('errors', msg);
                return res.redirect('back');
            }

            // Get wallet balance
            var customerWalletTranCount = {};
            if (customerDetails.useNewLoyality == 'Yes') {
                customerWalletTranCount = await mloyal.mloyalCusTrnsInfoNew(customerDetails.mobile, customerDetails.id);
            }
            const loyaltyPointsValue = customerWalletTranCount?.data?.customerdetails?.[0]?.LoyalityPointsValue || 0;
            const availableBalance = Number(loyaltyPointsValue || 0);

            // Validation: amount > 0
            if (mloyalPoints <= 0) {
                const msg = 'Please enter a valid amount greater than 0.';
                if (req.xhr) return res.status(400).json({ success: false, message: msg });
                req.flash('errors', msg);
                return res.redirect('back');
            }

            // Validation: amount <= balance
            if (mloyalPoints > availableBalance) {
                const msg = `Entered amount exceeds available wallet balance! Your available wallet balance is ₹${availableBalance.toFixed(2)}.`;
                if (req.xhr) return res.status(400).json({ success: false, message: msg });
                req.flash('errors', msg);
                return res.redirect('back');
            }

            // Proceed to remove points
            if (customerDetails.useNewLoyality === 'Yes') {
                await mloyal.mloyalRemoveCustomerPointsNew(
                    customerDetails.mobile,
                    mloyalPoints,
                    storeCode,
                    reason,
                    null,
                    reason
                );
            }

            const successMsg = 'Customer points removed successfully.';

            if (req.xhr) {
                return res.json({ success: true, message: successMsg });
            } else {
                req.flash('info', successMsg);
                return res.redirect(`/admin/customer/list/${currPage}?pageSize=${limit}`);
            }
        });
    } catch (error) {
        await log.errorInformationLog(error, 'customerController/removeMloyalPoints');
        const msg = 'Something went wrong.';
        if (req.xhr) return res.status(500).json({ success: false, message: msg });
        req.flash('errors', msg);
        return res.redirect('back');
    }
};

module.exports = {
    list,
    view,
    customerDetails,
    addOrUpdate,
    addMloyalPoints,
    pointhistory,
    customerAjaxList,
    switchToWowLoyality,
    downloadCsvData,
    removeMloyalPoints
};