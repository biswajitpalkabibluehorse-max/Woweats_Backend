const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();
const logger = require("./logEvents");

async function whatsappOtpSMS(to, otp, trackingUrl, webHookDNId = '1001') {

  logger.Logger.customerSendWPOtpSms(`Updating send otp whatsapp sms for mobile no: ${to} and OTP: ${otp}`);

  const apiUrl = 'https://rcmapi.instaalerts.zone/services/rcm/sendMessage';
  const bearerToken = '229HdSfswOXT0pHsDs2r3A==';

  const payload = {
    message: {
      channel: 'WABA',
      content: {
        preview_url: true,
        shorten_url: false,
        type: 'MEDIA_TEMPLATE',
        mediaTemplate: {
          templateId: 'otp_wowmomo',
          bodyParameterValues: {
            '0': otp
          }
        }
      },
      recipients: [
        {
          to,
          buttons: {
            actions: [
              {
                type: 'url',
                index: '0',
                payload: trackingUrl
              },
              {
                type: 'COPY_CODE',
                index: '1',
                payload: otp
              }
            ]
          },
          recipient_type: 'individual',
          reference: {}
        }
      ],
      sender: {
        from: '919147385935'
      },
      preferences: {
        webHookDNId
      }
    },
    metaData: {
      version: 'v1.0.9'
    }
  };

  try {
    const response = await axios.post(apiUrl, payload, {
      headers: {
        'Content-Type': 'application/json',
        'Authentication': `Bearer ${bearerToken}`
      }
    });

    console.log('Message sent successfully:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error sending WhatsApp message:', error.response?.data || error.message);
    throw error;
  }
}

// async function whatsappOtpSMS(mobile, otp) {
//     let password = 'SX*EM53@';
//     try {
//         const response = await axios.get(`https://media.smsgupshup.com/GatewayAPI/rest?userid=2000212889&password=${password}&send_to=${mobile}&v=1.1&format=json&msg_type=TEXT&method=SENDMESSAGE&msg=Here%27s+your+One-Time+Password+%28OTP%29+to+complete+your+profile%3A+${otp}.+Please+enter+it+on+our+website%2Fapp.+Remember+to+keep+it+confidential.+This+OTP+will+expire+shortly.+Thank+you+for+choosing+Wow+Eats%21`);
//     } catch (error) {
//         console.error('Error sending SMS:', error);
//     }
// }


async function storeAcceptTheOrderSms(mobile, name) {
    let password = 'SX*EM53@';
    try {
        const response = await axios.get(`https://media.smsgupshup.com/GatewayAPI/rest?userid=2000212889&password=${password}&send_to=${mobile}&v=1.1&format=json&msg_type=TEXT&method=SENDMESSAGE&msg=Dear+${name}%2C+Great+news+from+Wow%21+Eats%3A+Your+order+has+been+confirmed%2C+and+our+team+is+busy+preparing+your+delightful+meal.+Hang+tight%2C+it%27s+on+its+way%21`);
    } catch (error) {
        console.error('Error sending SMS:', error);
    }
}

async function riderAcceptTheOrderSms(mobile, name, trackingLink) {
    let password = 'SX*EM53@';
    try {
        const response = await axios.get(`https://media.smsgupshup.com/GatewayAPI/rest?userid=2000212889&password=${password}&send_to=${mobile}&v=1.1&format=json&msg_type=TEXT&method=SENDMESSAGE&msg=Dear+${name}%2C+Exciting+update%21+Your+delivery+partner+is+en+route.+Prepare+to+savor+your+meal%21+To+Track+order+click+on+${trackingLink}`);
    } catch (error) {
        console.error('Error sending SMS:', error);
    }
}

async function riderPicksTheOrderSms(mobile, name, trackingLink) {
    let password = 'SX*EM53@';
    try {
        const response = await axios.get(`https://media.smsgupshup.com/GatewayAPI/rest?userid=2000212889&password=${password}&send_to=${mobile}&v=1.1&format=json&msg_type=TEXT&method=SENDMESSAGE&msg=Dear+${name}%2C+Your+order+is+in+the+hands+of+your+dedicated+delivery+partner.+It%27ll+be+arriving+at+your+doorstep+shortly%21+To+Track+order+click+on+${trackingLink}`);
    } catch (error) {
        console.error('Error sending SMS:', error);
    }
}

async function riderDeliverTheOrderSms(mobile, name) {
    let password = 'SX*EM53@';
    try {
        const response = await axios.get(`https://media.smsgupshup.com/GatewayAPI/rest?userid=2000212889&password=${password}&send_to=${mobile}&v=1.1&format=json&msg_type=TEXT&method=SENDMESSAGE&msg=Dear+${name}%2C+Your+meal+has+been+successfully+delivered%21+Savor+the+flavors+and+feel+free+to+share+your+valuable+feedback+with+us.`);
    } catch (error) {
        console.error('Error sending SMS:', error);
    }
}

async function refundInitiationSms(mobile, name) {
    let password = 'SX*EM53@';
    try {
        const response = await axios.get(`https://media.smsgupshup.com/GatewayAPI/rest?userid=2000212889&password=${password}&send_to=${mobile}&v=1.1&format=json&msg_type=TEXT&method=SENDMESSAGE&msg=Dear+${name}%2C+We+apologize+for+any+inconvenience+caused.+We+are+currently+processing+the+refund+for+your+order.`);
    } catch (error) {
        console.error('Error sending SMS:', error);
    }
}

async function whatsappRegistration(mobile) {
    let password = 'SX*EM53@';
    try {
        const response = await axios.get(`https://media.smsgupshup.com/GatewayAPI/rest?method=OPT_IN&format=json&userid=2000212889&password=${password}&phone_number=${mobile}&v=1.1&auth_scheme=plain&channel=WHATSAPP`);
    } catch (error) {
        console.error('Error sending SMS:', error);
    }
}

module.exports = {
    whatsappOtpSMS: whatsappOtpSMS,
    storeAcceptTheOrderSms: storeAcceptTheOrderSms,
    riderAcceptTheOrderSms: riderAcceptTheOrderSms,
    riderPicksTheOrderSms: riderPicksTheOrderSms,
    riderDeliverTheOrderSms: riderDeliverTheOrderSms,
    refundInitiationSms: refundInitiationSms,
    whatsappRegistration: whatsappRegistration
};
