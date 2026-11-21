export const slugify = (text) =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'item';

// returns a slug that is not used yet: shirt, shirt-2, shirt-3 ...
export async function uniqueSlug(Model, text, excludeId) {
  const base = slugify(text);
  let slug = base;
  for (let n = 2; await Model.exists({ slug, ...(excludeId && { _id: { $ne: excludeId } }) }); n++) {
    slug = `${base}-${n}`;
  }
  return slug;
}