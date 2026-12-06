import mongoose from "mongoose";
import {
  getDriverProfile,
  updateDriverProfile,
  listAssignments,
  getAssignmentForDriver,
  updateAssignmentStatus,
  trackOrderByCode,
  listDriverNotifications,
  markDriverNotificationRead,
  markAllDriverNotificationsRead,
  getDriverSettings,
  updateDriverStatus,
  updateAutoAccept,
  getDriverQueue,
  getAvailableOrders,
  acceptOrder,
} from "../services/deliveryService.js";

function requireDriver(req, res) {
  if (!req.user || req.userRole !== "DRIVER") {
    res.status(403).json({ message: "Chỉ tài xế mới được truy cập chức năng này." });
    return false;
  }
  return true;
}

export async function handleGetDriverProfile(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    return res.json({ data: await getDriverProfile(req.user) });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleUpdateDriverProfile(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    const data = await updateDriverProfile(req.user, req.body || {});
    return res.json({ data, message: "Đã cập nhật hồ sơ tài xế." });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleGetDriverSettings(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    return res.json({ data: await getDriverSettings(req.user) });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleUpdateDriverStatus(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    const data = await updateDriverStatus(req.user, req.body || {});
    const messages = {
      ONLINE: "Đã chuyển sang ONLINE.",
      OFFLINE: "Đã chuyển sang OFFLINE.",
      BUSY: "Tài xế đang giao các đơn đã nhận.",
    };
    return res.json({
      data,
      message: messages[data.driverStatus],
    });
  } catch (err) {
    return res.status(409).json({ message: err.message });
  }
}

export async function handleUpdateAutoAccept(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    const data = await updateAutoAccept(req.user, req.body || {});
    return res.json({
      data,
      message: data.autoAcceptOrders
        ? "Đã bật tự động nhận đơn."
        : "Đã tắt tự động nhận đơn.",
    });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleGetDriverQueue(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    return res.json({ data: await getDriverQueue(req.user) });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleGetAvailableOrders(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    return res.json({ data: await getAvailableOrders(req.user) });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleAcceptOrder(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    const data = await acceptOrder(req.user, req.params.orderId);
    return res.json({ data, message: "Nhận đơn thành công." });
  } catch (err) {
    const conflict = err.message.includes("đã được") ||
      err.message.includes("OFFLINE") ||
      err.message.includes("giới hạn") ||
      err.message.includes("tự động");
    return res.status(conflict ? 409 : 400).json({ message: err.message });
  }
}

export async function handleListAssignments(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    const data = await listAssignments(req.user, req.query.status || "ALL");
    return res.json({ data });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleGetAssignment(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    const data = await getAssignmentForDriver(req.user, req.params.orderCode);
    return res.json({ data });
  } catch (err) {
    const status = err.message.includes("quyền") ? 403 : 404;
    return res.status(status).json({ message: err.message });
  }
}

export async function handleUpdateStatus(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    const data = await updateAssignmentStatus(req.user, req.params.orderCode, req.body || {});
    return res.json({ data, message: "Đã cập nhật trạng thái đơn hàng." });
  } catch (err) {
    const status = err.message.includes("quyền") ? 403 : 400;
    return res.status(status).json({ message: err.message });
  }
}

export async function handleTrackOrder(req, res) {
  try {
    if (!req.user || req.userRole !== "CUSTOMER") {
      return res.status(403).json({ message: "Chỉ khách hàng mới được theo dõi đơn đặt của mình." });
    }
    const data = await trackOrderByCode(req.user, req.params.orderCode);
    return res.json({ data });
  } catch (err) {
    const status = err.message.includes("quyền") ? 403 : 404;
    return res.status(status).json({ message: err.message });
  }
}

export async function handleListDriverNotifications(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    return res.json(await listDriverNotifications(req.user));
  } catch (err) {
    console.error("Lỗi tải thông báo tài xế:", err);
    return res.status(500).json({ message: "Không thể tải thông báo tài xế." });
  }
}

export async function handleMarkDriverNotificationRead(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    if (!mongoose.Types.ObjectId.isValid(req.params.notificationId)) {
      return res.status(400).json({ message: "ID thông báo không hợp lệ." });
    }
    await markDriverNotificationRead(req.user, req.params.notificationId);
    return res.json({ success: true });
  } catch (err) {
    const status = err.message.includes("Không tìm thấy") ? 404 : 500;
    console.error("Lỗi cập nhật thông báo tài xế:", err);
    return res.status(status).json({ message: err.message });
  }
}

export async function handleMarkAllDriverNotificationsRead(req, res) {
  try {
    if (!requireDriver(req, res)) return;
    await markAllDriverNotificationsRead(req.user);
    return res.json({ success: true });
  } catch (err) {
    console.error("Lỗi đánh dấu thông báo đã đọc:", err);
    return res.status(500).json({ message: "Không thể cập nhật thông báo tài xế." });
  }
}
