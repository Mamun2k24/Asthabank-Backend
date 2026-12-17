
import { Banner } from "../model/index.model.js";
import fs from "fs/promises";
import path from "path";
import { UPLOAD_DIR } from "../config/paths.js";

const BANNER_DIR = path.join(UPLOAD_DIR, "banners");

// POST: Upload banner to server
export const addBanner = async (req, res) => {
  try {
    const { title } = req.body;

    if (!req.file) {
      return res.status(400).json({
        message: "Image is required",
      });
    }

    const imageUrl = `/uploads/banners/${req.file.filename}`;

    const newBanner = new Banner({
      imageUrl,
      title: title || "",
    });

    await newBanner.save();

    return res.status(201).json({
      message: "Banner uploaded successfully",
      banner: newBanner,
    });

  } catch (error) {
    // Remove uploaded file if database save fails
    if (req.file?.path) {
      await fs.unlink(req.file.path).catch(() => {});
    }

    console.error("Banner upload error:", error);

    return res.status(500).json({
      message: "Failed to upload banner",
    });
  }
};


// GET: Fetch all banners
export const getBanners = async (req, res) => {
  try {
    const banners = await Banner.find().sort({
      uploadedAt: -1,
    });

    return res.status(200).json(banners);

  } catch (error) {
    console.error("Fetch banners error:", error);

    return res.status(500).json({
      message: "Failed to fetch banners",
    });
  }
};


// DELETE: Remove banner and server image
export const deleteBanner = async (req, res) => {
  try {
    const { id } = req.params;

    const banner = await Banner.findById(id);

    if (!banner) {
      return res.status(404).json({
        message: "Banner not found",
      });
    }

    const deleted = await Banner.findByIdAndDelete(id);

    // Delete only locally stored banner files.
    // Old ImgBB URLs will remain unaffected.
    if (banner.imageUrl?.startsWith("/uploads/banners/")) {
      const filename = path.basename(banner.imageUrl);
      const filePath = path.join(BANNER_DIR, filename);

      try {
        await fs.unlink(filePath);
      } catch (error) {
        if (error.code !== "ENOENT") {
          console.error("Banner file deletion error:", error);
        }
      }
    }

    return res.status(200).json({
      message: "Banner deleted successfully",
      banner: deleted,
    });

  } catch (error) {
    console.error("Delete banner error:", error);

    return res.status(500).json({
      message: "Failed to delete banner",
    });
  }
};
