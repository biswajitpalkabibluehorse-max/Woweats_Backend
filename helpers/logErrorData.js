const fs = require("fs");
const path = require("path");
const { format } = require("date-fns");
var Logger = (exports.Logger = {});


const errorInformationLog = async (msg, functionName) => {
    const currentDate = format(new Date(), 'yyyy-MM-dd');
    const logDirectory = 'public/logs/' + currentDate;

    if (!fs.existsSync(logDirectory)) {
        fs.mkdirSync(logDirectory, { recursive: true });
    }
    const logFilePath = `${logDirectory}/error.log`;
    let errorStream = fs.createWriteStream(logFilePath, { flags: "a" });

    const message = `${format(new Date(), 'yyyy-MM-dd HH:mm:ss')} : ${functionName} --- ${msg}\n`;

    errorStream.write(message, (error) => {
        if (error) {
            console.error('Error writing log:', error);
        } else {
            console.log('Log written successfully.');
        }
    });
};

module.exports = { errorInformationLog }

