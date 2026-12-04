import express from "express";
import {
  getFoods,
  getMyFoods,
  createFood,
  updateFood,
  toggleFoodAvailability,
  deleteFood,
  renameCategory,
} from "../controllers/foodController.js";
import { protectedRoute } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Public
router.get("/", getFoods);

// Merchant / Chủ nhà hàng
router.get("/my-foods", protectedRoute, getMyFoods);
router.post("/", protectedRoute, createFood);
router.put("/categories/rename", protectedRoute, renameCategory);
router.put("/:id", protectedRoute, updateFood);
router.patch("/:id/availability", protectedRoute, toggleFoodAvailability);
router.delete("/:id", protectedRoute, deleteFood);

export default router;