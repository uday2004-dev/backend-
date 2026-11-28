
import mongoose from "mongoose";

const twoFactorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    isEnabled: {
      type: Boolean,
      default: false
    },

    method: {
      type: String,
      enum: ["authenticator", "email", "sms"],
      default: null
    },

    secret: {
      type: String,
      select: false,
      default: null
    },

    backupCodes: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

const twoFactorModel = mongoose.model(
  "TwoFactor",
  twoFactorSchema
);

export default twoFactorModel;
