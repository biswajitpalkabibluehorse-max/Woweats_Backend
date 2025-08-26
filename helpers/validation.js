const crypto = require('crypto');

async function headerData(encryptedAppVersion, encryptedDeviceId, encryptedDeviceName, encryptedIp, encryptedPlatform, encryptedLatitude = null, encryptedLongitude = null) {
    try {
        const decryptedAppVersion = decryptData(encryptedAppVersion);
        const decryptedDeviceId = decryptData(encryptedDeviceId);
        const decryptedDeviceName = decryptData(encryptedDeviceName);
        const decryptedIp = decryptData(encryptedIp);
        const decryptedPlatform = decryptData(encryptedPlatform);

        if (encryptedLatitude != null && encryptedLongitude != null) {
            const decryptedLatitude = decryptData(encryptedLatitude);
            const decryptedLongitude = decryptData(encryptedLongitude);

            return {
                success: true,
                data: {
                    "App Version": decryptedAppVersion,
                    "Device Id": decryptedDeviceId,
                    "DeviceName": decryptedDeviceName,
                    "Ip": decryptedIp,
                    "Platform": decryptedPlatform,
                    "Latitude": decryptedLatitude,
                    "Longitude": decryptedLongitude
                }
            };
        }

        return {
            success: true,
            data: {
                "App Version": decryptedAppVersion,
                "Device Id": decryptedDeviceId,
                "DeviceName": decryptedDeviceName,
                "Ip": decryptedIp,
                "Platform": decryptedPlatform
            }
        };
    } catch (error) {
        return {
            success: false,
            error: "Invalid or corrupted header data",
            data: null
        };
    }
}


function decryptData(encryptedData) {
    const key = Buffer.from('1234567890123456');
    const iv = Buffer.from('abcdefghijklmnop');
    const encryptedBuffer = Buffer.from(encryptedData, 'base64');

    const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv);
    let decrypted = decipher.update(encryptedBuffer, null, 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
}

module.exports = {
    headerData
}