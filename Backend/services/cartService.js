import { Cart, Variant, Product, Setting } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { isValidGuestId } from '../utils/cookie.js';

const MAX_QTY = 10;
const MAX_LINES = 30;

const availableOf = (v) => Math.max(0, v.stock - v.reservedStock);
const sameId = (a, b) => String(a) === String(b);
const sum = (arr, fn) => arr.reduce((t, x) => t + fn(x), 0);

// ---------- finding the cart ----------

async function findCart(owner) {
  if (owner.userId) return Cart.findOne({ userId: owner.userId });
  if (owner.guestId) return Cart.findOne({ guestId: owner.guestId });
  return null;
}

async function getOrCreateCart(owner) {
  const filter = owner.userId ? { userId: owner.userId } : { guestId: owner.guestId };
  const existing = await Cart.findOne(filter);
  if (existing) return existing;
  try {
    return await Cart.create(filter);
  } catch (err) {
    if (err.code === 11000) return Cart.findOne(filter); // created by a parallel request
    throw err;
  }
}

// ---------- stock and product checks ----------

async function loadPurchasable(variantId) {
  const variant = await Variant.findById(variantId).lean();
  if (!variant || !variant.isActive) throw new AppError('This item is not available', 404);

  const product = await Product.findOne({ _id: variant.productId, status: 'active' })
    .select('_id')
    .populate('brandId', 'isActive')
    .populate('categoryId', 'isActive')
    .lean();
  if (!product || !product.brandId?.isActive || !product.categoryId?.isActive) {
    throw new AppError('This item is not available', 404);
  }
  return { variant, product };
}

function assertQuantity(variant, qty) {
  if (qty > MAX_QTY) throw new AppError(`Maximum ${MAX_QTY} per item`, 400);
  const available = availableOf(variant);
  if (available <= 0) throw new AppError('This size/color is out of stock', 409);
  if (qty > available) throw new AppError(`Only ${available} left in stock`, 409);
}

function putInCart(cart, variant, product, qty) {
  const line = cart.items.find((i) => sameId(i.variantId, variant._id));
  const newQty = (line?.quantity || 0) + qty;
  assertQuantity(variant, newQty);

  if (line) {
    line.quantity = newQty;
  } else {
    if (cart.items.length >= MAX_LINES) throw new AppError('Cart is full', 400);
    cart.items.push({ productId: product._id, variantId: variant._id, quantity: newQty });
  }
  cart.savedForLater = cart.savedForLater.filter((i) => !sameId(i.variantId, variant._id));
}

// ---------- building the response ----------

async function hydrate(lines) {
  if (!lines.length) return [];

  const variants = await Variant.find({ _id: { $in: lines.map((l) => l.variantId) } }).lean();
  const products = await Product.find({ _id: { $in: variants.map((v) => v.productId) } })
    .select('name slug images mrp salePrice status brandId categoryId')
    .populate('brandId', 'name isActive')
    .populate('categoryId', 'isActive')
    .lean();

  const vMap = new Map(variants.map((v) => [String(v._id), v]));
  const pMap = new Map(products.map((p) => [String(p._id), p]));

  return lines.map((l) => {
    const v = vMap.get(String(l.variantId));
    const p = v && pMap.get(String(v.productId));
    const visible = !!(v && v.isActive && p && p.status === 'active' && p.brandId?.isActive && p.categoryId?.isActive);

    if (!visible) {
      return {
        variantId: l.variantId,
        name: 'Unavailable item',
        quantity: l.quantity,
        price: 0,
        lineTotal: 0,
        maxQuantity: 0,
        issue: 'This item is no longer available',
        purchasable: false,
      };
    }

    const available = availableOf(v);
    const issue =
      available <= 0 ? 'Out of stock' : l.quantity > available ? `Only ${available} left` : null;

    return {
      productId: p._id,
      variantId: v._id,
      slug: p.slug,
      name: p.name,
      brand: p.brandId.name,
      image: p.images?.[0]?.url,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      price: p.salePrice, // always from the database
      mrp: p.mrp,
      quantity: l.quantity,
      lineTotal: p.salePrice * l.quantity,
      maxQuantity: Math.min(available, MAX_QTY),
      issue,
      purchasable: !issue,
    };
  });
}

async function buildCartView(cart) {
  const source = cart || { items: [], savedForLater: [] };
  const [items, savedForLater, settings] = await Promise.all([
    hydrate(source.items),
    hydrate(source.savedForLater),
    Setting.findOne({ key: 'store' }).lean(),
  ]);

  const ok = items.filter((i) => i.purchasable);
  const subtotal = sum(ok, (i) => i.lineTotal);
  const savings = sum(ok, (i) => (i.mrp - i.price) * i.quantity);

  const flat = settings?.shippingFee ?? 99;
  const freeAbove = settings?.freeShippingAbove;
  const shippingFee = subtotal === 0 ? 0 : freeAbove && subtotal >= freeAbove ? 0 : flat;

  return {
    items,
    savedForLater,
    itemCount: sum(items, (i) => i.quantity),
    summary: {
      subtotal,
      savings,
      shippingFee,
      total: subtotal + shippingFee,
      freeShippingAbove: freeAbove ?? null,
      note: 'Estimate only. The final total is calculated at checkout.',
    },
    canCheckout: items.length > 0 && items.every((i) => i.purchasable),
  };
}

// ---------- public functions ----------

export async function getCart(owner) {
  return buildCartView(await findCart(owner));
}

export async function addItem(owner, variantId, quantity) {
  const { variant, product } = await loadPurchasable(variantId);
  const cart = await getOrCreateCart(owner);
  putInCart(cart, variant, product, quantity);
  await cart.save();
  return buildCartView(cart);
}

export async function setQuantity(owner, variantId, quantity) {
  const cart = await findCart(owner);
  const line = cart?.items.find((i) => sameId(i.variantId, variantId));
  if (!line) throw new AppError('Item not found in cart', 404);

  const { variant } = await loadPurchasable(variantId);
  assertQuantity(variant, quantity);
  line.quantity = quantity;
  await cart.save();
  return buildCartView(cart);
}

export async function removeItem(owner, variantId) {
  const cart = await findCart(owner);
  if (cart) {
    cart.items = cart.items.filter((i) => !sameId(i.variantId, variantId));
    await cart.save();
  }
  return buildCartView(cart);
}

export async function clearCart(owner) {
  const cart = await findCart(owner);
  if (cart) {
    cart.items = [];
    cart.couponCode = undefined;
    await cart.save();
  }
  return buildCartView(cart);
}

export async function saveForLater(owner, variantId) {
  const cart = await findCart(owner);
  const line = cart?.items.find((i) => sameId(i.variantId, variantId));
  if (!line) throw new AppError('Item not found in cart', 404);

  const moved = { productId: line.productId, variantId: line.variantId, quantity: line.quantity };
  cart.items = cart.items.filter((i) => !sameId(i.variantId, variantId));
  if (!cart.savedForLater.some((i) => sameId(i.variantId, variantId))) {
    cart.savedForLater.push(moved);
  }
  await cart.save();
  return buildCartView(cart);
}

export async function moveToCart(owner, variantId) {
  const cart = await findCart(owner);
  const saved = cart?.savedForLater.find((i) => sameId(i.variantId, variantId));
  if (!saved) throw new AppError('Saved item not found', 404);

  const { variant, product } = await loadPurchasable(variantId);
  putInCart(cart, variant, product, saved.quantity);
  await cart.save();
  return buildCartView(cart);
}

export async function removeSaved(owner, variantId) {
  const cart = await findCart(owner);
  if (cart) {
    cart.savedForLater = cart.savedForLater.filter((i) => !sameId(i.variantId, variantId));
    await cart.save();
  }
  return buildCartView(cart);
}

// Called after login/register: moves the guest cart into the user's cart.
// Stock is not checked here; the cart view flags any problems.
export async function mergeGuestCart(userId, guestId) {
  if (!isValidGuestId(guestId)) return;
  const guest = await Cart.findOne({ guestId });
  if (!guest) return;

  if (guest.items.length || guest.savedForLater.length) {
    const cart = await getOrCreateCart({ userId });

    for (const line of guest.items) {
      const existing = cart.items.find((i) => sameId(i.variantId, line.variantId));
      if (existing) {
        existing.quantity = Math.min(MAX_QTY, existing.quantity + line.quantity);
      } else if (cart.items.length < MAX_LINES) {
        cart.items.push({ productId: line.productId, variantId: line.variantId, quantity: line.quantity });
      }
    }
    for (const line of guest.savedForLater) {
      const known =
        cart.items.some((i) => sameId(i.variantId, line.variantId)) ||
        cart.savedForLater.some((i) => sameId(i.variantId, line.variantId));
      if (!known) {
        cart.savedForLater.push({ productId: line.productId, variantId: line.variantId, quantity: line.quantity });
      }
    }
    await cart.save();
  }
  await Cart.deleteOne({ _id: guest._id });
}