const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5001/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    credentials: "include",
    ...options,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || "Có lỗi xảy ra khi gọi API giao hàng.");
  }
  return payload.data;
}

export function fetchDriverProfile(driverId = "DRV01") {
  return request(
    `/deliveries/driver-profile?driverId=${encodeURIComponent(driverId)}`,
  );
}

export function saveDriverProfile(profileData) {
  return request("/deliveries/driver-profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });
}

export function fetchDriverAssignments({
  driverId = "DRV01",
  status = "ALL",
} = {}) {
  const params = new URLSearchParams({ driverId, status });
  return request(`/deliveries/assignments?${params.toString()}`);
}

export function acceptDeliveryOrder(
  orderCode,
  { driverId = "DRV01", note = "" } = {},
) {
  return request(
    `/deliveries/assignments/${encodeURIComponent(orderCode)}/accept`,
    {
      method: "POST",
      body: JSON.stringify({ driverId, note }),
    },
  );
}

export function updateAssignmentStatus(orderCode, body) {
  return request(
    `/deliveries/assignments/${encodeURIComponent(orderCode)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
  );
}

export function trackOrderByCode(orderCode) {
  return request(
    `/deliveries/track/${encodeURIComponent(orderCode.trim().toUpperCase())}`,
  );
}

export function seedSampleOrders(driverId = "DRV01") {
  return request("/deliveries/assignments/seed", {
    method: "POST",
    body: JSON.stringify({ driverId }),
  });
}
