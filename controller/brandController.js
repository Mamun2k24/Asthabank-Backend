
import { Brand } from "../model/index.model.js";
import fs from "fs/promises";
import path from "path";
import { UPLOAD_DIR } from "../config/paths.js";

// ==========================================
// DELETE FILE HELPER
// ==========================================

const removeFile = async (filePath) => {
  if (!filePath) return;

  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("File delete error:", error);
    }
  }
};

// ==========================================
// DELETE OLD SERVER LOGO
// ==========================================

const deleteLocalLogo = async (logo) => {
  const prefix = "/uploads/brands/";

  if (typeof logo !== "string" || !logo.startsWith(prefix)) {
    return;
  }

  const filename = logo.slice(prefix.length);

  if (!filename || filename !== path.basename(filename) ||
      filename === "." || filename === "..") {
    return;
  }

  const filePath = path.join(
    UPLOAD_DIR,
    "brands",
    filename
  );

  await removeFile(filePath);
};

// ==========================================
// ADD BRAND
// ==========================================

export const addBrand = async (req, res) => {
  let saved = false;

  try {
    const { name, website, isActive } = req.body;
    const file = req.file;

    if (typeof name !== "string" || !name.trim() || !file) {
      await removeFile(file?.path);

      return res.status(400).json({
        message: "Brand name and logo required",
      });
    }

    const brand = await Brand.create({
      name: name.trim(),

      logo: `/uploads/brands/${file.filename}`,

      website: website || "",

      isActive:
        typeof isActive === "string"
          ? isActive === "true"
          : !!isActive,
    });

    saved = true;

    return res.status(201).json({
      message: "Brand added successfully",
      brand,
    });

  } catch (error) {
    if (!saved) {
      await removeFile(req.file?.path);
    }

    console.error("Add brand error:", error);

    return res.status(500).json({
      message: "Failed to add brand",
    });
  }
};

// ==========================================
// GET ALL BRANDS
// ==========================================

export const getBrands = async (req, res) => {
  try {
    const brands = await Brand.find({})
      .sort({ createdAt: -1 });

    return res.status(200).json(brands);

  } catch (error) {
    console.error("Error fetching brands:", error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// ==========================================
// UPDATE BRAND
// ==========================================

export const updateBrand = async (req, res) => {
  let saved = false;

  try {
    const { id } = req.params;
    const { name, website, isActive } = req.body;
    const file = req.file;

    const existingBrand = await Brand.findById(id);

    if (!existingBrand) {
      await removeFile(file?.path);

      return res.status(404).json({
        message: "Brand not found",
      });
    }

    const updateData = {};

    // Update Name
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        await removeFile(file?.path);

        return res.status(400).json({
          message: "Brand name cannot be empty",
        });
      }

      updateData.name = name.trim();
    }

    // Update Website
    if (website !== undefined) {
      updateData.website = website;
    }

    // Update Active Status
    if (isActive !== undefined) {
      updateData.isActive =
        typeof isActive === "string"
          ? isActive === "true"
          : !!isActive;
    }

    // Update Logo
    if (file) {
      updateData.logo =
        `/uploads/brands/${file.filename}`;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "Nothing to update",
      });
    }

    const brand = await Brand.findByIdAndUpdate(
      id,
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!brand) {
      await removeFile(file?.path);

      return res.status(404).json({
        message: "Brand not found",
      });
    }

    saved = true;

    // Delete old logo after successful update
    if (file) {
      await deleteLocalLogo(existingBrand.logo);
    }

    return res.status(200).json({
      message: "Brand updated successfully",
      brand,
    });

  } catch (error) {
    if (!saved) {
      await removeFile(req.file?.path);
    }

    console.error("Update brand error:", error);

    return res.status(500).json({
      message: "Failed to update brand",
    });
  }
};

// ==========================================
// DELETE BRAND
// ==========================================

export const deleteBrand = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await Brand.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        message: "Brand not found",
      });
    }

    // Delete logo from server
    await deleteLocalLogo(deleted.logo);

    return res.status(200).json({
      message: "Brand deleted successfully",
      brand: deleted,
    });

  } catch (error) {
    console.error("Delete brand error:", error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};
