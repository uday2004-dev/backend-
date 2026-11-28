
import mongoose from "mongoose";

const otpSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        channel: {
            type: String,
            enum: ["email", "phone"],
            required: true
        },

        purpose: {
            type: String,
            enum: [
                "email-verification",
                "phone-verification",
                "login",
                "password-reset"
            ],
            required: true
        },

        otpHash: {
            type: String,
            required: true,
            select: false
        },

        expiresAt: {
            type: Date,
            required: true
        },

        attempts: {
            type: Number,
            default: 0
        },

        verifiedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Automatically delete expired OTP documents
otpSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const otpModel = mongoose.model("OTP", otpSchema);

export default otpModel;
