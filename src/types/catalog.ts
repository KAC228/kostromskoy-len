export type CategorySlug =
  | 'blankets'
  | 'pillows'
  | 'bedding'
  | 'plaids'
  | 'table'
  | 'towels'
  | 'kitchen'
  | 'home';

export type FulfillmentType = 'instant' | 'confirm';

export interface ProductSize {
  label: string;
  price: number;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  category: CategorySlug;
  categoryLabel: string;
  vkCategory: string;
  fulfillment: FulfillmentType;
  stock: number | null;
  weightKg: number;
  composition: string;
  sizes: ProductSize[];
  colors?: string[];
  description: string;
  images: string[];
  video: string | null;
  vkUrl: string;
  featured: boolean;
  relatedIds: string[];
  hidden?: boolean;
  isCustom?: boolean;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  sizeLabel: string;
  quantity: number;
  image: string;
  weightKg: number;
  fulfillment: FulfillmentType;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  customerContact: string;
  contactChannel: 'telegram' | 'vk' | 'phone';
  city: string;
  carrierId: string;
  carrierName: string;
  deliveryPrice: number;
  addressOrPvz: string;
  comment: string;
  items: CartItem[];
  subtotal: number;
  total: number;
  needsConfirm: boolean;
  status: 'new' | 'awaiting_confirm' | 'confirmed' | 'paid' | 'shipped';
}

export interface NotifyRequest {
  id: string;
  productId: string;
  productName: string;
  sizeLabel?: string;
  channel: 'telegram' | 'vk' | 'email';
  contact: string;
  createdAt: string;
}
