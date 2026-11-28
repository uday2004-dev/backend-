// import userModel from "../model/userModel.js";
// import bcrypt from "bcryptjs";
// import jwt from "jsonwebtoken";

// const isProd = process.env.NODE_ENV === "production";

// const cookieOptions = {
//   httpOnly: true,
//   secure: isProd,
//   sameSite: isProd ? "none" : "lax",
//   maxAge: 7 * 24 * 60 * 60 * 1000,
// };

// const generateToken = (userId) => {
//   return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
//     expiresIn: "7d",
//   });
// };

// // Register
// export const register = async (req, res) => {
//   try {
//     const { name, email, password, phoneNumber } = req.body;

//     if (!name || !email || !password) {
//       return res.status(400).json({
//         success: false,
//         message: "Name, email and password are required",
//       });
//     }

//     // Hash karne se pehle length check (hash hamesha 60 char ka hota hai)
//     if (password.length < 8) {
//       return res.status(400).json({
//         success: false,
//         message: "Password must be at least 8 characters",
//       });
//     }

//     const normalizedEmail = email.trim().toLowerCase();

//     const existingUser = await userModel.findOne({ email: normalizedEmail });
//     if (existingUser) {
//       return res.status(409).json({
//         success: false,
//         message: "Email already registered",
//       });
//     }

//     const cleanPhone = phoneNumber?.trim() || undefined;

//     if (cleanPhone) {
//       const existingPhone = await userModel.findOne({
//         phoneNumber: cleanPhone,
//       });

//       if (existingPhone) {
//         return res.status(409).json({
//           success: false,
//           message: "Phone number already registered",
//         });
//       }
//     }

//     const hashedPassword = await bcrypt.hash(password, 12);

//     const user = await userModel.create({
//       name,
//       email: normalizedEmail,
//       password: hashedPassword,
//       phoneNumber: cleanPhone,
//     });

//     res.cookie("token", generateToken(user._id), cookieOptions);

//     return res.status(201).json({
//       success: true,
//       message: "Registration successful",
//       user: {
//         id: user._id,
//         name: user.name,
//         email: user.email,
//         phoneNumber: user.phoneNumber,
//         role: user.role,
//         isEmailVerified: user.isEmailVerified,
//       },
//     });
//   } catch (error) {
//     console.error("Register Error:", error);

//     if (error.code === 11000) {
//       return res.status(409).json({
//         success: false,
//         message: "Email or phone number already exists",
//       });
//     }

//     return res.status(500).json({
//       success: false,
//       message: "Internal server error",
//     });
//   }
// };

// // Login
// export const login = async (req, res) => {
//   try {
//     const { identifier, password } = req.body;

//     if (!identifier || !password) {
//       return res.status(400).json({
//         success: false,
//         message: "Email/Phone and password are required",
//       });
//     }

//     const value = identifier.trim();

//     const user = await userModel
//       .findOne({
//         $or: [{ email: value.toLowerCase() }, { phoneNumber: value }],
//       })
//       .select("+password");

//     if (!user) {
//       return res.status(401).json({
//         success: false,
//         message: "Invalid credentials",
//       });
//     }

//     if (!user.isActive) {
//       return res.status(403).json({
//         success: false,
//         message: "Your account has been disabled",
//       });
//     }

//     const isPasswordValid = await bcrypt.compare(password, user.password);

//     if (!isPasswordValid) {
//       return res.status(401).json({
//         success: false,
//         message: "Invalid credentials",
//       });
//     }

//     user.lastLogin = new Date();
//     await user.save();

//     res.cookie("token", generateToken(user._id), cookieOptions);

//     return res.status(200).json({
//       success: true,
//       message: "Login successful",
//       user: {
//         id: user._id,
//         name: user.name,
//         email: user.email,
//         phoneNumber: user.phoneNumber,
//         role: user.role,
//         isEmailVerified: user.isEmailVerified,
//       },
//     });
//   } catch (error) {
//     console.error("Login Error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Internal server error",
//     });
//   }
// };

// // Logout
// export const logout = async (req, res) => {
//   try {
//     res.clearCookie("token", {
//       httpOnly: true,
//       secure: isProd,
//       sameSite: isProd ? "none" : "lax",
//     });

//     return res.status(200).json({
//       success: true,
//       message: "Logout successful",
//     });
//   } catch (error) {
//     console.error("Logout Error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Internal server error",
//     });
//   }
// };

// // Current user (login check ke liye)
// export const me = (req, res) => {
//   const user = req.user;

//   return res.status(200).json({
//     success: true,
//     user: {
//       id: user._id,
//       name: user.name,
//       email: user.email,
//       phoneNumber: user.phoneNumber,
//       role: user.role,
//       isEmailVerified: user.isEmailVerified,
//     },
//   });
// };



import userModel from "../model/userModel.js";
import otpModel from "../model/OTPModel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { generateOtp, hashOtp, compareOtp } from "./otpController.js";
import { sendEmail } from "../utils/sendEmail.js";
import { sendSms } from "../utils/sendSms.js";

const isProd = process.env.NODE_ENV === "production";

const baseCookie = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
};

// Asli login cookie (7 din)
const cookieOptions = { ...baseCookie, maxAge: 7 * 24 * 60 * 60 * 1000 };

// OTP step ke beech ki chhoti cookie (10 min)
const loginCookieOptions = { ...baseCookie, maxAge: 10 * 60 * 1000 };

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

// Sirf OTP step ke liye chhota token
const generateLoginToken = (userId, channel) => {
  return jwt.sign(
    { id: userId, channel, purpose: "login-otp" },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  );
};

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phoneNumber: user.phoneNumber,
  role: user.role,
  isEmailVerified: user.isEmailVerified,
  isPhoneVerified: user.isPhoneVerified,
});

// OTP banao, DB me hash save karo, email ya SMS bhejo
const issueLoginOtp = async (user, channel) => {
  await otpModel.deleteMany({ userId: user._id, purpose: "login" });

  const otp = generateOtp();

  await otpModel.create({
    userId: user._id,
    channel,
    purpose: "login",
    otpHash: hashOtp(otp),
    expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
  });

  const text = `Your login OTP is ${otp}. It expires in 10 minutes.`;

  if (channel === "email") {
    await sendEmail({ to: user.email, subject: "Your login code", text });
  } else {
    await sendSms({ to: user.phoneNumber, text });
  }
};

// loginToken cookie padho aur check karo
const readLoginToken = (req) => {
  const token = req.cookies?.loginToken;
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.purpose !== "login-otp") return null;
    return decoded;
  } catch {
    return null;
  }
};

// Register
export const register = async (req, res) => {
  try {
    const { name, email, password, phoneNumber } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await userModel.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const cleanPhone = phoneNumber?.trim() || undefined;

    if (cleanPhone) {
      const existingPhone = await userModel.findOne({
        phoneNumber: cleanPhone,
      });

      if (existingPhone) {
        return res.status(409).json({
          success: false,
          message: "Phone number already registered",
        });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await userModel.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      phoneNumber: cleanPhone,
    });

    res.cookie("token", generateToken(user._id), cookieOptions);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Register Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email or phone number already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Login STEP 1: email/phone + password check, phir OTP bhejo
export const login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: "Email/Phone and password are required",
      });
    }

    const value = identifier.trim();

    const user = await userModel
      .findOne({
        $or: [{ email: value.toLowerCase() }, { phoneNumber: value }],
      })
      .select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been disabled",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // Email se login kiya to email pe OTP, phone se kiya to phone pe OTP
    const channel = value.toLowerCase() === user.email ? "email" : "phone";

    await issueLoginOtp(user, channel);

    // Asli token abhi nahi, sirf OTP step ka chhota token
    res.cookie("loginToken", generateLoginToken(user._id, channel), loginCookieOptions);

    return res.status(200).json({
      success: true,
      otpRequired: true,
      channel,
      message: `OTP sent to your ${channel}`,
    });
  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Login STEP 2: OTP verify karo, tab asli cookie milegi
export const verifyLoginOtp = async (req, res) => {
  try {
    const { otp } = req.body;

    if (!otp) {
      return res.status(400).json({
        success: false,
        message: "OTP is required",
      });
    }

    const session = readLoginToken(req);

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Login session expired. Please login again",
      });
    }

    const record = await otpModel
      .findOne({ userId: session.id, purpose: "login", verifiedAt: null })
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
        message: "Too many wrong attempts. Please login again",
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

    // OTP sahi: login complete. Jis jagah OTP gaya wo verify maan lo
    const verifiedField =
      record.channel === "email"
        ? { isEmailVerified: true }
        : { isPhoneVerified: true };

    const user = await userModel.findByIdAndUpdate(
      session.id,
      { $set: { lastLogin: new Date(), ...verifiedField } },
      { returnDocument: "after" }
    );

    if (!user || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account not available",
      });
    }

    await otpModel.deleteMany({ userId: user._id, purpose: "login" });

    res.clearCookie("loginToken", baseCookie);
    res.cookie("token", generateToken(user._id), cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Verify Login OTP Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// OTP dobara bhejo
export const resendLoginOtp = async (req, res) => {
  try {
    const session = readLoginToken(req);

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Login session expired. Please login again",
      });
    }

    const last = await otpModel
      .findOne({ userId: session.id, purpose: "login" })
      .sort({ createdAt: -1 });

    if (last && Date.now() - last.createdAt.getTime() < RESEND_COOLDOWN_MS) {
      return res.status(429).json({
        success: false,
        message: "Please wait a minute before requesting another OTP",
      });
    }

    const user = await userModel.findById(session.id);

    if (!user || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account not available",
      });
    }

    await issueLoginOtp(user, session.channel);

    return res.status(200).json({
      success: true,
      message: `OTP sent to your ${session.channel}`,
    });
  } catch (error) {
    console.error("Resend OTP Error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not send OTP",
    });
  }
};

// Logout
export const logout = async (req, res) => {
  try {
    res.clearCookie("token", baseCookie);
    res.clearCookie("loginToken", baseCookie);

    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    console.error("Logout Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Current user
export const me = (req, res) => {
  return res.status(200).json({
    success: true,
    user: publicUser(req.user),
  });
};