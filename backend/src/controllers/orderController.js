import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Food from "../models/Food.js";
import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";
import User from "../models/User.js";

export const createOrder = async (req, res) => {
  try {
    const {
      userId = "guest",
      customerName,
      phone,
      address,
      note = "",
      paymentMethod = "COD",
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
    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: "Giỏ hàng đang trống" });
    }

    const firstFood = await Food.findById(items[0].foodId);
    if (!firstFood || !firstFood.restaurantId) {
      return res
        .status(400)
        .json({ success: false, message: "Không xác định được nhà hàng của món ăn" });
    }

    // Đảm bảo userId đúng chuẩn ObjectId (ưu tiên user đang đăng nhập nếu có)
    const rawUserId = req.user?._id || userId;
    let validUserId;
    if (mongoose.Types.ObjectId.isValid(rawUserId)) {
      validUserId = rawUserId;
    } else {
      const fallbackUser = await User.findOne();
      validUserId = fallbackUser ? fallbackUser._id : new mongoose.Types.ObjectId();
    }

    const normalizedPayment = paymentMethod === "COD" ? "COD" : "BANK_TRANSFER";
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shippingFee = subtotal >= 100000 ? 0 : 15000;
    const orderCode = `SPX-${Date.now().toString().slice(-6)}`;

    const created = await Order.create({
      orderCode,
      userId: validUserId,
      restaurantId: firstFood.restaurantId,
      customerName,
      phone,
      address,
      note,
      paymentMethod: normalizedPayment,
      items,
      subtotal,
      shippingFee,
      total: subtotal + shippingFee,
    });

    // Làm trống giỏ hàng sau khi đặt thành công
    if (cart) {
      cart.items = [];
      await cart.save();
    }
    await Cart.updateMany({ userId: { $in: [userId, "guest"] } }, { $set: { items: [] } });

    res.status(201).json({
      success: true,
      data: { ...created.toObject(), id: created.orderCode },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getOrders = async (req, res) => {
  try {
    const requestedUserId = req.user?._id || req.query.userId;
    const filter =
      requestedUserId && mongoose.Types.ObjectId.isValid(requestedUserId)
        ? { userId: requestedUserId }
        : {};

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
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng thuộc quán của bạn." });
    }

    order.status = status;
    await order.save();

    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};