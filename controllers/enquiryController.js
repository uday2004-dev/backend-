// import { enquiryModel } from "../model/enquiryModel.js";
// import { sendEmail } from "../utils/sendEmail.js";

// export const createEnquiry = async (req, res) => {
//   try {
//     const { name, email, phone, subject, message } = req.body;

//     if (!name || !email || !phone || !subject || !message) {
//       return res.status(400).json({
//         success: false,
//         message: "All fields are required",
//       });
//     }

//     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

//     if (!emailRegex.test(email)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid email address",
//       });
//     }

//     // Save enquiry in database
//     const enquiry = await enquiryModel.create({
//       name,
//       email,
//       phone,
//       subject,
//       message,
//     });

//     // Send email notification
//     try {
//       await sendEmail({ name, email, phone, subject, message });
//     } catch (emailError) {
//       console.error("Email error:", emailError.message);
//     }

//     return res.status(201).json({
//       success: true,
//       message: "Enquiry submitted successfully",
//       enquiry,
//     });

//   } catch (error) {
//     console.error(error);

//     return res.status(500).json({
//       success: false,
//       message: "Internal server error",
//     });
//   }
// };



import { enquiryModel } from "../model/enquiryModel.js";
import { sendEmail } from "../utils/sendEmail.js";

export const createEnquiry = async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    // Validate required fields
    if (!name || !email || !phone || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    // Save enquiry in MongoDB
    const enquiry = await enquiryModel.create({
      name,
      email,
      phone,
      subject,
      message,
    });

    // Send email notification
    try {
      await sendEmail({
        to: process.env.RECEIVER_EMAIL,

        subject: `New Enquiry from ${name}`,

        text: `
New Enquiry Received

Name: ${name}
Email: ${email}
Phone: ${phone}
Subject: ${subject}
Message: ${message}
        `,

        html: `
          <h2>New Enquiry Received</h2>

          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Phone:</strong> ${phone}</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <p><strong>Message:</strong> ${message}</p>
        `,
      });

      console.log("Enquiry notification email processed");

    } catch (emailError) {
      console.error("Email error:", emailError.message);
    }

    // Success response
    return res.status(201).json({
      success: true,
      message: "Enquiry submitted successfully",
      enquiry,
    });

  } catch (error) {
    console.error("Enquiry Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
