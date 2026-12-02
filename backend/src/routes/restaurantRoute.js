import express from "express";
import {
  getRestaurants,
  getMyRestaurant,
  createRestaurant,
  updateRestaurant,
} from "../controllers/restaurantController.js";
import { protectedRoute } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Public
router.get("/", getRestaurants);

// Merchant / Chủ nhà hàng
router.get("/my-restaurant", protectedRoute, getMyRestaurant);
router.post("/", protectedRoute, createRestaurant);
router.put("/my-restaurant", protectedRoute, updateRestaurant);

export default router;