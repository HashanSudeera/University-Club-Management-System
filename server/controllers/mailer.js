import nodemailer from 'nodemailer';
import Mailgen from 'mailgen';

import { EMAIL, PASSWORD } from '../config.js';

const MailGenerator = new Mailgen({
  theme: 'default',
  product: {
    name: 'ClubLink University',
    link: 'https://mailgen.js/',
  },
});

const isCustomSmtpOrGmail = () =>
  Boolean(process.env.SMTP_HOST) ||
  Boolean(EMAIL && EMAIL.toLowerCase().endsWith('@gmail.com'));

const createPrimaryTransporter = () => {
  if (!EMAIL || !PASSWORD) return null;

  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: EMAIL, pass: PASSWORD },
    });
  }

  if (EMAIL.toLowerCase().endsWith('@gmail.com')) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user: EMAIL, pass: PASSWORD },
    });
  }

  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: { user: EMAIL, pass: PASSWORD },
  });
};

let cachedFallbackTransporter = null;
let cachedFallbackUser = null;

const getFallbackEtherealTransporter = async () => {
  if (cachedFallbackTransporter && cachedFallbackUser) {
    return { transporter: cachedFallbackTransporter, from: cachedFallbackUser };
  }

  const testAccount = await nodemailer.createTestAccount();
  cachedFallbackUser = testAccount.user;
  cachedFallbackTransporter = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });

  console.info(`Ethereal fallback account created: ${testAccount.user}`);
  return { transporter: cachedFallbackTransporter, from: cachedFallbackUser };
};

const sendEmail = async ({ to, subject, html }) => {
  const primary = createPrimaryTransporter();

  if (primary) {
    try {
      const info = await primary.sendMail({ from: EMAIL, to, subject, html });
      const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
      if (previewUrl) console.info('Email preview URL:', previewUrl);
      return { info, previewUrl };
    } catch (error) {
      // Recover automatically when stored Ethereal test credentials have expired (535 EAUTH)
      if (error?.code === 'EAUTH' && !isCustomSmtpOrGmail()) {
        console.warn(
          'Configured Ethereal credentials failed authentication; generating a fresh Ethereal test account.'
        );
      } else {
        throw error;
      }
    }
  }

  const { transporter: fallback, from } = await getFallbackEtherealTransporter();
  const info = await fallback.sendMail({ from, to, subject, html });
  const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
  if (previewUrl) console.info('Email preview URL:', previewUrl);
  return { info, previewUrl };
};

/** POST: http://localhost:4000/api/auth/registermail
 * @param: {
  "username" : "example123",
  "userEmail" : "student@univ.ac.lk"
}
*/
export const registerMail = async (req, res) => {
  try {
    const { username, userEmail } = req.body || {};
    if (!userEmail) {
      return res.status(400).json({ error: 'userEmail is required' });
    }

    const emailBody = MailGenerator.generate({
      body: {
        name: username || 'User',
        intro: [
          'Welcome to the ClubLink University System! We are very excited to have you on board.',
          'Your account has been successfully created. You can now explore university clubs, manage your memberships, and stay updated on the latest events.',
        ],
        action: {
          instructions: 'To get started, please click the button below to log into your account:',
          button: {
            color: '#011d3f',
            text: 'Login to your account',
            link: 'http://localhost:5173/login',
          },
        },
        outro: 'If you have any questions or need assistance, feel free to reply directly to this email.',
      },
    });

    const { previewUrl } = await sendEmail({
      to: userEmail,
      subject: 'Registration Successful',
      html: emailBody,
    });

    return res.status(200).send({
      msg: 'You should receive an email from us.',
      ...(previewUrl && { previewUrl }),
    });
  } catch (error) {
    console.error('Email error:', error);
    return res.status(500).send({ error: error.message || 'Failed to send email' });
  }
};

/** POST: http://localhost:4000/api/auth/sendOTPMail
 * @param: {
  "userEmail" : "student@univ.ac.lk",
  "otp" : "123456"
}
*/
export const sendOTPMail = async (req, res) => {
  try {
    const { userEmail, otp } = req.body || {};
    if (!userEmail || !otp) {
      return res.status(400).json({ error: 'userEmail and otp are required' });
    }

    const emailBody = MailGenerator.generate({
      body: {
        name: 'User',
        intro: 'We received a request to verify your account or reset your password.',
        dictionary: {
          'Verification Code': otp,
        },
        outro: 'This code will expire in **5 minutes**. If you did not request this, you can safely ignore this email.',
      },
    });

    const { previewUrl } = await sendEmail({
      to: userEmail,
      subject: 'Password Reset OTP',
      html: emailBody,
    });

    return res.status(200).send({
      msg: 'OTP Email sent successfully.',
      ...(previewUrl && { previewUrl }),
    });
  } catch (error) {
    console.error('Email error:', error);
    return res.status(500).send({ error: error.message || 'Failed to send email' });
  }
};


