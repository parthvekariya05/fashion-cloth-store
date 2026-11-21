// flat shipping fee, free above a threshold (both come from the settings document)
export function shippingFor(subtotal, settings) {
  if (subtotal === 0) return 0;
  const flat = settings?.shippingFee ?? 99;
  const freeAbove = settings?.freeShippingAbove;
  return freeAbove && subtotal >= freeAbove ? 0 : flat;
}