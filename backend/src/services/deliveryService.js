import DeliveryAssignment from "../models/DeliveryAssignment.js";
import User from "../models/User.js";

const STATUS_LABELS = {
  PENDING: "Chờ nhận đơn",
  ASSIGNED: "Đã nhận đơn — Đang tới quán",
  READY_FOR_PICKUP: "Quán đã sẵn sàng lấy món",
  PICKED_UP: "Đã lấy hàng tại quán",
  DELIVERING: "Đang giao tới người nhận",
  DELIVERED: "Giao thành công",
  FAILED: "Giao không thành công",
  RETURNING: "Đang hoàn trả về quán",
  RETURNED: "Đã hoàn trả về quán",
  CANCELLED: "Đã hủy",
};

const DEFAULT_DRIVER_PROFILE = {
  driverId: "DRV01",
  driverName: "Trần Văn Tài",
  driverAvatar: "",
  driverPhone: "0912345678",
  vehiclePlate: "59X1-123.45",
  vehicleType: "Xe máy",
};

export async function getDriverProfile(driverId = "DRV01", authUser = null) {
  const latestWithProfile = await DeliveryAssignment.findOne({ driverId })
    .sort({ updatedAt: -1 })
    .lean();

  let userDoc = null;
  if (authUser?._id || authUser?.id) {
    try {
      userDoc = await User.findById(authUser._id || authUser.id).lean();
    } catch {
      userDoc = null;
    }
  }

  return {
    driverId,
    driverName:
      latestWithProfile?.driverName ||
      userDoc?.fullName ||
      userDoc?.name ||
      userDoc?.username ||
      DEFAULT_DRIVER_PROFILE.driverName,
    driverAvatar:
      latestWithProfile?.driverAvatar ||
      userDoc?.avatar ||
      DEFAULT_DRIVER_PROFILE.driverAvatar,
    driverPhone:
      latestWithProfile?.driverPhone ||
      userDoc?.phone ||
      DEFAULT_DRIVER_PROFILE.driverPhone,
    vehiclePlate:
      latestWithProfile?.vehiclePlate || DEFAULT_DRIVER_PROFILE.vehiclePlate,
    vehicleType:
      latestWithProfile?.vehicleType || DEFAULT_DRIVER_PROFILE.vehicleType,
  };
}

export async function updateDriverProfile(
  driverId = "DRV01",
  payload = {},
  authUser = null,
) {
  const cleanProfile = {
    driverName:
      typeof payload.driverName === "string" && payload.driverName.trim()
        ? payload.driverName.trim()
        : DEFAULT_DRIVER_PROFILE.driverName,
    driverAvatar:
      typeof payload.driverAvatar === "string"
        ? payload.driverAvatar.trim()
        : "",
    driverPhone:
      typeof payload.driverPhone === "string" && payload.driverPhone.trim()
        ? payload.driverPhone.trim()
        : DEFAULT_DRIVER_PROFILE.driverPhone,
    vehiclePlate:
      typeof payload.vehiclePlate === "string" && payload.vehiclePlate.trim()
        ? payload.vehiclePlate.trim()
        : DEFAULT_DRIVER_PROFILE.vehiclePlate,
    vehicleType:
      typeof payload.vehicleType === "string" && payload.vehicleType.trim()
        ? payload.vehicleType.trim()
        : DEFAULT_DRIVER_PROFILE.vehicleType,
  };

  // Đồng bộ thông tin tài xế lên tất cả đơn thuộc tài xế này
  await DeliveryAssignment.updateMany(
    { driverId },
    {
      $set: {
        driverName: cleanProfile.driverName,
        driverAvatar: cleanProfile.driverAvatar,
        driverPhone: cleanProfile.driverPhone,
        vehiclePlate: cleanProfile.vehiclePlate,
        vehicleType: cleanProfile.vehicleType,
      },
    },
  );

  // Nếu có tài khoản User tương ứng thì cập nhật luôn tên/SĐT/avatar nếu schema hỗ trợ
  if (authUser?._id || authUser?.id) {
    try {
      const updateFields = {};
      if (cleanProfile.driverAvatar)
        updateFields.avatar = cleanProfile.driverAvatar;
      if (cleanProfile.driverPhone)
        updateFields.phone = cleanProfile.driverPhone;
      if (Object.keys(updateFields).length > 0) {
        await User.findByIdAndUpdate(authUser._id || authUser.id, {
          $set: updateFields,
        });
      }
    } catch {
      // Bỏ qua nếu User schema không có trường tương ứng
    }
  }

  return {
    driverId,
    ...cleanProfile,
  };
}

export async function listAssignments({ driverId = "DRV01", status = "ALL" }) {
  const query = {};
  if (status && status !== "ALL") {
    query.status = status;
  }

  // Lấy đơn đang chờ nhận (PENDING) hoặc đơn thuộc tài xế này
  const docs = await DeliveryAssignment.find({
    ...query,
    $or: [{ status: "PENDING" }, { driverId }],
  })
    .sort({ updatedAt: -1 })
    .lean();

  return docs;
}

export async function acceptAssignment(
  orderCode,
  driverId = "DRV01",
  note = "",
  authUser = null,
) {
  const assignment = await DeliveryAssignment.findOne({ orderCode });
  if (!assignment) {
    throw new Error("Không tìm thấy đơn hàng.");
  }

  const profile = await getDriverProfile(driverId, authUser);

  assignment.driverId = driverId;
  assignment.driverName = profile.driverName;
  assignment.driverAvatar = profile.driverAvatar;
  assignment.driverPhone = profile.driverPhone;
  assignment.vehiclePlate = profile.vehiclePlate;
  assignment.vehicleType = profile.vehicleType;
  assignment.status = "ASSIGNED";
  assignment.failureReason = "";

  assignment.statusHistory.push({
    status: "ASSIGNED",
    note: note || "Tài xế đã nhận đơn, đang di chuyển tới quán lấy hàng",
    timestamp: new Date(),
  });

  await assignment.save();
  return assignment.toObject();
}

export async function updateAssignmentStatus(
  orderCode,
  { status, note = "", failureReason = "", isPaid, paymentMethod },
) {
  const assignment = await DeliveryAssignment.findOne({ orderCode });
  if (!assignment) {
    throw new Error("Không tìm thấy đơn hàng.");
  }

  if (paymentMethod && ["CASH", "ONLINE_PAID"].includes(paymentMethod)) {
    assignment.paymentMethod = paymentMethod;
  }

  if (status === "DELIVERED") {
    const paidFlag = typeof isPaid === "boolean" ? isPaid : true;
    if (!paidFlag) {
      throw new Error(
        "Vui lòng xác nhận thanh toán trước khi hoàn tất giao hàng.",
      );
    }
    assignment.isPaid = true;
    assignment.paidAt = new Date();
  }

  if (status === "FAILED") {
    const reason = (failureReason || note || "").trim();
    if (!reason) {
      throw new Error("Vui lòng nhập hoặc chọn lý do giao không thành công.");
    }
    assignment.failureReason = reason;
  }

  assignment.status = status;

  const historyNote =
    status === "FAILED"
      ? `Lý do: ${assignment.failureReason}${note ? ` — ${note}` : ""}`
      : note || `Cập nhật trạng thái: ${STATUS_LABELS[status] || status}`;

  assignment.statusHistory.push({
    status,
    note: historyNote,
    timestamp: new Date(),
  });

  await assignment.save();
  return assignment.toObject();
}

export async function trackOrderByCode(orderCode) {
  const cleanCode = (orderCode || "").trim().toUpperCase();
  if (!cleanCode) {
    throw new Error("Vui lòng nhập mã đơn hàng.");
  }

  const assignment = await DeliveryAssignment.findOne({
    orderCode: cleanCode,
  }).lean();

  if (!assignment) {
    throw new Error(`Không tìm thấy đơn hàng có mã "${cleanCode}".`);
  }

  return assignment;
}

export async function seedSampleOrders(driverId = "DRV01", authUser = null) {
  const profile = await getDriverProfile(driverId, authUser);

  const samples = [
    {
      orderCode: "SPX201",
      driverId,
      driverName: profile.driverName,
      driverAvatar: profile.driverAvatar,
      driverPhone: profile.driverPhone,
      vehiclePlate: profile.vehiclePlate,
      vehicleType: profile.vehicleType,
      customerName: "Nguyễn Minh Anh",
      customerPhone: "0909123456",
      pickupAddress: "120 Nguyễn Huệ, Quận 1, TP.HCM",
      dropoffAddress: "45 Lê Lợi, Quận 1, TP.HCM",
      driverCoords: { lat: 10.7769, lng: 106.7009 },
      pickupCoords: { lat: 10.7758, lng: 106.7033 },
      dropoffCoords: { lat: 10.7731, lng: 106.6989 },
      itemsSummary: "1x Cơm tấm sườn bì chả, 1x Trà đào cam sả",
      codAmount: 65000,
      paymentMethod: "CASH",
      isPaid: false,
      status: "PENDING",
      statusHistory: [
        {
          status: "PENDING",
          note: "Đơn mới tạo, đang chờ tài xế nhận đơn",
          timestamp: new Date(),
        },
      ],
    },
    {
      orderCode: "SPX202",
      driverId,
      driverName: profile.driverName,
      driverAvatar: profile.driverAvatar,
      driverPhone: profile.driverPhone,
      vehiclePlate: profile.vehiclePlate,
      vehicleType: profile.vehicleType,
      customerName: "Lê Hoàng Nam",
      customerPhone: "0988777666",
      pickupAddress: "88 Pasteur, Quận 1, TP.HCM",
      dropoffAddress: "210 Điện Biên Phủ, Quận 3, TP.HCM",
      driverCoords: { lat: 10.7795, lng: 106.7015 },
      pickupCoords: { lat: 10.7818, lng: 106.6994 },
      dropoffCoords: { lat: 10.7862, lng: 106.6881 },
      itemsSummary: "1x Bún bò Huế đặc biệt, 1x Sữa đậu nành",
      codAmount: 85000,
      paymentMethod: "CASH",
      isPaid: false,
      status: "PENDING",
      statusHistory: [
        {
          status: "PENDING",
          note: "Đơn mới tạo, đang chờ tài xế nhận đơn",
          timestamp: new Date(),
        },
      ],
    },
  ];

  for (const item of samples) {
    await DeliveryAssignment.findOneAndUpdate(
      { orderCode: item.orderCode },
      { $setOnInsert: item },
      { upsert: true, new: true },
    );
  }

  return listAssignments({ driverId, status: "ALL" });
}
