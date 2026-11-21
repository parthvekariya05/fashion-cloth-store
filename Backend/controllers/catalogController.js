import { asyncHandler } from '../utils/asyncHandler.js';
import { getBrands, getCategoryTree } from '../services/catalogService.js';

export const listBrands = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await getBrands() });
});

export const listCategories = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await getCategoryTree() });
});