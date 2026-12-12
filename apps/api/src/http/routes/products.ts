import { productListQuerySchema } from '@volt/contracts';
import { Router } from 'express';
import type { ProductRepository } from '../../application/ports/product-repository';
import { GetProduct } from '../../application/use-cases/get-product';
import { ListProducts } from '../../application/use-cases/list-products';
import { AppError } from '../errors';
import { toProductSummary } from '../presenters/product-presenter';

export interface ProductRoutesDependencies {
  products: ProductRepository;
}

export function createProductRoutes({ products }: ProductRoutesDependencies): Router {
  const router = Router();
  const listProducts = new ListProducts(products);
  const getProduct = new GetProduct(products);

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

  router.get('/:slug', async (req, res) => {
    const product = await getProduct.execute({ slug: req.params.slug });

    if (!product) {
      throw new AppError(404, 'NOT_FOUND', 'Product not found');
    }

    res.status(200).json(toProductSummary(product));
  });

  return router;
}
