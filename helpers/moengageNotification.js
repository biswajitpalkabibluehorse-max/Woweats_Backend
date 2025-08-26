var models = require('../models');
const axios = require('axios');
const moment = require('moment');
const apiSecret = process.env.moengage_api_key;
const appId = process.env.moengage_appId;
const pushApiKey = process.env.moengage_push_api_key
const crypto = require('crypto');
const logger = require("../helpers/logEvents");


async function sendPushNotification(campaignName, targetPlatform, targetAudience, message, title, additionalActions = [], richContent = [], advancedSettings = {}) {
  try {
    const appId = "JM148M7Y50DZSRAUPHZ80YC6_DEBUG";
    // const campaignName = "TEST PUSH NOTIFICATION";
    const apiSecret = "J246NK1TOBAC";
    const signature = generateSignature(appId, campaignName, apiSecret);
    // Construct the payload
    const payload = {
      appId: appId,
      campaignName: campaignName,
      signature: signature,
      requestType: "push",
      targetPlatform: targetPlatform,
      targetAudience: targetAudience,
      targetPlatform: targetPlatform,
      message: message,
      title: title,
      additionalActions: additionalActions,
      richContent: richContent,
      advancedSettings: advancedSettings,
      campaignDelivery: {
        type: "soon"
      }
    };

    // Define the API endpoint
    const apiEndpoint = 'https://pushapi-03.moengage.com/v2/transaction/sendpush';

    // Send the request
    const response = await axios.post(apiEndpoint, payload, {
      headers: { 'Content-Type': 'application/json' }
    });

    return response.data;
  } catch (error) {
    console.error('Error sending push notification:', error);
    throw error;
  }
};

async function generateSignature(appId, campaignName, apiSecret) {
  const signatureKey = `${appId}|${campaignName}|${apiSecret}`;
  return crypto.createHash('sha256').update(signatureKey).digest('hex');
};

async function sendMoengagePush(appId, campaignName, apiSecret, payload, targetAudience, targetUserAttributes) {
  const signature = await generateSignature(appId, campaignName, apiSecret);

  const url = "https://pushapi-03.moengage.com/v2/transaction/sendpush";
  const headers = {
    'Content-Type': 'application/json'
  };

  // Ensure the defaultAction is included for Android platform
  payload.ANDROID = {
    ...payload.ANDROID,
    defaultAction: {
      type: "deeplinking",
      value: "strong-hummingbird-71243d.netlify.app/deeplink"
    }
  }; 
  
  payload.IOS = {
    ...payload.IOS,
    defaultAction: {
      type: "deeplinking",
      value: "strong-hummingbird-71243d.netlify.app/deeplink"
    }
  };

  payload.WEB = {
    ...payload.WEB,
    iconURL: payload.WEB.iconURL || "https://default-icon-url.com/icon.png",  // Default icon URL
    redirectURL: payload.WEB.redirectURL || "strong-hummingbird-71243d.netlify.app/deeplink"  // Default redirect URL
  };

  // Prepare the body of the request
  const body = {
    appId: appId,
    campaignName: campaignName,
    signature: signature,
    requestType: "push",
    targetPlatform: ["ANDROID", "IOS", "WEB"],
    payload: payload,
    campaignDelivery: {
      type: "soon"
    },
    conversionGoals: [
      {
        name: "amount 1",
        eventName: "AddedTocart",
        attrs: {
          filter: "is between",
          name: "amount",
          value: "10,100",
          type: "numeric"
        }
      }
    ],
    advancedSettings: {
      ttl: {
        ANDROID: 12,
        WEB: 24
      },
      ignoreFC: "false",
      sendAtHighPriority: "true",
      inboxExpiry: 360
    }
  };

  // Add targetAudience dynamically if provided
  if (targetAudience) {
    body.targetAudience = targetAudience;
  }

  // Add targetUserAttributes dynamically if provided
  if (targetUserAttributes) {
    body.targetUserAttributes = targetUserAttributes;
  }

  try {
    const response = await axios.post(url, body, { headers });
    logger.Logger.moengageSingleUserNoticicationPush(JSON.stringify(response.data));
    console.log("moengage11111111111122222222222");
    console.log(response.data);
    return response.data;
  } catch (error) {
    throw new Error(`Error sending push notification: ${error.response?.data || error.message}`);
  }
};

async function sendMoengagePushForAllUser(appId, campaignName, apiSecret, payload) {
  const signature = generateSignature(appId, campaignName, apiSecret);

  const url = "https://pushapi-03.moengage.com/v2/transaction/sendpush";
  const headers = {
    'Content-Type': 'application/json'
  };

  // Ensure the defaultAction is included for Android platform
  payload.ANDROID = {
    ...payload.ANDROID,
    defaultAction: {
      type: "deeplinking",
      value: "strong-hummingbird-71243d.netlify.app/deeplink"
    }
  }; 
  
  payload.IOS = {
    ...payload.IOS,
    defaultAction: {
      type: "deeplinking",
      value: "strong-hummingbird-71243d.netlify.app/deeplink"
    }
  };

  payload.WEB = {
    ...payload.WEB,
    iconURL: payload.WEB.iconURL || "https://default-icon-url.com/icon.png",  // Default icon URL
    redirectURL: payload.WEB.redirectURL || "strong-hummingbird-71243d.netlify.app/deeplink"  // Default redirect URL
  };

  const body = {
    appId: appId,
    campaignName: campaignName,
    signature: signature,
    requestType: "push",
    targetPlatform: ["ANDROID", "IOS", "WEB"],
    targetAudience: "All Users",
    payload: payload,
    campaignDelivery: {
      type: "soon"
    },
    conversionGoals: [
      {
        name: "amount 1",
        eventName: "AddedTocart",
        attrs: {
          filter: "is between",
          name: "amount",
          value: "10,100",
          type: "numeric"
        }
      }
    ],
    advancedSettings: {
      ttl: {
        ANDROID: 12,
        WEB: 24
      },
      ignoreFC: "false",
      sendAtHighPriority: "true",
      inboxExpiry: 360
    }
  };

  try {
    const response = await axios.post(url, body, { headers });
    console.log("mmmmmoooooeeeeennnnngggggaaaaagggggeeeee");
    console.log(response.data);
    return response.data;
  } catch (error) {
    throw new Error(`Error sending push notification: ${error.response?.data || error.message}`);
  }
};

async function sendMoengagePeriodicPush(
  appId,
  campaignName,
  apiSecret,
  payload,
  targetAudience,
  targetUserAttributes,
  eventName,
  endDate,        // New parameter for end date
  time,           // New parameter for time
  timezone,       // New parameter for timezone
  repeatAfter     // New parameter for repeat interval
) {
  // Await the signature generation to ensure it is a resolved value
  const signature = await generateSignature(appId, campaignName, apiSecret);

  // Define the API endpoint URL and headers
  const url = "https://pushapi-03.moengage.com/v2/transaction/sendpush";
  const headers = {
    'Content-Type': 'application/json'
  };

  // Ensure the required fields are included for Android and Web platforms
  payload.ANDROID = {
    ...payload.ANDROID,
    defaultAction: {
      type: "deeplinking",
      value: "strong-hummingbird-71243d.netlify.app/deeplink"
    }
  }; 
  
  payload.IOS = {
    ...payload.IOS,
    defaultAction: {
      type: "deeplinking",
      value: "strong-hummingbird-71243d.netlify.app/deeplink"
    }
  };

  payload.WEB = {
    ...payload.WEB,
    iconURL: payload.WEB.iconURL || "https://default-icon-url.com/icon.png",  // Default icon URL
    redirectURL: payload.WEB.redirectURL || "strong-hummingbird-71243d.netlify.app/deeplink"  // Default redirect URL
  };

  // Prepare the body of the request
  const body = {
    appId,
    campaignName,
    signature,  // Ensure the signature is included here
    requestType: "push",
    targetPlatform: ["ANDROID", "IOS", "WEB"],
    payload,
    campaignDelivery: {
      type: "periodic",
      endDate: endDate,  // Use the dynamically provided endDate
      time: time,        // Use the dynamically provided time
      timezone: timezone,// Use the dynamically provided timezone
      repeatAfter: repeatAfter // Use the dynamically provided repeat interval
    },
    conversionGoals: [
      {
        name: "amount 1",
        eventName: eventName,  // Use the eventName here
        attrs: {
          filter: "is between",
          name: "amount",
          value: "10,100",
          type: "numeric"
        }
      }
    ],
    advancedSettings: {
      ttl: {
        ANDROID: 12,
        WEB: 24
      },
      ignoreFC: "false",
      sendAtHighPriority: "true",
      inboxExpiry: 360
    }
  };

  // Dynamically add targetAudience and targetUserAttributes if provided
  if (targetAudience) body.targetAudience = targetAudience;
  if (targetUserAttributes) body.targetUserAttributes = targetUserAttributes;

  try {
    // Make the POST request to send the push notification
    const response = await axios.post(url, body, { headers });

    // Log the response for debugging purposes
    console.log("MoEngage Periodic Push Response:", response.data);

    return response.data;
  } catch (error) {
    // Handle errors and throw an informative message
    throw new Error(`Error sending push notification: ${error.response?.data || error.message}`);
  }
}

// Function to send event data to MoEngage
async function sendEventData(customerId, action, attributes, platform, appVersion, currentTime, userTimezoneOffset) {
  const url = 'https://api-03.moengage.com/v1/event/JM148M7Y50DZSRAUPHZ80YC6?app_id=JM148M7Y50DZSRAUPHZ80YC6';
  const headers = {
      'Content-Type': 'application/json',
      'Authorization': 'Basic Sk0xNDhNN1k1MERaU1JBVVBIWjgwWUM2OndJZjI4V1JLeUVneTdRTWttQWhwaHE4bw=='
  };

  // Prepare the data payload for the event
  const data = {
      type: "event",
      customer_id: customerId,
      actions: [
          {
              action,
              attributes,
              platform,
              app_version: appVersion,
              current_time: currentTime,
              user_timezone_offset: userTimezoneOffset
          }
      ]
  };

  try {
      // Send the POST request to log the event data
      const response = await axios.post(url, data, { headers });
      console.log('Event data sent successfully:', response.data);

      // Derive the event name from the action or the response data
      const eventName = action; // Adjust if necessary based on actual event response     
        console.log("MO11111111111EN" + eventName);
      return response.data;
  } catch (error) {
      console.error('Error sending event data:', error.response ? error.response.data : error.message);
      throw error;
  }
}

module.exports = {
  sendPushNotification: sendPushNotification,
  sendMoengagePush: sendMoengagePush,
  sendMoengagePushForAllUser: sendMoengagePushForAllUser,
  sendEventData: sendEventData,
  sendMoengagePeriodicPush: sendMoengagePeriodicPush
};
