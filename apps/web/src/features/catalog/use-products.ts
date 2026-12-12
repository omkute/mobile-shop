import { useQuery } from '@tanstack/react-query';
import { fetchProductList, type ProductListParams } from '../../lib/api';

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: ['products', 'list', params],
    queryFn: ({ signal }) => fetchProductList(params, signal),
  });
}
