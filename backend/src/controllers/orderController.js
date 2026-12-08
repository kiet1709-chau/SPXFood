import Cart from "../models/Cart.js";
import DeliveryAssignment from "../models/DeliveryAssignment.js";
import Food from "../models/Food.js";
import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";
import { autoAssignDriver, syncDriverAssignmentState } from "../services/deliveryService.js";

export const createOrder = async (req, res) => {
  try {
    const {
      userId = "guest",
      customerName,
      phone,
      address,
      dropoffCoords = null,
      note = "",
      items: bodyItems = [],
    } = req.body;

    // Tìm giỏ hàng theo userId, nếu trống thì tìm tiếp giỏ "guest"
    let cart = await Cart.findOne({ userId });
    if (!cart || cart.items.length === 0) {
      cart = await Cart.findOne({ userId: "guest" });
    }

    const items = cart && cart.items.length > 0 ? cart.items : bodyItems;

    if (!customerName || !phone || !address) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin nhận hàng",
      });
    }
    if (
      dropoffCoords &&
      (typeof dropoffCoords.lat !== "number" ||
        typeof dropoffCoords.lng !== "number" ||
        !Number.isFinite(dropoffCoords.lat) ||
        !Number.isFinite(dropoffCoords.lng) ||
        Math.abs(Number(dropoffCoords.lat)) > 90 ||
        Math.abs(Number(dropoffCoords.lng)) > 180)
    ) {
      return res.status(400).json({
        success: false,
        message: "Tọa độ giao hàng không hợp lệ.",
      });
    }
    if (!items || items.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Giỏ hàng đang trống" });
    }

    // Đảm bảo chỉ tài khoản CUSTOMER mới được đặt hàng
    if (
      !req.user ||
      String(req.user.role || "")
        .trim()
        .toUpperCase() !== "CUSTOMER"
    ) {
      return res
        .status(403)
        .json({ success: false, message: "Chỉ khách hàng mới được đặt hàng." });
    }
    const validUserId = req.user._id;

    // 1. Lấy thông tin gốc của tất cả món trong giỏ và danh sách nhà hàng tương ứng
    const foodIds = items.map((i) => i.foodId);
    const dbFoods = await Food.find({ _id: { $in: foodIds } });
    const foodMap = new Map(dbFoods.map((f) => [String(f._id), f]));

    const restaurantIds = [
      ...new Set(
        dbFoods
          .map((f) => (f.restaurantId ? String(f.restaurantId) : null))
          .filter(Boolean)
      ),
    ];
    const dbRestaurants = await Restaurant.find({
      _id: { $in: restaurantIds },
    }).select("name isOpen");
    const restaurantMap = new Map(
      dbRestaurants.map((r) => [String(r._id), r])
    );

    // 2. Kiểm tra trạng thái từng nhà hàng và gom nhóm món theo restaurantId
    const groupsByRestaurant = new Map();

    for (const item of items) {
      const foodDoc = foodMap.get(String(item.foodId));
      if (!foodDoc || !foodDoc.restaurantId) {
        return res.status(400).json({
          success: false,
          message: `Không xác định được nhà hàng của món "${item.name || item.foodId}"`,
        });
      }

      const restId = String(foodDoc.restaurantId);
      const restaurantDoc = restaurantMap.get(restId);
      if (!restaurantDoc) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy nhà hàng của món ăn.",
        });
      }
      if (restaurantDoc.isOpen === false) {
        return res.status(409).json({
          success: false,
          message: `Nhà hàng "${restaurantDoc.name}" hiện đã đóng cửa, bạn chưa thể đặt món.`,
        });
      }

      if (!groupsByRestaurant.has(restId)) {
        groupsByRestaurant.set(restId, {
          restaurantId: restaurantDoc._id,
          restaurantName: restaurantDoc.name || "Nhà hàng SPXFood",
          items: [],
          subtotal: 0,
        });
      }

      const group = groupsByRestaurant.get(restId);
      group.items.push(item);
      group.subtotal += Number(item.price) * Number(item.quantity);
    }

    // 3. Tạo đơn hàng riêng cho từng nhà hàng (khớp tổng tiền thanh toán chung của khách)
    const normalizedPayment = "COD";
    const overallSubtotal = items.reduce(
      (sum, i) => sum + Number(i.price) * Number(i.quantity),
      0
    );
    const overallShippingFee = overallSubtotal >= 100000 ? 0 : 15000;
    const baseCode = Date.now().toString().slice(-6);
    const normalizedCoords = dropoffCoords
      ? { lat: Number(dropoffCoords.lat), lng: Number(dropoffCoords.lng) }
      : null;

    const restaurantGroups = Array.from(groupsByRestaurant.values());
    const createdOrders = [];

    for (let idx = 0; idx < restaurantGroups.length; idx++) {
      const group = restaurantGroups[idx];
      const orderCode =
        restaurantGroups.length > 1
          ? `SPX-${baseCode}-${idx + 1}`
          : `SPX-${baseCode}`;
      const shippingFee = idx === 0 ? overallShippingFee : 0;

      const created = await Order.create({
        orderCode,
        userId: validUserId,
        restaurantId: group.restaurantId,
        customerName,
        phone,
        address,
        dropoffCoords: normalizedCoords,
        note,
        paymentMethod: normalizedPayment,
        items: group.items,
        subtotal: group.subtotal,
        shippingFee,
        total: group.subtotal + shippingFee,
      });

      createdOrders.push({
        ...created.toObject(),
        id: created.orderCode,
        restaurantName: group.restaurantName,
      });
    }

    // 4. Làm trống giỏ hàng chung sau khi đặt thành công
    if (cart) {
      cart.items = [];
      await cart.save();
    }
    await Cart.updateMany(
      { userId: { $in: [userId, String(validUserId), "guest"] } },
      { $set: { items: [] } }
    );

    res.status(201).json({
      success: true,
      data: createdOrders,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getOrders = async (req, res) => {
  try {
    if (
      !req.user ||
      String(req.user.role || "")
        .trim()
        .toUpperCase() !== "CUSTOMER"
    ) {
      return res.status(403).json({
        success: false,
        message: "Chỉ khách hàng mới xem được đơn đặt của mình.",
      });
    }
    const filter = { userId: req.user._id };

    const data = await Order.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Lấy danh sách đơn hàng gửi tới nhà hàng của chủ quán
export const getRestaurantOrders = async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.user._id });
    if (!restaurant) {
      return res
        .status(404)
        .json({ success: false, message: "Bạn chưa đăng ký nhà hàng." });
    }

    const { status } = req.query;
    const filter = { restaurantId: restaurant._id };
    if (status && status !== "ALL") {
      filter.status = status;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Cập nhật trạng thái đơn hàng của nhà hàng
export const updateRestaurantOrderStatus = async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.user._id });
    if (!restaurant) {
      return res
        .status(404)
        .json({ success: false, message: "Bạn chưa đăng ký nhà hàng." });
    }

    const { status } = req.body;
    const allowedStatuses = [
      "CONFIRMED",
      "PREPARING",
      "READY_FOR_PICKUP",
      "REJECTED",
    ];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái cập nhật không hợp lệ đối với nhà hàng.",
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      restaurantId: restaurant._id,
    });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng thuộc quán của bạn.",
      });
    }

    const now = new Date();
    const transitions = {
      CONFIRMED: { allowedCurrent: ["PENDING"], field: "confirmedAt" },
      PREPARING: {
        allowedCurrent: ["PENDING", "CONFIRMED"],
        field: "preparingAt",
      },
      READY_FOR_PICKUP: {
        allowedCurrent: ["PREPARING"],
        field: "readyForPickupAt",
      },
    };

    if (status !== "REJECTED" && !transitions[status]) {
      return res
        .status(400)
        .json({ success: false, message: "Trạng thái cập nhật không hợp lệ." });
    }

    let updated;
    if (status === "REJECTED") {
      if (!["PENDING", "CONFIRMED", "PREPARING"].includes(order.status)) {
        return res.status(400).json({
          success: false,
          message: "Đơn hàng không thể từ chối ở trạng thái hiện tại.",
        });
      }
      updated = await Order.findOneAndUpdate(
        {
          _id: order._id,
          restaurantId: restaurant._id,
          status: { $in: ["PENDING", "CONFIRMED", "PREPARING"] },
        },
        {
          $set: {
            status: "REJECTED",
            rejectedAt: now,
            rejectionReason: String(req.body.reason || "").trim(),
          },
        },
        { new: true, runValidators: true }
      );
    } else {
      const transition = transitions[status];
      const updateFields = { status, [transition.field]: now };
      if (status === "PREPARING" && !order.confirmedAt) {
        updateFields.confirmedAt = now;
      }

      updated = await Order.findOneAndUpdate(
        {
          _id: order._id,
          restaurantId: restaurant._id,
          status: { $in: transition.allowedCurrent },
        },
        { $set: updateFields },
        { new: true, runValidators: true }
      );
    }
    if (!updated) {
      return res.status(409).json({
        success: false,
        message: "Trạng thái đơn hàng đã thay đổi, vui lòng tải lại.",
      });
    }
    const updatedOrder = updated;

    if (status === "READY_FOR_PICKUP") {
      await autoAssignDriver(updatedOrder._id);
    } else if (status === "REJECTED") {
      const assignment = await DeliveryAssignment.findOne({
        orderId: updatedOrder._id,
      });
      if (assignment && assignment.status !== "CANCELLED") {
        assignment.status = "CANCELLED";
        assignment.statusHistory.push({
          status: "CANCELLED",
          note:
            String(req.body.reason || "").trim() ||
            "Nhà hàng đã từ chối đơn hàng.",
          timestamp: now,
        });
        assignment.completedAt = now;
        await assignment.save();
        await syncDriverAssignmentState(assignment.driverId);
      }
    }

    res.json({ success: true, data: updatedOrder });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    if (
      !req.user ||
      String(req.user.role || "")
        .trim()
        .toUpperCase() !== "CUSTOMER"
    ) {
      return res.status(403).json({
        success: false,
        message: "Chỉ khách hàng mới được hủy đơn hàng.",
      });
    }
    if (!req.params.orderId) {
      return res
        .status(400)
        .json({ success: false, message: "Thiếu mã đơn hàng." });
    }

    const reason =
      typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
    const now = new Date();
    const cancelled = await Order.findOneAndUpdate(
      {
        _id: req.params.orderId,
        userId: req.user._id,
        status: { $in: ["PENDING", "CONFIRMED"] },
      },
      {
        $set: {
          status: "CANCELLED",
          cancelledAt: now,
          cancellationReason: reason,
        },
      },
      { new: true, runValidators: true }
    );

    if (!cancelled) {
      const existing = await Order.findOne({ _id: req.params.orderId });
      if (!existing) {
        return res
          .status(404)
          .json({ success: false, message: "Không tìm thấy đơn hàng." });
      }
      if (String(existing.userId) !== String(req.user._id)) {
        return res.status(403).json({
          success: false,
          message: "Bạn không thể hủy đơn hàng của người khác.",
        });
      }
      return res.status(409).json({
        success: false,
        message: ["CANCELLED", "REJECTED"].includes(existing.status)
          ? "Đơn hàng đã được hủy hoặc đã bị từ chối."
          : "Đơn hàng không còn ở trạng thái cho phép hủy.",
      });
    }

    const cancelledAssignment = await DeliveryAssignment.findOneAndUpdate(
      { orderId: cancelled._id, status: { $ne: "CANCELLED" } },
      {
        $set: {
          status: "CANCELLED",
          completedAt: now,
        },
        $push: {
          statusHistory: {
            status: "CANCELLED",
            note: reason || "Khách hàng đã hủy đơn hàng.",
            timestamp: now,
          },
        },
      },
      { new: true }
    );
    if (cancelledAssignment) {
      await syncDriverAssignmentState(cancelledAssignment.driverId);
    }

    return res.json({ success: true, data: cancelled });
  } catch (err) {
    if (err?.name === "CastError") {
      return res
        .status(400)
        .json({ success: false, message: "Mã đơn hàng không hợp lệ." });
    }
    return res.status(500).json({ success: false, message: err.message });
  }
};