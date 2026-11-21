import { asyncHandler } from '../utils/asyncHandler.js';
import * as addressService from '../services/addressService.js';

export const list = asyncHandler(async (req, res) => {
  res.json({ success: true, addresses: await addressService.listAddresses(req.user._id) });
});

export const create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, address: await addressService.createAddress(req.user._id, req.body) });
});

export const update = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    address: await addressService.updateAddress(req.user._id, req.validatedParams.id, req.body),
  });
});

export const remove = asyncHandler(async (req, res) => {
  await addressService.deleteAddress(req.user._id, req.validatedParams.id);
  res.json({ success: true, message: 'Address deleted' });
});