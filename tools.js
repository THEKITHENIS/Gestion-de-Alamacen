import { getDb } from '../database.js';

export function loadTools(container) {
  container.innerHTML = `
    <h2>Gestión de Herramientas</h2>
    <div class="row mb-4">
      <div class="col">
        <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#addToolModal" title="Agregar Herramienta">
          <i class="bi bi-plus-circle"></i>
        </button>
        <button class="btn btn-secondary" id="printAllTools" title="Imprimir Todas las Herramientas">
          <i class="bi bi-printer"></i>
        </button>
        <button class="btn btn-success" id="exportTools" title="Exportar a Excel">
          <i class="bi bi-file-earmark-excel"></i>
        </button>
        <button class="btn btn-danger" id="importTools" title="Importar desde Excel">
          <i class="bi bi-file-earmark-arrow-up"></i>
        </button>
        <input type="file" id="importFile" accept=".xlsx,.xls" style="display: none">
      </div>
      <div class="col">
        <input type="text" class="form-control" id="toolSearch" placeholder="Buscar herramienta...">
      </div>
    </div>

    <div id="toolsList">
      <!-- Las herramientas se cargarán aquí -->
    </div>

    <!-- Modal para agregar herramienta -->
    <div class="modal fade" id="addToolModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Agregar Nueva Herramienta</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="addToolForm">
              <div class="mb-3">
                <label class="form-label">Nombre</label>
                <input type="text" class="form-control" name="name" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Código de Barras (opcional)</label>
                <div class="input-group">
                  <input type="text" class="form-control" name="barcode" 
                         placeholder="Dejar vacío para generar automáticamente">
                  <button type="button" class="btn btn-secondary" id="scanBarcodeBtn">
                    <i class="bi bi-upc-scan"></i> Escanear
                  </button>
                </div>
                <small class="text-muted">Dejar vacío para generar automáticamente</small>
              </div>
              <div class="mb-3">
                <label class="form-label">Cantidad</label>
                <input type="number" class="form-control" name="quantity" min="1" value="1" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Ubicación</label>
                <input type="text" class="form-control" name="location" required>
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

    <!-- Modal para mostrar código de barras -->
    <div class="modal fade" id="barcodeModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Código de Barras de la Herramienta</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body text-center">
            <div id="barcodeContainer"></div>
            <p class="mt-2">Código: <span id="toolBarcodeDisplay"></span></p>
            <p>Nombre: <span id="toolNameDisplay"></span></p>
            <p>Ubicación: <span id="toolLocationDisplay"></span></p>
            <button class="btn btn-primary mt-2" id="printBarcode">Imprimir</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Add new modal for import results -->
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
          <div class="modal-footer">
            <button type="button" class="btn btn-primary" data-bs-dismiss="modal">Cerrar</button>
          </div>
        </div>
      </div>
    </div>
  `;

  loadToolsList();
  setupEventListeners();
}

async function loadToolsList() {
  const db = getDb();
  const transaction = db.transaction(['tools'], 'readonly');
  const store = transaction.objectStore('tools');
  const tools = await getAll(store);

  const toolsList = document.getElementById('toolsList');
  toolsList.innerHTML = `
    <div class="row">
      ${tools.map(tool => `
        <div class="col-md-4 mb-3">
          <div class="tool-card">
            <h4>${tool.name}</h4>
            <p>Código: ${tool.barcode}</p>
            <p>Ubicación: ${tool.location || 'No especificada'}</p>
            <p>Cantidad disponible: ${tool.quantity || 0}</p>
            <button class="btn btn-primary btn-sm show-barcode" data-barcode="${tool.barcode}">
              Ver Código
            </button>
            <button class="btn btn-danger btn-sm delete-tool" data-barcode="${tool.barcode}">
              Eliminar
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function setupEventListeners() {
  const form = document.getElementById('addToolForm');
  form.addEventListener('submit', handleAddTool);

  const searchInput = document.getElementById('toolSearch');
  searchInput.addEventListener('input', handleSearch);

  const printAllButton = document.getElementById('printAllTools');
  printAllButton.addEventListener('click', printAllVisibleTools);

  const exportButton = document.getElementById('exportTools');
  exportButton.addEventListener('click', exportVisibleTools);

  document.getElementById('toolsList').addEventListener('click', async (e) => {
    if (e.target.classList.contains('show-barcode')) {
      const barcode = e.target.dataset.barcode;
      showBarcodeModal(barcode);
    } else if (e.target.classList.contains('delete-tool')) {
      await handleDelete(e);
    }
  });

  // Print single barcode button handler
  document.getElementById('printBarcode')?.addEventListener('click', () => {
    const barcodeContainer = document.getElementById('barcodeContainer');
    const barcode = document.getElementById('toolBarcodeDisplay').textContent;
    const name = document.getElementById('toolNameDisplay').textContent;
    const location = document.getElementById('toolLocationDisplay').textContent;
    
    printBarcodes([{ barcode, name, location, html: barcodeContainer.innerHTML }]);
  });

  // Add new event listeners for import functionality
  const importButton = document.getElementById('importTools');
  const importFile = document.getElementById('importFile');
  
  importButton.addEventListener('click', () => {
    importFile.click();
  });
  
  importFile.addEventListener('change', handleImport);

  // Add new event listener for barcode scanner button
  document.getElementById('scanBarcodeBtn').addEventListener('click', initializeScanner);
}

async function handleAddTool(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  
  let barcode = formData.get('barcode').trim();
  
  if (!barcode) {
    barcode = await generateUniqueBarcode();
  }
  
  const tool = {
    name: formData.get('name'),
    barcode: barcode,
    location: formData.get('location'),
    quantity: parseInt(formData.get('quantity')),
    availableQuantity: parseInt(formData.get('quantity')) // New field for tracking available items
  };

  const db = getDb();
  const transaction = db.transaction(['tools'], 'readwrite');
  const store = transaction.objectStore('tools');
  
  try {
    await store.add(tool);
    loadToolsList();
    event.target.reset();
    bootstrap.Modal.getInstance(document.getElementById('addToolModal')).hide();
    
    showBarcodeModal(tool.barcode);
  } catch (error) {
    if (error.name === 'ConstraintError') {
      alert('Ya existe una herramienta con este código de barras');
    } else {
      alert('Error al guardar la herramienta: ' + error.message);
    }
  }
}

// Función para generar un código de barras único
async function generateUniqueBarcode() {
  const db = getDb();
  const transaction = db.transaction(['tools'], 'readonly');
  const store = transaction.objectStore('tools');
  const tools = await getAll(store);
  
  // Obtener todos los códigos existentes
  const existingBarcodes = new Set(tools.map(tool => tool.barcode));
  
  // Generar un código único de 8 dígitos
  let newBarcode;
  do {
    // Generar un número aleatorio de 8 dígitos
    newBarcode = Math.floor(10000000 + Math.random() * 90000000).toString();
  } while (existingBarcodes.has(newBarcode));
  
  return newBarcode;
}

function handleSearch(event) {
  const searchTerm = event.target.value.toLowerCase();
  const cards = document.querySelectorAll('.tool-card');
  
  cards.forEach(card => {
    const text = card.textContent.toLowerCase();
    card.parentElement.style.display = text.includes(searchTerm) ? '' : 'none';
  });
}

async function handleDelete(event) {
  const barcode = event.target.dataset.barcode;
  if (confirm('¿Está seguro de eliminar esta herramienta?')) {
    const db = getDb();
    const transaction = db.transaction(['tools'], 'readwrite');
    const store = transaction.objectStore('tools');
    await store.delete(barcode);
    loadToolsList();
  }
}

async function showBarcodeModal(barcode) {
  const db = getDb();
  const transaction = db.transaction(['tools'], 'readonly');
  const store = transaction.objectStore('tools');
  const tool = await new Promise(resolve => {
    const request = store.get(barcode);
    request.onsuccess = () => resolve(request.result);
  });

  if (tool) {
    const modal = new bootstrap.Modal(document.getElementById('barcodeModal'));
    const container = document.getElementById('barcodeContainer');
    const barcodeDisplay = document.getElementById('toolBarcodeDisplay');
    const nameDisplay = document.getElementById('toolNameDisplay');
    const locationDisplay = document.getElementById('toolLocationDisplay');
    
    container.innerHTML = `
      <div class="text-center mb-3">
        <img src="https://ef.mendizabala.com/data/img/small-logocentro.png" 
             alt="Logo Centro" 
             style="max-width: 200px; margin-bottom: 15px;">
        <svg id="barcode"></svg>
      </div>
    `;

    JsBarcode("#barcode", barcode, {
      format: "CODE128",
      width: 2,
      height: 100,
      displayValue: true
    });
    
    barcodeDisplay.textContent = barcode;
    nameDisplay.textContent = tool.name;
    locationDisplay.textContent = tool.location || 'No especificada';
    modal.show();
  }
}

async function printAllVisibleTools() {
  const visibleCards = Array.from(document.querySelectorAll('.tool-card'))
    .filter(card => card.parentElement.style.display !== 'none');
  
  if (visibleCards.length === 0) {
    alert('No hay herramientas visibles para imprimir');
    return;
  }

  const db = getDb();
  const transaction = db.transaction(['tools'], 'readonly');
  const store = transaction.objectStore('tools');
  const toolsData = [];

  // Process all visible tools
  Promise.all(visibleCards.map(async (card) => {
    const barcode = card.querySelector('.show-barcode').dataset.barcode;
    const tool = await new Promise(resolve => {
      const request = store.get(barcode);
      request.onsuccess = () => resolve(request.result);
    });

    if (tool) {
      const container = document.createElement('div');
      container.innerHTML = `
        <div class="barcode-item">
          <img src="https://ef.mendizabala.com/data/img/small-logocentro.png" 
               alt="Logo Centro" 
               style="width: 100px;">
          <svg id="barcode-${barcode}"></svg>
          <div class="tool-info">
            <div>Código: ${tool.barcode}</div>
            <div>Nombre: ${tool.name}</div>
            <div>Ubicación: ${tool.location || 'No especificada'}</div>
          </div>
        </div>
      `;

      document.body.appendChild(container);
      JsBarcode(`#barcode-${barcode}`, barcode, {
        format: "CODE128",
        width: 1,
        height: 40,
        fontSize: 10,
        displayValue: true,
        margin: 2
      });

      toolsData.push({
        barcode: tool.barcode,
        name: tool.name,
        location: tool.location || 'No especificada',
        html: container.innerHTML
      });

      document.body.removeChild(container);
    }
  })).then(() => {
    printBarcodes(toolsData);
  });
}

function printBarcodes(toolsData) {
  const printWindow = window.open('', '_blank');
  const itemsPerPage = 30; // 3 columns x 10 rows
  const totalPages = Math.ceil(toolsData.length / itemsPerPage);
  
  printWindow.document.write(`
    <html>
      <head>
        <title>Códigos de Barras - Herramientas</title>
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
            grid-template-columns: repeat(3, 1fr);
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
            width: 50mm;
            margin-bottom: 2mm;
          }
          .tool-info {
            font-size: 8pt;
            text-align: center;
            margin-top: 2mm;
          }
          svg {
            max-width: 50mm;
          }
        </style>
      </head>
      <body>
  `);

  // Generate pages
  for (let page = 0; page < totalPages; page++) {
    printWindow.document.write('<div class="page">');
    const startIndex = page * itemsPerPage;
    const endIndex = Math.min((page + 1) * itemsPerPage, toolsData.length);
    
    for (let i = startIndex; i < endIndex; i++) {
      printWindow.document.write(toolsData[i].html);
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

async function exportVisibleTools() {
  // Get all visible tool cards
  const visibleCards = Array.from(document.querySelectorAll('.tool-card'))
    .filter(card => card.parentElement.style.display !== 'none');
  
  if (visibleCards.length === 0) {
    alert('No hay herramientas visibles para exportar');
    return;
  }

  const db = getDb();
  const transaction = db.transaction(['tools'], 'readonly');
  const store = transaction.objectStore('tools');
  const toolsData = [];

  // Get data for all visible tools
  await Promise.all(visibleCards.map(async (card) => {
    const barcode = card.querySelector('.show-barcode').dataset.barcode;
    const tool = await new Promise(resolve => {
      const request = store.get(barcode);
      request.onsuccess = () => resolve(request.result);
    });
    if (tool) {
      toolsData.push({
        'Código de Barras': tool.barcode,
        'Nombre': tool.name,
        'Ubicación': tool.location || 'No especificada',
        'Cantidad': tool.quantity
      });
    }
  }));

  // Create workbook
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(toolsData);
  
  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, "Herramientas");
  
  // Generate file name with current date
  const date = new Date().toISOString().split('T')[0];
  const fileName = `herramientas_${date}.xlsx`;
  
  // Save file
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
      const tools = XLSX.utils.sheet_to_json(firstSheet);

      const results = await importTools(tools);
      showImportResults(results);
      
      // Reload tools list after import
      loadToolsList();
      
      // Reset file input
      event.target.value = '';
    } catch (error) {
      alert('Error al procesar el archivo: ' + error.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

async function importTools(tools) {
  const db = getDb();
  const results = {
    successful: [],
    failed: [],
    skipped: []
  };

  for (const tool of tools) {
    try {
      // Validate required fields
      if (!tool['Nombre']) {
        results.failed.push({
          tool,
          reason: 'Falta el nombre de la herramienta'
        });
        continue;
      }

      // Create tool object
      const newTool = {
        name: tool['Nombre'],
        barcode: tool['Código de Barras']?.toString().trim() || await generateUniqueBarcode(),
        location: tool['Ubicación'] || '',
        quantity: parseInt(tool['Cantidad'] || 1) // Default to 1 if not provided
      };

      // Check if tool with this barcode already exists
      const existing = await getByBarcode(db, newTool.barcode);
      if (existing) {
        results.skipped.push({
          tool: newTool,
          reason: 'Ya existe una herramienta con este código de barras'
        });
        continue;
      }

      // Add the new tool
      const transaction = db.transaction(['tools'], 'readwrite');
      await transaction.objectStore('tools').add(newTool);
      results.successful.push(newTool);

    } catch (error) {
      results.failed.push({
        tool,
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
        Herramientas importadas exitosamente: ${results.successful.length}<br>
        Herramientas omitidas: ${results.skipped.length}<br>
        Errores: ${results.failed.length}
      </p>
    </div>

    ${results.successful.length > 0 ? `
      <div class="mb-3">
        <h6 class="text-success">Importaciones exitosas:</h6>
        <ul class="list-group">
          ${results.successful.map(tool => `
            <li class="list-group-item">
              ${tool.name} (Código: ${tool.barcode})
              ${tool.location ? ` - Ubicación: ${tool.location}` : ''}
            </li>
          `).join('')}
        </ul>
      </div>
    ` : ''}

    ${results.skipped.length > 0 ? `
      <div class="mb-3">
        <h6 class="text-warning">Herramientas omitidas:</h6>
        <ul class="list-group">
          ${results.skipped.map(item => `
            <li class="list-group-item">
              ${item.tool.name} - ${item.reason}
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
              ${item.tool['Nombre'] || 'Sin nombre'} - ${item.reason}
            </li>
          `).join('')}
        </ul>
      </div>
    ` : ''}
  `;

  const modal = new bootstrap.Modal(document.getElementById('importResultsModal'));
  modal.show();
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

async function getByBarcode(db, barcode) {
  const transaction = db.transaction(['tools'], 'readonly');
  const store = transaction.objectStore('tools');
  const request = store.get(barcode);
  return new Promise(resolve => {
    request.onsuccess = () => resolve(request.result);
  });
}

function initializeScanner() {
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
    document.querySelector('input[name="barcode"]').value = code;
    Quagga.stop();
    modal.hide();
  });
}