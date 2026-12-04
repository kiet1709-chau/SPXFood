import { Router } from "express";
import {
  handleGetDriverProfile,
  handleUpdateDriverProfile,
  handleListAssignments,
  handleAcceptAssignment,
  handleUpdateStatus,
  handleTrackOrder,
  handleSeedSamples,
} from "../controllers/deliveryController.js";

const router = Router();

router.get("/driver-profile", handleGetDriverProfile);
router.put("/driver-profile", handleUpdateDriverProfile);

router.get("/assignments", handleListAssignments);
router.post("/assignments/seed", handleSeedSamples);
router.post("/assignments/:orderCode/accept", handleAcceptAssignment);
router.patch("/assignments/:orderCode/status", handleUpdateStatus);

router.get("/track/:orderCode", handleTrackOrder);

export default router;
