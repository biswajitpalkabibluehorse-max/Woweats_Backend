var models = require('../models');
var ccavutil = require("../helpers/ccavutil");
var logger = require("../helpers/logEvents");

const axios = require('axios');
const querystring = require('querystring');

async function integrationStatusCheck(slug) {
    if (slug && slug != '' && slug != null) {
        let integrationCheck = await models.integration.findOne({ where: { slug: slug } });
        if (integrationCheck) {
            return integrationCheck.status;
        } else {
            return active;
        }
    }
};

module.exports = {
    integrationStatusCheck: integrationStatusCheck
};