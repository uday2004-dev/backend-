import mongoose from "mongoose";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL);

    console.log("Database connected");
    console.log("DB Name:", mongoose.connection.db.databaseName);
  } catch (error) {
    console.log("DB connection failed:", error.message);
    process.exit(1);
  }
};

export default connectDB;
