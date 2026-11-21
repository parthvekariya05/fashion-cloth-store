import { GUEST_COOKIE, isValidGuestId } from '../utils/cookie.js';

// Decides whose cart this is: the logged-in user, or the guest from the guestId cookie.
export function cartOwner(req, res, next) {
  if (req.user) {
    req.cartOwner = { userId: req.user._id };
  } else {
    const id = req.cookies?.[GUEST_COOKIE];
    req.cartOwner = { guestId: isValidGuestId(id) ? id : null };
  }
  next();
}