import express from "express";
import {
  createOrder,
  getOrders,
  getRestaurantOrders,
  updateRestaurantOrderStatus,
} from "../controllers/orderController.js";
import { protectedRoute } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Customer
router.get("/", protectedRoute, getOrders);
router.post("/", protectedRoute, createOrder);

// Merchant / Chủ nhà hàng
router.get("/restaurant", protectedRoute, getRestaurantOrders);
router.patch("/:id/restaurant-status", protectedRoute, updateRestaurantOrderStatus);

export default router;