import { Router } from "express";
import { reverseGeocode } from "../lib/nominatim.js";

export const geocodeRouter = Router();

geocodeRouter.get("/", async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    res.status(400).json({ error: "lat and lng query params required" });
    return;
  }
  const result = await reverseGeocode(lat, lng);
  res.json(result);
});
