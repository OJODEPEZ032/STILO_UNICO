const STORAGE_KEY = 'stock-facil-data';
const currency = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

const createId = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);

const state = loadState();

const productForm = document.querySelector('#productForm');
const saleForm = document.querySelector('#saleForm');
const inventoryTable = document.querySelector('#inventoryTable');
const saleProduct = document.querySelector('#saleProduct');
const emptyState = document.querySelector('#emptyState');
const clearData = document.querySelector('#clearData');

productForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const formProduct = {
    id: createId(),
    name: document.querySelector('#productName').value.trim(),
    category: document.querySelector('#productCategory').value.trim(),
    quantity: Number(document.querySelector('#productQuantity').value),
    minimum: Number(document.querySelector('#productMinimum').value),
    price: Number(document.querySelector('#productPrice').value),
  };

  const existing = state.products.find((product) => product.name.toLowerCase() === formProduct.name.toLowerCase());
  if (existing) {
    Object.assign(existing, formProduct, { id: existing.id });
  } else {
    state.products.push(formProduct);
  }

  productForm.reset();
  document.querySelector('#productQuantity').value = 0;
  document.querySelector('#productMinimum').value = 5;
  document.querySelector('#productPrice').value = 0;
  saveAndRender();
});

saleForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const product = state.products.find((item) => item.id === saleProduct.value);
  const quantity = Number(document.querySelector('#saleQuantity').value);

  if (!product) {
    alert('Primero agrega un producto al inventario.');
    return;
  }

  if (quantity > product.quantity) {
    alert(`No tienes suficiente stock. Disponible: ${product.quantity}`);
    return;
  }

  product.quantity -= quantity;
  state.sales.push({ productId: product.id, quantity, total: quantity * product.price, date: new Date().toISOString() });
  saleForm.reset();
  document.querySelector('#saleQuantity').value = 1;
  saveAndRender();
});

clearData.addEventListener('click', () => {
  if (confirm('¿Quieres borrar todos los datos guardados en este navegador?')) {
    state.products = [];
    state.sales = [];
    saveAndRender();
  }
});

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved);
  return {
    products: [
      { id: createId(), name: 'Café molido 500 g', category: 'Abarrotes', quantity: 8, minimum: 5, price: 18000 },
      { id: createId(), name: 'Jabón artesanal', category: 'Cuidado personal', quantity: 3, minimum: 6, price: 9000 },
      { id: createId(), name: 'Bolsa reutilizable', category: 'Accesorios', quantity: 15, minimum: 4, price: 6500 },
    ],
    sales: [],
  };
}

function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render();
}

function render() {
  renderMetrics();
  renderProductOptions();
  renderInventory();
}

function renderMetrics() {
  const inventoryValue = state.products.reduce((sum, product) => sum + product.quantity * product.price, 0);
  const alerts = state.products.filter((product) => product.quantity <= product.minimum).length;
  const today = new Date().toISOString().slice(0, 10);
  const todaySales = state.sales
    .filter((sale) => sale.date.slice(0, 10) === today)
    .reduce((sum, sale) => sum + sale.total, 0);

  document.querySelector('#metricProducts').textContent = state.products.length;
  document.querySelector('#metricInventory').textContent = currency.format(inventoryValue);
  document.querySelector('#metricAlerts').textContent = alerts;
  document.querySelector('#metricSales').textContent = currency.format(todaySales);

  document.querySelector('#stockHealth').textContent = alerts ? 'Necesita atención' : 'Inventario saludable';
  document.querySelector('#stockHealthDetail').textContent = alerts
    ? `Tienes ${alerts} producto(s) por reponer pronto.`
    : 'Tus productos están por encima del mínimo configurado.';
}

function renderProductOptions() {
  saleProduct.innerHTML = state.products.length
    ? state.products.map((product) => `<option value="${product.id}">${escapeHtml(product.name)} — ${product.quantity} disponibles</option>`).join('')
    : '<option value="">Agrega un producto primero</option>';
}

function renderInventory() {
  inventoryTable.innerHTML = state.products.map((product) => {
    const lowStock = product.quantity <= product.minimum;
    return `
      <tr>
        <td><strong>${escapeHtml(product.name)}</strong></td>
        <td>${escapeHtml(product.category)}</td>
        <td>${product.quantity}</td>
        <td>${product.minimum}</td>
        <td>${currency.format(product.price)}</td>
        <td><span class="badge ${lowStock ? 'badge--low' : 'badge--ok'}">${lowStock ? 'Comprar pronto' : 'Disponible'}</span></td>
        <td><button class="button button--danger" type="button" onclick="removeProduct('${product.id}')">Eliminar</button></td>
      </tr>`;
  }).join('');

  emptyState.style.display = state.products.length ? 'none' : 'block';
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  })[character]);
}

function removeProduct(id) {
  state.products = state.products.filter((product) => product.id !== id);
  state.sales = state.sales.filter((sale) => sale.productId !== id);
  saveAndRender();
}

render();
