

// import nodemailer from "nodemailer";

// let transporter;

// const getTransporter = () => {
//   if (!process.env.SMTP_HOST) return null;

//   if (!transporter) {
//     const port = Number(process.env.SMTP_PORT) || 587;

//     transporter = nodemailer.createTransport({
//       host: process.env.SMTP_HOST,
//       port,
//       secure: port === 465,
//       auth: {
//         user: process.env.SMTP_USER,
//         pass: process.env.SMTP_PASS,
//       },
//     });
//   }

//   return transporter;
// };

// export const sendEmail = async ({ to, subject, text }) => {
//   const t = getTransporter();

//   if (!t) {
//     if (process.env.NODE_ENV === "production") {
//       throw new Error("SMTP is not configured");
//     }
//     console.log(`[DEV EMAIL] to: ${to} | ${subject} | ${text}`);
//     return;
//   }

//   console.log("Sending email via", process.env.SMTP_HOST, "as", process.env.SMTP_USER);

//   try {
//     const info = await t.sendMail({
//       from: process.env.EMAIL_FROM || process.env.SMTP_USER,
//       to,
//       subject,
//       text,
//     });
//     console.log("Email sent. accepted:", info.accepted, "| response:", info.response);
//   } catch (err) {
//     console.error("Email FAILED:", err.message);
//     throw err;
//   }
// };



import nodemailer from "nodemailer";

let transporter;

const getTransporter = () => {
  if (!process.env.SMTP_HOST) return null;

  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;

    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return transporter;
};

export const sendEmail = async ({ to, subject, text, html }) => {
  const t = getTransporter();

  if (!t) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP is not configured");
    }

    console.log(`[DEV EMAIL] to: ${to} | ${subject} | ${text}`);
    return;
  }

  console.log(
    "Sending email via",
    process.env.SMTP_HOST,
    "as",
    process.env.SMTP_USER
  );

  try {
    const info = await t.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
      replyTo: process.env.SMTP_USER,
    });

    console.log(
      "Email sent. accepted:",
      info.accepted,
      "| response:",
      info.response
    );
  } catch (err) {
    console.error("Email FAILED:", err.message);
    throw err;
  }
};
