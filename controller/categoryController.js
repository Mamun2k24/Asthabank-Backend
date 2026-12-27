import { Product, Category } from '../model/index.model.js';

const slugify = (s = "") =>
  s
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");

// Scope public product feeds to the same publication rules as ProductController.
const PUBLIC_PRODUCT_FILTER = { approvalStatus: "approved", isPublished: true };
const HOME_PRODUCT_FIELDS =
  "productName productImage price regularPrice brand stock status flashSale preBook shop productSource categories";
const HOME_DEFAULT_LIMIT = 5;
const homeLimit = (value) =>
  Number.isInteger(value) && value >= 1 && value <= 30 ? value : HOME_DEFAULT_LIMIT;

// Protected by protect + ensureAdmin in categoryRoutes.
export const updateCategoryHomepage = async (req, res) => {
  try {
    const id = req.params.id;
    if (!/^[a-f0-9]{24}$/i.test(String(id || ""))) {
      return res.status(400).json({ message: "Invalid category ID" });
    }

    const { showOnHomepage, homepageOrder, homepageProductLimit } = req.body || {};
    const changes = {};

    if (showOnHomepage !== undefined) {
      if (typeof showOnHomepage !== "boolean") {
        return res.status(400).json({ message: "showOnHomepage must be true or false" });
      }
      changes.showOnHomepage = showOnHomepage;
    }
    if (homepageOrder !== undefined) {
      if (!Number.isInteger(homepageOrder) || homepageOrder < 0 || homepageOrder > 10000) {
        return res.status(400).json({ message: "Display order must be an integer from 0 to 10000" });
      }
      changes.homepageOrder = homepageOrder;
    }
    if (homepageProductLimit !== undefined) {
      if (!Number.isInteger(homepageProductLimit) || homepageProductLimit < 1 || homepageProductLimit > 30) {
        return res.status(400).json({ message: "Product limit must be an integer from 1 to 30" });
      }
      changes.homepageProductLimit = homepageProductLimit;
    }
    if (!Object.keys(changes).length) {
      return res.status(400).json({ message: "Provide homepage settings to update" });
    }

    // Only new main-category product sections; never alter parent, name, image, or products.
    const updated = await Category.findOneAndUpdate(
      { _id: id, parent: null },
      { $set: changes },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: "Main category not found" });

    res.status(200).json({ success: true, message: "Homepage settings updated", category: updated });
  } catch (error) {
    console.error("Homepage category update failed:", error);
    res.status(500).json({ message: "Unable to update homepage settings" });
  }
};

export const getHomepageCategorySections = async (_req, res) => {
  try {
    // This is a SEPARATE feed. Do not apply showOnHomepage to getAllCategories.
    const selected = await Category.find(
      { parent: null, showOnHomepage: true },
      "name slug homepageOrder homepageProductLimit"
    ).sort({ homepageOrder: 1, name: 1, _id: 1 }).lean();

    if (!selected.length) return res.json([]);

    // Include products assigned to the selected category or one of its subcategories.
    const children = await Category.find(
      { parent: { $in: selected.map((category) => category._id) } },
      "_id parent"
    ).lean();

    const childIdsByParent = new Map();
    for (const child of children) {
      const key = String(child.parent);
      const ids = childIdsByParent.get(key) || [];
      ids.push(child._id);
      childIdsByParent.set(key, ids);
    }

    const sections = await Promise.all(selected.map(async (category) => {
      const ids = [category._id, ...(childIdsByParent.get(String(category._id)) || [])];
      const products = await Product.find({
        ...PUBLIC_PRODUCT_FILTER,
        categories: { $in: ids },
      }, HOME_PRODUCT_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .limit(homeLimit(category.homepageProductLimit))
        .lean();

      return {
        _id: category._id,
        name: category.name,
        slug: category.slug,
        homepageOrder: category.homepageOrder ?? 0,
        homepageProductLimit: homeLimit(category.homepageProductLimit),
        products,
      };
    }));

    // Hide empty product sections, not their category cards or navigation entries.
    return res.json(sections.filter((section) => section.products.length > 0));
  } catch (error) {
    console.error("Homepage category feed failed:", error);
    return res.status(500).json({ message: "Unable to load homepage sections" });
  }
};

export const addCategory = async (req, res) => {
  const { categoryName, image } = req.body;

  // ❗ parent এলে reject করবে
  if (req.body.parent) {
    return res.status(400).send({
      message: "Use /api/categories/subcategory to add subcategory",
    });
  }

  if (!categoryName || !image) {
    return res
      .status(400)
      .send({ message: "Category name and image URL are required" });
  }

  try {
    const name = categoryName.trim();
    const slug = slugify(name);

    const exists = await Category.findOne({
      $or: [{ name }, { slug }],
    });

    if (exists) {
      return res.status(409).send({
        message: "Category already exists with same name/slug",
      });
    }

    const newCategory = new Category({
      name,
      slug,
      image,
      parent: null, // 🔥 always main category
    });

    await newCategory.save();

    res.status(201).send({
      message: "Category added successfully",
      category: newCategory,
    });
  } catch (error) {
    console.error("Error adding category:", error);
    res.status(500).send({ message: "Server error" });
  }
};

export const addSubCategory = async (req, res) => {
  const { categoryName, image, parent } = req.body;

  if (!categoryName || !image || !parent) {
    return res.status(400).send({
      message: "Subcategory name, image, and parent category are required",
    });
  }

  try {
    const parentCategory = await Category.findById(parent);

    if (!parentCategory) {
      return res.status(404).send({
        message: "Parent category not found",
      });
    }

    // নিরাপত্তার জন্য: parent নিজে যেন subcategory না হয়
    if (parentCategory.parent) {
      return res.status(400).send({
        message: "Parent must be a main category",
      });
    }

    const name = categoryName.trim();
    const slug = slugify(name);

    const exists = await Category.findOne({
      $or: [{ name }, { slug }],
    });

    if (exists) {
      return res.status(409).send({
        message: "Subcategory already exists with same name/slug",
      });
    }

    const newSubCategory = new Category({
      name,
      slug,
      image,
      parent: parentCategory._id,
    });

    await newSubCategory.save();

    return res.status(201).send({
      message: "Subcategory added successfully",
      category: newSubCategory,
    });
  } catch (error) {
    console.error("Error adding subcategory:", error);

    if (error?.code === 11000) {
      return res.status(409).send({
        message: "Subcategory name/slug must be unique",
      });
    }

    return res.status(500).send({ message: "Server error" });
  }
};
// Get all categories
export const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find({}).lean();

    const parentCategories = categories.filter((cat) => !cat.parent);

    const formattedCategories = parentCategories.map((parent) => ({
      ...parent,
      showOnHomepage: parent.showOnHomepage === true,
      homepageOrder: parent.homepageOrder ?? 0,
      homepageProductLimit: homeLimit(parent.homepageProductLimit),
      subcategories: categories.filter(
        (sub) =>
          sub.parent && sub.parent.toString() === parent._id.toString()
      ),
    }));

    res.status(200).send(formattedCategories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).send({ message: "Internal Server Error" });
  }
};

export const getAllSubCategories = async (req, res) => {
  try {
    const subcategories = await Category.find({ parent: { $ne: null } })
      .populate("parent", "name slug")
      .sort({ createdAt: -1 });

    res.status(200).send(subcategories);
  } catch (error) {
    console.error("Error fetching subcategories:", error);
    res.status(500).send({ message: "Internal Server Error" });
  }
};
export const getProductsByCategory = async (req, res) => {
  try {
    const { name } = req.params; // this is slugOrName actually
    const limit = parseInt(req.query.limit) || 0;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;

    // Express has already decoded the URL parameter.
    const decoded = String(name || "").trim();
    const escaped = [...decoded].map((ch) => ("^$.*+?()[]{}|".includes(ch) || ch.charCodeAt(0) === 92) ? String.fromCharCode(92) + ch : ch).join("");

    // ✅ match by slug OR name (case-insensitive)
    const category = await Category.findOne({
      $or: [
        { slug: decoded },
        { name: decoded },
        { name: { $regex: `^${escaped}$`, $options: "i" } },
        { slug: { $regex: `^${escaped}$`, $options: "i" } },
      ],
    });

    if (!category) {
      return res.status(404).send({ message: "Category not found" });
    }

    const childCategories = !category.parent
      ? await Category.find({ parent: category._id }, "_id").lean()
      : [];
    const query = {
      ...PUBLIC_PRODUCT_FILTER,
      categories: { $in: [category._id, ...childCategories.map((child) => child._id)] },
    };

    let productsQuery = Product.find(query).sort({ createdAt: -1 });
    if (limit) productsQuery = productsQuery.skip(skip).limit(limit);

    const products = await productsQuery;

    // ✅ empty হলেও 404 না দিয়ে empty array দিলে UI stable থাকে
    return res.status(200).send(products);
  } catch (error) {
    console.error("Error fetching products by category:", error);
    res.status(500).send({ message: "Internal Server Error" });
  }
};

export const getProductsBySubCategory = async (req, res) => {
  try {
    const { name, subSlug } = req.params;

    const parentCategory = await Category.findOne({
      $or: [{ slug: name }, { name }],
      parent: null,
    });

    if (!parentCategory) {
      return res.status(404).send({ message: "Parent category not found" });
    }

    const subCategory = await Category.findOne({
      $or: [{ slug: subSlug }, { name: subSlug }],
      parent: parentCategory._id,
    });

    if (!subCategory) {
      return res.status(404).send({ message: "Subcategory not found" });
    }

    const products = await Product.find({
      ...PUBLIC_PRODUCT_FILTER,
      categories: { $all: [parentCategory._id, subCategory._id] },
    }).sort({ createdAt: -1 });

    res.status(200).send(products);
  } catch (error) {
    console.error("Error fetching subcategory products:", error);
    res.status(500).send({ message: "Server error" });
  }
};
// ✅ Update category
export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { categoryName, image } = req.body;

    if (!categoryName && !image) {
      return res
        .status(400)
        .send({ message: "Nothing to update. Provide name or image." });
    }

    const updateData = {};

    // ✅ name update + slug update together
    if (categoryName) {
      updateData.name = categoryName;
      updateData.slug = slugify(categoryName);
    }

    if (image) updateData.image = image;

    const updatedCategory = await Category.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    if (!updatedCategory) {
      return res.status(404).send({ message: "Category not found" });
    }

    res.status(200).send({
      message: "Category updated successfully",
      category: updatedCategory,
    });
  } catch (error) {
    console.error("Error updating category:", error);
    res.status(500).send({ message: "Internal Server Error" });
  }
}
  // ✅ Delete category by ID
export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findByIdAndDelete(id);
    if (!category) {
      return res.status(404).send({ message: "Category not found" });
    }
    res.status(200).send({ message: "Category deleted successfully" });
  } catch (error) {
    console.error("Error deleting category:", error);
    res.status(500).send({ message: "Internal Server Error" });
  }
};
