const models = require('../../models/index');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const Excel = require("exceljs");
const moment = require('moment');

const list = async (req, res) => {
    try {
        let column = req.query.column || "createdAt";
        let order = req.query.order || "DESC";
        let pageSize = parseInt(req.query.pagesize) || 20;
        let page = parseInt(req.params.page) || 1;
        let search = req.query.searchText || "";
        let dateRange = req.query.dateRange || null;
        let orderByData = order.toUpperCase() === "ASC" ? "ASC" : "DESC";

        const whereCondition = {};

        // Date filter
        if (dateRange) {
            const dates = dateRange.split(" to ");
            const offset = moment.duration({ hours: 5, minutes: 30 });

            if (dates.length === 2) {
                const fromDate = moment(dates[0].trim()).add(offset).toDate();
                const toDate = moment(dates[1].trim()).add(offset).endOf("day").toDate();

                whereCondition.createdAt = { [Op.between]: [fromDate, toDate] };
            } else {
                const singleDate = moment(dateRange.trim()).add(offset);
                whereCondition.createdAt = {
                    [Op.between]: [
                        singleDate.clone().startOf("day").toDate(),
                        singleDate.clone().endOf("day").toDate(),
                    ],
                };
            }
        }


        // Optional search filter on name / email / mobile
        if (search) {
            whereCondition[Op.or] = [
                { name: { [Op.like]: `%${search}%` } },
                { email: { [Op.like]: `%${search}%` } },
                { mobile: { [Op.like]: `%${search}%` } },
            ];
        }

        // Fetch customers
        const customers = await models.customers.findAll({
            where: whereCondition,
            order: [[column, orderByData]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });

        // Fetch primary addresses
        const manageAddresses = await models.manageAddresses.findAll({
            attributes: ['fullAddress', 'address', 'latitude', 'longitude', 'city', 'state', 'country', 'pin', 'customerId'],
            where: {
                isPrimary: 'Yes',
                customerId: {
                    [Op.in]: customers.map(c => c.id)
                }
            }
        });

        // Map addresses to customer IDs
        const addressMap = manageAddresses.reduce((acc, address) => {
            acc[address.customerId] = address;
            return acc;
        }, {});

        // Build final customer list with address info
        const customerList = customers.map(customer => {
            const address = addressMap[customer.id] || {};
            return {
                customerId: customer.id,
                name: customer.fullName,
                email: customer.email,
                mobile: customer.mobile,
                createdAt: customer.createdAt,
                fullAddress: address.fullAddress || '',
                address: address.address || '',
                latitude: address.latitude || '',
                longitude: address.longitude || '',
                city: address.city || '',
                state: address.state || '',
                country: address.country || '',
                pinCode: address.pin || ''
            };
        });

        // Total record count for pagination
        const listCount = await models.customers.count({ where: whereCondition });
        const pageCount = Math.ceil(listCount / pageSize);

        // Render the list view
        res.render('admin/customerReg/list', {
            customers: customerList,
            listCount,
            pageCount,
            columnName: column,
            orderType: order,
            searchItem: search,
            dateRange,
            pageSize,
            currentPage: page,
            messages: req.flash("info"),
            errors: req.flash("errors"),
        });

    } catch (error) {
        console.error('Render Error:', error);
        req.flash('errors', 'Something went wrong while fetching customer data.');
        res.redirect('back');
    }
};



const downloadCsvData = async (req, res) => {
    try {
        const dateRange = req.query.dateRange || '';

        // Initialize where condition as empty object
        const whereCondition = {};

        // Date filter
        if (dateRange) {
            const dates = dateRange.split(" to ");
            const offset = moment.duration({ hours: 5, minutes: 30 });

            if (dates.length === 2) {
                const fromDate = moment(dates[0].trim()).add(offset).toDate();
                const toDate = moment(dates[1].trim()).add(offset).endOf("day").toDate();

                whereCondition.createdAt = { [Op.between]: [fromDate, toDate] };
            } else {
                const singleDate = moment(dateRange.trim()).add(offset);
                whereCondition.createdAt = {
                    [Op.between]: [
                        singleDate.clone().startOf("day").toDate(),
                        singleDate.clone().endOf("day").toDate(),
                    ],
                };
            }
        }

        const customers = await models.customers.findAll({
            where: whereCondition,           
        });

        if (!customers.length) {
            req.flash('errors', 'No data found for the selected filters.');
            return res.redirect('back');
        }

        // Fetch primary addresses
        const manageAddresses = await models.manageAddresses.findAll({
            attributes: ['fullAddress', 'address', 'latitude', 'longitude', 'city', 'state', 'country', 'pin', 'customerId'],
            where: {
                isPrimary: 'Yes',
                customerId: {
                    [Op.in]: customers.map(c => c.id)
                }
            }
        });

        const addressMap = manageAddresses.reduce((acc, address) => {
            acc[address.customerId] = address;
            return acc;
        }, {});

        // Setup Excel workbook
        const workbook = new Excel.Workbook();
        const worksheet = workbook.addWorksheet('Filtered Customer Data');

        worksheet.columns = [
            { header: 'Customer Name', key: 'name', width: 20 },
            { header: 'Customer Mobile', key: 'mobile', width: 20 },
            { header: 'Address', key: 'address', width: 30 },
            { header: 'City', key: 'city', width: 15 },
            { header: 'State', key: 'state', width: 15 },
            { header: 'Country', key: 'country', width: 15 },
            { header: 'Pin Code', key: 'pinCode', width: 12 },
            { header: 'Latitude', key: 'latitude', width: 15 },
            { header: 'Longitude', key: 'longitude', width: 15 },
            { header: 'Created At', key: 'createdAt', width: 20 },
        ];

        // Build final customer list
        const customerList = customers.map(customer => {
            const address = addressMap[customer.id] || {};
            return {
                name: customer.fullName,
                mobile: customer.mobile,
                address: address.address || '',
                city: address.city || '',
                state: address.state || '',
                country: address.country || '',
                pinCode: address.pin || '',
                latitude: address.latitude || '',
                longitude: address.longitude || '',
                createdAt: moment(customer.createdAt).format('DD MMM YYYY HH:mm:ss'),
            };
        });

        // Add data rows to worksheet
        customerList.forEach(c => {
            worksheet.addRow(c);
        });

        // Set response headers
        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
            'Content-Disposition',
            'attachment; filename=Filtered_Customer_Registration_Data.xlsx'
        );

        await workbook.xlsx.write(res);
        res.end();

    } catch (error) {
        console.error('Error exporting CSV:', error);
        req.flash('errors', 'Something went wrong while exporting the CSV.');
        res.redirect('back');
    }
};


module.exports = {
    list,
    downloadCsvData,
};
