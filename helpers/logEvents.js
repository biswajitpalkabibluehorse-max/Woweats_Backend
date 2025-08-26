const fs = require("fs");
const path = require("path");
const { format } = require("date-fns");
var Logger = (exports.Logger = {});
// Create 3 sets of write streams for the 3 levels of logging






//const Logger = {};
Logger.logcreate = async function (msg, logfile = 'systemlog.text') {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    })
};

Logger.info = async function (msg) {
    let ydate = `${format(new Date(), 'yyyyMMdd')}`
    let infoStream = fs.createWriteStream("public/logs/info" + ydate + ".txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    infoStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.debug = async function (msg) {
    let ydate = `${format(new Date(), 'yyyyMMdd')}`
    let debugStream = fs.createWriteStream("public/logs/debug.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    debugStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.error = async function (msg) {
    let errorStream = fs.createWriteStream("public/logs/error.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    errorStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.ccavnueRequest = async function (msg) {
    let ccavnueRequestStream = fs.createWriteStream("public/logs/ccavnueRequest.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueRequestStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.ccavnueResponce = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/ccavnueResponce.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.upMenuSink = async function (msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'upmenusink'

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.storeStatusUpdate = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/upStoreStatus.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.inventoryUpdate = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/inventoryUpdate.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.orderPushData = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/orderPushData.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.orderPushResponce = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/orderPushResponce.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.orderStatusPush = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/orderStatusPush.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.pidgeDeliveryStatusUpdate = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/pidgeDeliveryStatusUpdate.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.adloggsDeliveryStatusUpdate = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/adloggsDeliveryStatusUpdate.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.refundPayment = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/refundPayment.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.pidgeDeliveryPartnerAssign = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/pidgeDeliveryPartnerAssign.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.urbanpiperMenuSync = async function (refId, status, msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'urbanpiperMenuSync'

    const logFileName = `${logfile}_${year}-${month}-${day}.csv`;

    // Check if file exists; if not, write the header
    if (!fs.existsSync("public/logs/" + logFileName)) {
        fs.writeFileSync("public/logs/" + logFileName, "Date,Ref_Id,Status,Response\n");
    }

    const timestamp = format(new Date(), 'yyyy-MM-dd HH:mm:ss');
    // Escape quotes and commas in message
    const escapedRefId = `"${refId.replace(/"/g, '""')}"`;
    const escapedStatus = `"${status.replace(/"/g, '""')}"`;
    const escapedMessage = `"${msg.replace(/"/g, '""')}"`;
    const logLine = `${timestamp},${escapedRefId},${escapedStatus},${escapedMessage}\n`;

    const logStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    logStream.write(logLine, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('CSV log written successfully.');
        }
    });
};

Logger.riderDataPushToUrbanPiper = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/riderDataPushToUrbanPiper.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.categoryArr = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/categoryArr.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.orderPaymentStatus = async function (msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'orderPaymentStatus'

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.orderStatusUpdate = async function (msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'orderStatusUpdate'

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.mloyalInsertBillingData = async function (msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'mloyalInsertBillingData'

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.mloyalBillingDataResponse = async function (msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'mloyalBillingDataResponse'

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.moengageSingleUserNoticicationPush = async function (msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'moengageSingleUserNoticicationPush'

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.mloyalAddPoints = async function (msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'mloyalAddPoints'

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.mloyalAddPointsResponse = async function (msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'mloyalAddPointsResponse'

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.mloyalRemovePoints = async function (msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'mloyalRemovePoints'

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.mloyalRemovePointsResponse = async function (msg) {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(currentDate.getDate()).padStart(2, '0');

    const logfile = 'mloyalRemovePointsResponse'

    const logFileName = `${logfile}_${year}-${month}-${day}.txt`;

    let ccavnueResponceStream = fs.createWriteStream("public/logs/" + logFileName, { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};
Logger.customerSendOtpSms = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/customerSendOtpSms.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.customerSendWPOtpSms = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/customerSendWPOtpSms.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.storeWiseOrderSummary = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/storeWiseOrderSummary.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.errorStoreWiseOrderSummary = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/errorStoreWiseOrderSummary.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.yesterdayStoreWiseOrderSummary = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/yesterdayStoreWiseOrderSummary.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

Logger.errorYesterdyStoreWiseOrderSummary = async function (msg) {
    let ccavnueResponceStream = fs.createWriteStream("public/logs/errorYesterdyStoreWiseOrderSummary.txt", { flags: "a" });
    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${msg}\n`;
    ccavnueResponceStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};
