import { Schema, model } from 'mongoose';

const SENSITIVE = ['password', 'token', 'apikey', 'secret'];

export function stripSensitive(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const out = Array.isArray(obj) ? [] : {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE.some((s) => k.toLowerCase().includes(s))) continue;
    out[k] = typeof v === 'object' && v !== null ? stripSensitive(v) : v;
  }
  return out;
}

const auditLogSchema = new Schema({
  adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  action: { type: String, required: true }, // e.g. product.update, order.status
  entity: { type: String, required: true }, // product, order, coupon ...
  entityId: Schema.Types.ObjectId,
  before: Schema.Types.Mixed,
  after: Schema.Types.Mixed,
  ip: String,
}, { timestamps: true });

// never store passwords, tokens or keys
auditLogSchema.pre('save', function () {
  this.before = stripSensitive(this.before);
  this.after = stripSensitive(this.after);
});

auditLogSchema.index({ entity: 1 });
auditLogSchema.index({ createdAt: -1 });

export default model('AuditLog', auditLogSchema);
