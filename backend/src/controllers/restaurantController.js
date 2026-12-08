import Restaurant from "../models/Restaurant.js";

function normalizeCoordinates(coordinates) {
  if (coordinates == null) return null;
  if (coordinates.lat == null || coordinates.lng == null) {
    throw new Error("Tọa độ nhà hàng không hợp lệ.");
  }
  if (
    (typeof coordinates.lat === "string" && !coordinates.lat.trim()) ||
    (typeof coordinates.lng === "string" && !coordinates.lng.trim())
  ) {
    throw new Error("Tọa độ nhà hàng không hợp lệ.");
  }

  const lat = Number(coordinates.lat);
  const lng = Number(coordinates.lng);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    throw new Error("Tọa độ nhà hàng không hợp lệ.");
  }
  return { lat, lng };
}

// [PUBLIC - TV1] Lấy danh sách nhà hàng
export const getRestaurants = async (req, res) => {
  try {
    const { q = "", category = "" } = req.query;
    const filter = {};
    if (q.trim()) {
      filter.$or = [
        { name: { $regex: q.trim(), $options: "i" } },
        { address: { $regex: q.trim(), $options: "i" } },
      ];
    }
    if (category && category !== "All") {
      filter.category = { $regex: `^${category}$`, $options: "i" };
    }

    const docs = await Restaurant.find(filter);
    const data = docs.map((d) => ({
      ...d.toObject(),
      id: d._id,
      isOpen: d.isOpen ?? true,
    }));
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Lấy thông tin nhà hàng của chủ quán đang đăng nhập
export const getMyRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Bạn chưa đăng ký thông tin nhà hàng.",
      });
    }
    res.json({ success: true, data: restaurant });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Tạo hồ sơ nhà hàng mới
export const createRestaurant = async (req, res) => {
  try {
    const existing = await Restaurant.findOne({ ownerId: req.user._id });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Tài khoản này đã sở hữu một nhà hàng.",
      });
    }

    const {
      name,
      description,
      category,
      address,
      phone,
      email,
      logo,
      coverImage,
      deliveryTime,
      coordinates,
    } = req.body;
    if (!name || !category || !address) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ Tên quán, Danh mục chính và Địa chỉ.",
      });
    }

    const created = await Restaurant.create({
      ownerId: req.user._id,
      name,
      description,
      category,
      address,
      coordinates: normalizeCoordinates(coordinates),
      phone,
      email,
      logo,
      coverImage,
      deliveryTime: deliveryTime || "20-30 phút",
    });

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    const status = err.message.includes("tọa độ") ? 400 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Cập nhật thông tin nhà hàng
export const updateRestaurant = async (req, res) => {
  try {
    if (req.userRole !== "RESTAURANT") {
      return res.status(403).json({
        success: false,
        message: "Chỉ nhà hàng mới có thể cập nhật thông tin cửa hàng.",
      });
    }
    if (
      req.body.isOpen !== undefined &&
      typeof req.body.isOpen !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "isOpen phải là true hoặc false.",
      });
    }

    const restaurant = await Restaurant.findOne({ ownerId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Không tìm thấy nhà hàng." });
    }

    const allowedFields = [
      "name",
      "description",
      "category",
      "address",
      "coordinates",
      "phone",
      "email",
      "logo",
      "coverImage",
      "deliveryTime",
      "isOpen",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        restaurant[field] =
          field === "coordinates"
            ? normalizeCoordinates(req.body[field])
            : req.body[field];
      }
    });

    await restaurant.save();
    res.json({ success: true, data: restaurant });
  } catch (err) {
    const status = err.message.includes("tọa độ") ? 400 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};