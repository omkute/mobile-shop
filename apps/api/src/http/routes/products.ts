import { productListQuerySchema } from '@volt/contracts';
import { Router } from 'express';
import type { ProductRepository } from '../../application/ports/product-repository';
import { ListProducts } from '../../application/use-cases/list-products';
import { toProductSummary } from '../presenters/product-presenter';

export interface ProductRoutesDependencies {
  products: ProductRepository;
}

export function createProductRoutes({ products }: ProductRoutesDependencies): Router {
  const router = Router();
  const listProducts = new ListProducts(products);

  router.get('/', async (req, res) => {
    const query = productListQuerySchema.parse(req.query);
    const result = await listProducts.execute(query);

    res.status(200).json({
      items: result.items.map(toProductSummary),
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
      totalPages: result.totalPages,
    });
  });

  return router;
}
