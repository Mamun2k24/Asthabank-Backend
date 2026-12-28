import express from "express";

import upload, { setUploadFolder } from "../middleware/upload.js";

import {
  addBanner,
  getBanners,
  updateBanner,
  deleteBanner,
} from "../controller/bannerController.js";

const router = express.Router();

// ADD BANNER
router.post(
  "/",
  setUploadFolder("banners"),
  upload.single("image"),
  addBanner
);

// GET ALL BANNERS
router.get("/", getBanners);

// UPDATE BANNER PLACEMENT / CLICK LINK
router.patch("/:id", updateBanner);

// DELETE BANNER
router.delete("/:id", deleteBanner);

export default router;
