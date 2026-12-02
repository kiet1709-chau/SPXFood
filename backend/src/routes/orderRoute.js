import express from "express";
import {
  createOrder,
  getOrders,
  getRestaurantOrders,
  updateRestaurantOrderStatus,
} from "../controllers/orderController.js";
import { protectedRoute } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Public / Customer
router.get("/", getOrders);
router.post("/", createOrder);

// Merchant / Chủ nhà hàng
router.get("/restaurant", protectedRoute, getRestaurantOrders);
router.patch("/:id/restaurant-status", protectedRoute, updateRestaurantOrderStatus);

export default router;