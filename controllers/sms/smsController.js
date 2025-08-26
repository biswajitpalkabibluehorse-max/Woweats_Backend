const sendSmsService = require('msg91-sdk').SendSmsService;


const sendsms = function (mobile_number, order_id, time, action) {
    const sendSms = new sendSmsService("317183A3kl4STEH5f3664d8P1", "ZBRDST", "4");
    sendSms.senderId
    const mobileNumber = mobile_number // mobile number of the user
    //var templateId = "5f367948d6fc0551fa6577dc" // Template created in msg91 platform 

    var templateId = '';
    var params = '';
    switch (action) {
        case "otp":
            templateId = "5f3773a2d6fc051546342571";
            break;

        case "receiving_order":
            templateId = "5f367948d6fc0551fa6577dc";
            params = {
                time: time,
                order_id: order_id,
            }
            break;

        case "receiving_food":
            templateId = "5f3679fed6fc051791068e90";
            break;

        case "food_ready":
            templateId = "5f3679b8d6fc054c51561e34";
            break;

        case "food_cancelation":
            templateId = "5f36798ad6fc0566d55d336e";
            params = {
                order_id: order_id,
            }
            break;

        default:
            break;
    }


    //Template Message in msg91 ->  Hi All, Welcome you all##COMPANY_NAME## 
    /**
     * const params = {COMPANY_NAME:"MSG91-SDK"}
     **/

    /* const params = {
        time: "10:10 AM",
        order_id: "ZBR123456",
    } */

    if (action == "receiving_order") {
        var mobile_numbers = ["9647000580", "9614271996", "7602477786"];
        for (var i = 0; i < mobile_numbers.length; i++) {
            sendSms.sendSMSFlow(mobile_numbers[i], templateId, params).then((response) => {
                //Handle success result
                console.log("SMS sent")
                console.log(response);
            }).catch((err) => {
                //Handle failure result
                console.log("Failed to send SMS");
                console.log(err);
            });
        }

    } else {
        sendSms.sendSMSFlow(mobileNumber, templateId, params).then((response) => {
            //Handle success result
            console.log("SMS sent")
            console.log(response);
        }).catch((err) => {
            //Handle failure result
            console.log("Failed to send SMS");
            console.log(err);
        });
    }
};

const sendotp = function (mobile_number, otp, hostName) {
    // const sendSms = new sendSmsService("317183A3kl4STEH5f3664d8P1", "ZBRDST", "4");
    // const sendSms = new sendSmsService("362790ArvbzCtY60cc81bdP1", "FYOPRO", "4");
    const sendSms = new sendSmsService("317183A3kl4STEH5f3664d8P1", "BLUHRS", "4");
    sendSms.senderId
    const mobileNumber = "91" + mobile_number // mobile number of the user
    // var templateId = "5f3773a2d6fc051546342571" //Template created in msg91 platform for zbrdst old
    // var templateId = "610a9551c54d156c350355d9" //Template created in msg91 platform for outcry
    var templateId = "6285fd3292103740aa221ce4" //Template created in msg91 platform for Bluehorse



    //Template Message in msg91 ->  Hi All, Welcome you all##COMPANY_NAME## 
    /**
     * const params = {COMPANY_NAME:"MSG91-SDK"}
     **/

    params = {
        var2: otp,
        // var1: 'zbrdst',
        var1: hostName,
    }

    // params = {
    //     otp: otp,
    //     company_name: "FYOPRO",
    // }

    sendSms.sendSMSFlow(mobileNumber, templateId, params).then((response) => {
        //Handle success result
        console.log("SMS sent")
        console.log(response);
    }).catch((err) => {
        //Handle failure result
        console.log("Failed to send SMS");
        console.log(err);
    });

    // require('msg91-sdk').getBalance("317183A3kl4STEH5f3664d8P1", "4").then((response) => {
    //     //Handle success result
    //         console.log("SMS sent")
    //     console.log(response);
    //     }).catch((err) => {
    //     //Handle failure result
    //         console.log("Failed to send SMS");
    //     console.log(err);
    //     })



};

const sendsms1 = function (mobile_number, massage) {
    const sendSms = new sendSmsService("317183A3kl4STEH5f3664d8P1", "ZBRDST", "4");
    sendSms.senderId

    sendSms.senderId
    const mobileNumbers = mobile_number  // (*) mobile number of the client

    const messages = massage
    // const messages = 'your otp is 1234'
    const countryDialCode = "91" // "91" -> India, "1" -> USA, "44" -> UK, etc

    sendSms.sendSMSRequest(mobileNumbers, messages, countryDialCode).then((response) => {

        //Handle success result
        console.log("SMS sent")
        console.log(response);
    }).catch((err) => {
        //Handle failure result
        console.log("Failed to send SMS");
        console.log(err);
    })



};

module.exports = {
    sendsms,
    sendotp,
    sendsms1
};


