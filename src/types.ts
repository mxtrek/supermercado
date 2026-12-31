export interface CatalogProduct {
  id: string;
  category: string;
  name: string;
  defaultBrand: string;
  brandOptions: string[];
  format: string;
  isWeighable?: boolean;
  isCustom?: boolean;
}

export interface CartEntry {
  productId: string;
  quantity: number;
  selectedBrand: string;
  customBrand: string;
  useCustomBrand: boolean;
  note: string;
  doNotBuy?: boolean;
}

export interface ExportLineItem {
  id: string;
  category: string;
  name: string;
  brand: string;
  format: string;
  quantity: number;
  note: string;
}

export type ExportFormat = 'pdf' | 'excel';
export type MobileTab = 'catalog' | 'list';

export interface SupermarketPriceEntry {
  liderPrice: number | null;
  santaIsabelPrice: number | null;
  liderNote?: string;
  santaIsabelNote?: string;
  updatedAt?: string;
}

export interface GroundedSource {
  url: string;
  title?: string;
}
