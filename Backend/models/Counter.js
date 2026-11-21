import { Schema, model } from 'mongoose';

const counterSchema = new Schema({
  _id: { type: String }, // e.g. "order-20261026"
  seq: { type: Number, default: 0 },
});

const Counter = model('Counter', counterSchema);

// Safe sequence generator for orderNumber / returnNumber
export async function nextSequence(id) {
  const doc = await Counter.findOneAndUpdate(
    { _id: id },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  return doc.seq;
}

export default Counter;
