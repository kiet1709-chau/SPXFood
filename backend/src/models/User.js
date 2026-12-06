import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    displayName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    address: {
      type: String,
      trim: true,
      default: "",
    },

    hashedPassword: {
      type: String,
      required: true,
      select: false,
    },

    avatarUrl: {
      type: String,
      default: null,
    },

    avatarId: {
      type: String,
      default: null,
    },

    vehicleType: {
      type: String,
      trim: true,
      default: "",
    },

    vehiclePlate: {
      type: String,
      trim: true,
      default: "",
    },

    role: {
      type: String,
      enum: ["CUSTOMER", "RESTAURANT", "DRIVER", "ADMIN"],
      default: "CUSTOMER",
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    driverStatus: {
      type: String,
      enum: ["OFFLINE", "ONLINE", "BUSY"],
      default: "OFFLINE",
    },

    autoAcceptOrders: {
      type: Boolean,
      default: false,
    },

    activeAssignmentCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastAssignedAt: {
      type: Date,
      default: null,
    },

    resetPasswordToken: {
      type: String,
      default: null,
      select: false,
    },

    resetPasswordExpires: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

const User = mongoose.model("User", userSchema);

export default User;
