import express from "express";
import upload, { setUploadFolder } from "../middleware/upload.js";
import { protect } from "../middleware/protect.js";
import { isAdmin } from "../middleware/isAdmin.js";
import {
  getGeneralSettings,
  updateGeneralSettings,
  validateLogoType,
  upsertLogo,
  deleteLogo,
} from "../controller/generalSettingsController.js";

const router = express.Router();

router.get("/settings/general", getGeneralSettings);
router.put("/admin/settings/general", protect, isAdmin, updateGeneralSettings);

const logoUpload = [
  protect, isAdmin, validateLogoType, setUploadFolder("general"),
  upload.single("logo"), upsertLogo,
];
const logoDelete = [protect, isAdmin, validateLogoType, deleteLogo];

router.post("/admin/settings/general/logo/:type", ...logoUpload);
router.delete("/admin/settings/general/logo/:type", ...logoDelete);

// Backward compatibility: old logo endpoint means website header.
router.post("/admin/settings/general/logo", ...logoUpload);
router.delete("/admin/settings/general/logo", ...logoDelete);

export default router;
