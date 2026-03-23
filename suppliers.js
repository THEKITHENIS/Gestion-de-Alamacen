import { getDb } from '../database.js';

export function loadSuppliers(container) {
  container.innerHTML = `
    <h2>Gestión de Proveedores</h2>
    <div class="row mb-4">
      <div class="col">
        <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#addSupplierModal" title="Agregar Proveedor">
          <i class="bi bi-plus-circle"></i>
        </button>
        <button class="btn btn-success" id="exportSuppliers" title="Exportar a Excel">
          <i class="bi bi-file-earmark-excel"></i>
        </button>
        <button class="btn btn-danger" id="importSuppliers" title="Importar desde Excel">
          <i class="bi bi-file-earmark-arrow-up"></i>
        </button>
        <input type="file" id="importFile" accept=".xlsx,.xls" style="display: none">
      </div>
      <div class="col">
        <input type="text" class="form-control" id="supplierSearch" placeholder="Buscar proveedor...">
      </div>
    </div>

    <div id="suppliersList">
      <!-- Los proveedores se cargarán aquí -->
    </div>

    <!-- Modal para agregar proveedor -->
    <div class="modal fade" id="addSupplierModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Agregar Nuevo Proveedor</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="addSupplierForm">
              <div class="mb-3">
                <label class="form-label">Nombre</label>
                <input type="text" class="form-control" name="name" required>
              </div>
              <div class="mb-3">
                <label class="form-label">CIF/NIF</label>
                <input type="text" class="form-control" name="taxId" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Dirección</label>
                <input type="text" class="form-control" name="address">
              </div>
              <div class="mb-3">
                <label class="form-label">Teléfono</label>
                <input type="tel" class="form-control" name="phone">
              </div>
              <div class="mb-3">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" name="email">
              </div>
              <div class="mb-3">
                <label class="form-label">Contacto</label>
                <input type="text" class="form-control" name="contactPerson">
              </div>
              <div class="mb-3">
                <label class="form-label">Notas</label>
                <textarea class="form-control" name="notes" rows="3"></textarea>
              </div>
              <button type="submit" class="btn btn-primary">Guardar</button>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal para editar proveedor -->
    <div class="modal fade" id="editSupplierModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Editar Proveedor</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="editSupplierForm">
              <input type="hidden" name="id">
              <div class="mb-3">
                <label class="form-label">Nombre</label>
                <input type="text" class="form-control" name="name" required>
              </div>
              <div class="mb-3">
                <label class="form-label">CIF/NIF</label>
                <input type="text" class="form-control" name="taxId" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Dirección</label>
                <input type="text" class="form-control" name="address">
              </div>
              <div class="mb-3">
                <label class="form-label">Teléfono</label>
                <input type="tel" class="form-control" name="phone">
              </div>
              <div class="mb-3">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" name="email">
              </div>
              <div class="mb-3">
                <label class="form-label">Contacto</label>
                <input type="text" class="form-control" name="contactPerson">
              </div>
              <div class="mb-3">
                <label class="form-label">Notas</label>
                <textarea class="form-control" name="notes" rows="3"></textarea>
              </div>
              <button type="submit" class="btn btn-primary">Guardar Cambios</button>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal para mostrar productos del proveedor -->
    <div class="modal fade" id="supplierProductsModal" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Productos del Proveedor</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div id="supplierProductsList"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal para resultados de importación -->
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
  `;

  loadSuppliersList();
  setupEventListeners();
}

async function loadSuppliersList() {
  const db = getDb();
  const transaction = db.transaction(['suppliers', 'products'], 'readonly');
  const supplierStore = transaction.objectStore('suppliers');
  const productStore = transaction.objectStore('products');
  
  const suppliers = await getAll(supplierStore);
  const products = await getAll(productStore);

  const suppliersList = document.getElementById('suppliersList');
  suppliersList.innerHTML = `
    <div class="row">
      ${suppliers.map(supplier => {
        const supplierProducts = products.filter(p => p.supplierId === supplier.id);
        return `
          <div class="col-md-4 mb-3">
            <div class="card">
              <div class="card-body">
                <h5 class="card-title">${supplier.name}</h5>
                <p class="card-text">
                  <strong>CIF/NIF:</strong> ${supplier.taxId}<br>
                  <strong>Teléfono:</strong> ${supplier.phone || 'No especificado'}<br>
                  <strong>Email:</strong> ${supplier.email || 'No especificado'}<br>
                  <strong>Productos:</strong> ${supplierProducts.length}
                </p>
                <div class="btn-group">
                  <button class="btn btn-primary btn-sm view-products" data-id="${supplier.id}">
                    <i class="bi bi-box"></i> Productos
                  </button>
                  <button class="btn btn-warning btn-sm edit-supplier" data-id="${supplier.id}">
                    <i class="bi bi-pencil"></i> Editar
                  </button>
                  <button class="btn btn-danger btn-sm delete-supplier" data-id="${supplier.id}">
                    <i class="bi bi-trash"></i> Eliminar
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function setupEventListeners() {
  const addForm = document.getElementById('addSupplierForm');
  addForm.addEventListener('submit', handleAddSupplier);

  const editForm = document.getElementById('editSupplierForm');
  editForm.addEventListener('submit', handleEditSupplier);

  const searchInput = document.getElementById('supplierSearch');
  searchInput.addEventListener('input', handleSearch);

  const exportButton = document.getElementById('exportSuppliers');
  exportButton.addEventListener('click', exportSuppliers);

  const importButton = document.getElementById('importSuppliers');
  const importFile = document.getElementById('importFile');
  
  importButton.addEventListener('click', () => {
    importFile.click();
  });
  
  importFile.addEventListener('change', handleImport);

  document.getElementById('suppliersList').addEventListener('click', async (e) => {
    if (e.target.closest('.edit-supplier')) {
      const supplierId = parseInt(e.target.closest('.edit-supplier').dataset.id);
      await showEditModal(supplierId);
    } else if (e.target.closest('.delete-supplier')) {
      const supplierId = parseInt(e.target.closest('.delete-supplier').dataset.id);
      await handleDelete(supplierId);
    } else if (e.target.closest('.view-products')) {
      const supplierId = parseInt(e.target.closest('.view-products').dataset.id);
      await showSupplierProducts(supplierId);
    }
  });
}

async function handleAddSupplier(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  
  const supplier = {
    name: formData.get('name'),
    taxId: formData.get('taxId'),
    address: formData.get('address'),
    phone: formData.get('phone'),
    email: formData.get('email'),
    contactPerson: formData.get('contactPerson'),
    notes: formData.get('notes')
  };

  const db = getDb();
  const transaction = db.transaction(['suppliers'], 'readwrite');
  const store = transaction.objectStore('suppliers');
  
  try {
    await store.add(supplier);
    loadSuppliersList();
    event.target.reset();
    bootstrap.Modal.getInstance(document.getElementById('addSupplierModal')).hide();
  } catch (error) {
    alert('Error al guardar el proveedor: ' + error.message);
  }
}

async function showEditModal(supplierId) {
  const db = getDb();
  const transaction = db.transaction(['suppliers'], 'readonly');
  const store = transaction.objectStore('suppliers');
  const supplier = await get(store, supplierId);

  if (supplier) {
    const form = document.getElementById('editSupplierForm');
    form.elements.id.value = supplier.id;
    form.elements.name.value = supplier.name;
    form.elements.taxId.value = supplier.taxId;
    form.elements.address.value = supplier.address || '';
    form.elements.phone.value = supplier.phone || '';
    form.elements.email.value = supplier.email || '';
    form.elements.contactPerson.value = supplier.contactPerson || '';
    form.elements.notes.value = supplier.notes || '';

    const modal = new bootstrap.Modal(document.getElementById('editSupplierModal'));
    modal.show();
  }
}

async function handleEditSupplier(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  
  const supplier = {
    id: parseInt(formData.get('id')),
    name: formData.get('name'),
    taxId: formData.get('taxId'),
    address: formData.get('address'),
    phone: formData.get('phone'),
    email: formData.get('email'),
    contactPerson: formData.get('contactPerson'),
    notes: formData.get('notes')
  };

  const db = getDb();
  const transaction = db.transaction(['suppliers'], 'readwrite');
  const store = transaction.objectStore('suppliers');
  
  try {
    await store.put(supplier);
    loadSuppliersList();
    bootstrap.Modal.getInstance(document.getElementById('editSupplierModal')).hide();
  } catch (error) {
    alert('Error al actualizar el proveedor: ' + error.message);
  }
}

async function handleDelete(supplierId) {
  if (confirm('¿Está seguro de eliminar este proveedor?')) {
    const db = getDb();
    const transaction = db.transaction(['suppliers'], 'readwrite');
    const store = transaction.objectStore('suppliers');
    await store.delete(supplierId);
    loadSuppliersList();
  }
}

function handleSearch(event) {
  const searchTerm = event.target.value.toLowerCase();
  const cards = document.querySelectorAll('.card');
  
  cards.forEach(card => {
    const text = card.textContent.toLowerCase();
    card.closest('.col-md-4').style.display = text.includes(searchTerm) ? '' : 'none';
  });
}

async function exportSuppliers() {
  const db = getDb();
  const transaction = db.transaction(['suppliers'], 'readonly');
  const store = transaction.objectStore('suppliers');
  const suppliers = await getAll(store);

  const exportData = suppliers.map(supplier => ({
    'Nombre': supplier.name,
    'CIF/NIF': supplier.taxId,
    'Dirección': supplier.address || '',
    'Teléfono': supplier.phone || '',
    'Email': supplier.email || '',
    'Contacto': supplier.contactPerson || '',
    'Notas': supplier.notes || ''
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  XLSX.utils.book_append_sheet(wb, ws, "Proveedores");
  
  const date = new Date().toISOString().split('T')[0];
  const fileName = `proveedores_${date}.xlsx`;
  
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
      const suppliers = XLSX.utils.sheet_to_json(firstSheet);

      const results = await importSuppliers(suppliers);
      showImportResults(results);
      
      loadSuppliersList();
      event.target.value = '';
    } catch (error) {
      alert('Error al procesar el archivo: ' + error.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

async function importSuppliers(suppliers) {
  const db = getDb();
  const results = {
    successful: [],
    failed: [],
    skipped: []
  };

  const transaction = db.transaction(['suppliers'], 'readonly');
  const store = transaction.objectStore('suppliers');
  const existingSuppliers = await getAll(store);
  const existingTaxIds = new Set(existingSuppliers.map(s => s.taxId));

  const maxId = existingSuppliers.length > 0 
    ? Math.max(...existingSuppliers.map(s => s.id)) 
    : 0;
  let nextId = maxId + 1;

  for (const supplier of suppliers) {
    try {
      if (!supplier['Nombre'] || !supplier['CIF/NIF']) {
        throw new Error('Faltan campos requeridos (Nombre o CIF/NIF)');
      }

      if (existingTaxIds.has(supplier['CIF/NIF'])) {
        results.skipped.push({
          supplier: supplier['Nombre'],
          reason: 'Ya existe un proveedor con este CIF/NIF'
        });
        continue;
      }

      const newSupplier = {
        id: nextId++,
        name: supplier['Nombre'],
        taxId: supplier['CIF/NIF'],
        address: supplier['Dirección'] || '',
        phone: supplier['Teléfono'] || '',
        email: supplier['Email'] || '',
        contactPerson: supplier['Contacto'] || '',
        notes: supplier['Notas'] || ''
      };

      const writeTransaction = db.transaction(['suppliers'], 'readwrite');
      const writeStore = writeTransaction.objectStore('suppliers');
      await writeStore.add(newSupplier);
      results.successful.push(newSupplier);

    } catch (error) {
      results.failed.push({
        supplier: supplier['Nombre'] || 'Desconocido',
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
        Proveedores importados exitosamente: ${results.successful.length}<br>
        Proveedores omitidos: ${results.skipped.length}<br>
        Errores: ${results.failed.length}
      </p>
    </div>

    ${results.successful.length > 0 ? `
      <div class="mb-3">
        <h6 class="text-success">Importaciones exitosas:</h6>
        <ul class="list-group">
          ${results.successful.map(supplier => `
            <li class="list-group-item">
              ${supplier.name} (${supplier.taxId})
            </li>
          `).join('')}
        </ul>
      </div>
    ` : ''}

    ${results.skipped.length > 0 ? `
      <div class="mb-3">
        <h6 class="text-warning">Proveedores omitidos:</h6>
        <ul class="list-group">
          ${results.skipped.map(item => `
            <li class="list-group-item">
              ${item.supplier} - ${item.reason}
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
              ${item.supplier} - ${item.reason}
            </li>
          `).join('')}
        </ul>
      </div>
    ` : ''}
  `;

  const modal = new bootstrap.Modal(document.getElementById('importResultsModal'));
  modal.show();
}

async function showSupplierProducts(supplierId) {
  const db = getDb();
  const transaction = db.transaction(['suppliers', 'products'], 'readonly');
  const supplierStore = transaction.objectStore('suppliers');
  const productStore = transaction.objectStore('products');
  
  const supplier = await get(supplierStore, supplierId);
  const products = await getAll(productStore);
  const supplierProducts = products.filter(p => p.supplierId === supplierId);

  const modal = new bootstrap.Modal(document.getElementById('supplierProductsModal'));
  const container = document.getElementById('supplierProductsList');
  
  if (supplierProducts.length === 0) {
    container.innerHTML = '<p class="text-center">Este proveedor no tiene productos asociados</p>';
  } else {
    container.innerHTML = `
      <h6>Productos de ${supplier.name}</h6>
      <div class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Código</th>
              <th>Stock</th>
              <th>Precio</th>
              <th>Ubicación</th>
            </tr>
          </thead>
          <tbody>
            ${supplierProducts.map(product => `
              <tr>
                <td>${product.name}</td>
                <td>${product.barcode}</td>
                <td>${product.stock} ${product.unit}</td>
                <td>${product.price.toFixed(2)} €</td>
                <td>${product.location || 'No especificada'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }
  
  modal.show();
}

async function findSupplierByTaxId(taxId) {
  const db = getDb();
  const transaction = db.transaction(['suppliers'], 'readonly');
  const store = transaction.objectStore('suppliers');
  const suppliers = await getAll(store);
  return suppliers.find(s => s.taxId === taxId);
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