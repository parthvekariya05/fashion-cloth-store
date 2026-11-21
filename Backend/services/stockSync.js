import mongoose from 'mongoose';

// product.totalStock = sum of available stock (stock - reservedStock) of its active variants
export async function syncProductStock(productId, session = null) {
  const [row] = await mongoose
    .model('Variant')
    .aggregate([
      { $match: { productId: new mongoose.Types.ObjectId(String(productId)), isActive: true } },
      {
        $group: {
          _id: null,
          total: {
            $sum: {
              $cond: [
                { $gt: [{ $subtract: ['$stock', '$reservedStock'] }, 0] },
                { $subtract: ['$stock', '$reservedStock'] },
                0,
              ],
            },
          },
        },
      },
    ])
    .session(session);

  await mongoose
    .model('Product')
    .updateOne({ _id: productId }, { $set: { totalStock: row?.total ?? 0 } }, { session });
}