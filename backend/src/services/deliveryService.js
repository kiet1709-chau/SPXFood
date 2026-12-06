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
    isActive: user.isActive,
    driverStatus: user.driverStatus || "OFFLINE",
    autoAcceptOrders: Boolean(user.autoAcceptOrders),
    activeAssignmentCount: user.activeAssignmentCount || 0,
  };
}

const ACTIVE_ASSIGNMENT_STATUSES = ["ASSIGNED", "PICKED_UP", "DELIVERING", "FAILED", "RETURNING"];
const MAX_ACTIVE_ASSIGNMENTS = 3;

async function recalculateDriverAssignmentState(driverId) {
  const assignments = await DeliveryAssignment.find({
    driverId,
    status: { $in: ACTIVE_ASSIGNMENT_STATUSES },
  }).sort({ status: 1, assignedAt: 1 }).lean();

  const count = assignments.length;
  await Promise.all(assignments.map((assignment, index) =>
    DeliveryAssignment.updateOne(
      { _id: assignment._id },
      { $set: { queuePosition: index + 1 } },
    ),
  ));

  const updatedDriver = await User.updateOne(
    { _id: driverId },
    { $set: { activeAssignmentCount: count } },
  );
  return updatedDriver.matchedCount ? count : 0;
}

export async function syncDriverAssignmentState(driverId) {
  if (!mongoose.Types.ObjectId.isValid(driverId)) return 0;
  return recalculateDriverAssignmentState(driverId);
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

export async function getDriverSettings(authUser) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể xem cài đặt.");
  }
  const user = await User.findById(authUser._id).select(
    "driverStatus autoAcceptOrders activeAssignmentCount isActive",
  );
  if (!user) throw new Error("Không tìm thấy tài xế.");
  await recalculateDriverAssignmentState(user._id);
  return publicUser(await User.findById(user._id));
}

export async function updateDriverStatus(authUser, payload = {}) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể thay đổi trạng thái hoạt động.");
  }
  const requested = String(payload.driverStatus || payload.status || "").trim().toUpperCase();
  if (!["ONLINE", "OFFLINE"].includes(requested)) {
    throw new Error("Trạng thái hoạt động phải là ONLINE hoặc OFFLINE.");
  }
  await recalculateDriverAssignmentState(authUser._id);
  const user = await User.findOneAndUpdate(
    { _id: authUser._id },
    {
      $set: {
        driverStatus: requested,
        ...(requested === "OFFLINE" ? { autoAcceptOrders: false } : {}),
      },
    },
    { new: true, runValidators: true },
  );
  if (!user) {
    throw new Error("Không thể cập nhật trạng thái tài xế.");
  }
  return publicUser(user);
}

export async function updateAutoAccept(authUser, payload = {}) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể thay đổi chế độ nhận đơn.");
  }
  if (typeof payload.autoAcceptOrders !== "boolean") {
    throw new Error("Vui lòng gửi trạng thái tự động nhận đơn hợp lệ.");
  }
  const user = await User.findOneAndUpdate(
    {
      _id: authUser._id,
      ...(payload.autoAcceptOrders ? { driverStatus: { $in: ["ONLINE", "BUSY"] } } : {}),
    },
    { $set: { autoAcceptOrders: payload.autoAcceptOrders } },
    { new: true, runValidators: true },
  );
  if (!user) {
    const currentUser = await User.findById(authUser._id).select("driverStatus");
    if (!currentUser) throw new Error("Không tìm thấy tài xế.");
    throw new Error("Bạn cần bật trạng thái hoạt động trước khi bật tự động nhận đơn.");
  }
  return publicUser(user);
}

export async function getDriverQueue(authUser) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể xem hàng đợi.");
  }
  await recalculateDriverAssignmentState(authUser._id);
  const assignments = await DeliveryAssignment.find({
    driverId: authUser._id,
    status: { $in: ACTIVE_ASSIGNMENT_STATUSES },
  })
    .populate({
      path: "orderId",
      populate: { path: "restaurantId", select: "name address phone coordinates" },
    })
    .populate("driverId", "displayName phone avatarUrl")
    .sort({ status: 1, queuePosition: 1, assignedAt: 1 })
    .lean();

  const queue = assignments.map(flattenAssignment);
  const current = queue.find((item) =>
    ["PICKED_UP", "DELIVERING"].includes(item.status),
  ) || null;
  const waiting = queue.filter((item) => item.status === "ASSIGNED");

  return {
    current,
    waiting,
    activeCount: queue.length,
  };
}

export async function getAvailableOrders(authUser) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể xem đơn khả dụng.");
  }
  const activeCount = await recalculateDriverAssignmentState(authUser._id);
  const settings = await User.findById(authUser._id).select(
    "driverStatus autoAcceptOrders isActive",
  );
  if (
    !settings ||
    !settings.isActive ||
    settings.driverStatus === "OFFLINE" ||
    settings.autoAcceptOrders ||
    activeCount >= MAX_ACTIVE_ASSIGNMENTS
  ) {
    return [];
  }

  const activeOrderIds = await DeliveryAssignment.distinct("orderId", {
    status: { $in: ACTIVE_ASSIGNMENT_STATUSES },
  });
  const orders = await Order.find({
    _id: { $nin: activeOrderIds },
    status: "READY_FOR_PICKUP",
    driverId: null,
  })
    .populate("restaurantId", "name address phone coordinates")
    .sort({ readyForPickupAt: 1, createdAt: 1 })
    .lean();

  return orders.map((order) => ({
    orderId: order._id,
    orderCode: order.orderCode,
    customerName: order.customerName,
    customerPhone: order.phone,
    dropoffAddress: order.address,
    dropoffCoords: order.dropoffCoords || null,
    pickupAddress: order.restaurantId?.address || "",
    pickupCoords: order.restaurantId?.coordinates || null,
    codAmount: order.total,
    paymentMethod: order.paymentMethod,
    itemsSummary: order.items.map((item) => `${item.quantity}x ${item.name}`).join(", "),
    items: order.items,
    status: "READY_FOR_PICKUP",
  }));
}

export async function acceptOrder(authUser, orderId) {
  if (!authUser || getRole(authUser) !== "DRIVER") {
    throw new Error("Chỉ tài xế mới có thể nhận đơn.");
  }
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error("Mã đơn hàng không hợp lệ.");
  }
  const settings = await User.findById(authUser._id);
  if (!settings || !settings.isActive) {
    throw new Error("Tài khoản tài xế không tồn tại hoặc đã bị khóa.");
  }
  if (settings.driverStatus === "OFFLINE") {
    throw new Error("Tài xế đang OFFLINE, không thể nhận đơn mới.");
  }
  if (settings.autoAcceptOrders) {
    throw new Error("Chế độ tự động nhận đơn đang bật.");
  }

  const activeCount = await recalculateDriverAssignmentState(authUser._id);
  if (activeCount >= MAX_ACTIVE_ASSIGNMENTS) {
    throw new Error("Tài xế đã đạt giới hạn 3 đơn chưa hoàn thành.");
  }

  const order = await Order.findOne({
    _id: orderId,
    status: "READY_FOR_PICKUP",
    driverId: null,
  });
  if (!order) throw new Error("Đơn hàng đã được tài xế khác nhận.");
  if (["CANCELLED", "REJECTED"].includes(order.status)) {
    throw new Error("Đơn hàng đã bị hủy hoặc từ chối.");
  }

  const reserved = await User.findOneAndUpdate(
    {
      _id: authUser._id,
      role: { $regex: /^DRIVER$/i },
      isActive: true,
      driverStatus: { $in: ["ONLINE", "BUSY"] },
      autoAcceptOrders: false,
      $or: [
        { activeAssignmentCount: { $exists: false } },
        { activeAssignmentCount: { $lt: MAX_ACTIVE_ASSIGNMENTS } },
      ],
    },
    {
      $inc: { activeAssignmentCount: 1 },
      $set: { lastAssignedAt: new Date() },
    },
    { new: true },
  );
  if (!reserved) throw new Error("Tài xế đã đạt giới hạn 3 đơn hoặc đang OFFLINE.");

  const claimed = await Order.findOneAndUpdate(
    {
      _id: orderId,
      status: "READY_FOR_PICKUP",
      driverId: null,
    },
    { $set: { driverId: authUser._id } },
    { new: true },
  ).populate("restaurantId", "name address phone coordinates");
  if (!claimed) {
    await User.updateOne({ _id: authUser._id }, { $inc: { activeAssignmentCount: -1 } });
    await syncDriverAssignmentState(authUser._id);
    throw new Error("Đơn hàng này đã được tài xế khác nhận.");
  }

  const restaurant = claimed.restaurantId && typeof claimed.restaurantId === "object"
    ? claimed.restaurantId
    : await Restaurant.findById(claimed.restaurantId);

  try {
    await DeliveryAssignment.create({
      orderId: claimed._id,
      orderCode: claimed.orderCode,
      driverId: authUser._id,
      customerName: claimed.customerName,
      customerPhone: claimed.phone,
      pickupAddress: restaurant?.address || "",
      pickupCoords: restaurant?.coordinates
        ? { lat: restaurant.coordinates.lat, lng: restaurant.coordinates.lng }
        : null,
      dropoffAddress: claimed.address,
      dropoffCoords: claimed.dropoffCoords || null,
      itemsSummary: claimed.items.map((item) => `${item.quantity}x ${item.name}`).join(", "),
      codAmount: claimed.total,
      paymentMethod: "COD",
      status: "ASSIGNED",
      assignedAt: new Date(),
      acceptedAt: new Date(),
      queuePosition: Math.max(1, reserved.activeAssignmentCount || 1),
      statusHistory: [{ status: "ASSIGNED", note: "Tài xế đã chủ động nhận đơn.", timestamp: new Date() }],
    });
  } catch (error) {
    await Order.updateOne({ _id: claimed._id, driverId: authUser._id }, { $set: { driverId: null } });
    await User.updateOne({ _id: authUser._id }, { $inc: { activeAssignmentCount: -1 } });
    await syncDriverAssignmentState(authUser._id);
    if (error?.code === 11000) {
      throw new Error("Đơn hàng này đã được tài xế khác nhận.");
    }
    throw error;
  }
  await syncDriverAssignmentState(authUser._id);
  return flattenAssignment(await DeliveryAssignment.findOne({ orderId: claimed._id })
    .populate({
      path: "orderId",
      populate: { path: "restaurantId", select: "name address phone coordinates" },
    }));
}

export async function autoAssignDriver(orderId) {
  if (!mongoose.Types.ObjectId.isValid(orderId)) return null;

  const existingOrder = await Order.findById(orderId);
  if (!existingOrder || existingOrder.status !== "READY_FOR_PICKUP") return null;
  if (existingOrder.driverId) return existingOrder;
  if (["CANCELLED", "REJECTED", "DELIVERED"].includes(existingOrder.status)) return null;

  const existingAssignment = await DeliveryAssignment.findOne({
    orderId: existingOrder._id,
    status: { $in: ACTIVE_ASSIGNMENT_STATUSES },
  }).lean();
  if (existingAssignment) return existingOrder;

  const drivers = await User.find({
    role: { $regex: /^DRIVER$/i },
    isActive: true,
    autoAcceptOrders: true,
    driverStatus: { $in: ["ONLINE", "BUSY"] },
    $or: [
      { activeAssignmentCount: { $exists: false } },
      { activeAssignmentCount: { $lt: MAX_ACTIVE_ASSIGNMENTS } },
    ],
  })
    .select("_id activeAssignmentCount lastAssignedAt")
    .lean();
  if (!drivers.length) return null;

  const counts = await DeliveryAssignment.aggregate([
    { $match: { status: { $in: ACTIVE_ASSIGNMENT_STATUSES } } },
    { $group: { _id: "$driverId", count: { $sum: 1 } } },
  ]);
  const countByDriver = new Map(counts.map((item) => [String(item._id), item.count]));

  const selected = [...drivers]
    .filter((driver) => (countByDriver.get(String(driver._id)) || 0) < MAX_ACTIVE_ASSIGNMENTS)
    .sort((a, b) => {
      const countDiff =
        (countByDriver.get(String(a._id)) || 0) -
        (countByDriver.get(String(b._id)) || 0);
      if (countDiff !== 0) return countDiff;
      const aTime = a.lastAssignedAt ? new Date(a.lastAssignedAt).getTime() : 0;
      const bTime = b.lastAssignedAt ? new Date(b.lastAssignedAt).getTime() : 0;
      return aTime - bTime;
    })[0];
  if (!selected) return null;

  const reserved = await User.findOneAndUpdate(
    {
      _id: selected._id,
      role: { $regex: /^DRIVER$/i },
      isActive: true,
      autoAcceptOrders: true,
      driverStatus: { $in: ["ONLINE", "BUSY"] },
      $or: [
        { activeAssignmentCount: { $exists: false } },
        { activeAssignmentCount: { $lt: MAX_ACTIVE_ASSIGNMENTS } },
      ],
    },
    {
      $inc: { activeAssignmentCount: 1 },
      $set: { lastAssignedAt: new Date() },
    },
    { new: true },
  );
  if (!reserved) return null;

  const claimed = await Order.findOneAndUpdate(
    { _id: existingOrder._id, status: "READY_FOR_PICKUP", driverId: null },
    { $set: { driverId: reserved._id } },
    { new: true },
  ).populate("restaurantId", "name address phone coordinates");

  if (!claimed) {
    await User.updateOne({ _id: reserved._id }, { $inc: { activeAssignmentCount: -1 } });
    await syncDriverAssignmentState(reserved._id);
    return existingOrder;
  }

  const restaurant = claimed.restaurantId && typeof claimed.restaurantId === "object"
    ? claimed.restaurantId
    : await Restaurant.findById(claimed.restaurantId);

  try {
    await DeliveryAssignment.create({
      orderId: claimed._id,
      orderCode: claimed.orderCode,
      driverId: reserved._id,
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
      assignedAt: new Date(),
      acceptedAt: new Date(),
      queuePosition: Math.max(1, reserved.activeAssignmentCount || 1),
      statusHistory: [{ status: "ASSIGNED", note: "Tài xế đã được phân công tự động.", timestamp: new Date() }],
    });
  } catch (error) {
    await Order.updateOne({ _id: claimed._id, driverId: reserved._id }, { $set: { driverId: null } });
    await User.updateOne({ _id: reserved._id }, { $inc: { activeAssignmentCount: -1 } });
    await syncDriverAssignmentState(reserved._id);
    if (error?.code !== 11000) throw error;
  }
  await syncDriverAssignmentState(reserved._id);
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
    .sort({ queuePosition: 1, updatedAt: -1 })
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
  await recalculateDriverAssignmentState(authUser._id);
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
