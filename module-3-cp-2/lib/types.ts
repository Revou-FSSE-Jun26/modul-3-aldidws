export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'completed' | 'cancelled';
export type UserRole = 'admin' | 'customer';

export interface Product {
  id: number | string;
  name: string;
  description?: string;
  price: number;
  stock: number;
  category?: string;
  imageUrl?: string;
  brand?: string;
  sku?: string;
  is_featured?: boolean;
  is_active?: boolean;
  fitments?: Array<{
    brand: string;
    series?: string;
    model?: string;
    engine?: string;
  }>;
}

export interface Category {
  id: number | string;
  name: string;
  description?: string;
  productCount?: number;
  imageUrl?: string;
}

export interface Order {
  id: number | string;
  orderNumber?: string;
  customerName: string;
  total: number;
  status: OrderStatus;
  createdAt?: string;
  recipientName?: string;
  recipientPhone?: string;
  shippingAddress?: string;
  shippingCity?: string;
  shippingProvince?: string;
  shippingPostalCode?: string;
  customerNote?: string;
  items?: OrderItem[];
}

export interface OrderItem {
  productId: number | string;
  productName: string;
  quantity: number;
  price: number;
}

export interface User {
  id: number | string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
  redirect?: string;
}
