import express from "express";

import {
  getDashboardStats,

  // Tài khoản
  getAllUsers,
  getUserById,
  updateUserStatus,

  // Nhà hàng
  getAllRestaurants,
  getRestaurantById,
  updateRestaurantStatus,
  // Tài xế
  getDriverStatistics,
  getAllDrivers,
  getDriverById,

  // Đơn hàng
  getAllOrders,
  getOrderById,
} from "../controllers/adminController.js";

import { protectedRoute } from "../middlewares/authMiddleware.js";
import { adminOnly } from "../middlewares/adminMiddleware.js";

const router = express.Router();

// Tất cả API Admin đều phải đăng nhập và có role ADMIN
router.use(protectedRoute, adminOnly);
// DASHBOARD
router.get("/dashboard", getDashboardStats);

// ==============================
// TÀI KHOẢN
// ==============================
router.get("/users", getAllUsers);
router.get("/users/:userId", getUserById);
router.patch("/users/:userId/status", updateUserStatus);

// ==============================
// NHÀ HÀNG
// ==============================

router.get("/restaurants", getAllRestaurants);

router.get("/restaurants/:restaurantId", getRestaurantById);

router.patch("/restaurants/:restaurantId/status", updateRestaurantStatus);

// ==============================
// TÀI XẾ
// ==============================
router.get("/drivers/statistics", getDriverStatistics);
router.get("/drivers", getAllDrivers);
router.get("/drivers/:driverId", getDriverById);

// ==============================
// ĐƠN HÀNG
// ==============================
router.get("/orders", getAllOrders);
router.get("/orders/:orderId", getOrderById);

export default router;
