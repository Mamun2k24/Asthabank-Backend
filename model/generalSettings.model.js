import mongoose from "mongoose";
const { Schema } = mongoose;

const GeneralSettingsSchema = new Schema(
  {
    // Keep legacy field synchronized with the website header logo.
    logoUrl: { type: String, default: "" },
    headerLogoUrl: { type: String, default: "" },
    footerLogoUrl: { type: String, default: "" },
    dashboardLogoUrl: { type: String, default: "" },
    faviconUrl: { type: String, default: "" },

    // Website announcement strip (off for existing stores until enabled).
    announcementEnabled: { type: Boolean, default: false },
    announcementText: { type: String, trim: true, maxlength: 300, default: "" },
    announcementSpeed: {
      type: Number,
      default: 48,
      min: 20,
      max: 100,
      validate: { validator: Number.isInteger, message: "Announcement speed must be a whole number." },
    },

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
