import express from "express";
import {
  createOrder,
  getOrders,
  getRestaurantOrders,
  updateRestaurantOrderStatus,
  cancelOrder,
} from "../controllers/orderController.js";
import { protectedRoute } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Customer
router.get("/", protectedRoute, getOrders);
router.post("/", protectedRoute, createOrder);
router.patch("/:orderId/cancel", protectedRoute, cancelOrder);

// Merchant / Chủ nhà hàng
router.get("/restaurant", protectedRoute, getRestaurantOrders);
router.patch("/:id/restaurant-status", protectedRoute, updateRestaurantOrderStatus);

export default router;