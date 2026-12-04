import {
  getDriverProfile,
  updateDriverProfile,
  listAssignments,
  acceptAssignment,
  updateAssignmentStatus,
  trackOrderByCode,
  seedSampleOrders,
} from "../services/deliveryService.js";

export async function handleGetDriverProfile(req, res) {
  try {
    const driverId = req.query.driverId || "DRV01";
    const profile = await getDriverProfile(driverId, req.user);
    return res.json({ data: profile });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleUpdateDriverProfile(req, res) {
  try {
    const driverId = req.body.driverId || req.query.driverId || "DRV01";
    const profile = await updateDriverProfile(driverId, req.body, req.user);
    return res.json({ data: profile, message: "Đã cập nhật hồ sơ tài xế." });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleListAssignments(req, res) {
  try {
    const { driverId = "DRV01", status = "ALL" } = req.query;
    const data = await listAssignments({ driverId, status });
    return res.json({ data });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleAcceptAssignment(req, res) {
  try {
    const { orderCode } = req.params;
    const { driverId = "DRV01", note = "" } = req.body || {};
    const data = await acceptAssignment(orderCode, driverId, note, req.user);
    return res.json({ data, message: "Đã nhận đơn hàng." });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleUpdateStatus(req, res) {
  try {
    const { orderCode } = req.params;
    const data = await updateAssignmentStatus(orderCode, req.body || {});
    return res.json({ data, message: "Đã cập nhật trạng thái đơn hàng." });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

export async function handleTrackOrder(req, res) {
  try {
    const { orderCode } = req.params;
    const data = await trackOrderByCode(orderCode);
    return res.json({ data });
  } catch (err) {
    return res.status(404).json({ message: err.message });
  }
}

export async function handleSeedSamples(req, res) {
  try {
    const { driverId = "DRV01" } = req.body || {};
    const data = await seedSampleOrders(driverId, req.user);
    return res.json({ data, message: "Đã tạo đơn mẫu test." });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}
