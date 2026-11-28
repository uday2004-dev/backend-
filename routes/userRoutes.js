// import express from "express";

// import {
//   register,
//   login,
//   logout,
//   me,
// } from "../controllers/userAuthController.js";
// import { authUser } from "../middleware/authMiddleware.js";

// const router = express.Router();

// router.post("/register", register);
// router.post("/login", login);
// router.post("/logout", logout);
// router.get("/me", authUser, me);

// export default router;

import express from "express";

import {
  register,
  login,
  verifyLoginOtp,
  resendLoginOtp,
  logout,
  me,
} from "../controllers/userAuthController.js";
import { authUser } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);

// Login 2 step me: pehle password, phir OTP
router.post("/login", login);
router.post("/login/verify", verifyLoginOtp);
router.post("/login/resend-otp", resendLoginOtp);

router.post("/logout", logout);
router.get("/me", authUser, me);

export default router;