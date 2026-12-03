import { randomBytes } from "node:crypto"
import nodemailer from "nodemailer"

const smtpPort = Number.parseInt(process.env.SMTP_PORT || "587", 10)

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: smtpPort,
  secure: process.env.SMTP_SECURE === "true" || smtpPort === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export async function verifyEmailConfig(): Promise<boolean> {
  await transporter.verify()
  return true
}

export function generateVerificationToken(): string {
  return randomBytes(32).toString("hex")
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }

    return entities[character]
  })
}

export async function sendVerificationEmail(
  email: string,
  name: string,
  verificationToken: string,
) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error(
      "SMTP credentials are not configured. Set SMTP_USER and SMTP_PASS in the environment.",
    )
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  const verificationUrl = new URL("/verify-email", appUrl)
  verificationUrl.searchParams.set("token", verificationToken)
  const safeName = escapeHtml(name)
  const url = verificationUrl.toString()
  const logoUrl = new URL("/swagat-logo.png", appUrl).toString()

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Welcome to Swagat at Rada</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f3e8d6;font-family:Arial,Helvetica,sans-serif;color:#2a0d09;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">One quick step before you join us at the table.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3e8d6;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background-color:#fffdf8;border:1px solid #d8c8a9;">
            <tr>
              <td align="center" style="background-color:#370a06;padding:34px 24px 28px;">
                <img src="${logoUrl}" width="88" height="88" alt="Swagat at Rada" style="display:block;width:88px;height:88px;object-fit:contain;margin:0 auto 16px;">
                <p style="margin:0;color:#c7ad78;font-size:11px;letter-spacing:3px;text-transform:uppercase;">Indian Kitchen &amp; Dining Room</p>
                <h1 style="margin:12px 0 0;color:#f3e8d6;font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:normal;">Welcome to Swagat</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:38px 42px 22px;">
                <p style="margin:0 0 12px;color:#9b552d;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">A table set for you</p>
                <h2 style="margin:0 0 18px;color:#370a06;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:normal;">Namaste, ${safeName}.</h2>
                <p style="margin:0 0 14px;color:#57443b;font-size:15px;line-height:1.75;">Thank you for creating an account with Swagat at Rada. Please verify your email address to complete your registration.</p>
                <p style="margin:0 0 26px;color:#57443b;font-size:15px;line-height:1.75;">This link is valid for 24 hours.</p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 28px;">
                  <tr>
                    <td align="center" bgcolor="#370a06" style="border:1px solid #c7ad78;">
                      <a href="${url}" style="display:inline-block;padding:15px 28px;color:#f3e8d6;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-decoration:none;text-transform:uppercase;">Verify email address</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 8px;color:#806c5e;font-size:12px;line-height:1.6;">If the button doesn’t work, copy and paste this link into your browser:</p>
                <p style="margin:0;word-break:break-all;color:#9b552d;font-size:12px;line-height:1.6;"><a href="${url}" style="color:#9b552d;">${url}</a></p>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 42px 30px;border-top:1px solid #eadfce;">
                <p style="margin:0 0 8px;color:#806c5e;font-size:12px;line-height:1.6;">If you didn’t create this account, you can safely ignore this email.</p>
                <p style="margin:0;color:#9b552d;font-family:Georgia,'Times New Roman',serif;font-size:14px;">We look forward to welcoming you.</p>
                <p style="margin:16px 0 0;color:#9b8b7c;font-size:11px;letter-spacing:1px;text-transform:uppercase;">105 Rada Street · Legazpi Village · Makati</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = `Welcome to Swagat at Rada, ${name}!

Thank you for creating an account. Verify your email address using this link:
${url}

This link is valid for 24 hours. If you did not create an account, you can ignore this email.

Swagat at Rada
105 Rada Street, Legazpi Village, Makati`

  try {
    const info = await transporter.sendMail({
      from:
        process.env.SMTP_FROM ||
        `"Swagat at Rada" <${process.env.SMTP_USER}>`,
      to: email,
      subject: "Welcome to Swagat at Rada — verify your email",
      text,
      html,
    })

    return { success: true, messageId: info.messageId }
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes("Invalid login") || error.message.includes("EAUTH")) {
        throw new Error("Email authentication failed. Check the SMTP credentials.")
      }

      if (error.message.includes("ECONNREFUSED")) {
        throw new Error("Cannot connect to the configured SMTP server.")
      }
    }

    throw error
  }
}
