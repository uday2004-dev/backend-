import express from "express";

import { sendOtp, verifyOtp } from "../controllers/otpController.js";
import { authUser } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/send", authUser, sendOtp);
router.post("/verify", authUser, verifyOtp);

export default router;
