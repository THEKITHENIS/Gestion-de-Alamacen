import { getDb } from '../database.js';

export function loadLoans(container) {
  container.innerHTML = `
    <h2>Préstamos y Devoluciones</h2>
    <div class="row mb-4">
      <div class="col">
        <button class="btn btn-primary" id="showLoansSection">Préstamos</button>
        <button class="btn btn-secondary" id="showReturnsSection">Devoluciones</button>
        <button class="btn btn-info" id="showConsumptionSection">Consumo de Productos</button>
      </div>
    </div>

    <div id="loansSection">
      ${getLoansFormHTML()}
    </div>

    <div id="returnsSection" style="display: none;">
      ${getReturnsFormHTML()}
    </div>

    <div id="consumptionSection" style="display: none;">
      ${getConsumptionFormHTML()}
    </div>

    <!-- Existing modals -->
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

    <div class="modal fade" id="toolSearchModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Buscar Herramienta</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <input type="text" class="form-control mb-3" id="toolSearchInput" 
                   placeholder="Buscar por nombre...">
            <div id="toolSearchResults" class="list-group">
              <!-- Resultados de búsqueda aquí -->
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="modal fade" id="studentSearchModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Buscar Alumno</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <input type="text" class="form-control mb-3" id="studentSearchInput" 
                   placeholder="Buscar por nombre...">
            <div id="studentSearchResults" class="list-group">
              <!-- Resultados de búsqueda aquí -->
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- New modal for product search -->
    <div class="modal fade" id="productSearchModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Buscar Producto</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <input type="text" class="form-control mb-3" id="productSearchInput" 
                   placeholder="Buscar por nombre...">
            <div id="productSearchResults" class="list-group">
              <!-- Results will be loaded here -->
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  setupLoansEventListeners();
  loadStudentOptions();
  loadReturnStudentOptions();
  setDefaultDates();

}

function getLoansFormHTML() {
  return `
    <div class="card">
      <div class="card-header">
        <h3>Nuevo Préstamo</h3>
      </div>
      <div class="card-body">
        ${getExistingLoansFormHTML()}
      </div>
    </div>
    <div class="mt-4">
      <h4>Préstamos Recientes</h4>
      <div id="recentLoansList">
        <!-- Recent loans will be loaded here -->
      </div>
    </div>
  `;
}

function getReturnsFormHTML() {
  return `
    <div class="card">
      <div class="card-header">
        <h3>Devolución</h3>
      </div>
      <div class="card-body">
        ${getExistingReturnsFormHTML()}
      </div>
    </div>
    <div class="mt-4">
      <h4>Préstamos Recientes</h4>
      <div id="recentLoansList">
        <!-- Recent loans will be loaded here -->
      </div>
    </div>
  `;
}

function getConsumptionFormHTML() {
  return `
    <div class="card">
      <div class="card-header">
        <h3>Registro de Consumo de Productos</h3>
      </div>
      <div class="card-body">
        ${getExistingConsumptionFormHTML()}
      </div>
    </div>
    <div class="mt-4">
      <h4>Consumos Recientes</h4>
      <div id="recentConsumptionList">
        <!-- Recent consumption records will be loaded here -->
      </div>
    </div>
  `;
}

function getExistingLoansFormHTML() {
  return `
    <form id="loanForm">
      <div class="mb-3">
        <label class="form-label">Alumno</label>
        <div class="input-group mb-2">
          <input type="text" class="form-control" id="studentBarcodeInput" 
                 placeholder="Escanear/ingresar código del alumno">
          <button type="button" class="btn btn-secondary" id="searchStudent">
            Buscar
          </button>
        </div>
        <div class="input-group">
          <button type="button" class="btn btn-primary" id="startStudentScanner">
            <i class="bi bi-upc-scan"></i> Escanear Código Alumno
          </button>
        </div>
        <div id="studentInfo" class="mt-2 d-none">
          <div class="alert alert-info">
            Alumno seleccionado: <span id="selectedStudentName"></span>
          </div>
        </div>
        <select class="form-select d-none" id="studentSelect" required>
          <option value="">Seleccione un alumno...</option>
        </select>
      </div>
      <div class="mb-3">
        <label class="form-label">Código de Herramienta</label>
        <div class="input-group mb-2">
          <input type="text" class="form-control" id="barcodeManualInput" 
                 placeholder="Ingrese código manualmente">
          <button type="button" class="btn btn-secondary" id="searchTool">
            Buscar
          </button>
        </div>
        <div class="input-group">
          <button type="button" class="btn btn-primary" id="startScanner">
            <i class="bi bi-upc-scan"></i> Escanear Código
          </button>
        </div>
        <div id="toolInfo" class="mt-2 d-none">
          <div class="alert alert-info">
            Herramienta seleccionada: <span id="selectedToolName"></span>
            <br>
            Ubicación: <span id="selectedToolLocation"></span>
          </div>
        </div>
      </div>
      <div class="mb-3">
        <label class="form-label">Fecha de Préstamo</label>
        <input type="datetime-local" class="form-control" id="loanDate" required>
      </div>
      <button type="submit" class="btn btn-primary" id="submitLoan">
        Registrar Préstamo
      </button>
    </form>
  `;
}

function getExistingReturnsFormHTML() {
  return `
    <form id="returnForm">
      <div class="mb-3">
        <label class="form-label">Alumno que Devuelve</label>
        <div class="input-group mb-2">
          <input type="text" class="form-control" id="returnStudentBarcodeInput" 
                 placeholder="Escanear/ingresar código del alumno">
          <button type="button" class="btn btn-secondary" id="searchReturnStudent">
            Buscar
          </button>
        </div>
        <div class="input-group">
          <button type="button" class="btn btn-primary" id="startReturnStudentScanner">
            <i class="bi bi-upc-scan"></i> Escanear Código Alumno
          </button>
        </div>
        <div id="returnStudentInfo" class="mt-2 d-none">
          <div class="alert alert-info">
            Alumno que devuelve: <span id="selectedReturnStudentName"></span>
          </div>
        </div>
        <select class="form-select d-none" id="returnStudentSelect" required>
          <option value="">Seleccione un alumno...</option>
        </select>
      </div>
      <div class="mb-3">
        <label class="form-label">Código de Herramienta</label>
        <div class="input-group mb-2">
          <input type="text" class="form-control" id="returnBarcodeManual" 
                 placeholder="Ingrese código manualmente">
          <button type="button" class="btn btn-secondary" id="searchReturnTool">
            Buscar
          </button>
        </div>
        <div class="input-group">
          <button type="button" class="btn btn-primary" id="startReturnScanner">
            <i class="bi bi-upc-scan"></i> Escanear Código
          </button>
        </div>
      </div>
      <div id="returnToolInfo" class="mb-3 d-none">
        <div class="alert alert-info">
          <p class="mb-1">Herramienta: <span id="returnToolName"></span></p>
          <p class="mb-1">Ubicación: <span id="returnToolLocation"></span></p>
          <p class="mb-1">Alumno: <span id="returnStudentName"></span></p>
          <p class="mb-0">Fecha de préstamo: <span id="returnLoanDate"></span></p>
        </div>
      </div>
      <div class="mb-3">
        <label class="form-label">Fecha de Devolución</label>
        <input type="datetime-local" class="form-control" id="returnDate" required>
      </div>
      <button type="submit" class="btn btn-primary" id="submitReturn">
        Registrar Devolución
      </button>
    </form>
  `;
}

function getExistingConsumptionFormHTML() {
  return `
    <form id="productConsumptionForm">
      <div class="mb-3">
        <label class="form-label">Alumno</label>
        <div class="input-group mb-2">
          <input type="text" class="form-control" id="consumptionStudentBarcodeInput" 
                 placeholder="Escanear/ingresar código del alumno">
          <button type="button" class="btn btn-secondary" id="searchConsumptionStudent">
            Buscar
          </button>
        </div>
        <div class="input-group">
          <button type="button" class="btn btn-primary" id="startConsumptionStudentScanner">
            <i class="bi bi-upc-scan"></i> Escanear Código Alumno
          </button>
        </div>
        <div id="consumptionStudentInfo" class="mt-2 d-none">
          <div class="alert alert-info">
            Alumno seleccionado: <span id="selectedConsumptionStudentName"></span>
          </div>
        </div>
      </div>
      <div class="mb-3">
        <label class="form-label">Producto</label>
        <div class="input-group mb-2">
          <input type="text" class="form-control" id="productBarcodeInput" 
                 placeholder="Escanear/ingresar código del producto">
          <button type="button" class="btn btn-secondary" id="searchProduct">
            Buscar
          </button>
        </div>
        <div class="input-group">
          <button type="button" class="btn btn-primary" id="startProductScanner">
            <i class="bi bi-upc-scan"></i> Escanear Código
          </button>
        </div>
        <div id="productInfo" class="mt-2 d-none">
          <div class="alert alert-info">
            <div>Producto: <span id="selectedProductName"></span></div>
            <div>Stock actual: <span id="selectedProductStock"></span></div>
            <div>Precio: <span id="selectedProductPrice"></span></div>
            <div>Ubicación: <span id="selectedProductLocation"></span></div>
          </div>
        </div>
      </div>
      <div class="mb-3">
        <label class="form-label">Cantidad</label>
        <input type="number" class="form-control" id="consumptionQuantity" min="1" required>
      </div>
      <div class="mb-3">
        <label class="form-label">Fecha</label>
        <input type="datetime-local" class="form-control" id="consumptionDate" required>
      </div>
      <button type="submit" class="btn btn-primary">Registrar Consumo</button>
    </form>
  `;
}

function setupLoansEventListeners() {
  document.getElementById('loanForm').addEventListener('submit', handleLoan);
  document.getElementById('returnForm').addEventListener('submit', handleReturn);

  document.getElementById('startScanner').addEventListener('click', () => initializeScanner('barcodeManualInput'));
  document.getElementById('startReturnScanner').addEventListener('click', () => initializeScanner('returnBarcodeManual'));

  document.getElementById('searchTool').addEventListener('click', () => showToolSearchModal('loan'));
  document.getElementById('searchReturnTool').addEventListener('click', () => showToolSearchModal('return'));
  document.getElementById('searchStudent').addEventListener('click', showStudentSearchModal);
  document.getElementById('searchReturnStudent').addEventListener('click', showReturnStudentSearchModal);

  document.getElementById('toolSearchInput').addEventListener('input', handleToolSearch);
  document.getElementById('studentSearchInput').addEventListener('input', handleStudentSearch);

  document.getElementById('barcodeManualInput').addEventListener('change', handleToolSelect);
  document.getElementById('returnBarcodeManual').addEventListener('change', handleReturnToolSelect);

  document.getElementById('startStudentScanner').addEventListener('click', () => initializeScanner('studentBarcodeInput', 'student'));
  document.getElementById('startReturnStudentScanner').addEventListener('click', () => initializeScanner('returnStudentBarcodeInput', 'student'));

  document.getElementById('studentBarcodeInput').addEventListener('change', handleStudentBarcodeInput);
  document.getElementById('returnStudentBarcodeInput').addEventListener('change', handleReturnStudentBarcodeInput);

  document.getElementById('productConsumptionForm')?.addEventListener('submit', handleProductConsumption);
  document.getElementById('searchProduct')?.addEventListener('click', showProductSearchModal);
  document.getElementById('startProductScanner')?.addEventListener('click', () => initializeScanner('productBarcodeInput', 'product'));
  document.getElementById('productBarcodeInput')?.addEventListener('change', handleProductSelection);

  document.getElementById('showLoansSection').addEventListener('click', () => {
    document.getElementById('loansSection').style.display = 'block';
    document.getElementById('returnsSection').style.display = 'none';
    document.getElementById('consumptionSection').style.display = 'none';
    setDefaultDates(); // Update dates when switching to loans
    loadRecentLoans();
  });

  document.getElementById('showReturnsSection').addEventListener('click', () => {
    document.getElementById('loansSection').style.display = 'none';
    document.getElementById('returnsSection').style.display = 'block';
    document.getElementById('consumptionSection').style.display = 'none';
    setDefaultDates(); // Update dates when switching to returns
    loadRecentLoans();
  });

  document.getElementById('showConsumptionSection').addEventListener('click', () => {
    document.getElementById('loansSection').style.display = 'none';
    document.getElementById('returnsSection').style.display = 'none';
    document.getElementById('consumptionSection').style.display = 'block';
    setDefaultDates(); // Update dates when switching to consumption
    loadRecentConsumption();
  });

  setInterval(setDefaultDates, 60000);

  // Agregar manejadores para el formulario de consumo
  document.getElementById('searchConsumptionStudent')?.addEventListener('click', showConsumptionStudentSearchModal);
  document.getElementById('startConsumptionStudentScanner')?.addEventListener('click', () => 
    initializeScanner('consumptionStudentBarcodeInput', 'student')
  );
  document.getElementById('consumptionStudentBarcodeInput')?.addEventListener('change', handleConsumptionStudentBarcodeInput);
}

async function initializeScanner(inputId, mode = 'tool') {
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

  Quagga.onDetected(async function(result) {
    const code = result.codeResult.code;
    document.getElementById(inputId).value = code;
    Quagga.stop();
    modal.hide();
    
    const event = new Event('change');
    document.getElementById(inputId).dispatchEvent(event);
  });
}

async function showToolSearchModal(mode) {
  const modal = new bootstrap.Modal(document.getElementById('toolSearchModal'));
  modal.show();
  
  const db = getDb();
  const tools = await getAll(db.transaction(['tools'], 'readonly').objectStore('tools'));
  
  const results = document.getElementById('toolSearchResults');
  results.innerHTML = tools.map(tool => `
    <button type="button" class="list-group-item list-group-item-action" 
            data-barcode="${tool.barcode}" data-mode="${mode}">
      ${tool.name} (${tool.barcode})
    </button>
  `).join('');
  
  results.removeEventListener('click', handleToolSearchSelect);
  results.addEventListener('click', handleToolSearchSelect);
}

async function handleToolSearchSelect(event) {
  if (event.target.matches('.list-group-item')) {
    const barcode = event.target.dataset.barcode;
    const mode = event.target.dataset.mode;
    const inputId = mode === 'loan' ? 'barcodeManualInput' : 'returnBarcodeManual';
    
    document.getElementById(inputId).value = barcode;
    bootstrap.Modal.getInstance(document.getElementById('toolSearchModal')).hide();
    
    const db = getDb();
    const tool = await getByBarcode(db, barcode);
    
    if (tool) {
      const toolInfo = document.getElementById('toolInfo');
      document.getElementById('selectedToolName').textContent = `${tool.name} (${tool.barcode})`;
      document.getElementById('selectedToolLocation').textContent = tool.location || 'No especificada';
      toolInfo.classList.remove('d-none');
    }
  }
}

async function handleToolSearch(event) {
  const input = event.target;
  const query = input.value.trim().toLowerCase();
  const db = getDb();
  const tools = await getAll(db.transaction(['tools'], 'readonly').objectStore('tools'));
  
  const mode = document.activeElement.closest('.modal').querySelector('#toolSearchResults')
               .querySelector('.list-group-item')?.dataset.mode || 'loan';
  
  const results = document.getElementById('toolSearchResults');
  results.innerHTML = tools
    .filter(tool => tool.name.toLowerCase().includes(query))
    .map(tool => `
      <button type="button" class="list-group-item list-group-item-action" 
              data-barcode="${tool.barcode}" data-mode="${mode}">
        ${tool.name} (${tool.barcode})
      </button>
    `).join('');
}

async function showStudentSearchModal() {
  const modal = new bootstrap.Modal(document.getElementById('studentSearchModal'));
  modal.show();
  
  const db = getDb();
  const students = await getAll(db.transaction(['students'], 'readonly').objectStore('students'));
  
  const results = document.getElementById('studentSearchResults');
  results.innerHTML = students.map(student => `
    <button type="button" class="list-group-item list-group-item-action" 
            data-id="${student.id}">
      ${student.name} (${student.group})
    </button>
  `).join('');
  
  results.addEventListener('click', handleStudentSearchSelect);
}

async function handleStudentSearchSelect(event) {
  if (event.target.matches('.list-group-item')) {
    const id = event.target.dataset.id;
    const db = getDb();
    const student = await getById(db, 'students', parseInt(id));
    
    if (student) {
      document.getElementById('studentSelect').value = id;
      document.getElementById('studentInfo').classList.remove('d-none');
      document.getElementById('selectedStudentName').textContent = 
        `${student.name} (${student.group})`;
      
      document.getElementById('studentBarcodeInput').value = id;
    }
    
    bootstrap.Modal.getInstance(document.getElementById('studentSearchModal')).hide();
  }
}

async function handleStudentSearch(event) {
  const input = event.target;
  const query = input.value.trim().toLowerCase();
  const db = getDb();
  const students = await getAll(db.transaction(['students'], 'readonly').objectStore('students'));
  
  const results = document.getElementById('studentSearchResults');
  results.innerHTML = students.filter(student => student.name.toLowerCase().includes(query)).map(student => `
    <button type="button" class="list-group-item list-group-item-action" 
            data-id="${student.id}">
      ${student.name} (${student.group})
    </button>
  `).join('');
  
  results.addEventListener('click', handleStudentSearchSelect);
}

async function loadStudentOptions() {
  const db = getDb();
  const transaction = db.transaction(['students'], 'readonly');
  const store = transaction.objectStore('students');
  const students = await getAll(store);

  const select = document.getElementById('studentSelect');
  select.innerHTML = students.map(student => 
    `<option value="${student.id}">${student.name} - ${student.group}</option>`
  ).join('');
}

async function loadReturnStudentOptions() {
  const db = getDb();
  const transaction = db.transaction(['students'], 'readonly');
  const store = transaction.objectStore('students');
  const students = await getAll(store);

  const select = document.getElementById('returnStudentSelect');
  select.innerHTML = `
    <option value="">Seleccione un alumno...</option>
    ${students.map(student => 
      `<option value="${student.id}">${student.name} - ${student.group}</option>`
    ).join('')}
  `;
}

async function handleLoan(event) {
  event.preventDefault();
  
  const barcode = document.getElementById('barcodeManualInput').value.trim();
  const studentId = document.getElementById('studentSelect').value;
  const loanDate = document.getElementById('loanDate').value;

  if (!barcode || !studentId || !loanDate) {
    alert('Por favor complete todos los campos requeridos');
    return;
  }

  const db = getDb();
  const tool = await getByBarcode(db, barcode);
  
  if (!tool) {
    alert('La herramienta no existe en el sistema');
    return;
  }

  if (tool.availableQuantity <= 0) {
    alert('No hay unidades disponibles de esta herramienta');
    return;
  }

  const transaction = db.transaction(['loans', 'history', 'tools'], 'readwrite');
  
  try {
    // Update tool quantity
    const toolsStore = transaction.objectStore('tools');
    tool.availableQuantity--;
    await toolsStore.put(tool);

    // Create loan record
    const loan = {
      toolBarcode: barcode,
      studentId: parseInt(studentId),
      date: new Date(loanDate),
      returned: false
    };

    await transaction.objectStore('loans').add(loan);
    await transaction.objectStore('history').add({
      type: 'loan',
      toolBarcode: barcode,
      studentId: parseInt(studentId),
      date: new Date(loanDate)
    });

    event.target.reset();
    document.getElementById('toolInfo').classList.add('d-none');
    loadRecentLoans();
    alert('Préstamo registrado correctamente');
  } catch (error) {
    alert('Error al registrar el préstamo: ' + error.message);
  }
}

async function handleReturn(event) {
  event.preventDefault();
  
  const barcode = document.getElementById('returnBarcodeManual').value.trim();
  const returnDate = document.getElementById('returnDate').value;
  const returnStudentId = document.getElementById('returnStudentSelect').value;

  if (!barcode || !returnDate || !returnStudentId) {
    alert('Por favor complete todos los campos requeridos');
    return;
  }

  const db = getDb();
  const tool = await getByBarcode(db, barcode);
  
  if (!tool) {
    alert('La herramienta no existe en el sistema');
    return;
  }

  const activeLoan = await findActiveLoan(db, barcode);

  if (!activeLoan) {
    alert('No hay un préstamo activo para esta herramienta');
    return;
  }

  const transaction = db.transaction(['loans', 'history', 'tools'], 'readwrite');
  
  try {
    // Update tool quantity
    const toolsStore = transaction.objectStore('tools');
    tool.availableQuantity++;
    await toolsStore.put(tool);

    // Update loan record
    const loansStore = transaction.objectStore('loans');
    activeLoan.returned = true;
    activeLoan.returnDate = new Date(returnDate);
    activeLoan.returnedById = parseInt(returnStudentId);
    await loansStore.put(activeLoan);

    await transaction.objectStore('history').add({
      type: 'return',
      toolBarcode: barcode,
      studentId: activeLoan.studentId,
      returnedById: parseInt(returnStudentId),
      date: new Date(returnDate)
    });

    event.target.reset();
    document.getElementById('returnToolInfo').classList.add('d-none');
    loadRecentLoans();
    alert('Devolución registrada correctamente');
  } catch (error) {
    alert('Error al registrar la devolución: ' + error.message);
  }
}

async function handleToolSelect(event) {
  const barcode = event.target.value;
  const toolInfo = document.getElementById('toolInfo');
  const toolNameSpan = document.getElementById('selectedToolName');
  const toolLocationSpan = document.getElementById('selectedToolLocation');
  
  if (barcode) {
    const db = getDb();
    const tool = await getByBarcode(db, barcode);
    
    if (tool) {
      toolInfo.classList.remove('d-none');
      toolNameSpan.textContent = `${tool.name} (${tool.barcode})`;
      toolLocationSpan.textContent = `${tool.location || 'No especificada'} - Disponibles: ${tool.availableQuantity}`;
    } else {
      toolInfo.classList.add('d-none');
      alert('Herramienta no encontrada');
    }
  } else {
    toolInfo.classList.add('d-none');
  }
}

async function handleReturnToolSelect(event) {
  const barcode = event.target.value;
  const toolInfo = document.getElementById('returnToolInfo');
  const toolNameSpan = document.getElementById('returnToolName');
  const studentNameSpan = document.getElementById('returnStudentName');
  const loanDateSpan = document.getElementById('returnLoanDate');
  const toolLocationSpan = document.getElementById('returnToolLocation');
  
  if (barcode) {
    const db = getDb();
    const activeLoan = await findActiveLoan(db, barcode);
    
    if (activeLoan) {
      const tool = await getByBarcode(db, barcode);
      const student = await getById(db, 'students', activeLoan.studentId);
      
      toolInfo.classList.remove('d-none');
      toolNameSpan.textContent = tool ? tool.name : 'Desconocida';
      studentNameSpan.textContent = student ? student.name : 'Desconocido';
      loanDateSpan.textContent = new Date(activeLoan.date).toLocaleString();
      toolLocationSpan.textContent = tool ? (tool.location || 'No especificada') : 'No especificada';
      
      document.getElementById('returnStudentSelect').value = activeLoan.studentId;
    } else {
      toolInfo.classList.add('d-none');
      alert('No hay préstamos activos para esta herramienta');
    }
  } else {
    toolInfo.classList.add('d-none');
  }
}

async function handleStudentBarcodeInput(event) {
  const studentId = parseInt(event.target.value);
  const studentInfo = document.getElementById('studentInfo');
  const studentNameSpan = document.getElementById('selectedStudentName');
  const studentSelect = document.getElementById('studentSelect');
  
  if (studentId) {
    const db = getDb();
    const student = await getById(db, 'students', studentId);
    
    if (student) {
      studentInfo.classList.remove('d-none');
      studentNameSpan.textContent = `${student.name} (${student.group})`;
      studentSelect.value = student.id;
    } else {
      studentInfo.classList.add('d-none');
      studentSelect.value = '';
      alert('Alumno no encontrado');
    }
  } else {
    studentInfo.classList.add('d-none');
    studentSelect.value = '';
  }
}

async function handleReturnStudentBarcodeInput(event) {
  const studentId = parseInt(event.target.value);
  const studentInfo = document.getElementById('returnStudentInfo');
  const studentNameSpan = document.getElementById('selectedReturnStudentName');
  const studentSelect = document.getElementById('returnStudentSelect');
  
  if (studentId) {
    const db = getDb();
    const student = await getById(db, 'students', studentId);
    
    if (student) {
      studentInfo.classList.remove('d-none');
      studentNameSpan.textContent = `${student.name} (${student.group})`;
      studentSelect.value = student.id;
    } else {
      studentInfo.classList.add('d-none');
      studentSelect.value = '';
      alert('Alumno no encontrado');
    }
  } else {
    studentInfo.classList.add('d-none');
    studentSelect.value = '';
  }
}

async function getByBarcode(db, barcode) {
  return new Promise((resolve) => {
    const transaction = db.transaction(['tools'], 'readonly');
    const store = transaction.objectStore('tools');
    const request = store.get(barcode);
    request.onsuccess = () => resolve(request.result);
  });
}

async function getById(db, storeName, id) {
  return new Promise((resolve) => {
    const transaction = db.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
  });
}

async function findActiveLoan(db, barcode) {
  const transaction = db.transaction(['loans'], 'readonly');
  const loansStore = transaction.objectStore('loans');
  const loans = await getAll(loansStore);
  
  return loans.find(loan => loan.toolBarcode === barcode && !loan.returned);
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

async function loadRecentLoans() {
  const db = getDb();
  const transaction = db.transaction(['loans', 'tools', 'students'], 'readonly');
  const loansStore = transaction.objectStore('loans');
  const toolsStore = transaction.objectStore('tools');
  const studentsStore = transaction.objectStore('students');

  const loans = await getAll(loansStore);
  const tools = await getAll(toolsStore);
  const students = await getAll(studentsStore);

  const toolsMap = new Map(tools.map(tool => [tool.barcode, tool]));
  const studentsMap = new Map(students.map(student => [student.id, student]));

  // Filter loans for current day
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const todayLoans = loans.filter(loan => {
    const loanDate = new Date(loan.date);
    loanDate.setHours(0, 0, 0, 0);
    return loanDate.getTime() === today.getTime();
  });

  if (todayLoans.length === 0) {
    const lists = document.querySelectorAll('#recentLoansList');
    lists.forEach(list => {
      list.innerHTML = '<div class="alert alert-info">No hay movimientos registrados hoy</div>';
    });
    return;
  }

  const recentLoansHTML = `
    <div class="alert alert-info">
      Movimientos del día ${today.toLocaleDateString()}
    </div>
    <div class="table-responsive">
      <table class="table table-hover">
        <thead>
          <tr>
            <th>Hora</th>
            <th>Tipo</th>
            <th>Herramienta</th>
            <th>Alumno</th>
            <th>Grupo</th>
            <th>Estado</th>
            <th>Devuelto por</th>
          </tr>
        </thead>
        <tbody>
          ${todayLoans
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .map(loan => {
              const student = studentsMap.get(loan.studentId);
              const returnStudent = loan.returnedById ? studentsMap.get(loan.returnedById) : null;
              const tool = toolsMap.get(loan.toolBarcode);
              return `
                <tr>
                  <td>${new Date(loan.date).toLocaleTimeString()}</td>
                  <td>
                    <span class="badge ${loan.returned ? 'bg-success' : 'bg-primary'}">
                      ${loan.returned ? 'Devolución' : 'Préstamo'}
                    </span>
                  </td>
                  <td>${tool?.name || 'Desconocida'}</td>
                  <td>${student?.name || 'Desconocido'}</td>
                  <td>${student?.group || 'N/A'}</td>
                  <td>
                    <span class="badge ${loan.returned ? 'bg-success' : 'bg-primary'}">
                      ${loan.returned ? 'Devuelto' : 'En préstamo'}
                    </span>
                  </td>
                  <td>${returnStudent ? returnStudent.name : '-'}</td>
                </tr>
              `;
            }).join('')}
        </tbody>
      </table>
    </div>
    <div class="mt-3">
      <button class="btn btn-success" id="exportDailyMovements">
        <i class="bi bi-file-earmark-excel"></i> Exportar Movimientos del Día
      </button>
      <button class="btn btn-secondary" id="printDailyMovements">
        <i class="bi bi-printer"></i> Imprimir Movimientos del Día
      </button>
    </div>
  `;

  const lists = document.querySelectorAll('#recentLoansList');
  lists.forEach(list => {
    list.innerHTML = recentLoansHTML;
    
    // Add event listeners for the new buttons
    list.querySelector('#exportDailyMovements')?.addEventListener('click', () => exportDailyMovements(todayLoans, toolsMap, studentsMap));
    list.querySelector('#printDailyMovements')?.addEventListener('click', () => printDailyMovements(todayLoans, toolsMap, studentsMap));
  });
}

async function exportDailyMovements(loans, toolsMap, studentsMap) {
  const exportData = loans.map(loan => {
    const student = studentsMap.get(loan.studentId);
    const returnStudent = loan.returnedById ? studentsMap.get(loan.returnedById) : null;
    const tool = toolsMap.get(loan.toolBarcode);
    
    return {
      'Fecha': new Date(loan.date).toLocaleString(),
      'Tipo': loan.returned ? 'Devolución' : 'Préstamo',
      'Herramienta': tool?.name || 'Desconocida',
      'Código': loan.toolBarcode,
      'Alumno': student?.name || 'Desconocido',
      'Grupo': student?.group || 'N/A',
      'Estado': loan.returned ? 'Devuelto' : 'En préstamo',
      'Devuelto por': returnStudent ? returnStudent.name : '-'
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  XLSX.utils.book_append_sheet(wb, ws, "Movimientos del Día");
  
  const date = new Date().toISOString().split('T')[0];
  const fileName = `movimientos_${date}.xlsx`;
  
  XLSX.writeFile(wb, fileName);
}

function printDailyMovements(loans, toolsMap, studentsMap) {
  const printWindow = window.open('', '_blank');
  const today = new Date();

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Movimientos del Día ${today.toLocaleDateString()}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f5f5f5; }
        .logo { max-width: 200px; margin-bottom: 20px; }
        .header { margin-bottom: 30px; }
        .badge { 
          padding: 3px 8px;
          border-radius: 3px;
          color: white;
          font-size: 12px;
        }
        .bg-primary { background-color: #007bff; }
        .bg-success { background-color: #28a745; }
      </style>
    </head>
    <body>
      <div class="header">
        <img src="https://ef.mendizabala.com/data/img/small-logocentro.png" alt="Logo" class="logo">
        <h2>Movimientos del Día ${today.toLocaleDateString()}</h2>
      </div>

      <table>
        <thead>
          <tr>
            <th>Hora</th>
            <th>Tipo</th>
            <th>Herramienta</th>
            <th>Alumno</th>
            <th>Grupo</th>
            <th>Estado</th>
            <th>Devuelto por</th>
          </tr>
        </thead>
        <tbody>
          ${loans.sort((a, b) => new Date(b.date) - new Date(a.date))
            .map(loan => {
              const student = studentsMap.get(loan.studentId);
              const returnStudent = loan.returnedById ? studentsMap.get(loan.returnedById) : null;
              const tool = toolsMap.get(loan.toolBarcode);
              return `
                <tr>
                  <td>${new Date(loan.date).toLocaleTimeString()}</td>
                  <td>
                    <span class="badge ${loan.returned ? 'bg-success' : 'bg-primary'}">
                      ${loan.returned ? 'Devolución' : 'Préstamo'}
                    </span>
                  </td>
                  <td>${tool?.name || 'Desconocida'}</td>
                  <td>${student?.name || 'Desconocido'}</td>
                  <td>${student?.group || 'N/A'}</td>
                  <td>
                    <span class="badge ${loan.returned ? 'bg-success' : 'bg-primary'}">
                      ${loan.returned ? 'Devuelto' : 'En préstamo'}
                    </span>
                  </td>
                  <td>${returnStudent ? returnStudent.name : '-'}</td>
                </tr>
              `;
            }).join('')}
        </tbody>
      </table>
    </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.print();
}

async function handleProductConsumption(event) {
  event.preventDefault();
  
  const barcode = document.getElementById('productBarcodeInput').value;
  const quantity = parseInt(document.getElementById('consumptionQuantity').value);
  const date = document.getElementById('consumptionDate').value;
  const studentBarcodeInput = document.getElementById('consumptionStudentBarcodeInput');
  const studentId = parseInt(studentBarcodeInput.value);

  if (!barcode || !quantity || !date || !studentId) {
    alert('Por favor complete todos los campos requeridos');
    return;
  }

  const db = getDb();
  const transaction = db.transaction(['products', 'consumption', 'history'], 'readwrite');
  
  try {
    const productsStore = transaction.objectStore('products');
    const products = await getAll(productsStore);
    const product = products.find(p => p.barcode === barcode);

    if (!product) throw new Error('Producto no encontrado');
    if (quantity > product.stock) throw new Error('Stock insuficiente');

    product.stock -= quantity;
    await productsStore.put(product);
    
    const consumption = {
      productId: product.id,
      quantity,
      date: new Date(date),
      studentId,
      cost: quantity * product.price
    };
    
    await transaction.objectStore('consumption').add(consumption);

    // Agregar al historial
    await transaction.objectStore('history').add({
      type: 'consumption',
      productId: product.id,
      studentId,
      quantity,
      date: new Date(date),
      cost: consumption.cost
    });
    
    alert('Consumo registrado correctamente');
    document.getElementById('productConsumptionForm').reset();
    document.getElementById('productInfo').classList.add('d-none');
    document.getElementById('consumptionStudentInfo').classList.add('d-none');
    loadRecentConsumption();
  } catch (error) {
    alert('Error al registrar el consumo: ' + error.message);
  }
}

async function handleProductSelection(event) {
  const barcode = event.target.value;
  if (!barcode) return;

  const db = getDb();
  const transaction = db.transaction(['products'], 'readonly');
  const store = transaction.objectStore('products');
  const products = await getAll(store);
  const product = products.find(p => p.barcode === barcode);
  
  if (product) {
    updateProductInfo(product);
  } else {
    alert('Producto no encontrado');
    document.getElementById('productInfo').classList.add('d-none');
  }
}

function updateProductInfo(product) {
  const productInfo = document.getElementById('productInfo');
  document.getElementById('selectedProductName').textContent = product.name;
  document.getElementById('selectedProductStock').textContent = 
    `${product.stock} ${product.unit}`;
  document.getElementById('selectedProductPrice').textContent = 
    `${product.price.toFixed(2)} €/${product.unit}`;
  document.getElementById('selectedProductLocation').textContent = 
    product.location || 'No especificada';
  productInfo.classList.remove('d-none');
}

async function showProductSearchModal() {
  const modal = new bootstrap.Modal(document.getElementById('productSearchModal'));
  const db = getDb();
  const products = await getAll(db.transaction(['products'], 'readonly').objectStore('products'));
  
  const results = document.getElementById('productSearchResults');
  results.innerHTML = products.map(product => `
    <button type="button" class="list-group-item list-group-item-action" 
            data-barcode="${product.barcode}">
      ${product.name} (Stock: ${product.stock} ${product.unit})
    </button>
  `).join('');
  
  results.addEventListener('click', handleProductSearchSelect);
  
  const searchInput = document.getElementById('productSearchInput');
  searchInput.value = '';
  searchInput.addEventListener('input', handleProductSearch);
  
  modal.show();
}

function handleProductSearch(event) {
  const searchTerm = event.target.value.toLowerCase();
  const buttons = document.querySelectorAll('#productSearchResults .list-group-item');
  
  buttons.forEach(button => {
    const text = button.textContent.toLowerCase();
    button.style.display = text.includes(searchTerm) ? '' : 'none';
  });
}

async function handleProductSearchSelect(event) {
  if (event.target.matches('.list-group-item')) {
    const barcode = event.target.dataset.barcode;
    document.getElementById('productBarcodeInput').value = barcode;
    
    const db = getDb();
    const transaction = db.transaction(['products'], 'readonly');
    const store = transaction.objectStore('products');
    const products = await getAll(store);
    const product = products.find(p => p.barcode === barcode);
    
    if (product) {
      updateProductInfo(product);
    }
    
    bootstrap.Modal.getInstance(document.getElementById('productSearchModal')).hide();
  }
}

async function handleConsumptionStudentBarcodeInput(event) {
  const studentId = parseInt(event.target.value);
  const studentInfo = document.getElementById('consumptionStudentInfo');
  const studentNameSpan = document.getElementById('selectedConsumptionStudentName');
  
  if (studentId) {
    const db = getDb();
    const student = await getById(db, 'students', studentId);
    
    if (student) {
      studentInfo.classList.remove('d-none');
      studentNameSpan.textContent = `${student.name} (${student.group})`;
    } else {
      studentInfo.classList.add('d-none');
      event.target.value = '';
      alert('Alumno no encontrado');
    }
  } else {
    studentInfo.classList.add('d-none');
  }
}

async function showConsumptionStudentSearchModal() {
  const modal = new bootstrap.Modal(document.getElementById('studentSearchModal'));
  modal.show();
  
  const db = getDb();
  const students = await getAll(db.transaction(['students'], 'readonly').objectStore('students'));
  
  const results = document.getElementById('studentSearchResults');
  results.innerHTML = students.map(student => `
    <button type="button" class="list-group-item list-group-item-action consumption-student" 
            data-id="${student.id}">
      ${student.name} (${student.group})
    </button>
  `).join('');
  
  results.addEventListener('click', handleConsumptionStudentSearchSelect);
}

async function handleConsumptionStudentSearchSelect(event) {
  if (event.target.matches('.consumption-student')) {
    const id = event.target.dataset.id;
    const db = getDb();
    const student = await getById(db, 'students', parseInt(id));
    
    if (student) {
      document.getElementById('consumptionStudentBarcodeInput').value = id;
      document.getElementById('consumptionStudentInfo').classList.remove('d-none');
      document.getElementById('selectedConsumptionStudentName').textContent = 
        `${student.name} (${student.group})`;
    }
    
    bootstrap.Modal.getInstance(document.getElementById('studentSearchModal')).hide();
  }
}

async function loadRecentConsumption() {
  const db = getDb();
  const transaction = db.transaction(['consumption', 'products', 'students'], 'readonly');
  const consumptionStore = transaction.objectStore('consumption');
  const productsStore = transaction.objectStore('products');
  const studentsStore = transaction.objectStore('students');

  const consumptions = await getAll(consumptionStore);
  const products = await getAll(productsStore);
  const students = await getAll(studentsStore);

  const productsMap = new Map(products.map(product => [product.id, product]));
  const studentsMap = new Map(students.map(student => [student.id, student]));

  const recentConsumptions = consumptions
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  const recentConsumptionsHTML = `
    <div class="table-responsive">
      <table class="table table-hover">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Producto</th>
            <th>Cantidad</th>
            <th>Alumno</th>
            <th>Coste</th>
          </tr>
        </thead>
        <tbody>
          ${recentConsumptions.map(consumption => {
            const product = productsMap.get(consumption.productId);
            const student = studentsMap.get(consumption.studentId);
            return `
              <tr>
                <td>${new Date(consumption.date).toLocaleString()}</td>
                <td>${product?.name || 'Desconocido'}</td>
                <td>${consumption.quantity} ${product?.unit || ''}</td>
                <td>${student?.name || 'Desconocido'}</td>
                <td>${consumption.cost.toFixed(2)} €</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  const list = document.getElementById('recentConsumptionList');
  if (list) list.innerHTML = recentConsumptionsHTML;
}

async function showReturnStudentSearchModal() {
  const modal = new bootstrap.Modal(document.getElementById('studentSearchModal'));
  modal.show();
  
  const db = getDb();
  const students = await getAll(db.transaction(['students'], 'readonly').objectStore('students'));
  
  const results = document.getElementById('studentSearchResults');
  results.innerHTML = students.map(student => `
    <button type="button" class="list-group-item list-group-item-action" 
            data-id="${student.id}" data-is-return="true">
      ${student.name} (${student.group})
    </button>
  `).join('');
  
  results.addEventListener('click', handleReturnStudentSearchSelect);
}

async function handleReturnStudentSearchSelect(event) {
  if (event.target.matches('.list-group-item[data-is-return="true"]')) {
    const id = event.target.dataset.id;
    const db = getDb();
    const student = await getById(db, 'students', parseInt(id));
    
    if (student) {
      document.getElementById('returnStudentSelect').value = id;
      document.getElementById('returnStudentInfo').classList.remove('d-none');
      document.getElementById('selectedReturnStudentName').textContent = 
        `${student.name} (${student.group})`;
    }
    
    bootstrap.Modal.getInstance(document.getElementById('studentSearchModal')).hide();
  }
}

function setDefaultDates() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const dateString = `${year}-${month}-${day}T${hours}:${minutes}`;
  
  if (document.getElementById('loanDate')) {
    document.getElementById('loanDate').value = dateString;
  }
  if (document.getElementById('returnDate')) {
    document.getElementById('returnDate').value = dateString;
  }
  if (document.getElementById('consumptionDate')) {
    document.getElementById('consumptionDate').value = dateString;
  }
}