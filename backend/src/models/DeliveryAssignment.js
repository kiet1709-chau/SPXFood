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
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, unique: true, index: true },
    orderCode: { type: String, required: true, index: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    customerName: { type: String, default: "" },
    customerPhone: { type: String, default: "" },
    pickupAddress: { type: String, default: "" },
    dropoffAddress: { type: String, default: "" },

    driverCoords: { type: coordsSchema, default: null },
    pickupCoords: { type: coordsSchema, default: null },
    dropoffCoords: { type: coordsSchema, default: null },

    itemsSummary: { type: String, default: "" },
    codAmount: { type: Number, default: 0 },
    paymentMethod: { type: String, enum: ["COD"], default: "COD" },
    isPaid: { type: Boolean, default: false },
    paidAt: { type: Date, default: null },

    status: {
      type: String,
      enum: [
        "ASSIGNED",
        "PICKED_UP",
        "DELIVERING",
        "DELIVERED",
        "FAILED",
        "RETURNING",
        "RETURNED",
        "CANCELLED",
      ],
      default: "ASSIGNED",
    },

    failureReason: { type: String, default: "" },
    statusHistory: { type: [statusHistorySchema], default: [] },
    assignedAt: { type: Date, default: Date.now },
    queuePosition: { type: Number, default: 1, min: 1 },
    acceptedAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

deliveryAssignmentSchema.index({ driverId: 1, status: 1 });
deliveryAssignmentSchema.index({ driverId: 1, createdAt: -1 });

export default mongoose.model("DeliveryAssignment", deliveryAssignmentSchema);
