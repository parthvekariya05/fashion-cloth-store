import { asyncHandler } from '../utils/asyncHandler.js';
import * as productService from '../services/productService.js';

export const listProducts = asyncHandler(async (req, res) => {
  const { items, pagination } = await productService.listProducts(req.validatedQuery);
  res.json({ success: true, data: items, pagination });
});

export const getFilterOptions = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await productService.getFilterOptions() });
});

export const suggest = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await productService.suggestProducts(req.validatedQuery.q) });
});

export const getProduct = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await productService.getProductBySlug(req.params.slug) });
});