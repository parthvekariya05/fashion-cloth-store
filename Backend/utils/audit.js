import { AuditLog } from '../models/index.js';

// Records an admin action. Passwords, tokens and keys are removed by the AuditLog model.
export async function logAudit(req, { action, entity, entityId, before, after }) {
  try {
    await AuditLog.create({ adminId: req.user._id, action, entity, entityId, before, after, ip: req.ip });
  } catch (err) {
    console.error('Audit log failed:', err.message);
  }
}

// before/after values of only the fields that were in the update
export function diffOf(current, patch) {
  const before = {};
  const after = {};
  for (const key of Object.keys(patch)) {
    before[key] = current[key];
    after[key] = patch[key];
  }
  return { before, after };
}

export async function listAuditLogs({ entity, page, limit }) {
  const filter = entity ? { entity } : {};
  const [total, logs] = await Promise.all([
    AuditLog.countDocuments(filter),
    AuditLog.find(filter)
      .populate('adminId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  const totalPages = Math.ceil(total / limit);
  return { logs, pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 } };
}