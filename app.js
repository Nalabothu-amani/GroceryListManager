/* FreshCart – Grocery List Manager (ES6) */
'use strict';

// ---------- Product catalogue: [name, category, unit, price, emoji] ----------
const CATALOG = [
  ['Rice','Grocery','1 kg',60,'🍚'],['Sugar','Grocery','1 kg',50,'🍬'],['Wheat Flour','Grocery','1 kg',45,'🌾'],['Toor Dal','Grocery','1 kg',140,'🫘'],['Salt','Grocery','1 kg',25,'🧂'],
  ['Tomato','Vegetables','1 kg',40,'🍅'],['Potato','Vegetables','1 kg',35,'🥔'],['Onion','Vegetables','1 kg',38,'🧅'],['Carrot','Vegetables','1 kg',55,'🥕'],['Spinach','Vegetables','1 Bunch',20,'🥬'],
  ['Apple','Fruits','1 kg',180,'🍎'],['Banana','Fruits','1 Dozen',70,'🍌'],['Orange','Fruits','1 kg',90,'🍊'],['Grapes','Fruits','1 kg',110,'🍇'],['Mango','Fruits','1 kg',150,'🥭'],
  ['Milk','Dairy','1 Liter',60,'🥛'],['Eggs','Dairy','1 Piece',7,'🥚'],['Butter','Dairy','100 g',58,'🧈'],['Paneer','Dairy','200 g',90,'🧀'],['Curd','Dairy','500 g',40,'🥣'],
  ['Bread','Bakery','1 Packet',40,'🍞'],['Burger Buns','Bakery','1 Packet',30,'🥖'],['Croissant','Bakery','1 Piece',45,'🥐'],['Cake Rusk','Bakery','1 Packet',55,'🍪'],['Pizza Base','Bakery','1 Packet',50,'🍕'],
  ['Detergent','Household','1 kg',120,'🧴'],['Dish Wash','Household','1 Bottle',95,'🧼'],['Tissue Roll','Household','1 Pack',80,'🧻'],['Toothpaste','Household','1 Tube',75,'🪥'],['Floor Cleaner','Household','1 Liter',140,'🧹'],
  ['Orange Juice','Drinks','1 Liter',110,'🧃'],['Cola','Drinks','1 Bottle',40,'🥤'],['Tea','Drinks','250 g',120,'🍵'],['Coffee','Drinks','100 g',190,'☕'],['Mineral Water','Drinks','1 Liter',20,'💧'],
  ['Potato Chips','Snacks','1 Packet',20,'🍟'],['Biscuits','Snacks','1 Packet',30,'🍘'],['Chocolate','Snacks','1 Bar',50,'🍫'],['Popcorn','Snacks','1 Packet',45,'🍿'],['Peanuts','Snacks','250 g',55,'🥜'],
  ['Cooking Oil','Oil','1 Liter',170,'🛢️'],['Olive Oil','Oil','500 ml',450,'🫒'],['Mustard Oil','Oil','1 Liter',165,'🌻'],['Ghee','Oil','500 g',320,'🧈'],['Coconut Oil','Oil','500 ml',140,'🥥'],
  ['Green Peas','Frozen Foods','500 g',90,'🫛'],['French Fries','Frozen Foods','1 Packet',110,'🍟'],['Ice Cream','Frozen Foods','1 Tub',150,'🍨'],['Chicken Nuggets','Frozen Foods','1 Packet',220,'🍗'],['Frozen Paratha','Frozen Foods','1 Packet',85,'🫓']
].map((p, i) => ({ id: i, name: p[0], cat: p[1], unit: p[2], price: p[3], emoji: p[4] }));
const CATEGORIES = [...new Set(CATALOG.map(p => p.cat))];

// ---------- State ----------
const state = {
  items: Storage.get('items', []),
  discount: Storage.get('discount', 0),
  theme: Storage.get('theme', 'light'),
  editId: null, pendingDelete: null
};

// ---------- Helpers ----------
const $ = s => document.querySelector(s);
const money = n => '₹' + (Math.round(n * 100) / 100).toLocaleString('en-IN');
const lineTotal = i => i.price * i.qty;
const byId = id => CATALOG.find(p => p.id === Number(id));
const save = () => { Storage.set('items', state.items); Storage.set('discount', state.discount); };
const optionHtml = (list, label) => list.map(x => `<option value="${x.id ?? x}">${label(x)}</option>`).join('');

// ---------- Init dropdowns ----------
function initSelects() {
  $('#productSelect').innerHTML = '<option value="">Select a product…</option>' + optionHtml(CATALOG, p => `${p.emoji} ${p.name} – ${money(p.price)}/${p.unit}`);
  $('#editProduct').innerHTML = optionHtml(CATALOG, p => `${p.emoji} ${p.name}`);
  $('#editCat').innerHTML = optionHtml(CATEGORIES, c => c);
  $('#filter').innerHTML = '<option value="">All Categories</option>' + optionHtml(CATEGORIES, c => c);
}

// ---------- Form ----------
function updateLive() {
  const p = byId($('#productSelect').value), q = Number($('#qtyInput').value) || 0;
  const box = $('#productInfo');
  box.classList.toggle('d-none', !p);
  if (p) box.innerHTML = `<div class="emoji">${p.emoji}</div><div><b>${p.name}</b><br>
    <span class="badge bg-success">${p.cat}</span> <small>Unit: ${p.unit}</small><br><b>${money(p.price)}</b> / ${p.unit}</div>`;
  $('#liveTotal').textContent = money(p ? p.price * q : 0);
}

function addItem(e) {
  e.preventDefault();
  const err = Validation.product($('#productSelect').value) || Validation.quantity($('#qtyInput').value);
  $('#formError').textContent = err;
  if (err) return;
  const p = byId($('#productSelect').value), qty = Number($('#qtyInput').value);
  const existing = state.items.find(i => i.pid === p.id);
  if (existing) existing.qty += qty;        // merge duplicates
  else state.items.push({ id: Date.now(), pid: p.id, name: p.name, cat: p.cat, unit: p.unit, price: p.price, emoji: p.emoji, qty, bought: false });
  $('#addForm').reset(); updateLive(); save(); render();
}

// ---------- Derived view (search → filter → sort) ----------
function visibleItems() {
  const q = $('#search').value.trim().toLowerCase(), f = $('#filter').value, s = $('#sort').value;
  let list = state.items.filter(i =>
    (!f || i.cat === f) &&
    (!q || i.name.toLowerCase().includes(q) || i.cat.toLowerCase().includes(q) || String(i.price).includes(q)));
  const sorters = { name: (a, b) => a.name.localeCompare(b.name), asc: (a, b) => a.price - b.price,
                    desc: (a, b) => b.price - a.price, cat: (a, b) => a.cat.localeCompare(b.cat) };
  return s ? list.sort(sorters[s]) : list;
}

// ---------- Rendering ----------
function render() { renderList(); renderStats(); renderBill(); }

function renderList() {
  const list = visibleItems();
  $('#list').innerHTML = list.length ? list.map((i, n) => `
    <div class="item ${i.bought ? 'done' : ''}" style="animation-delay:${n * 30}ms">
      <input type="checkbox" class="form-check-input" data-act="toggle" data-id="${i.id}" ${i.bought ? 'checked' : ''} aria-label="Purchased">
      <div class="emoji">${i.emoji}</div>
      <div class="meta"><div class="nm">${i.name}</div>
        <span class="badge bg-success-subtle text-success-emphasis">${i.cat}</span>
        <small class="text-muted ms-1">${money(i.price)} / ${i.unit} × ${i.qty}</small></div>
      <div class="tot">${money(lineTotal(i))}</div>
      <button class="btn btn-sm btn-outline-primary" data-act="edit" data-id="${i.id}" aria-label="Edit"><i class="fa-solid fa-pen"></i></button>
      <button class="btn btn-sm btn-outline-danger" data-act="del" data-id="${i.id}" aria-label="Delete"><i class="fa-solid fa-trash"></i></button>
    </div>`).join('')
    : `<div class="empty"><i class="fa-solid fa-basket-shopping fa-3x mb-2"></i><p>${state.items.length ? 'No items match your search.' : 'Your cart is empty. Add your first product!'}</p></div>`;
}

function totals() {
  const sub = state.items.reduce((s, i) => s + lineTotal(i), 0);
  const tax = sub * 0.05, disc = sub * state.discount / 100;
  return { sub, tax, disc, total: sub + tax - disc };
}

function renderStats() {
  const done = state.items.filter(i => i.bought).length, n = state.items.length;
  const qty = state.items.reduce((s, i) => s + i.qty, 0), t = totals();
  const cards = [['fa-box', 'Total Products', n], ['fa-circle-check', 'Purchased', done], ['fa-hourglass-half', 'Remaining', n - done],
                 ['fa-layer-group', 'Total Quantity', qty], ['fa-indian-rupee-sign', 'Grand Total', money(t.total)]];
  $('#stats').innerHTML = cards.map((c, i) => `<div class="col-6 col-md"><div class="stat glass" style="animation-delay:${i * 60}ms">
    <i class="fa-solid ${c[0]}"></i><div><small>${c[1]}</small><b>${c[2]}</b></div></div></div>`).join('');
  const pct = n ? Math.round(done / n * 100) : 0;
  $('#pDone').textContent = done; $('#pLeft').textContent = n - done;
  $('#pPct').textContent = pct + '%'; $('#pBar').style.width = pct + '%';
}

function renderBill() {
  const t = totals();
  $('#summaryList').innerHTML = state.items.length
    ? state.items.map(i => `<div><span>${i.emoji} ${i.name} × ${i.qty}</span><span>${money(lineTotal(i))}</span></div>`).join('')
    : '<small class="text-muted">No items yet.</small>';
  $('#bSub').textContent = money(t.sub); $('#bTax').textContent = money(t.tax);
  $('#bDisc').textContent = '-' + money(t.disc); $('#bTotal').textContent = money(t.total);
  $('#discInput').value = state.discount;
}

// ---------- List actions (event delegation) ----------
function onListClick(e) {
  const el = e.target.closest('[data-act]'); if (!el) return;
  if (el.dataset.act === 'toggle' && e.type === 'click') return; // handled on 'change'
  const id = Number(el.dataset.id), item = state.items.find(i => i.id === id);
  if (el.dataset.act === 'toggle') { item.bought = el.checked; save(); render(); }
  if (el.dataset.act === 'del') confirmDelete(`Delete "${item.name}"?`, () => { state.items = state.items.filter(i => i.id !== id); save(); render(); });
  if (el.dataset.act === 'edit') {
    state.editId = id; $('#editProduct').value = item.pid; $('#editCat').value = item.cat;
    $('#editQty').value = item.qty; $('#editError').textContent = '';
    bootstrap.Modal.getOrCreateInstance('#editModal').show();
  }
}

function saveEdit() {
  const err = Validation.quantity($('#editQty').value);
  $('#editError').textContent = err; if (err) return;
  const item = state.items.find(i => i.id === state.editId), p = byId($('#editProduct').value);
  const productChanged = p.id !== item.pid;
  Object.assign(item, { pid: p.id, name: p.name, unit: p.unit, price: p.price, emoji: p.emoji,
    cat: productChanged ? p.cat : $('#editCat').value, qty: Number($('#editQty').value) });
  save(); render(); bootstrap.Modal.getInstance('#editModal').hide();
}

function confirmDelete(text, action) {
  $('#confirmText').textContent = text; state.pendingDelete = action;
  bootstrap.Modal.getOrCreateInstance('#confirmModal').show();
}

// ---------- Invoice (PDF) ----------
function downloadPdf() {
  const { jsPDF } = window.jspdf, doc = new jsPDF(), t = totals();
  let y = 20;
  doc.setFontSize(18); doc.text('FreshCart - Invoice', 14, y);
  doc.setFontSize(10); doc.text(new Date().toLocaleString(), 14, y += 7);
  y += 10; doc.setFont(undefined, 'bold');
  doc.text('Item', 14, y); doc.text('Unit price', 100, y); doc.text('Qty', 140, y); doc.text('Total', 196, y, { align: 'right' });
  doc.setFont(undefined, 'normal'); doc.line(14, y + 2, 196, y + 2);
  state.items.forEach(i => {
    y += 8; if (y > 270) { doc.addPage(); y = 20; }
    doc.text(`${i.name} (${i.unit})`, 14, y); doc.text(`Rs. ${i.price}`, 100, y);
    doc.text(String(i.qty), 140, y); doc.text(`Rs. ${lineTotal(i).toFixed(2)}`, 196, y, { align: 'right' });
  });
  y += 12;
  [['Subtotal', t.sub], ['Tax (5%)', t.tax], [`Discount (${state.discount}%)`, -t.disc], ['Grand Total', t.total]].forEach(r => {
    doc.text(r[0], 130, y); doc.text(`Rs. ${r[1].toFixed(2)}`, 196, y, { align: 'right' }); y += 7;
  });
  doc.save('FreshCart-Invoice.pdf');
}

// ---------- Theme ----------
function applyTheme() {
  document.documentElement.setAttribute('data-bs-theme', state.theme);
  $('#themeBtn').innerHTML = `<i class="fa-solid ${state.theme === 'dark' ? 'fa-sun' : 'fa-moon'}"></i>`;
}

// ---------- Boot ----------
document.addEventListener('DOMContentLoaded', () => {
  initSelects(); applyTheme(); render();
  $('#addForm').addEventListener('submit', addItem);
  $('#productSelect').addEventListener('change', updateLive);
  $('#qtyInput').addEventListener('input', updateLive);
  $('#list').addEventListener('click', onListClick);
  $('#list').addEventListener('change', onListClick);
  ['#search', '#filter', '#sort'].forEach(s => $(s).addEventListener('input', renderList));
  $('#discInput').addEventListener('input', e => {
    if (Validation.discount(e.target.value)) return;
    state.discount = Number(e.target.value) || 0; save(); renderStats();
    const t = totals(); $('#bDisc').textContent = '-' + money(t.disc); $('#bTotal').textContent = money(t.total);
  });
  $('#saveEdit').addEventListener('click', saveEdit);
  $('#clearAll').addEventListener('click', () => state.items.length &&
    confirmDelete('Delete ALL items from your cart?', () => { state.items = []; save(); render(); }));
  $('#confirmYes').addEventListener('click', () => {
    state.pendingDelete?.(); bootstrap.Modal.getInstance('#confirmModal').hide();
  });
  $('#printBtn').addEventListener('click', () => window.print());
  $('#pdfBtn').addEventListener('click', downloadPdf);
  $('#themeBtn').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark'; Storage.set('theme', state.theme); applyTheme();
  });
});
