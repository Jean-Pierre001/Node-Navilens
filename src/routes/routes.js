/* ==========================================================================
   MAIN ROUTES INDEX
   ========================================================================== */

import { Router } from "express";
import { showCreate, createMarker, showQr, showReader, getMarker } from "../controllers/base.controller.js";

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