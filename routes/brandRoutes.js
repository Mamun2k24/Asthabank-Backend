
import express from "express";

import upload, {
  setUploadFolder,
} from "../middleware/upload.js";

import {
  addBrand,
  getBrands,
  updateBrand,
  deleteBrand,
} from "../controller/brandController.js";

const router = express.Router();

// ADD BRAND
router.post(
  "/",
  setUploadFolder("brands"),
  upload.single("logo"),
  addBrand
);

// GET ALL BRANDS
router.get("/", getBrands);

// UPDATE BRAND
router.put(
  "/:id",
  setUploadFolder("brands"),
  upload.single("logo"),
  updateBrand
);

// DELETE BRAND
router.delete("/:id", deleteBrand);

export default router;
