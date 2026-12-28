import { Banner } from "../model/index.model.js";
import fs from "fs/promises";
import path from "path";
import { UPLOAD_DIR } from "../config/paths.js";

const BANNER_DIR = path.join(UPLOAD_DIR, "banners");

function readPlacement(body = {}, partial = false) {
  const fields = {};
  if (!partial || body.position !== undefined) {
    const position = body.position ?? "main";
    if (!["main", "side"].includes(position)) throw new Error("Invalid banner position");
    fields.position = position;
  }
  if (!partial || body.to !== undefined) {
    if (body.to !== undefined && typeof body.to !== "string") throw new Error("Invalid banner link");
    const to = (body.to || "").trim();
    if (to.length > 2048 || /[\\\x00-\x20\x7f]/.test(to)) throw new Error("Invalid banner link");
    if (to && !(to.startsWith("/") && !to.startsWith("//"))) {
      let url;
      try { url = new URL(to); } catch { throw new Error("Use an internal path or HTTP(S) link"); }
      if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password) {
        throw new Error("Invalid banner link");
      }
    }
    fields.to = to;
  }
  return fields;
}

export const addBanner = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Image is required" });
  let placement;
  try { placement = readPlacement(req.body); }
  catch (error) {
    if (req.file.path) await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ message: error.message });
  }
  try {
    const banner = await Banner.create({
      imageUrl: `/uploads/banners/${req.file.filename}`,
      title: typeof req.body?.title === "string" ? req.body.title : "",
      ...placement,
    });
    return res.status(201).json({ message: "Banner uploaded successfully", banner });
  } catch (error) {
    if (req.file.path) await fs.unlink(req.file.path).catch(() => {});
    console.error("Banner upload error:", error);
    return res.status(500).json({ message: "Failed to upload banner" });
  }
};

export const getBanners = async (req, res) => {
  try {
    const banners = await Banner.find().sort({ uploadedAt: -1, _id: -1 });
    return res.status(200).json(banners);
  } catch (error) {
    console.error("Fetch banners error:", error);
    return res.status(500).json({ message: "Failed to fetch banners" });
  }
};

export const updateBanner = async (req, res) => {
  let fields;
  try { fields = readPlacement(req.body, true); }
  catch (error) { return res.status(400).json({ message: error.message }); }
  if (!Object.keys(fields).length) return res.status(400).json({ message: "No placement or link provided" });
  try {
    const banner = await Banner.findByIdAndUpdate(req.params.id, { $set: fields }, { new: true, runValidators: true });
    if (!banner) return res.status(404).json({ message: "Banner not found" });
    return res.json({ message: "Banner updated successfully", banner });
  } catch (error) {
    console.error("Update banner error:", error);
    return res.status(error.name === "CastError" ? 400 : 500).json({ message: "Failed to update banner" });
  }
};

export const deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findByIdAndDelete(req.params.id);
    if (!banner) return res.status(404).json({ message: "Banner not found" });
    if (banner.imageUrl?.startsWith("/uploads/banners/")) {
      const filename = path.basename(banner.imageUrl);
      if (filename && filename !== "." && filename !== "..") {
        await fs.unlink(path.join(BANNER_DIR, filename)).catch((error) => {
          if (error.code !== "ENOENT") console.error("Banner file deletion error:", error);
        });
      }
    }
    return res.json({ message: "Banner deleted successfully", banner });
  } catch (error) {
    console.error("Delete banner error:", error);
    return res.status(error.name === "CastError" ? 400 : 500).json({ message: "Failed to delete banner" });
  }
};
