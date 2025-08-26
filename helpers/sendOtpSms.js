const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();
const logger = require("./logEvents");

async function sendOtpSms(countryCode, mobile, message, addedFrom) {
    let key = '4dd6d76d597d4d73ac01ab3e3052de03';
    let senderId = 'WowEat';
    logger.Logger.customerSendOtpSms(`Updating send otp sms for mobile no: ${mobile} and OTP message: ${message} and Added from: ${addedFrom}`);
    try {
        await axios.get(`https://otpmsg.in//api/mt/SendSMS?apikey=${key}&senderid=${senderId}&channel=Trans&DCS=0&flashsms=0&number=${mobile}&text=${message}&route=10`);
        return true;
    } catch (error) {
        console.error('Error sending SMS:', error);
        return false;
    }
}

module.exports = sendOtpSms;