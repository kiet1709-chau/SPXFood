import mongoose from "mongoose";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import Order from "../models/Order.js";
import DeliveryAssignment from "../models/DeliveryAssignment.js";

// ==============================
// HELPER FUNCTIONS
// ==============================

// Tránh nhập biểu thức Regex tùy ý khi tìm kiếm
const escapeRegex = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Phân trang
const getPagination = (query) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

// Kiểm tra MongoDB ObjectId
const isValidId = (id) => mongoose.isValidObjectId(id);

// ==============================
// 1. QUẢN LÝ TÀI KHOẢN
// ==============================

// GET /api/admin/users
export const getAllUsers = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search = "", role = "", isActive = "" } = req.query;

    const filter = {};

    if (search.trim()) {
      const keyword = escapeRegex(search.trim());

      filter.$or = [
        { displayName: { $regex: keyword, $options: "i" } },
        { email: { $regex: keyword, $options: "i" } },
        { phone: { $regex: keyword, $options: "i" } },
      ];
    }

    if (role) {
      const validRoles = ["CUSTOMER", "RESTAURANT", "DRIVER", "ADMIN"];

      if (!validRoles.includes(role)) {
        return res.status(400).json({
          message: "Vai trò không hợp lệ.",
        });
      }

      filter.role = role;
    }

    if (isActive === "true") filter.isActive = true;
    if (isActive === "false") filter.isActive = false;

    const [users, totalUsers] = await Promise.all([
      User.find(filter)
        .select("-hashedPassword -resetPasswordToken -resetPasswordExpires")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      message: "Lấy danh sách tài khoản thành công.",
      users,
      pagination: {
        currentPage: page,
        pageLimit: limit,
        totalUsers,
        totalPages: Math.ceil(totalUsers / limit),
      },
    });
  } catch (error) {
    console.error("Lỗi getAllUsers:", error);

    return res.status(500).json({
      message: "Không thể lấy danh sách tài khoản.",
    });
  }
};

// GET /api/admin/users/:userId
export const getUserById = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!isValidId(userId)) {
      return res.status(400).json({
        message: "ID tài khoản không hợp lệ.",
      });
    }

    const user = await User.findById(userId)
      .select("-hashedPassword -resetPasswordToken -resetPasswordExpires")
      .lean();

    if (!user) {
      return res.status(404).json({
        message: "Không tìm thấy tài khoản.",
      });
    }

    return res.status(200).json({
      message: "Lấy thông tin tài khoản thành công.",
      user,
    });
  } catch (error) {
    console.error("Lỗi getUserById:", error);

    return res.status(500).json({
      message: "Không thể lấy thông tin tài khoản.",
    });
  }
};

// PATCH /api/admin/users/:userId/status
export const updateUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (!isValidId(userId)) {
      return res.status(400).json({
        message: "ID tài khoản không hợp lệ.",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive phải là true hoặc false.",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "Không tìm thấy tài khoản.",
      });
    }

    // Không cho Admin tự khóa tài khoản Admin
    if (
      String(user.role || "")
        .trim()
        .toUpperCase() === "ADMIN"
    ) {
      return res.status(403).json({
        message: "Không thể thay đổi trạng thái tài khoản Admin.",
      });
    }

    user.isActive = isActive;
    if (String(user.role || "").trim().toUpperCase() === "DRIVER" && !isActive) {
      user.driverStatus = "OFFLINE";
      user.autoAcceptOrders = false;
    }
    await user.save();

    return res.status(200).json({
      message: isActive
        ? "Mở khóa tài khoản thành công."
        : "Khóa tài khoản thành công.",
      user: {
        id: user._id,
        displayName: user.displayName,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        ...(String(user.role || "").trim().toUpperCase() === "DRIVER"
          ? { driverStatus: user.driverStatus }
          : {}),
      },
    });
  } catch (error) {
    console.error("Lỗi updateUserStatus:", error);

    return res.status(500).json({
      message: "Không thể cập nhật trạng thái tài khoản.",
    });
  }
};

// ==============================
// 2. QUẢN LÝ NHÀ HÀNG
// ==============================

// GET /api/admin/restaurants
export const getAllRestaurants = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search = "", isActive = "" } = req.query;

    const filter = {};

    // Tìm kiếm theo tên, địa chỉ, danh mục, email và số điện thoại
    if (search.trim()) {
      const keyword = escapeRegex(search.trim());

      filter.$or = [
        { name: { $regex: keyword, $options: "i" } },
        { address: { $regex: keyword, $options: "i" } },
        { category: { $regex: keyword, $options: "i" } },
        { phone: { $regex: keyword, $options: "i" } },
        { email: { $regex: keyword, $options: "i" } },
      ];
    }

    // Lọc theo trạng thái hoạt động
    if (isActive === "true") filter.isActive = true;
    if (isActive === "false") filter.isActive = false;

    const [restaurants, totalRestaurants] = await Promise.all([
      Restaurant.find(filter)
        .populate("ownerId", "displayName email phone isActive")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Restaurant.countDocuments(filter),
    ]);
    const restaurantData = restaurants.map((restaurant) => ({
      ...restaurant,
      isOpen: restaurant.isOpen ?? true,
    }));

    return res.status(200).json({
      message: "Lấy danh sách nhà hàng thành công.",
      restaurants: restaurantData,
      pagination: {
        currentPage: page,
        pageLimit: limit,
        totalRestaurants,
        totalPages: Math.ceil(totalRestaurants / limit),
      },
    });
  } catch (error) {
    console.error("Lỗi getAllRestaurants:", error);

    return res.status(500).json({
      message: "Không thể lấy danh sách nhà hàng.",
    });
  }
};

// GET /api/admin/restaurants/:restaurantId
export const getRestaurantById = async (req, res) => {
  try {
    const { restaurantId } = req.params;

    if (!isValidId(restaurantId)) {
      return res.status(400).json({
        message: "ID nhà hàng không hợp lệ.",
      });
    }

    const restaurant = await Restaurant.findById(restaurantId)
      .populate("ownerId", "displayName email phone isActive")
      .lean();

    if (!restaurant) {
      return res.status(404).json({
        message: "Không tìm thấy nhà hàng.",
      });
    }

    return res.status(200).json({
      message: "Lấy thông tin nhà hàng thành công.",
      restaurant: { ...restaurant, isOpen: restaurant.isOpen ?? true },
    });
  } catch (error) {
    console.error("Lỗi getRestaurantById:", error);

    return res.status(500).json({
      message: "Không thể lấy thông tin nhà hàng.",
    });
  }
};

// PATCH /api/admin/restaurants/:restaurantId/status
export const updateRestaurantStatus = async (req, res) => {
  try {
    const { restaurantId } = req.params;
    const { isActive } = req.body;

    if (!isValidId(restaurantId)) {
      return res.status(400).json({
        message: "ID nhà hàng không hợp lệ.",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive phải là true hoặc false.",
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        message: "Không tìm thấy nhà hàng.",
      });
    }

    // Admin được phép khóa hoặc mở hoạt động nhà hàng trực tiếp
    restaurant.isActive = isActive;

    await restaurant.save();

    return res.status(200).json({
      message: isActive
        ? "Mở hoạt động nhà hàng thành công."
        : "Tạm ngừng nhà hàng thành công.",
      restaurant,
    });
  } catch (error) {
    console.error("Lỗi updateRestaurantStatus:", error);

    return res.status(500).json({
      message: "Không thể cập nhật trạng thái nhà hàng.",
    });
  }
};

// ==============================
// 3. QUẢN LÝ TÀI XẾ
// ==============================

// GET /api/admin/drivers/statistics
export const getDriverStatistics = async (req, res) => {
  try {
    const driverFilter = { role: { $regex: /^DRIVER$/i } };
    const [total, active, inactive] = await Promise.all([
      User.countDocuments(driverFilter),
      User.countDocuments({
        ...driverFilter,
        driverStatus: "ONLINE",
        isActive: true,
      }),
      User.countDocuments({ ...driverFilter, isActive: false }),
    ]);

    return res.status(200).json({
      message: "Lấy thống kê tài xế thành công.",
      statistics: { total, active, inactive },
    });
  } catch (error) {
    console.error("Lỗi getDriverStatistics:", error);
    return res.status(500).json({
      message: "Không thể lấy thống kê tài xế.",
    });
  }
};

// GET /api/admin/drivers
export const getAllDrivers = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search = "", isActive = "", driverStatus = "" } = req.query;

    const filter = { role: { $regex: /^DRIVER$/i } };

    if (search.trim()) {
      const keyword = escapeRegex(search.trim());

      filter.$or = [
        { displayName: { $regex: keyword, $options: "i" } },
        { email: { $regex: keyword, $options: "i" } },
        { phone: { $regex: keyword, $options: "i" } },
      ];
    }

    if (isActive === "true") filter.isActive = true;
    if (isActive === "false") filter.isActive = false;
    if (driverStatus) {
      const normalizedStatus = String(driverStatus).toUpperCase();
      if (!["ONLINE", "OFFLINE", "BUSY"].includes(normalizedStatus)) {
        return res.status(400).json({ message: "Trạng thái tài xế không hợp lệ." });
      }
      filter.driverStatus = normalizedStatus;
    }

    const [drivers, totalDrivers] = await Promise.all([
      User.find(filter)
        .select("-hashedPassword -resetPasswordToken -resetPasswordExpires")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    const activeCounts = await DeliveryAssignment.aggregate([
      {
        $match: {
          status: { $in: ["ASSIGNED", "PICKED_UP", "DELIVERING", "FAILED", "RETURNING"] },
        },
      },
      { $group: { _id: "$driverId", activeCount: { $sum: 1 } } },
    ]);
    const countByDriver = new Map(
      activeCounts.map((item) => [String(item._id), item.activeCount]),
    );
    const queueCounts = await DeliveryAssignment.aggregate([
      {
        $match: {
          status: { $in: ["ASSIGNED", "PICKED_UP", "DELIVERING"] },
        },
      },
      {
        $group: {
          _id: "$driverId",
          waitingCount: {
            $sum: { $cond: [{ $eq: ["$status", "ASSIGNED"] }, 1, 0] },
          },
          deliveringCount: {
            $sum: { $cond: [{ $in: ["$status", ["PICKED_UP", "DELIVERING"]] }, 1, 0] },
          },
        },
      },
    ]);
    const queueCountByDriver = new Map(
      queueCounts.map((item) => [
        String(item._id),
        {
          waitingCount: item.waitingCount || 0,
          deliveringCount: item.deliveringCount || 0,
        },
      ]),
    );
    const enrichedDrivers = drivers.map((driver) => {
      const queueCount = queueCountByDriver.get(String(driver._id)) || {};
      return {
        ...driver,
        driverStatus: driver.driverStatus || "OFFLINE",
        activeAssignmentCount: countByDriver.get(String(driver._id)) || 0,
        waitingAssignmentCount: queueCount.waitingCount || 0,
        deliveringAssignmentCount: queueCount.deliveringCount || 0,
      };
    });

    return res.status(200).json({
      message: "Lấy danh sách tài xế thành công.",
      drivers: enrichedDrivers,
      pagination: {
        currentPage: page,
        pageLimit: limit,
        totalDrivers,
        totalPages: Math.ceil(totalDrivers / limit),
      },
    });
  } catch (error) {
    console.error("Lỗi getAllDrivers:", error);

    return res.status(500).json({
      message: "Không thể lấy danh sách tài xế.",
    });
  }
};

// GET /api/admin/drivers/:driverId
export const getDriverById = async (req, res) => {
  try {
    const { driverId } = req.params;

    if (!isValidId(driverId)) {
      return res.status(400).json({
        message: "ID tài xế không hợp lệ.",
      });
    }

    const driver = await User.findOne({
      _id: driverId,
      role: { $regex: /^DRIVER$/i },
    })
      .select("-hashedPassword -resetPasswordToken -resetPasswordExpires")
      .lean();

    if (!driver) {
      return res.status(404).json({
        message: "Không tìm thấy tài xế.",
      });
    }

    // Đếm tổng số đơn tài xế đã giao thành công
    const deliveredOrders = await Order.countDocuments({
      driverId: driver._id,
      status: "DELIVERED",
    });
    const [activeCount, waitingCount, deliveringCount] = await Promise.all([
      DeliveryAssignment.countDocuments({
        driverId: driver._id,
        status: { $in: ["ASSIGNED", "PICKED_UP", "DELIVERING", "FAILED", "RETURNING"] },
      }),
      DeliveryAssignment.countDocuments({
        driverId: driver._id,
        status: "ASSIGNED",
      }),
      DeliveryAssignment.countDocuments({
        driverId: driver._id,
        status: { $in: ["PICKED_UP", "DELIVERING"] },
      }),
    ]);

    return res.status(200).json({
      message: "Lấy thông tin tài xế thành công.",
      driver: { ...driver, driverStatus: driver.driverStatus || "OFFLINE" },
      deliveredOrders,
      activeAssignmentCount: activeCount,
      waitingAssignmentCount: waitingCount,
      deliveringAssignmentCount: deliveringCount,
    });
  } catch (error) {
    console.error("Lỗi getDriverById:", error);

    return res.status(500).json({
      message: "Không thể lấy thông tin tài xế.",
    });
  }
};

// ==============================
// 4. GIÁM SÁT ĐƠN HÀNG
// ==============================

// GET /api/admin/orders
export const getAllOrders = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const {
      search = "",
      status = "",
      restaurantId = "",
      driverId = "",
    } = req.query;

    const filter = {};

    if (search.trim()) {
      const keyword = escapeRegex(search.trim());

      // Tìm thêm theo tên nhà hàng
      const matchingRestaurants = await Restaurant.find({
        name: { $regex: keyword, $options: "i" },
      }).distinct("_id");

      filter.$or = [
        { orderCode: { $regex: keyword, $options: "i" } },
        { customerName: { $regex: keyword, $options: "i" } },
        { phone: { $regex: keyword, $options: "i" } },
        { restaurantId: { $in: matchingRestaurants } },
      ];
    }

    if (status) {
      const validStatuses = [
        "PENDING",
        "CONFIRMED",
        "PREPARING",
        "READY_FOR_PICKUP",
        "DELIVERING",
        "DELIVERED",
        "REJECTED",
        "CANCELLED",
      ];

      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          message: "Trạng thái đơn hàng không hợp lệ.",
        });
      }

      filter.status = status;
    }

    if (restaurantId) {
      if (!isValidId(restaurantId)) {
        return res.status(400).json({
          message: "ID nhà hàng không hợp lệ.",
        });
      }

      filter.restaurantId = restaurantId;
    }

    if (driverId) {
      if (!isValidId(driverId)) {
        return res.status(400).json({
          message: "ID tài xế không hợp lệ.",
        });
      }

      filter.driverId = driverId;
    }

    const [orders, totalOrders, statusStatistics] = await Promise.all([
      Order.find(filter)
        .populate("userId", "displayName email phone")
        .populate("restaurantId", "name address phone")
        .populate("driverId", "displayName phone")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Order.countDocuments(filter),

      // Thống kê toàn bộ đơn hàng, không phụ thuộc bộ lọc trang
      Order.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const statistics = {
      totalOrders: 0,
      PENDING: 0,
      CONFIRMED: 0,
      PREPARING: 0,
      READY_FOR_PICKUP: 0,
      DELIVERING: 0,
      DELIVERED: 0,
      REJECTED: 0,
      CANCELLED: 0,
    };

    statusStatistics.forEach((item) => {
      statistics[item._id] = item.count;
      statistics.totalOrders += item.count;
    });

    return res.status(200).json({
      message: "Lấy danh sách đơn hàng thành công.",
      orders,
      statistics,
      pagination: {
        currentPage: page,
        pageLimit: limit,
        totalOrders,
        totalPages: Math.ceil(totalOrders / limit),
      },
    });
  } catch (error) {
    console.error("Lỗi getAllOrders:", error);

    return res.status(500).json({
      message: "Không thể lấy danh sách đơn hàng.",
    });
  }
};

// GET /api/admin/orders/:orderId
export const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!isValidId(orderId)) {
      return res.status(400).json({
        message: "ID đơn hàng không hợp lệ.",
      });
    }

    const order = await Order.findById(orderId)
      .populate("userId", "displayName email phone")
      .populate("restaurantId", "name address phone")
      .populate("driverId", "displayName phone")
      .lean();

    if (!order) {
      return res.status(404).json({
        message: "Không tìm thấy đơn hàng.",
      });
    }

    return res.status(200).json({
      message: "Lấy chi tiết đơn hàng thành công.",
      order,
    });
  } catch (error) {
    console.error("Lỗi getOrderById:", error);

    return res.status(500).json({
      message: "Không thể lấy chi tiết đơn hàng.",
    });
  }
};

// PATCH /api/admin/orders/:orderId/assign-driver
export const assignDriver = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { driverId } = req.body;

    if (!isValidId(orderId) || !isValidId(driverId)) {
      return res.status(400).json({
        message: "ID đơn hàng hoặc ID tài xế không hợp lệ.",
      });
    }

    const [order, driver] = await Promise.all([
      Order.findById(orderId),
      User.findOne({
        _id: driverId,
        role: { $regex: /^DRIVER$/i },
        isActive: true,
      }),
    ]);

    if (!order) {
      return res.status(404).json({
        message: "Không tìm thấy đơn hàng.",
      });
    }

    if (!driver) {
      return res.status(404).json({
        message: "Không tìm thấy tài xế đang hoạt động.",
      });
    }

    if (order.status !== "READY_FOR_PICKUP") {
      return res.status(400).json({
        message: "Chỉ có thể phân công tài xế cho đơn đã sẵn sàng giao.",
      });
    }

    const existingAssignment = await DeliveryAssignment.findOne({
      orderId: order._id,
    });

    if (existingAssignment) {
      if (String(existingAssignment.driverId) === String(driver._id)) {
        return res.status(200).json({
          message: "Tài xế này đã được phân công cho đơn hàng.",
          order,
        });
      }

      return res.status(409).json({
        message:
          "Đơn hàng đã có phân công giao hàng và không thể phân công lại.",
      });
    }

    const restaurant = await Restaurant.findById(order.restaurantId)
      .select("address coordinates")
      .lean();

    const previousDriverId = order.driverId;
    order.driverId = driver._id;
    await order.save();

    try {
      await DeliveryAssignment.create({
        orderId: order._id,
        orderCode: order.orderCode,
        driverId: driver._id,
        customerName: order.customerName,
        customerPhone: order.phone,
        pickupAddress: restaurant?.address || "",
        pickupCoords: restaurant?.coordinates || null,
        dropoffAddress: order.address,
        dropoffCoords: order.dropoffCoords || null,
        itemsSummary: order.items
          .map((item) => `${item.quantity}x ${item.name}`)
          .join(", "),
        codAmount: order.total,
        paymentMethod: "COD",
        status: "ASSIGNED",
        statusHistory: [
          {
            status: "ASSIGNED",
            note: "Tài xế được Admin phân công.",
            timestamp: new Date(),
          },
        ],
      });
    } catch (assignmentError) {
      order.driverId = previousDriverId;
      await order.save();
      throw assignmentError;
    }

    return res.status(200).json({
      message: "Phân công tài xế thành công.",
      order,
    });
  } catch (error) {
    console.error("Lỗi assignDriver:", error);

    return res.status(500).json({
      message: "Không thể phân công tài xế.",
    });
  }
};

// ==============================
// 5. THỐNG KÊ DASHBOARD
// ==============================

// GET /api/admin/dashboard
export const getDashboardStats = async (req, res) => {
  try {
    // Xác định ngày hiện tại theo múi giờ Việt Nam
    const todayKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    // Tạo danh sách 7 ngày gần nhất, bao gồm hôm nay
    const dateCursor = new Date(`${todayKey}T00:00:00Z`);
    const dateKeys = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(dateCursor);
      date.setUTCDate(date.getUTCDate() - i);
      dateKeys.push(date.toISOString().slice(0, 10));
    }

    const startDate = new Date(`${dateKeys[0]}T00:00:00+07:00`);

    const [
      totalOrders,
      totalUsers,
      revenueResult,
      ratingResult,
      recentOrders,
      orderOverviewResult,
    ] = await Promise.all([
      // Tổng số đơn hàng
      Order.countDocuments(),

      // Tổng số tài khoản
      User.countDocuments(),

      // Tổng doanh thu từ đơn đã giao thành công
      Order.aggregate([
        {
          $match: {
            status: "DELIVERED",
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$total" },
          },
        },
      ]),

      // Điểm đánh giá trung bình của nhà hàng
      Restaurant.aggregate([
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" },
          },
        },
      ]),

      // 5 đơn hàng mới nhất
      Order.find()
        .populate("userId", "displayName email")
        .populate("restaurantId", "name")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      // Thống kê số đơn được tạo trong 7 ngày gần nhất
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Ho_Chi_Minh",
              },
            },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ]),
    ]);

    // Bổ sung những ngày không có đơn hàng với giá trị 0
    const orderOverview = dateKeys.map((date) => {
      const found = orderOverviewResult.find((item) => item._id === date);

      return {
        date,
        count: found ? found.count : 0,
      };
    });

    return res.status(200).json({
      message: "Lấy dữ liệu Dashboard thành công.",
      statistics: {
        totalOrders,
        totalRevenue: revenueResult[0]?.totalRevenue || 0,
        totalUsers,
        averageRating: Number((ratingResult[0]?.averageRating || 0).toFixed(1)),
      },
      recentOrders,
      orderOverview,
    });
  } catch (error) {
    console.error("Lỗi getDashboardStats:", error);

    return res.status(500).json({
      message: "Không thể lấy dữ liệu Dashboard.",
    });
  }
};
