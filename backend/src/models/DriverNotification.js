import mongoose from "mongoose";

const driverNotificationSchema = new mongoose.Schema(
  {
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    eventKey: { type: String, required: true, unique: true },
    orderCode: { type: String, required: true },
    status: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    readAt: { type: Date, default: null },
    eventAt: { type: Date, required: true },
  },
  { timestamps: true },
);

driverNotificationSchema.index({ driverId: 1, eventAt: -1 });

export default mongoose.model("DriverNotification", driverNotificationSchema);
