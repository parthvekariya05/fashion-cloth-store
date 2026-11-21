import { asyncHandler } from '../utils/asyncHandler.js';
import { requestPasswordReset, resetPassword as doReset } from '../services/passwordResetService.js';

export const forgotPassword = asyncHandler(async (req, res) => {
  // Reply first and work in the background: the answer and its timing are the same
  // whether or not the email belongs to an account.
  requestPasswordReset(req.body.email).catch((err) =>
    console.error('Password reset request failed:', err.message)
  );
  res.json({ success: true, message: 'If an account exists for this email, a reset link has been sent.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await doReset(req.body.token, req.body.password);
  res.json({ success: true, message: 'Password updated. Please log in with your new password.' });
});