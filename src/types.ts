export interface Restaurant {
  id: number;
  name: string;
  cuisine: string;
  rating: number;
  image: string;
  address: string;
  lat: number;
  lng: number;
}

export interface MenuItem {
  id: number;
  restaurant_id: number;
  name: string;
  price: number;
  description: string;
  image: string;
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export interface Order {
  id: number;
  user_id: number;
  restaurant_id: number;
  status: 'pending' | 'accepted' | 'preparing' | 'picked_up' | 'delivered';
  total: number;
  created_at: string;
  delivery_lat?: number;
  delivery_lng?: number;
}

export type UserRole = 'user' | 'restaurant' | 'delivery' | 'admin';
