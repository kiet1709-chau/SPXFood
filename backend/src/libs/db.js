import mongoose from "mongoose";
import User from "../models/User.js";

export const connectDB = async () => {
  try {
    // @ts-ignore
    await mongoose.connect(process.env.MONGODB_CONNECTIONSTRING);
    await User.updateMany(
      { role: { $regex: /^DRIVER$/i }, driverStatus: "BUSY" },
      { $set: { driverStatus: "ONLINE" } },
    );
    console.log("Liên kết CSDL thành công!");
  } catch (error) {
    console.log("Lỗi khi kết nối CSDL:", error);
    process.exit(1);
  }
};
