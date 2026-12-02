const express = require("express");
const Database = require("better-sqlite3");

const app = express();
const db = new Database("hotel.db");

app.use(express.json());
app.use(express.static("public"));

// Menu for the page (and the category filters)
app.get("/api/menu", (req, res) => {
  const items = db.prepare("SELECT * FROM menu_items").all();
  res.json(items);
});

// Place an order
app.post("/api/orders", (req, res) => {
  const { guestName, room, notes, items } = req.body;
  // items looks like: [{ id: 2, quantity: 1 }, { id: 4, quantity: 2 }]

  if (!guestName || !room || !items || items.length === 0) {
    return res.status(400).json({ error: "Missing name, room, or items." });
  }

  const getPrice = db.prepare("SELECT price FROM menu_items WHERE id = ?");
  const insertOrder = db.prepare(
    "INSERT INTO orders (guest_name, room_number, notes, total, created_at) VALUES (?, ?, ?, ?, ?)"
  );
  const insertItem = db.prepare(
    "INSERT INTO order_items (order_id, menu_item_id, quantity) VALUES (?, ?, ?)"
  );

  const placeOrder = db.transaction(() => {
    // Calculate the total on the server using real prices from the database
    let total = 0;
    for (const item of items) {
      const row = getPrice.get(item.id);
      if (!row) throw new Error("Invalid item");
      total += row.price * item.quantity;
    }

    const result = insertOrder.run(
      guestName, room, notes || "", total, new Date().toISOString()
    );
    for (const item of items) {
      insertItem.run(result.lastInsertRowid, item.id, item.quantity);
    }
    return { orderId: result.lastInsertRowid, total };
  });

  try {
    res.json(placeOrder());
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(3000, () => console.log("Running on http://localhost:3000"));