import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import rateLimit from "express-rate-limit";
import connectDB from "./config/db.js";
import userRoutes from "./routes/userRoutes.js";
import otpRoutes from "./routes/otpRoutes.js";
import enquiryRoutes from "./routes/enquiryRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Render/Railway jaise host ke peeche secure cookie ke liye zaroori
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(
  cors({
    origin: [
      "http://localhost:5173",
 
    ],
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Brute force se bachne ke liye rate limit
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts, try again later" },
});

app.get("/", (req, res) => {
  res.send("Server is running");
});

app.use("/api/auth", authLimiter, userRoutes);
app.use("/api/otp", authLimiter, otpRoutes);
app.use("/api/enquiry", enquiryRoutes);

// Pehle DB connect hoga, phir server start
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log("SMTP_HOST:", process.env.SMTP_HOST ? "set" : "missing");
    console.log("Receiver:", process.env.RECEIVER_EMAIL);
  });
});



// POST	/api/auth/register             name, email, password, phoneNumber (optional)
// POST	/api/auth/login                identifier, password
// POST	/api/auth/login/verify
// POST	/api/auth/login/resend-otp
// GET	/api/auth/me
// POST	/api/auth/logout
// POST	/api/otp/send
// POST	/api/otp/verify                 otp
// POST http://localhost:3000/api/enquiry/create.  name,email,phone,subject,message



