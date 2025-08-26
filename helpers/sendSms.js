const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

async function sendSMS(countryCode, mobile, templateId, message) {
    let key = '4dd6d76d597d4d73ac01ab3e3052de03';
    let senderId = 'WowEat';
    try {
        const response = await axios.get(`https://otpmsg.in//api/mt/SendSMS?apikey=${key}&senderid=${senderId}&channel=Trans&DCS=0&flashsms=0&number=${mobile}&text=${message}&route=10`);      
        
    } catch (error) {
        console.error('Error sending SMS:', error);
    }
}

module.exports = sendSMS;

// console.log(`https://otpmsg.in//api/mt/SendSMS?apikey=${key}&mobiles=${mobile}&message=${message}&sender=${senderId}&route=4&country=91&DLT_TE_ID=${templateId}`);

