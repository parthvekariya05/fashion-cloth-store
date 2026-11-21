import { randomUUID } from 'node:crypto';
import { asyncHandler } from '../utils/asyncHandler.js';
import { GUEST_COOKIE, guestCookieOptions } from '../utils/cookie.js';
import * as cartService from '../services/cartService.js';

const send = (res, cart, status = 200) => res.status(status).json({ success: true, cart });

export const getCart = asyncHandler(async (req, res) => {
  send(res, await cartService.getCart(req.cartOwner));
});

export const addItem = asyncHandler(async (req, res) => {
  let owner = req.cartOwner;
  if (!owner.userId && !owner.guestId) {
    // first guest action: create the guest id cookie
    const guestId = randomUUID();
    res.cookie(GUEST_COOKIE, guestId, guestCookieOptions);
    owner = { guestId };
  }
  const { variantId, quantity } = req.body;
  send(res, await cartService.addItem(owner, variantId, quantity), 201);
});

export const updateItem = asyncHandler(async (req, res) => {
  send(res, await cartService.setQuantity(req.cartOwner, req.validatedParams.variantId, req.body.quantity));
});

export const removeItem = asyncHandler(async (req, res) => {
  send(res, await cartService.removeItem(req.cartOwner, req.validatedParams.variantId));
});

export const clearCart = asyncHandler(async (req, res) => {
  send(res, await cartService.clearCart(req.cartOwner));
});

export const saveForLater = asyncHandler(async (req, res) => {
  send(res, await cartService.saveForLater(req.cartOwner, req.validatedParams.variantId));
});

export const moveToCart = asyncHandler(async (req, res) => {
  send(res, await cartService.moveToCart(req.cartOwner, req.validatedParams.variantId));
});

export const removeSaved = asyncHandler(async (req, res) => {
  send(res, await cartService.removeSaved(req.cartOwner, req.validatedParams.variantId));
});