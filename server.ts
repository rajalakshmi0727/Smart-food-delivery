import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import Database from 'better-sqlite3';

const db = new Database('bitedash.db');

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT DEFAULT 'user',
    name TEXT
  );

  CREATE TABLE IF NOT EXISTS restaurants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    cuisine TEXT,
    rating REAL,
    image TEXT,
    address TEXT,
    lat REAL,
    lng REAL
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restaurant_id INTEGER,
    name TEXT,
    price REAL,
    description TEXT,
    image TEXT,
    FOREIGN KEY(restaurant_id) REFERENCES restaurants(id)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    restaurant_id INTEGER,
    status TEXT DEFAULT 'pending',
    total REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    delivery_lat REAL,
    delivery_lng REAL,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(restaurant_id) REFERENCES restaurants(id)
  );
`);

// Seed data if empty
const restaurantCount = db.prepare('SELECT COUNT(*) as count FROM restaurants').get() as { count: number };
if (restaurantCount.count === 0) {
  const insertRest = db.prepare('INSERT INTO restaurants (name, cuisine, rating, image, address, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const insertMenu = db.prepare('INSERT INTO menu_items (restaurant_id, name, price, description, image) VALUES (?, ?, ?, ?, ?)');

  const r1 = insertRest.run('Burger King', 'Fast Food', 4.5, 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=800&q=80', '123 Main St', 12.9716, 77.5946).lastInsertRowid;
  insertMenu.run(r1, 'Whopper', 199, 'Classic flame-grilled beef burger', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80');
  insertMenu.run(r1, 'Chicken Royale', 179, 'Crispy chicken with lettuce and mayo', 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=400&q=80');

  const r2 = insertRest.run('Pizza Hut', 'Italian', 4.2, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&q=80', '456 Oak Ave', 12.9720, 77.5950).lastInsertRowid;
  insertMenu.run(r2, 'Margherita', 299, 'Classic cheese pizza with fresh basil', 'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=400&q=80');
  insertMenu.run(r2, 'Pepperoni Feast', 499, 'Loaded with pepperoni and mozzarella', 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400&q=80');

  const r3 = insertRest.run('Sushi Zen', 'Japanese', 4.8, 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=800&q=80', '789 Pine St', 12.9710, 77.5940).lastInsertRowid;
  insertMenu.run(r3, 'Salmon Nigiri', 350, 'Fresh salmon over seasoned rice', 'https://images.unsplash.com/photo-1583623025817-d180a2221d0a?w=400&q=80');
  insertMenu.run(r3, 'Dragon Roll', 550, 'Eel, cucumber, and avocado topping', 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=400&q=80');

  const r4 = insertRest.run('Green Bowl', 'Healthy', 4.6, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80', '321 Elm St', 12.9730, 77.5960).lastInsertRowid;
  insertMenu.run(r4, 'Quinoa Salad', 250, 'Fresh greens with organic quinoa', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80');
  insertMenu.run(r4, 'Avocado Toast', 180, 'Sourdough with smashed avocado', 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=400&q=80');
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*" }
  });

  app.use(express.json());

  // API Routes
  app.get('/api/restaurants', (req, res) => {
    const restaurants = db.prepare('SELECT * FROM restaurants').all();
    res.json(restaurants);
  });

  app.get('/api/restaurants/:id/menu', (req, res) => {
    const menu = db.prepare('SELECT * FROM menu_items WHERE restaurant_id = ?').all(req.params.id);
    res.json(menu);
  });

  app.post('/api/orders', (req, res) => {
    const { user_id, restaurant_id, total, items } = req.body;
    const result = db.prepare('INSERT INTO orders (user_id, restaurant_id, total) VALUES (?, ?, ?)').run(user_id, restaurant_id, total);
    const orderId = result.lastInsertRowid;
    
    // Notify restaurant
    io.emit('new_order', { orderId, restaurant_id, items });
    res.json({ orderId });
  });

  app.get('/api/orders/:id', (req, res) => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    res.json(order);
  });

  // Socket.io for tracking
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    
    socket.on('update_location', (data) => {
      // data: { orderId, lat, lng }
      io.emit(`tracking_${data.orderId}`, data);
    });

    socket.on('update_status', (data) => {
      // data: { orderId, status }
      db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(data.status, data.orderId);
      io.emit(`status_${data.orderId}`, data);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
    app.get('*', (req, res) => res.sendFile(path.resolve('dist/index.html')));
  }

  httpServer.listen(3000, '0.0.0.0', () => {
    console.log('Server running on http://localhost:3000');
  });
}

startServer();
