
const nodemailer = require('nodemailer');

const sendEmail = async ({ to, subject, text, html }) => {

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_APP_PASSWORD
        }
    });

    const mailOptions = {
        from: `"Campus Connect" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        text,
        html
    };

    const info = await transporter.sendMail(mailOptions);

    console.log('Email sent:', info.messageId);

    return info;
};

module.exports = sendEmail;
