import mongoose from "mongoose";
import DeliveryAssignment from "../models/DeliveryAssignment.js";
import DriverNotification from "../models/DriverNotification.js";
import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";
import User from "../models/User.js";

function publicUser(user) {
  if (!user) return null;
  return {
    _id: user._id,
    displayName: user.displayName,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: String(user.role || "").trim().toUpperCase(),
    vehicleType: user.vehicleType || "",
    vehiclePlate: user.vehiclePlate || "",
  };
}

function getRole(user) {
  return String(user?.role || "").trim().toUpperCase();
}

function flattenAssignment(assignment) {
  const data = assignment.toObject ? assignment.toObject() : assignment;
  const order = data.orderId && typeof data.orderId === "object" ? data.orderId : null;
  if (!order) return data;
  return {
    ...data,
    _id: order._id,
    orderCode: order.orderCode,
    customerName: order.customerName,
    customerPhone: order.phone,
    dropoffAddress: order.address,
    pickupAddress:
      data.pickupAddress || order.restaurantId?.address || "",
    pickupCoords:
      data.pickupCoords || order.restaurantId?.coordinates || null,
    dropoffCoords: data.dropoffCoords || order.dropoffCoords || null,
    codAmount: order.total,
    paymentMethod: order.paymentMethod,
    isPaid: order.paymentStatus === "PAID",
    items: order.items,
    itemsSummary: order.items.map((item) => `${item.quantity}x ${item.name}`).join(", "),
    restaurantId: order.restaurantId,
    status: data.status,
  };
}

export async function getDriverProfile(authUser) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể xem hồ sơ tài xế.");
  }
  return publicUser(authUser);
}

export async function updateDriverProfile(authUser, payload = {}) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể cập nhật hồ sơ tài xế.");
  }
  const update = {};
  if (typeof payload.displayName === "string" && payload.displayName.trim()) {
    update.displayName = payload.displayName.trim();
  }
  if (typeof payload.phone === "string" && payload.phone.trim()) {
    update.phone = payload.phone.trim();
  }
  if (typeof payload.avatarUrl === "string") {
    update.avatarUrl = payload.avatarUrl.trim() || null;
  }
  if (typeof payload.vehicleType === "string") {
    update.vehicleType = payload.vehicleType.trim();
  }
  if (typeof payload.vehiclePlate === "string") {
    update.vehiclePlate = payload.vehiclePlate.trim();
  }
  const user = await User.findByIdAndUpdate(authUser._id, update, {
    new: true,
    runValidators: true,
  });
  return publicUser(user);
}

export async function autoAssignDriver(orderId) {
  if (!mongoose.Types.ObjectId.isValid(orderId)) return null;

  const existingOrder = await Order.findById(orderId);
  if (!existingOrder || existingOrder.status !== "READY_FOR_PICKUP") return null;
  if (existingOrder.driverId) return existingOrder;

  const existingAssignment = await DeliveryAssignment.findOne({ orderId: existingOrder._id }).lean();
  if (existingAssignment) return existingOrder;

  const drivers = await User.find({
    role: { $regex: /^DRIVER$/i },
    isActive: true,
  })
    .select("_id")
    .lean();
  if (!drivers.length) return null;

  const counts = await DeliveryAssignment.aggregate([
    { $match: { status: { $in: ["ASSIGNED", "PICKED_UP", "DELIVERING"] } } },
    { $group: { _id: "$driverId", count: { $sum: 1 } } },
  ]);
  const countByDriver = new Map(counts.map((item) => [String(item._id), item.count]));

  const selected = [...drivers].sort((a, b) =>
    (countByDriver.get(String(a._id)) || 0) - (countByDriver.get(String(b._id)) || 0),
  )[0];

  const claimed = await Order.findOneAndUpdate(
    { _id: existingOrder._id, status: "READY_FOR_PICKUP", driverId: null },
    { $set: { driverId: selected._id } },
    { new: true },
  ).populate("restaurantId", "name address phone coordinates");

  if (!claimed) return existingOrder;

  const restaurant = claimed.restaurantId && typeof claimed.restaurantId === "object"
    ? claimed.restaurantId
    : await Restaurant.findById(claimed.restaurantId);

  try {
    await DeliveryAssignment.create({
      orderId: claimed._id,
      orderCode: claimed.orderCode,
      driverId: selected._id,
      customerName: claimed.customerName,
      customerPhone: claimed.phone,
      pickupAddress: restaurant?.address || "",
      pickupCoords: restaurant?.coordinates
        ? { lat: restaurant.coordinates.lat, lng: restaurant.coordinates.lng }
        : null,
      dropoffCoords: claimed.dropoffCoords || null,
      dropoffAddress: claimed.address,
      itemsSummary: claimed.items.map((item) => `${item.quantity}x ${item.name}`).join(", "),
      codAmount: claimed.total,
      paymentMethod: "COD",
      status: "ASSIGNED",
      statusHistory: [{ status: "ASSIGNED", note: "Tài xế đã được phân công tự động.", timestamp: new Date() }],
    });
  } catch (error) {
    if (error?.code !== 11000) {
      await Order.updateOne({ _id: claimed._id, driverId: selected._id }, { $set: { driverId: null } });
      throw error;
    }
  }
  return claimed;
}

export async function listAssignments(authUser, status = "ALL") {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể xem danh sách giao hàng.");
  }
  const filter = { driverId: authUser._id };
  if (status && status !== "ALL") {
    filter.status = status;
  } else {
    filter.status = { $ne: "CANCELLED" };
  }
  const docs = await DeliveryAssignment.find(filter)
    .populate({
      path: "orderId",
      populate: { path: "restaurantId", select: "name address phone coordinates" },
    })
    .populate("driverId", "displayName phone avatarUrl")
    .sort({ updatedAt: -1 })
    .lean();
  return docs.map(flattenAssignment);
}

export async function getAssignmentForDriver(authUser, orderCode) {
  const assignment = await DeliveryAssignment.findOne({ orderCode })
    .populate({
      path: "orderId",
      populate: { path: "restaurantId", select: "name address phone coordinates" },
    })
    .populate("driverId", "displayName phone avatarUrl");
  if (!assignment) throw new Error("Không tìm thấy đơn hàng.");
  if (String(assignment.driverId._id || assignment.driverId) !== String(authUser._id)) {
    throw new Error("Bạn không có quyền xem đơn hàng này.");
  }
  return flattenAssignment(assignment);
}

export async function updateAssignmentStatus(authUser, orderCode, payload = {}) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể cập nhật tiến độ.");
  }
  const assignment = await DeliveryAssignment.findOne({ orderCode }).populate("orderId");
  if (!assignment) throw new Error("Không tìm thấy đơn hàng.");
  if (String(assignment.driverId) !== String(authUser._id)) {
    throw new Error("Bạn không có quyền cập nhật đơn hàng này.");
  }

  const order = assignment.orderId;
  if (["CANCELLED", "REJECTED", "DELIVERED"].includes(order.status)) {
    throw new Error("Đơn hàng đã kết thúc, không thể cập nhật tiến độ.");
  }
  const status = payload.status;
  const note = typeof payload.note === "string" ? payload.note.trim() : "";
  const allowed = {
    ASSIGNED: ["ASSIGNED", "PICKED_UP"],
    PICKED_UP: ["PICKED_UP", "DELIVERING"],
    DELIVERING: ["DELIVERING", "DELIVERED", "FAILED"],
    FAILED: ["FAILED", "RETURNING"],
    RETURNING: ["RETURNING", "RETURNED"],
  };
  if (!allowed[assignment.status]?.includes(status)) {
    throw new Error("Chuyển trạng thái giao hàng không hợp lệ.");
  }

  if (status === "PICKED_UP") {
    const now = new Date();
    assignment.pickedUpAt = assignment.pickedUpAt || now;
    if (!order.pickedUpAt) order.pickedUpAt = now;
    await order.save();
  }
  if (status === "DELIVERED") {
    if (payload.isPaid !== true) {
      throw new Error("Vui lòng xác nhận đã thu đủ tiền COD trước khi hoàn tất.");
    }
    if (order.paymentMethod !== "COD") {
      throw new Error("Đơn này không hỗ trợ thanh toán ngoài COD.");
    }
    if (order.paymentStatus !== "PAID") {
      order.paymentStatus = "PAID";
    }
    const now = new Date();
    if (!order.deliveringAt) order.deliveringAt = now;
    order.status = "DELIVERED";
    if (!order.deliveredAt) order.deliveredAt = now;
    await order.save();
    assignment.completedAt = now;
    assignment.isPaid = true;
    assignment.paidAt = now;
  } else if (status === "DELIVERING") {
    if (!order.deliveringAt) order.deliveringAt = new Date();
    order.status = "DELIVERING";
    await order.save();
  } else if (status === "FAILED") {
    const reason = (payload.failureReason || note).trim();
    if (!reason) throw new Error("Vui lòng nhập lý do giao không thành công.");
    assignment.failureReason = reason;
  } else if (status === "RETURNING" || status === "RETURNED") {
    assignment.failureReason = assignment.failureReason || note;
  }

  assignment.status = status;
  assignment.statusHistory.push({ status, note: note || `Cập nhật trạng thái: ${status}`, timestamp: new Date() });
  await assignment.save();
  return flattenAssignment(await DeliveryAssignment.findById(assignment._id).populate("orderId"));
}

export async function trackOrderByCode(authUser, orderCode) {
  if (!authUser) throw new Error("Vui lòng đăng nhập để theo dõi đơn hàng.");
  const cleanCode = String(orderCode || "").trim().toUpperCase();
  const order = await Order.findOne({ orderCode: cleanCode })
    .populate("restaurantId", "name address phone coordinates")
    .lean();
  if (!order) throw new Error("Không tìm thấy đơn hàng.");
  if (String(order.userId) !== String(authUser._id)) {
    throw new Error("Bạn không có quyền xem đơn hàng này.");
  }
  const assignment = await DeliveryAssignment.findOne({ orderId: order._id })
    .populate("driverId", "displayName phone avatarUrl vehicleType vehiclePlate")
    .lean();
  const orderStatus = order.status;
  const effectiveStatus =
    orderStatus === "CANCELLED" || orderStatus === "REJECTED"
      ? orderStatus
      : assignment?.status && ["ASSIGNED", "PICKED_UP", "DELIVERING", "DELIVERED", "FAILED", "RETURNING", "RETURNED", "CANCELLED"].includes(assignment.status)
        ? assignment.status
        : orderStatus;

  const statusHistory = [];
  const orderMilestones = [
    ["CONFIRMED", order.confirmedAt],
    ["PREPARING", order.preparingAt],
    ["READY_FOR_PICKUP", order.readyForPickupAt],
    ["PICKED_UP", order.pickedUpAt],
    ["DELIVERING", order.deliveringAt],
    ["DELIVERED", order.deliveredAt],
  ];
  orderMilestones.forEach(([status, timestamp]) => {
    if (timestamp) statusHistory.push({ status, timestamp, note: "" });
  });
  if (orderStatus === "CANCELLED" && order.cancelledAt) {
    statusHistory.push({ status: "CANCELLED", timestamp: order.cancelledAt, note: order.cancellationReason || "Khách hàng đã hủy đơn hàng." });
  }
  if (orderStatus === "REJECTED" && order.rejectedAt) {
    statusHistory.push({ status: "REJECTED", timestamp: order.rejectedAt, note: order.rejectionReason || "Nhà hàng đã từ chối đơn hàng." });
  }
  for (const entry of assignment?.statusHistory || []) {
    if (!statusHistory.some((item) => item.status === entry.status && String(item.timestamp) === String(entry.timestamp))) {
      statusHistory.push(entry);
    }
  }
  statusHistory.sort((a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime());

  return {
    ...order,
    orderId: order._id,
    orderCode: order.orderCode,
    dropoffAddress: order.address,
    pickupAddress: order.restaurantId?.address || "",
    pickupCoords: assignment?.pickupCoords || order.restaurantId?.coordinates || null,
    dropoffCoords: assignment?.dropoffCoords || order.dropoffCoords || null,
    driverCoords: assignment?.driverCoords || null,
    codAmount: order.total,
    itemsSummary: order.items.map((item) => `${item.quantity}x ${item.name}`).join(", "),
    status: effectiveStatus,
    orderStatus,
    deliveryStatus: assignment?.status || null,
    statusHistory,
    isPaid: order.paymentStatus === "PAID",
    paymentMethod: order.paymentMethod,
    driverName: assignment?.driverId?.displayName || "",
    driverPhone: assignment?.driverId?.phone || "",
    driverAvatar: assignment?.driverId?.avatarUrl || "",
    vehicleType: assignment?.driverId?.vehicleType || "",
    vehiclePlate: assignment?.driverId?.vehiclePlate || "",
  };
}

const NOTIFICATION_COPY = {
  ASSIGNED: ["Đơn hàng mới", "Bạn được phân công đơn hàng"],
  PICKED_UP: ["Đã lấy hàng", "Đơn hàng đã được lấy tại nhà hàng"],
  DELIVERING: ["Đang giao hàng", "Đơn hàng đang trên đường giao"],
  DELIVERED: ["Giao hàng thành công", "Đơn hàng đã được giao"],
  FAILED: ["Giao hàng chưa thành công", "Đơn hàng cần được xử lý"],
  RETURNING: ["Đang hoàn trả", "Đơn hàng đang được hoàn trả về nhà hàng"],
  RETURNED: ["Đã hoàn trả", "Đơn hàng đã được hoàn trả về nhà hàng"],
  CANCELLED: ["Đơn hàng đã hủy", "Đơn hàng được phân công đã bị hủy"],
};

export async function listDriverNotifications(authUser) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể xem thông báo.");
  }

  const assignments = await DeliveryAssignment.find({ driverId: authUser._id })
    .select("_id orderCode status statusHistory assignedAt updatedAt")
    .lean();
  const notifications = [];

  for (const assignment of assignments) {
    const history =
      assignment.statusHistory?.length > 0
        ? assignment.statusHistory
        : [{
            status: assignment.status,
            timestamp: assignment.assignedAt || assignment.updatedAt,
          }];

    history.forEach((entry, index) => {
      const copy = NOTIFICATION_COPY[entry.status];
      if (!copy) return;

      notifications.push({
        driverId: authUser._id,
        eventKey: `${assignment._id}:${index}:${entry.status}`,
        orderCode: assignment.orderCode,
        status: entry.status,
        title: copy[0],
        message: `${copy[1]} ${assignment.orderCode}.`,
        eventAt: entry.timestamp || assignment.assignedAt || assignment.updatedAt,
      });
    });
  }

  if (notifications.length) {
    await DriverNotification.bulkWrite(
      notifications.map((notification) => ({
        updateOne: {
          filter: { eventKey: notification.eventKey, driverId: authUser._id },
          update: { $setOnInsert: notification },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }

  const [data, unreadCount] = await Promise.all([
    DriverNotification.find({ driverId: authUser._id })
      .sort({ eventAt: -1 })
      .limit(50)
      .lean(),
    DriverNotification.countDocuments({ driverId: authUser._id, readAt: null }),
  ]);
  return { data, unreadCount };
}

export async function markDriverNotificationRead(authUser, notificationId) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể cập nhật thông báo.");
  }

  const notification = await DriverNotification.findOneAndUpdate(
    { _id: notificationId, driverId: authUser._id, readAt: null },
    { $set: { readAt: new Date() } },
    { new: true },
  );
  if (!notification) {
    const existing = await DriverNotification.exists({
      _id: notificationId,
      driverId: authUser._id,
    });
    if (!existing) throw new Error("Không tìm thấy thông báo.");
  }
  return notification;
}

export async function markAllDriverNotificationsRead(authUser) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể cập nhật thông báo.");
  }

  await DriverNotification.updateMany(
    { driverId: authUser._id, readAt: null },
    { $set: { readAt: new Date() } },
  );
}
