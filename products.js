import { getDb } from '../database.js';

export function loadProducts(container) {
  container.innerHTML = `
    <h2>Gestión de Productos Fungibles</h2>
    <div class="row mb-4">
      <div class="col">
        <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#addProductModal" title="Agregar Producto">
          <i class="bi bi-plus-circle"></i>
        </button>
        <button class="btn btn-secondary" id="printAllProducts" title="Imprimir Todos los Productos">
          <i class="bi bi-printer"></i>
        </button>
        <button class="btn btn-success" id="exportProducts" title="Exportar a Excel">
          <i class="bi bi-file-earmark-excel"></i>
        </button>
        <button class="btn btn-danger" id="importProducts" title="Importar desde Excel">
          <i class="bi bi-file-earmark-arrow-up"></i>
        </button>
        <input type="file" id="importFile" accept=".xlsx,.xls" style="display: none">
      </div>
      <div class="col">
        <input type="text" class="form-control" id="productSearch" placeholder="Buscar producto...">
      </div>
    </div>

    <div id="productsList">
      <!-- Los productos se cargarán aquí -->
    </div>

    <!-- Modal para agregar producto -->
    <div class="modal fade" id="addProductModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Agregar Nuevo Producto</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="addProductForm">
              <div class="mb-3">
                <label class="form-label">Nombre</label>
                <input type="text" class="form-control" name="name" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Código de Barras</label>
                <div class="input-group mb-2">
                  <input type="text" class="form-control" name="barcode" id="productBarcode" 
                         placeholder="Dejar vacío para generar automáticamente">
                  <button type="button" class="btn btn-secondary" id="startBarcodeScanner">
                    <i class="bi bi-upc-scan"></i> Escanear
                  </button>
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label">Proveedor</label>
                <select class="form-select" name="supplierId">
                  <option value="">Seleccionar proveedor...</option>
                </select>
              </div>
              <div class="mb-3">
                <label class="form-label">Descripción</label>
                <textarea class="form-control" name="description" rows="2"></textarea>
              </div>
              <div class="mb-3">
                <label class="form-label">Precio por unidad (€)</label>
                <input type="number" class="form-control" name="price" step="0.01" min="0" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Stock Actual</label>
                <input type="number" class="form-control" name="stock" min="0" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Stock Mínimo</label>
                <input type="number" class="form-control" name="minStock" min="0" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Unidad de Medida</label>
                <input type="text" class="form-control" name="unit" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Ubicación</label>
                <input type="text" class="form-control" name="location">
              </div>
              <button type="submit" class="btn btn-primary">Guardar</button>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal para escáner -->
    <div class="modal fade" id="scannerModal" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Escanear Código de Barras</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div id="interactive" class="viewport"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal para consumo -->
    <div class="modal fade" id="consumptionModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Registrar Consumo</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="consumptionForm">
              <input type="hidden" name="productId">
              <div class="mb-3">
                <label class="form-label">Cantidad</label>
                <input type="number" class="form-control" name="quantity" min="1" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Fecha</label>
                <input type="datetime-local" class="form-control" name="date" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Notas</label>
                <textarea class="form-control" name="notes" rows="2"></textarea>
              </div>
              <button type="submit" class="btn btn-primary">Registrar Consumo</button>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal for import results -->
    <div class="modal fade" id="importResultsModal" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Resultados de Importación</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div id="importResults"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Add new modal for editing products -->
    <div class="modal fade" id="editProductModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Editar Producto</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="editProductForm">
              <input type="hidden" name="id">
              <div class="mb-3">
                <label class="form-label">Nombre</label>
                <input type="text" class="form-control" name="name" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Código de Barras</label>
                <input type="text" class="form-control" name="barcode" readonly>
              </div>
              <div class="mb-3">
                <label class="form-label">Proveedor</label>
                <select class="form-select" name="supplierId">
                  <option value="">Seleccionar proveedor...</option>
                </select>
              </div>
              <div class="mb-3">
                <label class="form-label">Descripción</label>
                <textarea class="form-control" name="description" rows="2"></textarea>
              </div>
              <div class="mb-3">
                <label class="form-label">Precio por unidad (€)</label>
                <input type="number" class="form-control" name="price" step="0.01" min="0" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Stock Actual</label>
                <input type="number" class="form-control" name="stock" min="0" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Stock Mínimo</label>
                <input type="number" class="form-control" name="minStock" min="0" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Unidad de Medida</label>
                <input type="text" class="form-control" name="unit" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Ubicación</label>
                <input type="text" class="form-control" name="location">
              </div>
              <button type="submit" class="btn btn-primary">Guardar Cambios</button>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Add new barcode modal -->
    <div class="modal fade" id="productBarcodeModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Código de Barras del Producto</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body text-center">
            <div id="productBarcodeContainer"></div>
            <p class="mt-2">Código: <span id="productBarcodeDisplay"></span></p>
            <p>Nombre: <span id="productNameDisplay"></span></p>
            <button class="btn btn-primary mt-2" id="printProductBarcode">Imprimir</button>
          </div>
        </div>
      </div>
    </div>
  `;

  loadProductsList();
  setupEventListeners();
  setDefaultDate();
}

async function loadProductsList() {
  const db = getDb();
  const transaction = db.transaction(['products', 'suppliers'], 'readonly');
  const productsStore = transaction.objectStore('products');
  const suppliersStore = transaction.objectStore('suppliers');
  
  const products = await getAll(productsStore);
  const suppliers = await getAll(suppliersStore);
  const suppliersMap = new Map(suppliers.map(s => [s.id, s]));

  const productsList = document.getElementById('productsList');
  productsList.innerHTML = `
    <div class="row">
      ${products.map(product => `
        <div class="col-md-4 mb-3">
          <div class="product-card ${product.stock <= product.minStock ? 'low-stock' : ''}">
            <h4>${product.name}</h4>
            <p>${product.description || ''}</p>
            <p>Precio: ${product.price.toFixed(2)} €/${product.unit}</p>
            <p>Ubicación: ${product.location || 'No especificada'}</p>
            <p>Proveedor: ${product.supplierId ? suppliersMap.get(product.supplierId)?.name || 'Desconocido' : 'No especificado'}</p>
            <p class="stock-info">
              Stock: ${product.stock} ${product.unit}
              ${product.stock <= product.minStock ? 
                '<span class="badge bg-danger">Stock Bajo</span>' : ''}
            </p>
            <p>Stock Mínimo: ${product.minStock} ${product.unit}</p>
            <p>Código de Barras: ${product.barcode}</p>
            <button class="btn btn-info btn-sm show-product-barcode" data-barcode="${product.barcode}">
              Ver Código
            </button>
            <button class="btn btn-warning btn-sm edit-product" data-id="${product.id}">
              Editar
            </button>
            <button class="btn btn-primary btn-sm register-consumption" data-id="${product.id}">
              Registrar Consumo
            </button>
            <button class="btn btn-danger btn-sm delete-product" data-id="${product.id}">
              Eliminar
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function setupEventListeners() {
  const addForm = document.getElementById('addProductForm');
  addForm.addEventListener('submit', handleAddProduct);

  const consumptionForm = document.getElementById('consumptionForm');
  consumptionForm.addEventListener('submit', handleConsumption);

  const searchInput = document.getElementById('productSearch');
  searchInput.addEventListener('input', handleSearch);

  const exportButton = document.getElementById('exportProducts');
  exportButton.addEventListener('click', exportVisibleProducts);

  const importButton = document.getElementById('importProducts');
  const importFile = document.getElementById('importFile');
  
  importButton.addEventListener('click', () => {
    importFile.click();
  });
  
  importFile.addEventListener('change', handleImport);

  document.getElementById('productsList').addEventListener('click', async (e) => {
    if (e.target.classList.contains('register-consumption')) {
      const productId = parseInt(e.target.dataset.id);
      showConsumptionModal(productId);
    } else if (e.target.classList.contains('delete-product')) {
      await handleDelete(e);
    } else if (e.target.classList.contains('edit-product')) {
      const productId = parseInt(e.target.dataset.id);
      await showEditModal(productId);
    } else if (e.target.classList.contains('show-product-barcode')) {
      const barcode = e.target.dataset.barcode;
      showProductBarcodeModal(barcode);
    }
  });

  // Add barcode scanner button handler
  document.getElementById('startBarcodeScanner').addEventListener('click', () => {
    initializeScanner('productBarcode');
  });

  // Add edit form submit handler
  const editForm = document.getElementById('editProductForm');
  editForm.addEventListener('submit', handleEditProduct);

  // Add print barcode button handler
  document.getElementById('printProductBarcode')?.addEventListener('click', () => {
    const barcodeContainer = document.getElementById('productBarcodeContainer');
    const barcode = document.getElementById('productBarcodeDisplay').textContent;
    const name = document.getElementById('productNameDisplay').textContent;
    printProductLabels([{ barcode, name, html: barcodeContainer.innerHTML }]);
  });

  const printAllButton = document.getElementById('printAllProducts');
  printAllButton.addEventListener('click', printAllVisibleProducts);

  // Load supplier options when adding/editing modals are shown
  document.getElementById('addProductModal').addEventListener('show.bs.modal', loadSupplierOptions);
  document.getElementById('editProductModal').addEventListener('show.bs.modal', loadSupplierOptions);
}

async function handleAddProduct(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  
  let barcode = formData.get('barcode').trim();
  
  if (!barcode) {
    barcode = await generateUniqueBarcode();
  }
  
  const product = {
    name: formData.get('name'),
    barcode: barcode,
    supplierId: formData.get('supplierId') ? parseInt(formData.get('supplierId')) : null,
    description: formData.get('description'),
    price: parseFloat(formData.get('price')),
    stock: parseInt(formData.get('stock')),
    minStock: parseInt(formData.get('minStock')),
    unit: formData.get('unit'),
    location: formData.get('location') || ''
  };

  const db = getDb();
  const transaction = db.transaction(['products'], 'readwrite');
  const store = transaction.objectStore('products');
  
  try {
    // Verificar si ya existe un producto con ese código de barras
    const existing = await get(store, product.barcode);
    if (existing) {
      throw new Error('Ya existe un producto con este código de barras');
    }

    await store.add(product);
    loadProductsList();
    event.target.reset();
    bootstrap.Modal.getInstance(document.getElementById('addProductModal')).hide();
  } catch (error) {
    alert('Error al guardar el producto: ' + error.message);
  }
}

// Función para generar un código de barras único
async function generateUniqueBarcode() {
  const db = getDb();
  const transaction = db.transaction(['products'], 'readonly');
  const store = transaction.objectStore('products');
  const products = await getAll(store);
  
  // Obtener todos los códigos existentes
  const existingBarcodes = new Set(products.map(p => p.barcode));
  
  // Generar un código único de 8 dígitos
  let newBarcode;
  do {
    // Generar un número aleatorio de 8 dígitos
    newBarcode = Math.floor(10000000 + Math.random() * 90000000).toString();
  } while (existingBarcodes.has(newBarcode));
  
  return newBarcode;
}

function initializeScanner(inputId) {
  const modal = new bootstrap.Modal(document.getElementById('scannerModal'));
  modal.show();

  Quagga.init({
    inputStream: {
      name: "Live",
      type: "LiveStream",
      target: document.querySelector("#interactive"),
      constraints: {
        facingMode: "environment"
      }
    },
    decoder: {
      readers: ["ean_reader", "ean_8_reader", "code_128_reader", "code_39_reader"]
    }
  }, function(err) {
    if (err) {
      console.error(err);
      alert('Error al iniciar el escáner. Por favor, intente nuevamente.');
      return;
    }
    Quagga.start();
  });

  Quagga.onDetected(function(result) {
    const code = result.codeResult.code;
    document.getElementById(inputId).value = code;
    Quagga.stop();
    modal.hide();
  });
}

async function showConsumptionModal(productId) {
  const modal = new bootstrap.Modal(document.getElementById('consumptionModal'));
  document.querySelector('#consumptionForm input[name="productId"]').value = productId;
  modal.show();
}

async function handleConsumption(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  
  const productId = parseInt(formData.get('productId'));
  const quantity = parseInt(formData.get('quantity'));
  
  const db = getDb();
  const transaction = db.transaction(['products', 'consumption'], 'readwrite');
  
  try {
    // Update product stock
    const productsStore = transaction.objectStore('products');
    const product = await get(productsStore, productId);
    
    if (!product || quantity > product.stock) {
      throw new Error('Stock insuficiente');
    }
    
    product.stock -= quantity;
    await productsStore.put(product);
    
    // Record consumption
    const consumption = {
      productId,
      quantity,
      date: new Date(formData.get('date')),
      notes: formData.get('notes'),
      cost: quantity * product.price
    };
    
    await transaction.objectStore('consumption').add(consumption);
    
    loadProductsList();
    event.target.reset();
    bootstrap.Modal.getInstance(document.getElementById('consumptionModal')).hide();
  } catch (error) {
    alert('Error al registrar el consumo: ' + error.message);
  }
}

function handleSearch(event) {
  const searchTerm = event.target.value.toLowerCase();
  const cards = document.querySelectorAll('.product-card');
  
  cards.forEach(card => {
    const text = card.textContent.toLowerCase();
    card.parentElement.style.display = text.includes(searchTerm) ? '' : 'none';
  });
}

async function exportVisibleProducts() {
  const visibleCards = Array.from(document.querySelectorAll('.product-card'))
    .filter(card => card.parentElement.style.display !== 'none');
  
  if (visibleCards.length === 0) {
    alert('No hay productos visibles para exportar');
    return;
  }

  const db = getDb();
  const transaction = db.transaction(['products', 'suppliers'], 'readonly');
  const store = transaction.objectStore('products');
  const suppliersStore = transaction.objectStore('suppliers');
  const productsData = [];

  // Get all suppliers first
  const suppliers = await getAll(suppliersStore);
  const suppliersMap = new Map(suppliers.map(s => [s.id, s]));

  await Promise.all(visibleCards.map(async (card) => {
    const productId = parseInt(card.querySelector('.register-consumption').dataset.id);
    const product = await get(store, productId);
    if (product) {
      const supplier = product.supplierId ? suppliersMap.get(product.supplierId) : null;
      productsData.push({
        'Nombre': product.name,
        'Código de Barras': product.barcode,
        'Proveedor': supplier ? supplier.name : 'No asignado',
        'NIF/CIF Proveedor': supplier ? supplier.taxId : 'N/A',
        'Descripción': product.description || '',
        'Precio (€)': product.price,
        'Stock': product.stock,
        'Stock Mínimo': product.minStock,
        'Unidad': product.unit,
        'Ubicación': product.location || ''
      });
    }
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(productsData);
  XLSX.utils.book_append_sheet(wb, ws, "Productos");
  
  const date = new Date().toISOString().split('T')[0];
  const fileName = `productos_${date}.xlsx`;
  
  XLSX.writeFile(wb, fileName);
}

async function handleImport(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async function(e) {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const products = XLSX.utils.sheet_to_json(firstSheet);

      const results = await importProducts(products);
      showImportResults(results);
      
      loadProductsList();
      event.target.value = '';
    } catch (error) {
      alert('Error al procesar el archivo: ' + error.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

async function importProducts(products) {
  const db = getDb();
  const results = {
    successful: [],
    failed: [],
    skipped: [] // Add new category for skipped duplicates
  };

  // First get all existing barcodes
  const transaction = db.transaction(['products'], 'readonly');
  const store = transaction.objectStore('products');
  const existingProducts = await getAll(store);
  const existingBarcodes = new Set(existingProducts.map(p => p.barcode));

  for (const product of products) {
    try {
      if (!product['Nombre'] || !product['Precio (€)'] || 
          !product['Stock'] || !product['Stock Mínimo'] || !product['Unidad']) {
        throw new Error('Faltan campos requeridos');
      }

      const barcode = product['Código de Barras']?.toString().trim() || await generateUniqueBarcode();

      // Check if barcode already exists
      if (existingBarcodes.has(barcode)) {
        results.skipped.push({
          product: {
            name: product['Nombre'],
            barcode: barcode
          },
          reason: 'Ya existe un producto con este código de barras'
        });
        continue; // Skip to next product
      }

      const newProduct = {
        name: product['Nombre'],
        barcode: barcode,
        description: product['Descripción'] || '',
        price: parseFloat(product['Precio (€)']),
        stock: parseInt(product['Stock']),
        minStock: parseInt(product['Stock Mínimo']),
        unit: product['Unidad'],
        location: product['Ubicación'] || ''
      };

      const writeTransaction = db.transaction(['products'], 'readwrite');
      const writeStore = writeTransaction.objectStore('products');
      await writeStore.add(newProduct);
      results.successful.push(newProduct);

    } catch (error) {
      results.failed.push({
        product,
        reason: error.message
      });
    }
  }

  return results;
}

function showImportResults(results) {
  const resultsDiv = document.getElementById('importResults');
  resultsDiv.innerHTML = `
    <div class="mb-3">
      <h6>Resumen de importación:</h6>
      <p>
        Productos importados exitosamente: ${results.successful.length}<br>
        Productos omitidos (duplicados): ${results.skipped.length}<br>
        Errores: ${results.failed.length}
      </p>
    </div>

    ${results.successful.length > 0 ? `
      <div class="mb-3">
        <h6 class="text-success">Importaciones exitosas:</h6>
        <ul class="list-group">
          ${results.successful.map(product => `
            <li class="list-group-item">
              ${product.name} - ${product.stock} ${product.unit}
            </li>
          `).join('')}
        </ul>
      </div>
    ` : ''}

    ${results.skipped.length > 0 ? `
      <div class="mb-3">
        <h6 class="text-warning">Productos omitidos (duplicados):</h6>
        <ul class="list-group">
          ${results.skipped.map(item => `
            <li class="list-group-item">
              ${item.product.name} - Código de barras: ${item.product.barcode}
              <br><small class="text-muted">${item.reason}</small>
            </li>
          `).join('')}
        </ul>
      </div>
    ` : ''}

    ${results.failed.length > 0 ? `
      <div class="mb-3">
        <h6 class="text-danger">Errores:</h6>
        <ul class="list-group">
          ${results.failed.map(item => `
            <li class="list-group-item">
              ${item.product['Nombre'] || 'Sin nombre'} - ${item.reason}
            </li>
          `).join('')}
        </ul>
      </div>
    ` : ''}
  `;

  const modal = new bootstrap.Modal(document.getElementById('importResultsModal'));
  modal.show();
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

async function showEditModal(productId) {
  const db = getDb();
  const transaction = db.transaction(['products'], 'readonly');
  const store = transaction.objectStore('products');
  const product = await get(store, productId);

  if (product) {
    const form = document.getElementById('editProductForm');
    form.elements.id.value = product.id;
    form.elements.name.value = product.name;
    form.elements.barcode.value = product.barcode;
    form.elements.supplierId.value = product.supplierId || '';
    form.elements.description.value = product.description || '';
    form.elements.price.value = product.price;
    form.elements.stock.value = product.stock;
    form.elements.minStock.value = product.minStock;
    form.elements.unit.value = product.unit;
    form.elements.location.value = product.location || '';

    const modal = new bootstrap.Modal(document.getElementById('editProductModal'));
    modal.show();
  }
}

async function handleEditProduct(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  
  const product = {
    id: parseInt(formData.get('id')),
    name: formData.get('name'),
    barcode: formData.get('barcode'),
    supplierId: formData.get('supplierId') ? parseInt(formData.get('supplierId')) : null,
    description: formData.get('description'),
    price: parseFloat(formData.get('price')),
    stock: parseInt(formData.get('stock')),
    minStock: parseInt(formData.get('minStock')),
    unit: formData.get('unit'),
    location: formData.get('location') || ''
  };

  const db = getDb();
  const transaction = db.transaction(['products'], 'readwrite');
  const store = transaction.objectStore('products');
  
  try {
    await store.put(product);
    loadProductsList();
    bootstrap.Modal.getInstance(document.getElementById('editProductModal')).hide();
    alert('Producto actualizado correctamente');
  } catch (error) {
    alert('Error al actualizar el producto: ' + error.message);
  }
}

async function showProductBarcodeModal(barcode) {
  const db = getDb();
  const transaction = db.transaction(['products'], 'readonly');
  const store = transaction.objectStore('products');
  const products = await getAll(store);
  const product = products.find(p => p.barcode === barcode);

  if (product) {
    const modal = new bootstrap.Modal(document.getElementById('productBarcodeModal'));
    const container = document.getElementById('productBarcodeContainer');
    const barcodeDisplay = document.getElementById('productBarcodeDisplay');
    const nameDisplay = document.getElementById('productNameDisplay');
    
    container.innerHTML = `
      <div class="text-center mb-3">
        <img src="https://ef.mendizabala.com/data/img/small-logocentro.png" 
             alt="Logo Centro" 
             style="max-width: 200px; margin-bottom: 15px;">
        <div>
          <svg id="barcode-${barcode}"></svg>
        </div>
      </div>
    `;

    try {
      // Wait for the DOM to update
      setTimeout(() => {
        JsBarcode(`#barcode-${barcode}`, barcode, {
          format: "CODE128",
          width: 2,
          height: 100,
          displayValue: true,
          margin: 10
        });
      }, 100);
    } catch (error) {
      console.error('Error generating barcode:', error);
      container.innerHTML += '<p class="text-danger">Error al generar el código de barras</p>';
    }
    
    barcodeDisplay.textContent = barcode;
    nameDisplay.textContent = product.name;
    modal.show();
  }
}

async function printAllVisibleProducts() {
  const visibleCards = Array.from(document.querySelectorAll('.product-card'))
    .filter(card => card.parentElement.style.display !== 'none');
  
  if (visibleCards.length === 0) {
    alert('No hay productos visibles para imprimir');
    return;
  }

  const db = getDb();
  const transaction = db.transaction(['products'], 'readonly');
  const store = transaction.objectStore('products');
  const productsData = [];

  await Promise.all(visibleCards.map(async (card) => {
    const barcode = card.querySelector('.show-product-barcode').dataset.barcode;
    const products = await getAll(store);
    const product = products.find(p => p.barcode === barcode);

    if (product) {
      const container = document.createElement('div');
      container.innerHTML = `
        <div class="barcode-item">
          <img src="https://ef.mendizabala.com/data/img/small-logocentro.png" 
               alt="Logo Centro" 
               style="width: 100px;">
          <svg id="barcode-${product.barcode}"></svg>
          <div class="product-info">
            <div>Producto: ${product.name}</div>
            <div>Ubicación: ${product.location || 'No especificada'}</div>
            <div>Código: ${product.barcode}</div>
          </div>
        </div>
      `;

      document.body.appendChild(container);
      JsBarcode(`#barcode-${product.barcode}`, product.barcode, {
        format: "CODE128",
        width: 1,
        height: 40,
        fontSize: 10,
        displayValue: true,
        margin: 2
      });

      productsData.push({
        barcode: product.barcode,
        name: product.name,
        location: product.location || 'No especificada',
        html: container.innerHTML
      });

      document.body.removeChild(container);
    }
  }));

  printProductLabels(productsData);
}

function printProductLabels(productsData) {
  const printWindow = window.open('', '_blank');
  const itemsPerPage = 40; // 4 columns x 10 rows
  const totalPages = Math.ceil(productsData.length / itemsPerPage);
  
  printWindow.document.write(`
    <html>
      <head>
        <title>Códigos de Barras - Productos</title>
        <style>
          @page {
            size: A4;
            margin: 10mm;
          }
          body {
            margin: 0;
            padding: 0;
          }
          .page {
            page-break-after: always;
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            grid-template-rows: repeat(10, auto);
            gap: 5mm;
            padding: 5mm;
          }
          .page:last-child {
            page-break-after: avoid;
          }
          .barcode-item {
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 2mm;
            border: 1px solid #ccc;
          }
          .barcode-item img {
            width: 35mm;
            margin-bottom: 2mm;
          }
          .product-info {
            font-size: 8pt;
            text-align: center;
            margin-top: 2mm;
          }
          svg {
            max-width: 35mm;
          }
        </style>
      </head>
      <body>
  `);

  for (let page = 0; page < totalPages; page++) {
    printWindow.document.write('<div class="page">');
    const startIndex = page * itemsPerPage;
    const endIndex = Math.min((page + 1) * itemsPerPage, productsData.length);
    
    for (let i = startIndex; i < endIndex; i++) {
      printWindow.document.write(productsData[i].html);
    }
    
    printWindow.document.write('</div>');
  }

  printWindow.document.write(`
      </body>
    </html>
  `);
  
  printWindow.document.close();
  printWindow.print();
}

function setDefaultDate() {
  const now = new Date();
  const dateString = now.toISOString().slice(0, 16);
  const dateInputs = document.querySelectorAll('input[type="datetime-local"]');
  dateInputs.forEach(input => {
    input.value = dateString;
  });
}

async function handleDelete(event) {
  const productId = parseInt(event.target.dataset.id);
  if (confirm('¿Está seguro de eliminar este producto?')) {
    const db = getDb();
    const transaction = db.transaction(['products'], 'readwrite');
    const store = transaction.objectStore('products');
    await store.delete(productId);
    loadProductsList();
  }
}

async function loadSupplierOptions() {
  const db = getDb();
  const transaction = db.transaction(['suppliers'], 'readonly');
  const store = transaction.objectStore('suppliers');
  const suppliers = await getAll(store);

  const options = suppliers.map(supplier => 
    `<option value="${supplier.id}">${supplier.name}</option>`
  ).join('');

  // Update both add and edit form supplier selects
  document.querySelectorAll('select[name="supplierId"]').forEach(select => {
    select.innerHTML = `
      <option value="">Seleccionar proveedor...</option>
      ${options}
    `;
  });
}