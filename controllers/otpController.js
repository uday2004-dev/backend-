import crypto from "crypto";
import otpModel from "../model/OTPModel.js";
import userModel from "../model/userModel.js";
import { sendEmail } from "../utils/sendEmail.js";

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minute
const RESEND_COOLDOWN_MS = 60 * 1000; // 1 minute
const MAX_ATTEMPTS = 5;

export const generateOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

export const hashOtp = (otp) => {
  return crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(otp)
    .digest("hex");
};

export const compareOtp = (otp, hashedOtp) => {
  const newHash = hashOtp(otp);

  const original = Buffer.from(hashedOtp, "hex");
  const incoming = Buffer.from(newHash, "hex");

  return (
    original.length === incoming.length &&
    crypto.timingSafeEqual(original, incoming)
  );
};

const PURPOSE = "email-verification";
const CHANNEL = "email";

// POST /api/otp/send  (login zaroori)
export const sendOtp = async (req, res) => {
  try {
    const user = req.user;

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: "Email is already verified",
      });
    }

    // Resend cooldown
    const last = await otpModel
      .findOne({ userId: user._id, purpose: PURPOSE, channel: CHANNEL })
      .sort({ createdAt: -1 });

    if (last && Date.now() - last.createdAt.getTime() < RESEND_COOLDOWN_MS) {
      return res.status(429).json({
        success: false,
        message: "Please wait a minute before requesting another OTP",
      });
    }

    // Purane OTP hata do
    await otpModel.deleteMany({
      userId: user._id,
      purpose: PURPOSE,
      channel: CHANNEL,
    });

    const otp = generateOtp();

    await otpModel.create({
      userId: user._id,
      channel: CHANNEL,
      purpose: PURPOSE,
      otpHash: hashOtp(otp),
      expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
    });

    await sendEmail({
      to: user.email,
      subject: "Your verification code",
      text: `Your OTP is ${otp}. It expires in 10 minutes.`,
    });

    return res.status(200).json({
      success: true,
      message: "OTP sent to your email",
    });
  } catch (error) {
    console.error("Send OTP Error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not send OTP",
    });
  }
};

// POST /api/otp/verify  (login zaroori)  body: { otp }
export const verifyOtp = async (req, res) => {
  try {
    const user = req.user;
    const { otp } = req.body;

    if (!otp) {
      return res.status(400).json({
        success: false,
        message: "OTP is required",
      });
    }

    const record = await otpModel
      .findOne({
        userId: user._id,
        purpose: PURPOSE,
        channel: CHANNEL,
        verifiedAt: null,
      })
      .sort({ createdAt: -1 })
      .select("+otpHash");

    if (!record || record.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: "OTP expired or not found. Request a new one",
      });
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      await otpModel.deleteOne({ _id: record._id });

      return res.status(429).json({
        success: false,
        message: "Too many wrong attempts. Request a new OTP",
      });
    }

    if (!compareOtp(String(otp).trim(), record.otpHash)) {
      record.attempts += 1;
      await record.save();

      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    await userModel.updateOne({ _id: user._id }, { isEmailVerified: true });
    await otpModel.deleteMany({
      userId: user._id,
      purpose: PURPOSE,
      channel: CHANNEL,
    });

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
    });
  } catch (error) {
    console.error("Verify OTP Error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not verify OTP",
    });
  }
};
