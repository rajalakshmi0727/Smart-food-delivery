import React, { useState, useEffect } from 'react';
import { 
  Search, 
  ShoppingCart, 
  User, 
  MapPin, 
  Star, 
  Clock, 
  ChevronRight,
  Plus,
  Minus,
  ArrowLeft,
  CheckCircle,
  Truck,
  LayoutDashboard,
  Store,
  Bike
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { io } from 'socket.io-client';
import { cn } from './lib/utils';
import { Restaurant, MenuItem, CartItem, Order, UserRole } from './types';

const socket = io();

export default function App() {
  const [view, setView] = useState<'home' | 'restaurant' | 'cart' | 'checkout' | 'tracking' | 'admin' | 'dashboard' | 'delivery'>('home');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('user');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetch('/api/restaurants')
      .then(res => res.json())
      .then(setRestaurants);
  }, []);

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (id: number) => {
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart(prev => prev.map(i => {
      if (i.id === id) {
        const newQty = Math.max(0, i.quantity + delta);
        return { ...i, quantity: newQty };
      }
      return i;
    }).filter(i => i.quantity > 0));
  };

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const placeOrder = async () => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: 1,
        restaurant_id: selectedRestaurant?.id,
        total,
        items: cart
      })
    });
    const data = await res.json();
    setActiveOrder({ id: data.orderId, status: 'pending', total, restaurant_id: selectedRestaurant!.id, user_id: 1, created_at: new Date().toISOString() });
    setCart([]);
    setView('tracking');
  };

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 glass px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white font-bold text-xl">B</div>
          <span className="font-bold text-xl tracking-tight hidden sm:block">BiteDash</span>
        </div>

        <div className="flex-1 max-w-md mx-4 relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input 
            type="text" 
            placeholder="Search for restaurants and food"
            className="w-full pl-10 pr-4 py-2 bg-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setView('cart')}
            className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <ShoppingCart className="w-6 h-6" />
            {cart.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white">
                {cart.reduce((a, b) => a + b.quantity, 0)}
              </span>
            )}
          </button>
          <div className="flex gap-2">
            <select 
              className="text-xs bg-gray-100 p-1 rounded"
              value={userRole}
              onChange={(e) => setUserRole(e.target.value as UserRole)}
            >
              <option value="user">User</option>
              <option value="restaurant">Restaurant</option>
              <option value="delivery">Delivery</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-4">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Hero */}
              <section className="relative h-64 rounded-3xl overflow-hidden">
                <img 
                  src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=80" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent flex flex-col justify-center px-8 text-white">
                  <h1 className="text-4xl font-bold mb-2">Craving something?</h1>
                  <p className="text-lg opacity-90">Get your favorite food delivered fast.</p>
                </div>
              </section>

              {/* Categories */}
              <section className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                {['Pizza', 'Burgers', 'Sushi', 'Indian', 'Healthy', 'Desserts'].map(cat => (
                  <button key={cat} className="px-6 py-3 bg-white rounded-2xl shadow-sm border border-gray-100 whitespace-nowrap hover:border-primary transition-colors">
                    {cat}
                  </button>
                ))}
              </section>

              {/* Restaurants */}
              <section>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold">Popular Restaurants</h2>
                  <button className="text-primary font-semibold flex items-center gap-1">
                    See all <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {restaurants.map(res => (
                    <motion.div 
                      key={res.id}
                      whileHover={{ y: -5 }}
                      onClick={() => {
                        setSelectedRestaurant(res);
                        fetch(`/api/restaurants/${res.id}/menu`)
                          .then(r => r.json())
                          .then(setMenu);
                        setView('restaurant');
                      }}
                      className="bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100 cursor-pointer group"
                    >
                      <div className="h-48 relative">
                        <img src={res.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-2 py-1 rounded-lg flex items-center gap-1 text-sm font-bold">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          {res.rating}
                        </div>
                      </div>
                      <div className="p-4">
                        <h3 className="text-lg font-bold mb-1">{res.name}</h3>
                        <p className="text-gray-500 text-sm mb-3">{res.cuisine} • {res.address}</p>
                        <div className="flex items-center gap-4 text-xs font-medium text-gray-600">
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> 25-30 min</span>
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> 2.4 km</span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            </motion.div>
          )}

          {view === 'restaurant' && selectedRestaurant && (
            <motion.div 
              key="restaurant"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <button 
                onClick={() => setView('home')}
                className="mb-6 flex items-center gap-2 text-gray-500 hover:text-primary transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back to restaurants
              </button>

              <div className="flex flex-col md:flex-row gap-8">
                <div className="flex-1">
                  <div className="mb-8">
                    <h1 className="text-4xl font-bold mb-2">{selectedRestaurant.name}</h1>
                    <p className="text-gray-500">{selectedRestaurant.cuisine} • {selectedRestaurant.address}</p>
                  </div>

                  <div className="space-y-6">
                    <h2 className="text-xl font-bold border-b pb-2">Menu</h2>
                    {menu.map(item => (
                      <div key={item.id} className="flex gap-4 p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-md transition-shadow">
                        <img src={item.image} className="w-24 h-24 rounded-xl object-cover" referrerPolicy="no-referrer" />
                        <div className="flex-1">
                          <h3 className="font-bold">{item.name}</h3>
                          <p className="text-sm text-gray-500 mb-2">{item.description}</p>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-primary">₹{item.price}</span>
                            <button 
                              onClick={() => addToCart(item)}
                              className="bg-primary/10 text-primary px-4 py-1 rounded-lg font-bold hover:bg-primary hover:text-white transition-all flex items-center gap-1"
                            >
                              <Plus className="w-4 h-4" /> Add
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mini Cart */}
                <div className="w-full md:w-80 h-fit sticky top-24">
                  <div className="bg-white rounded-3xl p-6 shadow-lg border border-gray-100">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <ShoppingCart className="w-5 h-5" /> Your Cart
                    </h3>
                    {cart.length === 0 ? (
                      <p className="text-gray-400 text-center py-8">Cart is empty</p>
                    ) : (
                      <>
                        <div className="space-y-4 mb-6 max-h-64 overflow-y-auto pr-2">
                          {cart.map(item => (
                            <div key={item.id} className="flex justify-between items-center">
                              <div className="flex-1">
                                <p className="text-sm font-medium">{item.name}</p>
                                <p className="text-xs text-gray-400">₹{item.price}</p>
                              </div>
                              <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                                <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-white rounded"><Minus className="w-3 h-3" /></button>
                                <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                                <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-white rounded"><Plus className="w-3 h-3" /></button>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="border-t pt-4 space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Subtotal</span>
                            <span>₹{total}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Delivery Fee</span>
                            <span>₹40</span>
                          </div>
                          <div className="flex justify-between font-bold text-lg pt-2">
                            <span>Total</span>
                            <span>₹{total + 40}</span>
                          </div>
                          <button 
                            onClick={() => setView('checkout')}
                            className="w-full bg-primary text-white py-3 rounded-xl font-bold mt-4 hover:bg-primary/90 transition-all"
                          >
                            Checkout
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'checkout' && (
            <motion.div 
              key="checkout"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-2xl mx-auto"
            >
              <h1 className="text-3xl font-bold mb-8">Payment</h1>
              <div className="bg-white rounded-3xl p-8 shadow-lg space-y-6">
                <div>
                  <h3 className="font-bold mb-4">Select Payment Method</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button className="flex items-center gap-3 p-4 border-2 border-primary rounded-2xl bg-primary/5">
                      <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm">
                        <span className="font-bold text-primary">UPI</span>
                      </div>
                      <div className="text-left">
                        <p className="font-bold">Google Pay / PhonePe</p>
                        <p className="text-xs text-gray-500">Instant payment</p>
                      </div>
                    </button>
                    <button className="flex items-center gap-3 p-4 border-2 border-gray-100 rounded-2xl hover:border-primary/30 transition-all">
                      <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm">
                        <span className="font-bold">Card</span>
                      </div>
                      <div className="text-left">
                        <p className="font-bold">Credit / Debit Card</p>
                        <p className="text-xs text-gray-500">Visa, Mastercard</p>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-2xl space-y-2">
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Order from {selectedRestaurant?.name}</span>
                    <span>₹{total}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Delivery & Taxes</span>
                    <span>₹40</span>
                  </div>
                  <div className="flex justify-between font-bold text-xl pt-2 border-t">
                    <span>To Pay</span>
                    <span>₹{total + 40}</span>
                  </div>
                </div>

                <button 
                  onClick={placeOrder}
                  className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  Pay & Place Order
                </button>
              </div>
            </motion.div>
          )}

          {view === 'tracking' && activeOrder && (
            <motion.div 
              key="tracking"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="max-w-4xl mx-auto"
            >
              <div className="flex flex-col md:flex-row gap-8">
                <div className="flex-1 space-y-6">
                  <div className="bg-white rounded-3xl p-8 shadow-lg">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h2 className="text-2xl font-bold mb-1">Order #{activeOrder.id}</h2>
                        <p className="text-gray-500">Arriving in 25 mins</p>
                      </div>
                      <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center">
                        <Truck className="w-8 h-8 text-primary animate-bounce" />
                      </div>
                    </div>

                    <div className="space-y-8 relative">
                      <div className="absolute left-[15px] top-2 bottom-2 w-0.5 bg-gray-100"></div>
                      
                      {[
                        { status: 'pending', label: 'Order Placed', time: '10:30 PM', icon: CheckCircle },
                        { status: 'preparing', label: 'Preparing your food', time: '10:35 PM', icon: Clock },
                        { status: 'picked_up', label: 'Out for delivery', time: 'Pending', icon: Bike },
                        { status: 'delivered', label: 'Delivered', time: 'Pending', icon: MapPin },
                      ].map((step, idx) => {
                        const isDone = ['pending', 'preparing', 'picked_up', 'delivered'].indexOf(activeOrder.status) >= idx;
                        const isCurrent = activeOrder.status === step.status;
                        
                        return (
                          <div key={step.label} className="flex items-start gap-4 relative z-10">
                            <div className={cn(
                              "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                              isDone ? "bg-primary text-white" : "bg-gray-100 text-gray-400"
                            )}>
                              <step.icon className="w-4 h-4" />
                            </div>
                            <div className="flex-1">
                              <p className={cn("font-bold", isDone ? "text-secondary" : "text-gray-400")}>{step.label}</p>
                              <p className="text-xs text-gray-400">{step.time}</p>
                            </div>
                            {isCurrent && (
                              <div className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-1 rounded-full animate-pulse">
                                Current
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl p-6 shadow-lg flex items-center gap-4">
                    <img src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop" className="w-12 h-12 rounded-full object-cover" referrerPolicy="no-referrer" />
                    <div className="flex-1">
                      <p className="font-bold">Rahul Sharma</p>
                      <p className="text-xs text-gray-500">Your delivery partner</p>
                    </div>
                    <button className="bg-gray-100 p-3 rounded-full hover:bg-gray-200 transition-colors">
                      <Clock className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Map Simulation */}
                <div className="w-full md:w-96 h-[500px] bg-gray-200 rounded-3xl overflow-hidden relative shadow-inner">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-full h-full bg-[url('https://api.mapbox.com/styles/v1/mapbox/light-v10/static/77.5946,12.9716,14,0/800x800?access_token=pk.mock')] bg-cover">
                      {/* Animated Delivery Marker */}
                      <motion.div 
                        animate={{ 
                          x: [0, 50, 100, 150],
                          y: [0, -30, -60, -90]
                        }}
                        transition={{ duration: 20, repeat: Infinity }}
                        className="absolute bottom-1/4 left-1/4"
                      >
                        <div className="relative">
                          <div className="absolute -inset-4 bg-primary/20 rounded-full animate-ping"></div>
                          <div className="bg-primary p-2 rounded-full shadow-lg relative z-10">
                            <Bike className="w-4 h-4 text-white" />
                          </div>
                        </div>
                      </motion.div>
                      
                      {/* Destination Marker */}
                      <div className="absolute top-1/4 right-1/4">
                        <MapPin className="w-8 h-8 text-secondary fill-secondary/20" />
                      </div>
                    </div>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur p-4 rounded-2xl border border-white/20 shadow-lg">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Live Location</p>
                    <p className="text-sm font-bold">2.1 km away from your location</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Admin / Dashboards (Simplified for demo) */}
          {view === 'admin' && (
            <div className="space-y-8">
              <h1 className="text-3xl font-bold">Admin Panel</h1>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { label: 'Total Revenue', value: '₹1,24,500', icon: LayoutDashboard, color: 'bg-blue-500' },
                  { label: 'Total Orders', value: '1,240', icon: ShoppingCart, color: 'bg-green-500' },
                  { label: 'Active Restaurants', value: '45', icon: Store, color: 'bg-purple-500' },
                  { label: 'Active Partners', value: '120', icon: Bike, color: 'bg-orange-500' },
                ].map(stat => (
                  <div key={stat.label} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                    <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg", stat.color)}>
                      <stat.icon className="w-6 h-6" />
                    </div>
                    <p className="text-gray-500 text-sm">{stat.label}</p>
                    <p className="text-2xl font-bold">{stat.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === 'dashboard' && (
            <div className="space-y-8">
              <h1 className="text-3xl font-bold">Restaurant Dashboard</h1>
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                <h2 className="text-xl font-bold mb-6">Active Orders</h2>
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center font-bold shadow-sm">#{1000 + i}</div>
                        <div>
                          <p className="font-bold">2x Whopper, 1x Fries</p>
                          <p className="text-xs text-gray-500">Customer: John Doe • 5 mins ago</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-bold">Accept</button>
                        <button className="px-4 py-2 bg-gray-200 text-gray-600 rounded-xl text-sm font-bold">Reject</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {view === 'delivery' && (
            <div className="space-y-8">
              <h1 className="text-3xl font-bold">Delivery Partner</h1>
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-xl font-bold">Available Tasks</h2>
                  <div className="flex items-center gap-2 bg-green-100 text-green-600 px-3 py-1 rounded-full text-xs font-bold">
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></div>
                    Online
                  </div>
                </div>
                <div className="p-6 border-2 border-dashed border-gray-200 rounded-3xl text-center space-y-4">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                    <Bike className="w-8 h-8 text-gray-400" />
                  </div>
                  <div>
                    <p className="font-bold">New Delivery Request!</p>
                    <p className="text-sm text-gray-500">Burger King → 2.4 km away</p>
                  </div>
                  <button className="w-full bg-primary text-white py-3 rounded-xl font-bold shadow-lg shadow-primary/20">
                    Accept Delivery (₹45)
                  </button>
                </div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Nav */}
      <div className="fixed bottom-0 left-0 right-0 glass md:hidden flex justify-around py-3 border-t border-gray-100">
        <button onClick={() => setView('home')} className={cn("p-2 rounded-xl", view === 'home' ? "text-primary bg-primary/10" : "text-gray-400")}>
          <Store className="w-6 h-6" />
        </button>
        <button onClick={() => setView('cart')} className={cn("p-2 rounded-xl relative", view === 'cart' ? "text-primary bg-primary/10" : "text-gray-400")}>
          <ShoppingCart className="w-6 h-6" />
          {cart.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full"></span>}
        </button>
        <button onClick={() => setView('tracking')} className={cn("p-2 rounded-xl", view === 'tracking' ? "text-primary bg-primary/10" : "text-gray-400")}>
          <Truck className="w-6 h-6" />
        </button>
        <button onClick={() => setView('admin')} className={cn("p-2 rounded-xl", view === 'admin' ? "text-primary bg-primary/10" : "text-gray-400")}>
          <User className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
