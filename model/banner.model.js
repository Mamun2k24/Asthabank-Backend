import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema({
  imageUrl: { type: String, required: true },
  title: { type: String, trim: true, default: "" },
  position: { type: String, enum: ["main", "side"], default: "main" },
  to: { type: String, trim: true, default: "" },
  uploadedAt: { type: Date, default: Date.now },
  imgbbDeleteUrl: { type: String, default: "" },
  imgbbId: { type: String, default: "" },
}, { collection: "banners" });

export default mongoose.model("Banner", bannerSchema);
