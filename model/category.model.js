// models/category.model.js
import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },

    // ✅ NEW: slug (URL / routing এর জন্য)
    slug: {
      type: String,
      trim: true,
      unique: true,
      index: true,
    },

    image: {
      type: String,
      required: true,
    },

    // Independent homepage product-section settings. Existing category visibility is unchanged.
    showOnHomepage: { type: Boolean, default: false },
    homepageOrder: { type: Number, min: 0, max: 10000, default: 0 },
    homepageProductLimit: { type: Number, min: 1, max: 30, default: 5 },

    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
  },
  {
    collection: "categoriesname",
    timestamps: true,
  }
);

const Category = mongoose.model("Category", categorySchema);
export default Category;
