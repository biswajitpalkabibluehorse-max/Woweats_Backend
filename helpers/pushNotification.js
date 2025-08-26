var models = require('../models');
var ccavutil = require("../helpers/ccavutil");
var logger = require("../helpers/logEvents");

const axios = require('axios');
const querystring = require('querystring');

async function addNotification(customerId, title, description) {
    await models.notification.create({
        customerId: customerId,
        title: title,
        description: description,
        status: 'Active'
    }).then(async function (value) {
        return;
    });
};

async function pushNotification(token, title, description) {
    let data1 = {
        "to": token,
        "priority": "high",
        "notification": {
            "body": description,
            "title": title
        }
    }
    config = {
        method: 'POST',
        url: 'https://fcm.googleapis.com/fcm/send',
        headers: {
            'Content-Type': 'application/json',
            "Authorization": "key=AAAAsBA90TY:APA91bGPYqu_CJcSmPwmsJUp26dbyE7eoFm2V4IRbvuHBWi86JD9ZQ_RTz5xxByITzzqnXyj6eESrDvDBTL_NS1geXW2HLRr1_7nVSzDpS07C8zTs97ipX10H-oOLIYpmN_tQ9Ms_5DL",
        },
        data: data1
    }
    await axios(config).then(async function (response) {
        return;
    });
};

async function pushMultipleNotification(title, description) {
    let data1 = {
        "to": "/topics/wowmomo",
        "priority": "high",
        "notification": {
            "body": description,
            "title": title
        }
    }
    config = {
        method: 'POST',
        url: 'https://fcm.googleapis.com/fcm/send',
        headers: {
            'Content-Type': 'application/json',
            "Authorization": "key=AAAAsBA90TY:APA91bGPYqu_CJcSmPwmsJUp26dbyE7eoFm2V4IRbvuHBWi86JD9ZQ_RTz5xxByITzzqnXyj6eESrDvDBTL_NS1geXW2HLRr1_7nVSzDpS07C8zTs97ipX10H-oOLIYpmN_tQ9Ms_5DL",
        },
        data: data1
    }
    await axios(config).then(async function (response) {
        return;
    });
};

module.exports = {
    pushNotification: pushNotification,
    addNotification: addNotification,
    pushMultipleNotification: pushMultipleNotification
};