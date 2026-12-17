const { BrevoClient } = require('@getbrevo/brevo');

const client = new BrevoClient({
    apiKey: process.env.BREVO_API_KEY
});

const sendEmail = async (content) => {
    try {
        const senderEmail = process.env.BREVO_EMAIL || process.env.BREVO_API_EMAIL;
        if (!senderEmail) {
            throw new Error('Missing sender email: set BREVO_EMAIL in the environment.');
        }

        const response = await client.transactionalEmails.sendTransacEmail({
            sender: {
                name: 'PayTeller',
                email: senderEmail
            },

            subject: content.subject,
            htmlContent: content.htmlContent,

            to: [{
                name: content.name,
                email: content.email
            }]
        });

        console.log('Email Sent Successfully: ', response.messageId);

        return response;

    } catch (error) {
        console.log('Failed to Send Email: ', error.message);
        throw error;
    }
};

module.exports = sendEmail;
