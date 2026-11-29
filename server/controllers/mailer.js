import nodemailer from 'nodemailer';

import { EMAIL, PASSWORD } from '../config.js';

let gmailTransporter = null;

const getGmailTransporter = () => {
  if (!EMAIL || !PASSWORD) {
    throw new Error('Gmail credentials (EMAIL and PASSWORD) are missing in server/.env');
  }

  if (!gmailTransporter) {
    gmailTransporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: EMAIL.trim(),
        pass: String(PASSWORD).replace(/\s+/g, ''),
      },
    });
  }

  return gmailTransporter;
};

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Shared Club Link branded HTML email shell matching website theme:
 * Navy (#000c1a / #011d3f), Gold (#ffdf99 / #e8cb8b), Soft Slate (#e6e8ec)
 */
const buildClubLinkEmailLayout = ({ title, badge, contentHtml, ctaText, ctaUrl, footerNote }) => {
  const safeTitle = escapeHtml(title);
  const safeBadge = badge ? escapeHtml(badge) : '';
  const safeCtaText = ctaText ? escapeHtml(ctaText) : '';
  const safeCtaUrl = ctaUrl ? escapeHtml(ctaUrl) : '';
  const safeFooter = footerNote
    ? escapeHtml(footerNote)
    : 'You received this email because of activity on your Club Link account.';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
</head>
<body style="margin:0; padding:0; background-color:#e6e8ec; font-family:'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#01152d;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#e6e8ec; padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px; background-color:#ffffff; border-radius:20px; overflow:hidden; border:1px solid #b0b9c3; box-shadow:0 12px 32px rgba(0, 12, 26, 0.12);">

          <!-- Top Brand Header -->
          <tr>
            <td style="background:linear-gradient(135deg, #000c1a 0%, #011d3f 100%); background-color:#011d3f; padding:28px 32px; text-align:center; border-bottom:4px solid #ffdf99;">
              <div style="font-size:26px; font-weight:800; letter-spacing:0.5px; color:#ffdf99; line-height:1.2;">
                Club Link
              </div>
              <div style="font-size:11px; font-weight:600; letter-spacing:1.6px; text-transform:uppercase; color:#b0b9c3; margin-top:6px;">
                University Club Management System
              </div>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding:34px 32px 28px 32px;">
              <h1 style="margin:0 0 14px 0; font-size:22px; font-weight:700; color:#011d3f; line-height:1.3;">
                ${safeTitle}
              </h1>

              ${contentHtml}

              ${
                safeCtaText && safeCtaUrl
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:26px;">
                      <tr>
                        <td align="center">
                          <a href="${safeCtaUrl}" target="_blank" style="display:inline-block; background-color:#011d3f; color:#ffdf99; text-decoration:none; font-size:14px; font-weight:700; padding:13px 28px; border-radius:12px; border:1px solid #344a65;">
                            ${safeCtaText}
                          </a>
                        </td>
                      </tr>
                    </table>`
                  : ''
              }
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc; padding:20px 32px; border-top:1px solid #e6e8ec; text-align:center;">
              <p style="margin:0 0 6px 0; font-size:12px; color:#55687e; line-height:1.5;">
                ${safeFooter}
              </p>
              <p style="margin:0; font-size:11px; color:#8a97a7;">
                &copy; ${new Date().getFullYear()} <strong style="color:#011d3f;">Club Link University</strong>. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = getGmailTransporter();
  const info = await transporter.sendMail({
    from: `"Club Link University" <${EMAIL.trim()}>`,
    to,
    subject,
    html,
    ...(text && { text }),
  });
  return { info };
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

    const cleanOtp = String(otp).trim();
    const safeOtp = escapeHtml(cleanOtp);

    const html = buildClubLinkEmailLayout({
      badge: 'Security Verification',
      title: 'Password Reset Verification Code',
      contentHtml: `
        <p style="margin:0 0 18px 0; font-size:14px; color:#344a65; line-height:1.65;">
          We received a request to verify your account or reset your Club Link password. Copy the 6-digit verification code below and paste it on the verification page:
        </p>

        <!-- Copy-Friendly Highlighted OTP Box -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:20px 0;">
          <tr>
            <td align="center" style="background-color:#011d3f; border:2px solid #e8cb8b; border-radius:16px; padding:22px 16px;">
              <div style="font-size:11px; font-weight:700; letter-spacing:1.5px; text-transform:uppercase; color:#b0b9c3; margin-bottom:10px;">
                One-Time Verification Code
              </div>
              <div style="display:inline-block; background-color:#000c1a; border:1px dashed #ffdf99; border-radius:12px; padding:12px 26px; font-family:'Courier New', Courier, monospace; font-size:34px; font-weight:800; letter-spacing:8px; color:#ffdf99; user-select:all; -webkit-user-select:all; -moz-user-select:all;">${safeOtp}</div>
              <div style="font-size:12px; color:#ffe5ad; margin-top:12px; font-weight:500;">
                Tip: Double-click or tap &amp; hold the code above to select and copy it cleanly.
              </div>
            </td>
          </tr>
        </table>

        <div style="background-color:#fffcf5; border:1px solid #ffeabb; border-radius:10px; padding:12px 16px; margin-top:8px;">
          <p style="margin:0; font-size:13px; color:#6b5e40; line-height:1.5;">
            This code will expire in <strong style="color:#011d3f;">5 minutes</strong>. If you did not request a password reset, you can safely ignore this email.
          </p>
        </div>
      `,
      footerNote: 'Never share your verification code with anyone.',
    });

    await sendEmail({
      to: userEmail,
      subject: `${cleanOtp} is your Club Link Verification Code`,
      html,
      text: `Your Club Link verification code is: ${cleanOtp}\n\nThis code will expire in 5 minutes. Paste it on the OTP Verification screen to continue.`,
    });

    return res.status(200).send({
      msg: 'OTP Email sent successfully.',
    });
  } catch (error) {
    console.error('Gmail sendOTPMail error:', error);
    return res.status(500).send({ error: error.message || 'Failed to send email' });
  }
};
