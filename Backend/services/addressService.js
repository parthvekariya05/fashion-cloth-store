import { Address } from '../models/index.js';
import AppError from '../utils/AppError.js';

const MAX_ADDRESSES = 10;

export const listAddresses = (userId) =>
  Address.find({ userId }).sort({ isDefault: -1, createdAt: -1 }).lean();

export async function createAddress(userId, data) {
  const count = await Address.countDocuments({ userId });
  if (count >= MAX_ADDRESSES) throw new AppError(`You can save up to ${MAX_ADDRESSES} addresses`, 400);

  // the first address is always the default
  const address = await Address.create({ ...data, userId, isDefault: count === 0 ? true : !!data.isDefault });
  return address.toObject();
}

export async function updateAddress(userId, id, data) {
  const address = await Address.findOne({ _id: id, userId });
  if (!address) throw new AppError('Address not found', 404);

  // a default address cannot be un-set; choose another address as default instead
  if (address.isDefault && data.isDefault === false) delete data.isDefault;

  address.set(data);
  await address.save();
  return address.toObject();
}

export async function deleteAddress(userId, id) {
  const address = await Address.findOneAndDelete({ _id: id, userId });
  if (!address) throw new AppError('Address not found', 404);

  if (address.isDefault) {
    const next = await Address.findOne({ userId }).sort({ createdAt: -1 });
    if (next) {
      next.isDefault = true;
      await next.save();
    }
  }
}