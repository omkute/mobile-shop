import { and, eq } from 'drizzle-orm';
import {
  CartFullError,
  CartItemNotFoundError,
  InsufficientStockError,
  ProductNotFoundError,
} from '../../application/errors';
import type { CartRepository } from '../../application/ports/cart-repository';
import type { Database } from '../../db/client';
import { cartItems, carts, products } from '../../db/schema';
import type { Cart } from '@volt/contracts';

function toMoney(cents: number) {
  return { amountCents: cents, currency: 'INR' as const };
}

function toProductSummary(row: typeof products.$inferSelect) {
  return {
    id: row.id,
    slug: row.slug,
    brand: row.brand,
    model: row.model,
    description: row.description,
    price: toMoney(row.priceCents),
    stock: row.stock,
    imageUrl: row.imageUrl,
    specs: row.specs,
  };
}

export class DrizzleCartRepository implements CartRepository {
  constructor(private readonly db: Database) {}

  async getCart(userId: string): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    return this.loadCart(cart.id);
  }

  async addItem(userId: string, productId: string, quantity: number): Promise<Cart> {
    const product = await this.requireActiveProduct(productId);
    const cart = await this.getOrCreateCart(userId);

    const existing = await this.db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, productId)))
      .limit(1)
      .then((rows) => rows[0]);

    const distinctCount = await this.db
      .select()
      .from(cartItems)
      .where(eq(cartItems.cartId, cart.id))
      .then((rows) => rows.length);

    if (!existing && distinctCount >= 20) {
      throw new CartFullError();
    }

    const nextQuantity = existing ? existing.quantity + quantity : quantity;

    if (nextQuantity > 10) {
      throw new InsufficientStockError(product.stock, 'Quantity exceeds the per-item limit of 10');
    }

    if (nextQuantity > product.stock) {
      throw new InsufficientStockError(product.stock);
    }

    if (existing) {
      await this.db
        .update(cartItems)
        .set({ quantity: nextQuantity, updatedAt: new Date() })
        .where(eq(cartItems.id, existing.id));
    } else {
      await this.db.insert(cartItems).values({
        cartId: cart.id,
        productId,
        quantity,
      });
    }

    await this.touchCart(cart.id);
    return this.loadCart(cart.id);
  }

  async updateItem(userId: string, productId: string, quantity: number): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);

    const existing = await this.db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, productId)))
      .limit(1)
      .then((rows) => rows[0]);

    if (!existing) throw new CartItemNotFoundError();

    if (quantity === 0) {
      await this.db.delete(cartItems).where(eq(cartItems.id, existing.id));
      await this.touchCart(cart.id);
      return this.loadCart(cart.id);
    }

    const product = await this.requireActiveProduct(productId);

    if (quantity > product.stock) {
      throw new InsufficientStockError(product.stock);
    }

    await this.db
      .update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(cartItems.id, existing.id));

    await this.touchCart(cart.id);
    return this.loadCart(cart.id);
  }

  async removeItem(userId: string, productId: string): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    const existing = await this.db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, productId)))
      .limit(1)
      .then((rows) => rows[0]);

    if (!existing) throw new CartItemNotFoundError();

    await this.db.delete(cartItems).where(eq(cartItems.id, existing.id));
    await this.touchCart(cart.id);
    return this.loadCart(cart.id);
  }

  private async getOrCreateCart(userId: string) {
    const [existing] = await this.db.select().from(carts).where(eq(carts.userId, userId)).limit(1);
    if (existing) return existing;
    const [created] = await this.db.insert(carts).values({ userId }).returning();
    if (!created) throw new Error('Failed to create cart');
    return created;
  }

  private async requireActiveProduct(productId: string) {
    const [product] = await this.db
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);
    if (!product || product.status !== 'ACTIVE') throw new ProductNotFoundError();
    return product;
  }

  private async loadCart(cartId: string): Promise<Cart> {
    const rows = await this.db
      .select({ item: cartItems, product: products })
      .from(cartItems)
      .innerJoin(products, eq(cartItems.productId, products.id))
      .where(eq(cartItems.cartId, cartId));

    const items = rows.map(({ item, product }) => {
      const unitCents = product.priceCents;
      return {
        productId: item.productId,
        quantity: item.quantity,
        product: toProductSummary(product),
        unitPrice: toMoney(unitCents),
        lineTotal: toMoney(unitCents * item.quantity),
      };
    });

    const totalCents = items.reduce((sum, current) => sum + current.lineTotal.amountCents, 0);

    return {
      items,
      total: toMoney(totalCents),
    };
  }

  private async touchCart(cartId: string) {
    await this.db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cartId));
  }
}
