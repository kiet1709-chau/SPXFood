import Cart from "../models/Cart.js";
import DeliveryAssignment from "../models/DeliveryAssignment.js";
import Food from "../models/Food.js";
import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";
import { autoAssignDriver } from "../services/deliveryService.js";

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
      return res
        .status(400)
        .json({ success: false, message: "Vui lòng nhập đầy đủ thông tin nhận hàng" });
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
      return res.status(400).json({ success: false, message: "Giỏ hàng đang trống" });
    }

    // Đảm bảo chỉ tài khoản CUSTOMER mới được đặt hàng
    if (!req.user || String(req.user.role || "").trim().toUpperCase() !== "CUSTOMER") {
      return res.status(403).json({ success: false, message: "Chỉ khách hàng mới được đặt hàng." });
    }
    const validUserId = req.user._id;

    // 1. Lấy thông tin gốc của tất cả món trong giỏ từ DB để xác định đúng nhà hàng của từng món
    const foodIds = items.map((i) => i.foodId);
    const dbFoods = await Food.find({ _id: { $in: foodIds } }).populate("restaurantId", "name");
    const foodMap = new Map(dbFoods.map((f) => [String(f._id), f]));

    // 2. Gom nhóm các món theo từng nhà hàng (restaurantId)
    const groupsByRestaurant = new Map();

    for (const item of items) {
      const foodDoc = foodMap.get(String(item.foodId));
      if (!foodDoc || !foodDoc.restaurantId) {
        return res.status(400).json({
          success: false,
          message: `Không xác định được nhà hàng của món "${item.name || item.foodId}"`,
        });
      }

      const restObj = foodDoc.restaurantId;
      const restId = String(restObj._id || restObj);
      const restName = restObj.name || "Nhà hàng SPXFood";

      if (!groupsByRestaurant.has(restId)) {
        groupsByRestaurant.set(restId, {
          restaurantId: restObj._id || restObj,
          restaurantName: restName,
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
        restaurantGroups.length > 1 ? `SPX-${baseCode}-${idx + 1}` : `SPX-${baseCode}`;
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
    if (!req.user || String(req.user.role || "").trim().toUpperCase() !== "CUSTOMER") {
      return res
        .status(403)
        .json({ success: false, message: "Chỉ khách hàng mới xem được đơn đặt của mình." });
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
      return res.status(404).json({ success: false, message: "Bạn chưa đăng ký nhà hàng." });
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
      return res.status(404).json({ success: false, message: "Bạn chưa đăng ký nhà hàng." });
    }

    const { status } = req.body;
    const allowedStatuses = ["CONFIRMED", "PREPARING", "READY_FOR_PICKUP", "REJECTED"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái cập nhật không hợp lệ đối với nhà hàng.",
      });
    }

    const order = await Order.findOne({ _id: req.params.id, restaurantId: restaurant._id });
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy đơn hàng thuộc quán của bạn." });
    }

    order.status = status;
    await order.save();

    if (status === "READY_FOR_PICKUP") {
      await autoAssignDriver(order._id);
    } else if (status === "REJECTED") {
      const assignment = await DeliveryAssignment.findOne({ orderId: order._id });
      if (assignment && assignment.status !== "CANCELLED") {
        assignment.status = "CANCELLED";
        assignment.statusHistory.push({
          status: "CANCELLED",
          note: "Nhà hàng đã hủy đơn hàng.",
          timestamp: new Date(),
        });
        await assignment.save();
      }
    }

    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};