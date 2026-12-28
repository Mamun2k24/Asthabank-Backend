import mongoose from "mongoose";
const { Schema } = mongoose;

const GeneralSettingsSchema = new Schema(
  {
    // Website logos
    logoUrl: { type: String, default: "" },
    headerLogoUrl: { type: String, default: "" },
    footerLogoUrl: { type: String, default: "" },
    dashboardLogoUrl: { type: String, default: "" },

    // ✅ Website Favicon
    faviconUrl: { type: String, default: "" },

    phone: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    address: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    openTime: { type: String, trim: true, default: "" },

    facebookUrl: { type: String, trim: true, default: "" },
    instagramUrl: { type: String, trim: true, default: "" },
    whatsappUrl: { type: String, trim: true, default: "" },
    youtubeUrl: { type: String, trim: true, default: "" },

    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "general_settings" }
);

export default mongoose.model("GeneralSettings", GeneralSettingsSchema);