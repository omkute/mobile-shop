import { useQuery } from '@tanstack/react-query';
import { fetchProductList } from '../../lib/api';

export function useProducts() {
  return useQuery({
    queryKey: ['products', 'list'],
    queryFn: ({ signal }) => fetchProductList(signal),
  });
}
