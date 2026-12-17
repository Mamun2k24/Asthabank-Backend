
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { UPLOAD_DIR } from "../config/paths.js";

const BANNER_DIR = path.join(UPLOAD_DIR, "banners");

// Create upload directory automatically
fs.mkdirSync(BANNER_DIR, { recursive: true });

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, BANNER_DIR);
  },

  filename: (_req, file, cb) => {
    const extensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

    const extension = extensions[file.mimetype];

    cb(null, `${Date.now()}-${randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter: (_req, file, cb) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG, WEBP and GIF images are allowed."));
    }

    cb(null, true);
  },
});

export default upload;
