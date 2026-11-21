import { Brand, Category } from '../models/index.js';

export const getBrands = () =>
  Brand.find({ isActive: true })
    .select('name slug logo description')
    .sort({ name: 1 })
    .lean();

// Returns top-level categories (Men, Women, Kids) with their children
export async function getCategoryTree() {
  const all = await Category.find({ isActive: true })
    .select('name slug gender parentId image sortOrder')
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  const toNode = (c) => ({ _id: c._id, name: c.name, slug: c.slug, gender: c.gender, image: c.image });

  return all
    .filter((c) => !c.parentId)
    .map((top) => ({
      ...toNode(top),
      children: all
        .filter((c) => c.parentId && c.parentId.equals(top._id))
        .map(toNode),
    }));
}