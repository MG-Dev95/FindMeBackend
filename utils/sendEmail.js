const nodemailer = require("nodemailer");

const sendEmail = async (email, subject, text) => {
  try {
    console.log("[EMAIL] Starte E-Mail-Versand...");

    const transporter = nodemailer.createTransport({
      host: process.env.HOST,
      port: Number(process.env.EMAIL_PORT || 587),
      secure: process.env.SECURE === "true",
      requireTLS: process.env.SECURE !== "true",
      auth: {
        user: process.env.USER,
        pass: process.env.PASS,
      },
    });

    const info = await transporter.sendMail({
      from: process.env.USER,
      to: email,
      subject,
      text,
    });

    console.log("[EMAIL] Erfolgreich versendet:", info.messageId);

    return info;
  } catch (error) {
    console.error("[EMAIL] Versand fehlgeschlagen:", error.message);
    throw error;
  }
};

module.exports = sendEmail;
