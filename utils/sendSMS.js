// Abhi dev me OTP terminal me print hota hai.
// Real SMS ke liye yahan Twilio / MSG91 jaisi service ka code lagega.
export const sendSms = async ({ to, text }) => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("SMS provider is not configured");
  }

  console.log(`[DEV SMS] to: ${to} | ${text}`);
};