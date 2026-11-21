// Filters live in the address bar: ?gender=men&brand=urbanweave,denim-co&size=M
export const FILTER_KEYS = ['gender', 'category', 'brand', 'size', 'color', 'minPrice', 'maxPrice', 'offers', 'featured', 'bestseller'];

export const listOf = (params, key) => (params.get(key) || '').split(',').filter(Boolean);

// adds the value to a comma list in the address bar, or removes it when it is already there
export const toggled = (params, key, value) => {
  const current = listOf(params, key);
  const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
  return next.length ? next.join(',') : null;
};

// how many filters are on (min and max price count as one)
export const countActiveFilters = (params) =>
  FILTER_KEYS.reduce((n, key) => n + (params.get(key) ? listOf(params, key).length || 1 : 0), 0) -
  (params.get('minPrice') && params.get('maxPrice') ? 1 : 0);
