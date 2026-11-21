import { escapeRegex } from '../utils/escapeRegex.js';

// ---------------------------------------------------------------------------
// Understands a plain-language request WITHOUT using AI: budget, gender,
// category, color, occasion and keywords. The database is then searched with
// these values, so the AI only chooses from real products.
// ---------------------------------------------------------------------------

const singular = (w) =>
  w.endsWith('sses') ? w.slice(0, -2) : w.endsWith('s') && !w.endsWith('ss') && w.length > 3 ? w.slice(0, -1) : w;

const SYNONYMS = { tee: 'tshirt', kurta: 'kurti', frock: 'girl', romper: 'baby', denim: 'jean', blazer: 'jacket', coat: 'jacket', gown: 'dress' };

const GENDER = {
  men: 'men', man: 'men', male: 'men', gent: 'men', gentleman: 'men', gentlemen: 'men',
  women: 'women', woman: 'women', female: 'women', lady: 'women', ladie: 'women',
  boy: 'kids', girl: 'kids', kid: 'kids', child: 'kids', children: 'kids', baby: 'kids', babie: 'kids', toddler: 'kids', infant: 'kids',
};

// occasion -> category words that usually fit (used only to rank results)
const OCCASIONS = {
  formal: ['shirt', 'jacket'], office: ['shirt', 'top', 'kurti'], work: ['shirt', 'top', 'kurti'], interview: ['shirt'],
  party: ['dress', 'top', 'jacket'], date: ['dress', 'top', 'shirt'], birthday: ['dress', 'top'],
  wedding: ['kurti', 'dress', 'shirt'], festive: ['kurti', 'dress'], festival: ['kurti', 'dress'], ethnic: ['kurti'], traditional: ['kurti'],
  casual: ['tshirt', 'jean', 'top'], college: ['tshirt', 'jean', 'top'], daily: ['tshirt', 'top', 'kurti'], everyday: ['tshirt', 'top'],
  summer: ['tshirt', 'top', 'dress', 'kurti'], beach: ['tshirt', 'top', 'dress'], winter: ['jacket'], cold: ['jacket'],
  gym: ['tshirt'], sport: ['tshirt'], travel: ['tshirt', 'jean', 'jacket'],
};

const COLOR_ALIASES = { blue: ['navy'] };

const STOP = new Set(
  ('a an the i me my we you your to for of in on at with and or but is are am be it this that these those some any ' +
    'show find give get need want looking look like love wanna please can could would should suggest recommend help ' +
    'something anything outfit clothes clothing cloth wear wearing under below above over less more than upto up within ' +
    'budget max maximum min minimum rs inr rupee price cost cheap cheaper affordable good best nice new latest trendy ' +
    'stylish size between from starting at least not what which any one two pair fit').split(' ')
);

const normalize = (text) =>
  text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/\btee[\s-]*shirts?\b/g, 'tshirt')
    .replace(/\bt[\s-]*shirts?\b/g, 'tshirt');

const tokenize = (text) =>
  text
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => SYNONYMS[singular(t)] ?? singular(t));

// category "T-Shirts" -> ['tshirt'], "Boys Wear" -> ['boy']
export const categoryKeys = (name) =>
  tokenize(normalize(name)).filter((t) => t !== 'wear');

// ---------- budget ----------
const NUM = '(\\d[\\d,]*(?:\\.\\d+)?)(k(?![a-z]))?'; // 3000, 3,000, 2.5k (but not "3000 kurti")
const A = `(?:₹|rs\\.?|inr)?\\s*${NUM}`;
const RANGE = new RegExp(`${A}\\s*(?:-|–|to|and)\\s*${A}`, 'i');
const MAX = new RegExp(`(?:under|below|less than|upto|up to|within|max(?:imum)?|not more than|budget(?: of| is)?|<=?)\\s*${A}`, 'i');
const MIN = new RegExp(`(?:above|over|more than|at least|min(?:imum)?|starting (?:from|at)|>=?)\\s*${A}`, 'i');
const BARE = new RegExp(`(?:₹|rs\\.?|inr)\\s*${NUM}`, 'i');

const amount = (num, k) => {
  const n = Math.round(parseFloat(String(num).replace(/,/g, '')) * (k ? 1000 : 1));
  return n >= 100 && n <= 1000000 ? n : null; // ignores things like "2-3 years"
};

export function parseBudget(text) {
  let rest = text;
  let minPrice;
  let maxPrice;

  const range = rest.match(RANGE);
  if (range) {
    const a = amount(range[1], range[2]);
    const b = amount(range[3], range[4]);
    if (a && b) {
      minPrice = Math.min(a, b);
      maxPrice = Math.max(a, b);
      rest = rest.replace(range[0], ' ');
    }
  }
  if (maxPrice === undefined) {
    const m = rest.match(MAX);
    const v = m && amount(m[1], m[2]);
    if (v) { maxPrice = v; rest = rest.replace(m[0], ' '); }
  }
  if (minPrice === undefined) {
    const m = rest.match(MIN);
    const v = m && amount(m[1], m[2]);
    if (v) { minPrice = v; rest = rest.replace(m[0], ' '); }
  }
  if (maxPrice === undefined && minPrice === undefined) {
    const m = rest.match(BARE);
    const v = m && amount(m[1], m[2]);
    if (v) { maxPrice = v; rest = rest.replace(m[0], ' '); }
  }
  return { minPrice, maxPrice, rest };
}

// ---------- main ----------
// ctx = { categories: [{ _id, name, slug, gender, parentId }], colors: ['Black', 'Sky Blue', ...] }
export function parseRequest(message, ctx) {
  const { minPrice, maxPrice, rest } = parseBudget(normalize(message));
  const tokens = tokenize(rest);
  const tokenSet = new Set(tokens);
  const used = new Set();

  // gender
  const genders = new Set(tokens.map((t) => GENDER[t]).filter(Boolean));
  const gender = genders.size === 1 ? [...genders][0] : null;
  tokens.forEach((t) => GENDER[t] && used.add(t));

  // category (only the child categories like Shirts, Kurtis, Jeans)
  const leaves = ctx.categories.filter((c) => c.parentId);
  const keysOf = new Map(leaves.map((c) => [String(c._id), categoryKeys(c.name)]));
  let matched = leaves.filter((c) => {
    const keys = keysOf.get(String(c._id));
    return keys.length > 0 && keys.every((k) => tokenSet.has(k));
  });
  if (gender) matched = matched.filter((c) => c.gender === gender);
  matched.forEach((c) => keysOf.get(String(c._id)).forEach((k) => used.add(k)));

  // color
  const spaced = ` ${rest.replace(/[^a-z0-9\s]/g, ' ')} `;
  const colors = ctx.colors.filter((name) => {
    const lc = name.toLowerCase();
    const last = lc.split(' ').pop();
    const fullPhrase = new RegExp(`\\s${escapeRegex(lc)}\\s`).test(spaced);
    const lastWord = lc.includes(' ') && last.length >= 4 && tokenSet.has(last);
    const alias = Object.entries(COLOR_ALIASES).some(([word, names]) => tokenSet.has(word) && names.includes(lc));
    return fullPhrase || lastWord || alias;
  });
  colors.forEach((c) => c.toLowerCase().split(' ').forEach((w) => used.add(w)));
  if (tokenSet.has('blue')) used.add('blue');

  // occasion
  const occasions = [...new Set(tokens.filter((t) => OCCASIONS[t]))];
  occasions.forEach((o) => used.add(o));
  const hintWords = new Set(occasions.flatMap((o) => OCCASIONS[o]));
  const hintCategoryIds = leaves
    .filter((c) => (!gender || c.gender === gender) && keysOf.get(String(c._id)).some((k) => hintWords.has(k)))
    .map((c) => c._id);

  // leftover words (cotton, slim, printed, brand names ...)
  const keywords = [
    ...new Set(tokens.filter((t) => t.length >= 3 && !/^\d+$/.test(t) && !STOP.has(t) && !used.has(t))),
  ].slice(0, 6);

  return {
    gender,
    categoryIds: matched.map((c) => c._id),
    categorySlugs: matched.map((c) => c.slug),
    categoryNames: matched.map((c) => c.name),
    colors,
    minPrice,
    maxPrice,
    occasions,
    hintCategoryIds,
    keywords,
  };
}