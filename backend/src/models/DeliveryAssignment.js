import mongoose from "mongoose";

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: "" },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false },
);

const coordsSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false },
);

const deliveryAssignmentSchema = new mongoose.Schema(
  {
    orderCode: { type: String, required: true, unique: true, index: true },
    driverId: { type: String, default: "DRV01", index: true },
    driverUserId: { type: String, default: "" },
    driverName: { type: String, default: "Trần Văn Tài" },
    driverAvatar: { type: String, default: "" },
    driverPhone: { type: String, default: "0912345678" },
    vehiclePlate: { type: String, default: "59X1-123.45" },
    vehicleType: { type: String, default: "Xe máy" },

    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    pickupAddress: { type: String, required: true },
    dropoffAddress: { type: String, required: true },

    // Tọa độ mặc định khu vực TP.HCM để vẽ bản đồ chỉ đường ngay
    driverCoords: {
      type: coordsSchema,
      default: () => ({ lat: 10.7769, lng: 106.7009 }),
    },
    pickupCoords: {
      type: coordsSchema,
      default: () => ({ lat: 10.7815, lng: 106.7048 }),
    },
    dropoffCoords: {
      type: coordsSchema,
      default: () => ({ lat: 10.7721, lng: 106.6918 }),
    },

    itemsSummary: { type: String, default: "" },
    codAmount: { type: Number, default: 0 },
    paymentMethod: {
      type: String,
      enum: ["CASH", "ONLINE_PAID"],
      default: "CASH",
    },
    isPaid: { type: Boolean, default: false },
    paidAt: { type: Date, default: null },

    // Các trạng thái hỗ trợ đủ luồng nhận đơn -> lấy hàng -> giao -> hoàn trả / thất bại
    status: {
      type: String,
      enum: [
        "PENDING", // Đơn mới chờ tài xế nhận
        "ASSIGNED", // Đã nhận/phân công, đang tới quán lấy hàng
        "READY_FOR_PICKUP", // Quán đã báo sẵn sàng
        "PICKED_UP", // Đã lấy hàng tại quán
        "DELIVERING", // Đang giao tới khách
        "DELIVERED", // Giao thành công
        "FAILED", // Giao không thành công (chờ hoàn trả)
        "RETURNING", // Đang hoàn trả đơn về quán
        "RETURNED", // Đã hoàn trả xong về quán
        "CANCELLED", // Đã hủy
      ],
      default: "PENDING",
    },

    failureReason: { type: String, default: "" },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model("DeliveryAssignment", deliveryAssignmentSchema);
