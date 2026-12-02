// ---------- 1. MENU DATA ----------
// Add, remove or edit dishes here. Each dish needs a unique id.
const menu = [
  { id: 1,  name: "Mandazi & Chai",      category: "Breakfast", price: 350,  icon: "🫖", desc: "Warm mandazi with spiced Kenyan tea." },
  { id: 2,  name: "Full Breakfast",      category: "Breakfast", price: 950,  icon: "🍳", desc: "Eggs, sausage, bacon, toast and beans." },
  { id: 3,  name: "Pilau",               category: "Mains",     price: 800,  icon: "🍛", desc: "Spiced rice with beef and kachumbari." },
  { id: 4,  name: "Nyama Choma",         category: "Mains",     price: 1400, icon: "🍖", desc: "Grilled goat with ugali and kachumbari." },
  { id: 5,  name: "Fried Tilapia",       category: "Mains",     price: 1200, icon: "🐟", desc: "Whole tilapia, ugali and sukuma wiki." },
  { id: 6,  name: "Chicken Curry",       category: "Mains",     price: 1000, icon: "🍗", desc: "Coconut chicken curry with chapati." },
  { id: 7,  name: "Club Sandwich",       category: "Snacks",    price: 750,  icon: "🥪", desc: "Chicken, egg, tomato and fries." },
  { id: 8,  name: "Samosas (4)",         category: "Snacks",    price: 400,  icon: "🥟", desc: "Beef samosas with chilli sauce." },
  { id: 9,  name: "Fresh Passion Juice", category: "Drinks",    price: 300,  icon: "🍹", desc: "Pressed to order, no added sugar." },
  { id: 10, name: "Dawa Mocktail",       category: "Drinks",    price: 450,  icon: "🍋", desc: "Lime, honey, ginger and mint." },
  { id: 11, name: "Cappuccino",          category: "Drinks",    price: 350,  icon: "☕", desc: "Kenyan coffee with steamed milk." }
];

// ---------- 2. STATE ----------
let cart = {};              // { dishId: quantity }
let activeCategory = "All";

try {
  cart = JSON.parse(localStorage.getItem("cart")) || {};
} catch (e) {
  cart = {};
}

// ---------- 3. HELPERS ----------
const $ = (id) => document.getElementById(id);
const kes = (n) => "KES " + n.toLocaleString("en-KE");

function saveCart() {
  try { localStorage.setItem("cart", JSON.stringify(cart)); } catch (e) {}
}

function cartTotal() {
  return Object.entries(cart).reduce((sum, [id, qty]) => {
    const dish = menu.find((d) => d.id === Number(id));
    return sum + (dish ? dish.price * qty : 0);
  }, 0);
}

// ---------- 4. RENDER MENU + FILTERS ----------
function renderFilters() {
  const categories = ["All", ...new Set(menu.map((d) => d.category))];
  $("filters").innerHTML = "";
  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.textContent = cat;
    if (cat === activeCategory) btn.classList.add("active");
    btn.onclick = () => { activeCategory = cat; renderFilters(); renderMenu(); };
    $("filters").appendChild(btn);
  });
}

function renderMenu() {
  const dishes = menu.filter((d) => activeCategory === "All" || d.category === activeCategory);
  $("menu").innerHTML = dishes.map((d) => `
    <article class="dish">
      <div class="pic" aria-hidden="true">${d.icon}</div>
      <div class="body">
        <h3>${d.name}</h3>
        <p>${d.desc}</p>
        <div class="row">
          <span class="price">${kes(d.price)}</span>
          <button class="add" data-id="${d.id}">Add</button>
        </div>
      </div>
    </article>`).join("");

  document.querySelectorAll(".add").forEach((btn) => {
    btn.onclick = () => changeQty(Number(btn.dataset.id), 1);
  });
}
8
// ---------- 5. CART ----------
function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  saveCart();
  renderCart();
}

function renderCart() {
  const ids = Object.keys(cart);
  $("cart-count").textContent = ids.reduce((n, id) => n + cart[id], 0);
  $("cart-total").textContent = kes(cartTotal());

  if (ids.length === 0) {
    $("cart-items").innerHTML = '<li class="empty">Your cart is empty. Add something from the menu.</li>';
    return;
  }

  $("cart-items").innerHTML = ids.map((id) => {
    const d = menu.find((m) => m.id === Number(id));
    return `
      <li>
        <span>${d.name}</span>
        <span>${kes(d.price * cart[id])}</span>
        <div class="qty">
          <button data-id="${id}" data-d="-1" aria-label="Remove one ${d.name}">−</button>
          <span>${cart[id]}</span>
          <button data-id="${id}" data-d="1" aria-label="Add one ${d.name}">+</button>
        </div>
      </li>`;
  }).join("");

  document.querySelectorAll(".qty button").forEach((btn) => {
    btn.onclick = () => changeQty(Number(btn.dataset.id), Number(btn.dataset.d));
  });
}

function openCart() {
  $("cart").classList.add("open");
  $("cart").setAttribute("aria-hidden", "false");
  $("overlay").hidden = false;
}

function closeCart() {
  $("cart").classList.remove("open");
  $("cart").setAttribute("aria-hidden", "true");
  $("overlay").hidden = true;
}

$("cart-btn").onclick = openCart;
$("close-cart").onclick = closeCart;
$("overlay").onclick = closeCart;
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCart(); });

// ---------- 6. PLACE ORDER ----------
$("order-form").onsubmit = (e) => {
  e.preventDefault();

  if (Object.keys(cart).length === 0) {
    $("form-error").textContent = "Add at least one item before placing your order.";
    return;
  }
  $("form-error").textContent = "";

  const order = {
    number: "ORD-" + Math.floor(1000 + Math.random() * 9000),
    name: $("guest-name").value.trim(),
    room: $("room").value.trim(),
    notes: $("notes").value.trim(),
    items: Object.entries(cart).map(([id, qty]) => ({ id: Number(id), qty })),
    total: cartTotal(),
    time: new Date().toISOString()
  };

  // For now orders are saved in the browser only.
  // Later: send this object to a backend with fetch("/api/orders", { method: "POST", ... })
  try {
    const orders = JSON.parse(localStorage.getItem("orders")) || [];
    orders.push(order);
    localStorage.setItem("orders", JSON.stringify(orders));
  } catch (err) {}

  cart = {};
  saveCart();
  renderCart();
  $("order-form").reset();

  $("confirmation").hidden = false;
  $("confirmation").textContent =
    `Thank you, ${order.name}! Order ${order.number} (${kes(order.total)}) is on its way to room ${order.room}.`;
};

// ---------- 7. START ----------
renderFilters();
renderMenu();
renderCart();