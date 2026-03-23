import { getDb } from '../database.js';

export async function loadOrders(container) {
  container.innerHTML = `
    <h2>Gestión de Pedidos</h2>
    <ul class="nav nav-tabs mb-4">
      <li class="nav-item">
        <a class="nav-link active" id="pendingTab" data-bs-toggle="tab" href="#pendingOrders">Pedidos Pendientes</a>
      </li>
      <li class="nav-item">
        <a class="nav-link" id="processedTab" data-bs-toggle="tab" href="#processedOrders">Pedidos Procesados</a>
      </li>
    </ul>

    <div class="tab-content">
      <div class="tab-pane fade show active" id="pendingOrders">
        <div class="row mb-4">
          <div class="col">
            <button class="btn btn-success" id="exportOrders" title="Exportar a Excel">
              <i class="bi bi-file-earmark-excel"></i>
            </button>
          </div>
          <div class="col">
            <input type="text" class="form-control" id="orderSearch" placeholder="Buscar...">
          </div>
        </div>

        <div id="lowStockProducts">
          <!-- Low stock products will be loaded here -->
        </div>
      </div>

      <div class="tab-pane fade" id="processedOrders">
        <div class="row mb-4">
          <div class="col">
            <button class="btn btn-success" id="exportProcessedOrders" title="Exportar Procesados a Excel">
              <i class="bi bi-file-earmark-excel"></i>
            </button>
          </div>
          <div class="col">
            <input type="text" class="form-control" id="processedOrderSearch" placeholder="Buscar en procesados...">
          </div>
        </div>

        <div id="processedOrdersList">
          <!-- Processed orders will be loaded here -->
        </div>
      </div>
    </div>

    <!-- Modal para detalles del pedido -->
    <div class="modal fade" id="orderDetailsModal" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Detalles del Pedido</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div id="orderDetails"></div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary" id="processOrder">
              Procesar Pedido
            </button>
            <button type="button" class="btn btn-success" id="exportOrderDetails">
              <i class="bi bi-file-earmark-excel"></i> Exportar
            </button>
            <button type="button" class="btn btn-secondary" id="printOrderDetails">
              <i class="bi bi-printer"></i> Imprimir
            </button>
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal para procesar pedido -->
    <div class="modal fade" id="processOrderModal" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Procesar Pedido</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="processOrderForm">
              <div id="orderProductsList"></div>
              <div class="mb-3">
                <label class="form-label">Fecha de Recepción</label>
                <input type="datetime-local" class="form-control" id="receptionDate" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Notas</label>
                <textarea class="form-control" id="orderNotes" rows="3"></textarea>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary" id="confirmProcessOrder">Confirmar Recepción</button>
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
          </div>
        </div>
      </div>
    </div>
  `;

  await loadLowStockProducts();
  await loadProcessedOrders();
  setupEventListeners();
  setDefaultDate();
}

async function loadLowStockProducts() {
  const db = getDb();
  const transaction = db.transaction(['products', 'suppliers'], 'readonly');
  const productsStore = transaction.objectStore('products');
  const suppliersStore = transaction.objectStore('suppliers');

  const products = await getAll(productsStore);
  const suppliers = await getAll(suppliersStore);
  const suppliersMap = new Map(suppliers.map(s => [s.id, s]));

  // Group products by supplier
  const lowStockBySupplier = {};
  products.forEach(product => {
    if (product.stock <= product.minStock) {
      const supplierId = product.supplierId;
      if (!lowStockBySupplier[supplierId]) {
        lowStockBySupplier[supplierId] = [];
      }
      lowStockBySupplier[supplierId].push(product);
    }
  });

  const container = document.getElementById('lowStockProducts');
  
  if (Object.keys(lowStockBySupplier).length === 0) {
    container.innerHTML = `
      <div class="alert alert-success">
        No hay productos con stock bajo en este momento
      </div>
    `;
    return;
  }

  container.innerHTML = `
    ${Object.entries(lowStockBySupplier).map(([supplierId, products]) => `
      <div class="card mb-4 supplier-card" data-supplier-id="${supplierId}">
        <div class="card-header">
          <div class="d-flex justify-content-between align-items-center">
            <h5 class="mb-0">
              ${supplierId ? suppliersMap.get(parseInt(supplierId))?.name || 'Proveedor Desconocido' : 'Sin Proveedor Asignado'}
            </h5>
            <div>
              <button class="btn btn-primary btn-sm view-order" data-supplier-id="${supplierId}">
                Ver Pedido
              </button>
            </div>
          </div>
        </div>
        <div class="card-body">
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Código de Barras</th>
                  <th>Stock Actual</th>
                  <th>Stock Mínimo</th>
                  <th>Cantidad Sugerida</th>
                  <th>Precio Unitario</th>
                </tr>
              </thead>
              <tbody>
                ${products.map(product => `
                  <tr>
                    <td>${product.name}</td>
                    <td>${product.barcode}</td>
                    <td>
                      <span class="badge bg-danger">
                        ${product.stock} ${product.unit}
                      </span>
                    </td>
                    <td>${product.minStock} ${product.unit}</td>
                    <td>${calculateSuggestedQuantity(product)} ${product.unit}</td>
                    <td>${product.price.toFixed(2)} €</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `).join('')}
  `;
}

function calculateSuggestedQuantity(product) {
  // Calculate suggested order quantity based on min stock and current stock
  // You can modify this formula according to your needs
  const difference = product.minStock - product.stock;
  const buffer = Math.ceil(product.minStock * 0.5); // 50% buffer
  return difference + buffer;
}

function setupEventListeners() {
  const searchInput = document.getElementById('orderSearch');
  searchInput.addEventListener('input', handleSearch);

  const exportButton = document.getElementById('exportOrders');
  exportButton.addEventListener('click', exportAllOrders);

  document.getElementById('lowStockProducts').addEventListener('click', (e) => {
    if (e.target.classList.contains('view-order')) {
      const supplierId = e.target.dataset.supplierId;
      showOrderDetails(supplierId);
    }
  });

  document.getElementById('exportOrderDetails')?.addEventListener('click', () => {
    const supplierId = document.getElementById('orderDetails').dataset.supplierId;
    exportSupplierOrder(supplierId);
  });

  document.getElementById('printOrderDetails')?.addEventListener('click', () => {
    const supplierId = document.getElementById('orderDetails').dataset.supplierId;
    printSupplierOrder(supplierId);
  });

  document.getElementById('processOrder')?.addEventListener('click', () => {
    const supplierId = document.getElementById('orderDetails').dataset.supplierId;
    showProcessOrderModal(supplierId);
  });

  document.getElementById('confirmProcessOrder')?.addEventListener('click', handleProcessOrder);

  document.getElementById('processedOrderSearch')?.addEventListener('input', handleProcessedOrderSearch);
  document.getElementById('exportProcessedOrders')?.addEventListener('click', exportProcessedOrders);
}

function handleSearch(event) {
  const searchTerm = event.target.value.toLowerCase();
  const cards = document.querySelectorAll('.supplier-card');
  
  cards.forEach(card => {
    const text = card.textContent.toLowerCase();
    card.style.display = text.includes(searchTerm) ? '' : 'none';
  });
}

async function showOrderDetails(supplierId) {
  const db = getDb();
  const transaction = db.transaction(['products', 'suppliers'], 'readonly');
  const productsStore = transaction.objectStore('products');
  const suppliersStore = transaction.objectStore('suppliers');

  const products = await getAll(productsStore);
  const supplier = supplierId ? await get(suppliersStore, parseInt(supplierId)) : null;

  const lowStockProducts = products.filter(p => 
    p.supplierId === (supplierId ? parseInt(supplierId) : null) && 
    p.stock <= p.minStock
  );

  const totalCost = lowStockProducts.reduce((sum, product) => 
    sum + (calculateSuggestedQuantity(product) * product.price), 0
  );

  const detailsContainer = document.getElementById('orderDetails');
  detailsContainer.dataset.supplierId = supplierId;

  detailsContainer.innerHTML = `
    <div class="mb-3">
      <h6>Proveedor: ${supplier ? supplier.name : 'Sin Proveedor Asignado'}</h6>
      ${supplier ? `
        <p>
          <strong>CIF/NIF:</strong> ${supplier.taxId}<br>
          <strong>Email:</strong> ${supplier.email || 'No especificado'}<br>
          <strong>Teléfono:</strong> ${supplier.phone || 'No especificado'}<br>
          <strong>Contacto:</strong> ${supplier.contactPerson || 'No especificado'}
        </p>
      ` : ''}
    </div>
    <div class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Código de Barras</th>
            <th>Stock Actual</th>
            <th>Stock Mínimo</th>
            <th>Cantidad a Pedir</th>
            <th>Precio Unitario</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${lowStockProducts.map(product => {
            const quantity = calculateSuggestedQuantity(product);
            const subtotal = quantity * product.price;
            return `
              <tr>
                <td>${product.name}</td>
                <td>${product.barcode}</td>
                <td>${product.stock} ${product.unit}</td>
                <td>${product.minStock} ${product.unit}</td>
                <td>${quantity} ${product.unit}</td>
                <td>${product.price.toFixed(2)} €</td>
                <td>${subtotal.toFixed(2)} €</td>
              </tr>
            `;
          }).join('')}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="6" class="text-end"><strong>Total:</strong></td>
            <td><strong>${totalCost.toFixed(2)} €</strong></td>
          </tr>
        </tfoot>
      </table>
    </div>
  `;

  const modal = new bootstrap.Modal(document.getElementById('orderDetailsModal'));
  modal.show();
}

async function exportAllOrders() {
  const db = getDb();
  const transaction = db.transaction(['products', 'suppliers'], 'readonly');
  const productsStore = transaction.objectStore('products');
  const suppliersStore = transaction.objectStore('suppliers');

  const products = await getAll(productsStore);
  const suppliers = await getAll(suppliersStore);
  const suppliersMap = new Map(suppliers.map(s => [s.id, s]));

  const lowStockProducts = products.filter(p => p.stock <= p.minStock);
  
  const exportData = lowStockProducts.map(product => {
    const supplier = suppliersMap.get(product.supplierId);
    const quantity = calculateSuggestedQuantity(product);
    return {
      'Proveedor': supplier ? supplier.name : 'Sin Proveedor',
      'Producto': product.name,
      'Código de Barras': product.barcode,
      'Stock Actual': product.stock,
      'Stock Mínimo': product.minStock,
      'Unidad': product.unit,
      'Cantidad Sugerida': quantity,
      'Precio Unitario': product.price.toFixed(2),
      'Subtotal': (quantity * product.price).toFixed(2)
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  XLSX.utils.book_append_sheet(wb, ws, "Pedidos");
  
  const date = new Date().toISOString().split('T')[0];
  const fileName = `pedidos_${date}.xlsx`;
  
  XLSX.writeFile(wb, fileName);
}

async function exportSupplierOrder(supplierId) {
  const db = getDb();
  const transaction = db.transaction(['products', 'suppliers'], 'readonly');
  const productsStore = transaction.objectStore('products');
  const suppliersStore = transaction.objectStore('suppliers');

  const products = await getAll(productsStore);
  const supplier = supplierId ? await get(suppliersStore, parseInt(supplierId)) : null;

  const lowStockProducts = products.filter(p => 
    p.supplierId === (supplierId ? parseInt(supplierId) : null) && 
    p.stock <= p.minStock
  );

  const exportData = lowStockProducts.map(product => {
    const quantity = calculateSuggestedQuantity(product);
    return {
      'Producto': product.name,
      'Código de Barras': product.barcode,
      'Stock Actual': product.stock,
      'Stock Mínimo': product.minStock,
      'Unidad': product.unit,
      'Cantidad a Pedir': quantity,
      'Precio Unitario': product.price.toFixed(2),
      'Subtotal': (quantity * product.price).toFixed(2)
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  XLSX.utils.book_append_sheet(wb, ws, supplier ? supplier.name : "Pedido");
  
  const date = new Date().toISOString().split('T')[0];
  const supplierName = supplier ? `_${supplier.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}` : '';
  const fileName = `pedido${supplierName}_${date}.xlsx`;
  
  XLSX.writeFile(wb, fileName);
}

async function showProcessOrderModal(supplierId) {
  const db = getDb();
  const transaction = db.transaction(['products', 'suppliers'], 'readonly');
  const productsStore = transaction.objectStore('products');
  const suppliersStore = transaction.objectStore('suppliers');

  const products = await getAll(productsStore);
  const supplier = supplierId ? await get(suppliersStore, parseInt(supplierId)) : null;

  const lowStockProducts = products.filter(p => 
    p.supplierId === (supplierId ? parseInt(supplierId) : null) && 
    p.stock <= p.minStock
  );

  const productsList = document.getElementById('orderProductsList');
  productsList.innerHTML = `
    <div class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Código de Barras</th>
            <th>Stock Actual</th>
            <th>Cantidad Sugerida</th>
            <th>Cantidad Recibida</th>
          </tr>
        </thead>
        <tbody>
          ${lowStockProducts.map(product => {
            const suggestedQuantity = calculateSuggestedQuantity(product);
            return `
              <tr>
                <td>${product.name}</td>
                <td>${product.barcode}</td>
                <td>${product.stock} ${product.unit}</td>
                <td>${suggestedQuantity} ${product.unit}</td>
                <td>
                  <input type="number" 
                         class="form-control received-quantity" 
                         data-product-id="${product.id}"
                         data-product-barcode="${product.barcode}"
                         value="${suggestedQuantity}"
                         min="0"
                         step="1"
                         required>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  const processOrderModal = new bootstrap.Modal(document.getElementById('processOrderModal'));
  processOrderModal.show();
}

async function handleProcessOrder() {
  const db = getDb();
  const receptionDate = document.getElementById('receptionDate').value;
  const notes = document.getElementById('orderNotes').value;
  const receivedQuantities = document.querySelectorAll('.received-quantity');
  
  const transaction = db.transaction(['products', 'processedOrders'], 'readwrite');
  const productsStore = transaction.objectStore('products');
  const processedOrdersStore = transaction.objectStore('processedOrders');

  try {
    const processedOrder = {
      date: new Date(receptionDate),
      notes: notes,
      products: [],
      totalCost: 0
    };

    for (const input of receivedQuantities) {
      const quantity = parseInt(input.value);
      const productId = parseInt(input.dataset.productId);
      const product = await get(productsStore, productId);

      if (product) {
        // Update product stock
        product.stock += quantity;
        await productsStore.put(product);

        // Add to processed order details
        processedOrder.products.push({
          productId,
          barcode: input.dataset.productBarcode,
          name: product.name,
          quantity,
          cost: quantity * product.price
        });

        processedOrder.totalCost += quantity * product.price;
      }
    }

    // Save processed order
    await processedOrdersStore.add(processedOrder);

    // Close modals and refresh lists
    bootstrap.Modal.getInstance(document.getElementById('processOrderModal')).hide();
    bootstrap.Modal.getInstance(document.getElementById('orderDetailsModal')).hide();
    
    await loadLowStockProducts();
    await loadProcessedOrders();
    
    alert('Pedido procesado correctamente');
  } catch (error) {
    alert('Error al procesar el pedido: ' + error.message);
  }
}

async function loadProcessedOrders() {
  const db = getDb();
  const transaction = db.transaction(['processedOrders'], 'readonly');
  const store = transaction.objectStore('processedOrders');
  const orders = await getAll(store);

  const container = document.getElementById('processedOrdersList');
  
  if (orders.length === 0) {
    container.innerHTML = '<div class="alert alert-info">No hay pedidos procesados</div>';
    return;
  }

  container.innerHTML = `
    <div class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Productos</th>
            <th>Total</th>
            <th>Notas</th>
          </tr>
        </thead>
        <tbody>
          ${orders.sort((a, b) => new Date(b.date) - new Date(a.date)).map(order => `
            <tr>
              <td>${new Date(order.date).toLocaleString()}</td>
              <td>${order.products.length} productos</td>
              <td>${order.totalCost.toFixed(2)} €</td>
              <td>${order.notes || ''}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function handleProcessedOrderSearch(event) {
  const searchTerm = event.target.value.toLowerCase();
  const rows = document.querySelectorAll('#processedOrdersList tbody tr');
  
  rows.forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(searchTerm) ? '' : 'none';
  });
}

async function exportProcessedOrders() {
  const db = getDb();
  const transaction = db.transaction(['processedOrders'], 'readonly');
  const store = transaction.objectStore('processedOrders');
  const orders = await getAll(store);

  const exportData = orders.flatMap(order => 
    order.products.map(product => ({
      'Fecha': new Date(order.date).toLocaleString(),
      'Producto': product.name,
      'Código de Barras': product.barcode,
      'Cantidad': product.quantity,
      'Coste': product.cost.toFixed(2),
      'Notas': order.notes || ''
    }))
  );

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  XLSX.utils.book_append_sheet(wb, ws, "Pedidos Procesados");
  
  const date = new Date().toISOString().split('T')[0];
  const fileName = `pedidos_procesados_${date}.xlsx`;
  
  XLSX.writeFile(wb, fileName);
}

async function printSupplierOrder(supplierId) {
  const db = getDb();
  const transaction = db.transaction(['products', 'suppliers'], 'readonly');
  const productsStore = transaction.objectStore('products');
  const suppliersStore = transaction.objectStore('suppliers');

  const products = await getAll(productsStore);
  const supplier = supplierId ? await get(suppliersStore, parseInt(supplierId)) : null;

  const lowStockProducts = products.filter(p => 
    p.supplierId === (supplierId ? parseInt(supplierId) : null) && 
    p.stock <= p.minStock
  );

  const totalCost = lowStockProducts.reduce((sum, product) => 
    sum + (calculateSuggestedQuantity(product) * product.price), 0
  );

  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Pedido ${supplier ? supplier.name : 'Sin Proveedor'}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f5f5f5; }
        .logo { max-width: 200px; margin-bottom: 20px; }
        .header { margin-bottom: 30px; }
        .total { font-weight: bold; font-size: 1.2em; margin-top: 20px; text-align: right; }
      </style>
    </head>
    <body>
      <div class="header">
        <img src="https://ef.mendizabala.com/data/img/small-logocentro.png" alt="Logo" class="logo">
        <h2>Pedido de Productos</h2>
        ${supplier ? `
          <p>
            <strong>Proveedor:</strong> ${supplier.name}<br>
            <strong>CIF/NIF:</strong> ${supplier.taxId}<br>
            <strong>Email:</strong> ${supplier.email || 'No especificado'}<br>
            <strong>Teléfono:</strong> ${supplier.phone || 'No especificado'}<br>
            <strong>Contacto:</strong> ${supplier.contactPerson || 'No especificado'}
          </p>
        ` : '<p>Sin Proveedor Asignado</p>'}
        <p><strong>Fecha:</strong> ${new Date().toLocaleDateString()}</p>
      </div>

      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Código de Barras</th>
            <th>Stock Actual</th>
            <th>Stock Mínimo</th>
            <th>Cantidad a Pedir</th>
            <th>Precio Unitario</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${lowStockProducts.map(product => {
            const quantity = calculateSuggestedQuantity(product);
            const subtotal = quantity * product.price;
            return `
              <tr>
                <td>${product.name}</td>
                <td>${product.barcode}</td>
                <td>${product.stock} ${product.unit}</td>
                <td>${product.minStock} ${product.unit}</td>
                <td>${quantity} ${product.unit}</td>
                <td>${product.price.toFixed(2)} €</td>
                <td>${subtotal.toFixed(2)} €</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <div class="total">
        Total: ${totalCost.toFixed(2)} €
      </div>
    </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.print();
}

function setDefaultDate() {
  const now = new Date();
  const dateString = now.toISOString().slice(0, 16);
  document.getElementById('receptionDate').value = dateString;
}

function get(store, key) {
  return new Promise((resolve) => {
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result);
  });
}

function getAll(store) {
  return new Promise((resolve) => {
    const items = [];
    const request = store.openCursor();
    request.onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        items.push(cursor.value);
        cursor.continue();
      } else {
        resolve(items);
      }
    };
  });
}