
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { UPLOAD_DIR } from "../config/paths.js";

const allowedTypes = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

// Folder configuration
const uploadFolders = {
  banners: "banners",
  brands: "brands",
  products: "products",
  categories: "categories",
  users: "users",
  shops: "shops",
  general: "general",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folderKey = req.uploadFolder || "general";
    const folderName = uploadFolders[folderKey];

    if (!folderName) {
      return cb(new Error("Invalid upload destination"));
    }

    const destination = path.join(
      UPLOAD_DIR,
      folderName
    );

    fs.mkdirSync(destination, { recursive: true });

    cb(null, destination);
  },

  filename: (req, file, cb) => {
    const extension = allowedTypes[file.mimetype];

    cb(
      null,
      `${Date.now()}-${randomUUID()}${extension}`
    );
  },
});

const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter: (req, file, cb) => {
    if (!allowedTypes[file.mimetype]) {
      return cb(
        new Error(
          "Only JPG, PNG, WEBP, GIF and AVIF images are allowed."
        )
      );
    }

    cb(null, true);
  },
});

// Reusable destination middleware
export const setUploadFolder = (folder) => {
  return (req, res, next) => {
    req.uploadFolder = folder;
    next();
  };
};

export default upload;
