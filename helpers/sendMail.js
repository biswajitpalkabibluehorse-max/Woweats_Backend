const nodemailer = require("nodemailer");
const dotenv = require('dotenv');
dotenv.config();

const transporter = nodemailer.createTransport({
  host: "mail.wowmomo.com",
  port: 587,
  secure: false, // Use `true` for port 465, `false` for all other ports
  auth: {
    user: 'appsupport@wowmomo.com',
    pass: 'Wow5299@$#',
  },
});

//  const transporter = nodemailer.createTransport({
//         service: "Gmail",
//         host: "smtp.gmail.com",
//         port: 465,
//         secure: true,
//         auth: {
//             user: 'kumareshsasmal97@gmail.com',
//             pass: 'uujczsadyiocquba'
//         }
//     });
// async function sendEmail(sender, recipients, subject, textBody, htmlBody) {
//   try {
//     const info = await transporter.sendMail({
//       from: sender,
//       to: recipients,
//       subject: subject,
//       text: textBody,
//       html: htmlBody,
//     });

//     console.log("Message sent: %s", info.messageId);
//     console.log(info);
//     return info;
//   } catch (error) {
//     console.error("Error occurred while sending email:", error);
//     throw error;
//   }
// }
async function sendEmail(senderName, senderEmail, recipients, bccRecipients, subject, textBody, htmlBody, attachments = []) {
  try {
    if (bccRecipients) {
      const info = await transporter.sendMail({
        from: `"${senderName}" <${senderEmail}>`,  // Format the sender with name and email
        to: recipients,
        bcc: bccRecipients,
        subject: subject,
        text: textBody,
        html: htmlBody,
        attachments: attachments
      });
      return info;
    } else {
      const info = await transporter.sendMail({
        from: `"${senderName}" <${senderEmail}>`,  // Format the sender with name and email
        to: recipients,
        subject: subject,
        text: textBody,
        html: htmlBody,
        attachments: attachments
      });
      return info;
    }
  } catch (error) {
    console.error("Error occurred while sending email:", error);
    throw error;
  }
}

module.exports = sendEmail;