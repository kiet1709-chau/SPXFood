import { Router } from "express";
import { protectedRoute } from "../middlewares/authMiddleware.js";
import {
  handleGetDriverProfile,
  handleUpdateDriverProfile,
  handleListAssignments,
  handleGetAssignment,
  handleUpdateStatus,
  handleTrackOrder,
  handleListDriverNotifications,
  handleMarkDriverNotificationRead,
  handleMarkAllDriverNotificationsRead,
  handleGetDriverSettings,
  handleUpdateDriverStatus,
  handleUpdateAutoAccept,
  handleGetDriverQueue,
  handleGetAvailableOrders,
  handleAcceptOrder,
} from "../controllers/deliveryController.js";

const router = Router();

router.use(protectedRoute);

router.get("/driver-profile", handleGetDriverProfile);
router.put("/driver-profile", handleUpdateDriverProfile);
router.get("/driver/settings", handleGetDriverSettings);
router.patch("/driver/status", handleUpdateDriverStatus);
router.patch("/driver/auto-accept", handleUpdateAutoAccept);
router.get("/driver/queue", handleGetDriverQueue);
router.get("/available-orders", handleGetAvailableOrders);
router.post("/orders/:orderId/accept", handleAcceptOrder);
router.get("/assignments", handleListAssignments);
router.get("/assignments/:orderCode", handleGetAssignment);
router.patch("/assignments/:orderCode/status", handleUpdateStatus);
router.get("/track/:orderCode", handleTrackOrder);
router.get("/notifications", handleListDriverNotifications);
router.patch("/notifications/read-all", handleMarkAllDriverNotificationsRead);
router.patch("/notifications/:notificationId/read", handleMarkDriverNotificationRead);

export default router;
