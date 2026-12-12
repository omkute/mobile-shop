export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

export interface ProductSpecs {
  storageGb: number;
  ramGb: number;
  displayInches: number;
  color: string;
}

export interface Product {
  id: string;
  slug: string;
  brand: string;
  model: string;
  description: string;
  priceCents: number;
  currency: 'INR';
  stock: number;
  imageUrl: string;
  specs: ProductSpecs;
  status: ProductStatus;
  createdAt: Date;
  updatedAt: Date;
}
