import express from 'express';
import {
  addCategory,
  addSubCategory,
  getAllCategories,
  getAllSubCategories,
  getProductsByCategory,
  getProductsBySubCategory,
  deleteCategory,
  updateCategory,
  updateCategoryHomepage,
  getHomepageCategorySections,
} from '../controller/categoryController.js';
import { protect, ensureAdmin } from '../middleware/protect.js';

const router = express.Router();

// add
router.post('/', addCategory); // main category
router.post('/subcategory', addSubCategory); // subcategory

// list
router.get('/', getAllCategories); // only parent categories with nested subcategories
router.get('/subcategory/all', getAllSubCategories); // optional

// Separate homepage feed before dynamic category/subcategory routes.
router.get('/homepage/sections', getHomepageCategorySections);
router.patch('/:id/homepage', protect, ensureAdmin, updateCategoryHomepage);

// update/delete
router.put("/:id", updateCategory);
router.delete("/:id", deleteCategory);

// product routes
router.get('/:name/:subSlug', getProductsBySubCategory);
router.get('/:name', getProductsByCategory);

export default router;
