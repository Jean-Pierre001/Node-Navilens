/* ==========================================================================
   MAIN ROUTES INDEX
   ========================================================================== */

import { Router } from "express";
import { showCreate, createMarker } from "../controllers/marker.controller.js";
import { showQr } from "../controllers/qr.controller.js";
import { showReader } from "../controllers/reader.controller.js";
import { getMarker } from "../controllers/marker.api.controller.js";

const router = Router();

// Página 1: crear QR
router.get("/", showCreate);
router.post("/", createMarker);
router.get("/qr/:code", showQr);

// Página 2: leer QR
router.get("/reader", showReader);
router.get("/q/:code", showReader);
router.get("/api/markers/:code", getMarker);

export default router;