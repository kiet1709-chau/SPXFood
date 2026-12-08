import api from "../lib/axios";

export async function fetchDriverProfile() {
  const res = await api.get("/deliveries/driver-profile");
  return res.data.data;
}

export async function saveDriverProfile(profileData) {
  const res = await api.put("/deliveries/driver-profile", profileData);
  return res.data.data;
}

export async function fetchDriverSettings() {
  const res = await api.get("/deliveries/driver/settings");
  return res.data.data;
}

export async function updateDriverStatus(status) {
  const res = await api.patch("/deliveries/driver/status", { driverStatus: status });
  return res.data.data;
}

export async function updateAutoAccept(autoAcceptOrders) {
  const res = await api.patch("/deliveries/driver/auto-accept", { autoAcceptOrders });
  return res.data.data;
}

export async function fetchDriverQueue() {
  const res = await api.get("/deliveries/driver/queue");
  return res.data.data;
}

export async function fetchAvailableOrders() {
  const res = await api.get("/deliveries/available-orders");
  return res.data.data;
}

export async function acceptAvailableOrder(orderId) {
  const res = await api.post(`/deliveries/orders/${encodeURIComponent(orderId)}/accept`);
  return res.data.data;
}

export async function fetchDriverNotifications() {
  const res = await api.get("/deliveries/notifications");
  return res.data;
}

export async function markDriverNotificationRead(notificationId) {
  const res = await api.patch(
    `/deliveries/notifications/${encodeURIComponent(notificationId)}/read`,
  );
  return res.data;
}

export async function markAllDriverNotificationsRead() {
  const res = await api.patch("/deliveries/notifications/read-all");
  return res.data;
}

export async function fetchDriverAssignments({ status = "ALL" } = {}) {
  const res = await api.get("/deliveries/assignments", { params: { status } });
  return res.data.data;
}

export async function fetchAssignmentDetail(orderCode) {
  const res = await api.get(`/deliveries/assignments/${encodeURIComponent(orderCode)}`);
  return res.data.data;
}

export async function updateAssignmentStatus(orderCode, body) {
  const res = await api.patch(
    `/deliveries/assignments/${encodeURIComponent(orderCode)}/status`,
    body,
  );
  return res.data.data;
}

export async function trackOrderByCode(orderCode) {
  const res = await api.get(
    `/deliveries/track/${encodeURIComponent(orderCode.trim().toUpperCase())}`,
  );
  return res.data.data;
}
