import { getDb } from '../database.js';

export function loadStudents(container) {
  container.innerHTML = `
    <h2>Gestión de Alumnos</h2>
    <div class="row mb-4">
      <div class="col">
        <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#addStudentModal" title="Agregar Alumno">
          <i class="bi bi-plus-circle"></i>
        </button>
        <button class="btn btn-secondary" id="printAllStudents" title="Imprimir Todos los Alumnos">
          <i class="bi bi-printer"></i>
        </button>
        <button class="btn btn-success" id="exportStudents" title="Exportar a Excel">
          <i class="bi bi-file-earmark-excel"></i>
        </button>
        <button class="btn btn-danger" id="importStudents" title="Importar desde Excel">
          <i class="bi bi-file-earmark-arrow-up"></i>
        </button>
        <input type="file" id="importFile" accept=".xlsx,.xls" style="display: none">
      </div>
      <div class="col">
        <input type="text" class="form-control" id="studentSearch" placeholder="Buscar alumno...">
      </div>
    </div>

    <div id="studentsList">
      <!-- Los alumnos se cargarán aquí -->
    </div>

    <!-- Modal para agregar alumno -->
    <div class="modal fade" id="addStudentModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Agregar Nuevo Alumno</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="addStudentForm">
              <div class="mb-3">
                <label class="form-label">Nombre</label>
                <input type="text" class="form-control" name="name" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Grupo</label>
                <input type="text" class="form-control" name="group" required>
              </div>
              <button type="submit" class="btn btn-primary">Guardar</button>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal para mostrar código de barras -->
    <div class="modal fade" id="barcodeModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Código de Barras del Alumno</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body text-center">
            <div id="barcodeContainer"></div>
            <p class="mt-2">ID: <span id="studentIdDisplay"></span></p>
            <button class="btn btn-primary mt-2" id="printBarcode">Imprimir</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal para mostrar resultados de importación -->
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

  loadStudentsList();
  setupStudentsEventListeners();
}

async function loadStudentsList() {
  const db = getDb();
  const transaction = db.transaction(['students'], 'readonly');
  const store = transaction.objectStore('students');
  const students = await getAll(store);

  const studentsList = document.getElementById('studentsList');
  studentsList.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Nombre</th>
          <th>Grupo</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        ${students.map(student => `
          <tr>
            <td>${student.id}</td>
            <td>${student.name}</td>
            <td>${student.group}</td>
            <td>
              <button class="btn btn-sm btn-primary show-barcode" data-id="${student.id}">
                Ver Código
              </button>
              <button class="btn btn-sm btn-danger delete-student" data-id="${student.id}">
                Eliminar
              </button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function setupStudentsEventListeners() {
  const form = document.getElementById('addStudentForm');
  form.addEventListener('submit', handleAddStudent);

  const searchInput = document.getElementById('studentSearch');
  searchInput.addEventListener('input', handleStudentSearch);

  const printAllButton = document.getElementById('printAllStudents');
  printAllButton.addEventListener('click', printAllVisibleStudents);

  document.getElementById('studentsList').addEventListener('click', async (e) => {
    if (e.target.classList.contains('delete-student')) {
      await handleDeleteStudent(e);
    } else if (e.target.classList.contains('show-barcode')) {
      const studentId = e.target.dataset.id;
      showBarcodeModal(studentId);
    }
  });

  document.getElementById('printBarcode')?.addEventListener('click', () => {
    const barcodeContainer = document.getElementById('barcodeContainer');
    const studentId = document.getElementById('studentIdDisplay').textContent;
    const student = {
      id: studentId,
      html: barcodeContainer.innerHTML
    };
    printBarcodes([student]);
  });

  const exportButton = document.getElementById('exportStudents');
  exportButton.addEventListener('click', exportVisibleStudents);

  const importButton = document.getElementById('importStudents');
  const importFile = document.getElementById('importFile');
  
  importButton.addEventListener('click', () => {
    importFile.click();
  });
  
  importFile.addEventListener('change', handleImport);
}

async function printAllVisibleStudents() {
  const visibleRows = Array.from(document.querySelectorAll('#studentsList tbody tr'))
    .filter(row => row.style.display !== 'none');
  
  if (visibleRows.length === 0) {
    alert('No hay alumnos visibles para imprimir');
    return;
  }

  const db = getDb();
  const transaction = db.transaction(['students'], 'readonly');
  const store = transaction.objectStore('students');
  const studentsData = [];

  await Promise.all(visibleRows.map(async (row) => {
    const studentId = row.querySelector('.show-barcode').dataset.id;
    const student = await new Promise(resolve => {
      const request = store.get(parseInt(studentId));
      request.onsuccess = () => resolve(request.result);
    });

    if (student) {
      const container = document.createElement('div');
      container.innerHTML = `
        <div class="barcode-item">
          <img src="https://ef.mendizabala.com/data/img/small-logocentro.png" 
               alt="Logo Centro" 
               style="width: 100px;">
          <svg id="barcode-${student.id}"></svg>
          <div class="student-info">
            <div>Alumno: ${student.name}</div>
            <div>Grupo: ${student.group}</div>
            <div>ID: ${student.id}</div>
          </div>
        </div>
      `;

      document.body.appendChild(container);
      JsBarcode(`#barcode-${student.id}`, student.id.toString(), {
        format: "CODE128",
        width: 1,
        height: 40,
        fontSize: 10,
        displayValue: true,
        margin: 2
      });

      studentsData.push({
        id: student.id,
        name: student.name,
        group: student.group,
        html: container.innerHTML
      });

      document.body.removeChild(container);
    }
  }));

  printBarcodes(studentsData);
}

function printBarcodes(studentsData) {
  const printWindow = window.open('', '_blank');
  const itemsPerPage = 40; 
  const totalPages = Math.ceil(studentsData.length / itemsPerPage);
  
  printWindow.document.write(`
    <html>
      <head>
        <title>Códigos de Barras - Alumnos</title>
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
          .student-info {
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
    const endIndex = Math.min((page + 1) * itemsPerPage, studentsData.length);
    
    for (let i = startIndex; i < endIndex; i++) {
      printWindow.document.write(studentsData[i].html);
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

async function handleAddStudent(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  
  const db = getDb();
  const transaction = db.transaction(['students'], 'readonly');
  const store = transaction.objectStore('students');
  const students = await getAll(store);
  
  const maxId = students.length > 0 
    ? Math.max(...students.map(s => s.id)) 
    : 99999;

  const newId = maxId + 1;

  const student = {
    id: newId,
    name: formData.get('name'),
    group: formData.get('group')
  };

  const writeTransaction = db.transaction(['students'], 'readwrite');
  const writeStore = writeTransaction.objectStore('students');
  
  try {
    await writeStore.add(student);
    loadStudentsList();
    event.target.reset();
    bootstrap.Modal.getInstance(document.getElementById('addStudentModal')).hide();
    
    showBarcodeModal(newId);
  } catch (error) {
    alert('Error al guardar el alumno: ' + error.message);
  }
}

async function showBarcodeModal(studentId) {
  const db = getDb();
  const transaction = db.transaction(['students'], 'readonly');
  const store = transaction.objectStore('students');
  const student = await new Promise(resolve => {
    const request = store.get(parseInt(studentId));
    request.onsuccess = () => resolve(request.result);
  });

  if (student) {
    const modal = new bootstrap.Modal(document.getElementById('barcodeModal'));
    const container = document.getElementById('barcodeContainer');
    const idDisplay = document.getElementById('studentIdDisplay');
    
    container.innerHTML = `
      <div class="text-center mb-3">
        <img src="https://ef.mendizabala.com/data/img/small-logocentro.png" 
             alt="Logo Centro" 
             style="max-width: 200px; margin-bottom: 15px;">
        <div class="mb-2">
          <strong>Alumno:</strong> ${student.name}<br>
          <strong>Grupo:</strong> ${student.group}
        </div>
        <svg id="barcode"></svg>
      </div>
    `;

    JsBarcode("#barcode", studentId.toString(), {
      format: "CODE128",
      width: 2,
      height: 100,
      displayValue: true
    });
    
    idDisplay.textContent = studentId;
    modal.show();
  }
}

function handleStudentSearch(event) {
  const searchTerm = event.target.value.toLowerCase();
  const rows = document.querySelectorAll('#studentsList tbody tr');
  
  rows.forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(searchTerm) ? '' : 'none';
  });
}

async function handleDeleteStudent(event) {
  const id = parseInt(event.target.dataset.id);
  if (confirm('¿Está seguro de eliminar este alumno?')) {
    const db = getDb();
    const transaction = db.transaction(['students'], 'readwrite');
    const store = transaction.objectStore('students');
    await store.delete(id);
    loadStudentsList();
  }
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

async function exportVisibleStudents() {
  const visibleRows = Array.from(document.querySelectorAll('#studentsList tbody tr'))
    .filter(row => row.style.display !== 'none');
  
  if (visibleRows.length === 0) {
    alert('No hay alumnos visibles para exportar');
    return;
  }

  const db = getDb();
  const transaction = db.transaction(['students'], 'readonly');
  const store = transaction.objectStore('students');
  const studentsData = [];

  await Promise.all(visibleRows.map(async (row) => {
    const studentId = parseInt(row.querySelector('.show-barcode').dataset.id);
    const student = await new Promise(resolve => {
      const request = store.get(studentId);
      request.onsuccess = () => resolve(request.result);
    });
    
    if (student) {
      studentsData.push({
        'ID': student.id,
        'Nombre': student.name,
        'Grupo': student.group
      });
    }
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(studentsData);
  XLSX.utils.book_append_sheet(wb, ws, "Alumnos");
  
  const date = new Date().toISOString().split('T')[0];
  const fileName = `alumnos_${date}.xlsx`;
  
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
      const students = XLSX.utils.sheet_to_json(firstSheet);

      const results = await importStudents(students);
      showImportResults(results);
      
      loadStudentsList();
      event.target.value = '';
    } catch (error) {
      alert('Error al procesar el archivo: ' + error.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

async function importStudents(students) {
  const db = getDb();
  const results = {
    successful: [],
    failed: [],
    skipped: []
  };

  // Get all existing student IDs
  const transaction = db.transaction(['students'], 'readonly');
  const store = transaction.objectStore('students');
  const existingStudents = await getAll(store);
  const existingIds = new Set(existingStudents.map(s => s.id));

  for (const student of students) {
    try {
      if (!student['Nombre'] || !student['Grupo']) {
        throw new Error('Faltan campos requeridos (Nombre o Grupo)');
      }

      // Check if ID exists
      const id = student['ID'] ? parseInt(student['ID']) : await generateNewStudentId();
      
      if (existingIds.has(id)) {
        results.skipped.push({
          student: {
            name: student['Nombre'],
            id: id
          },
          reason: 'Ya existe un alumno con este ID'
        });
        continue;
      }

      const newStudent = {
        id: id,
        name: student['Nombre'],
        group: student['Grupo']
      };

      const writeTransaction = db.transaction(['students'], 'readwrite');
      const writeStore = writeTransaction.objectStore('students');
      await writeStore.add(newStudent);
      results.successful.push(newStudent);

    } catch (error) {
      results.failed.push({
        student,
        reason: error.message
      });
    }
  }

  return results;
}

async function generateNewStudentId() {
  const db = getDb();
  const transaction = db.transaction(['students'], 'readonly');
  const store = transaction.objectStore('students');
  const students = await getAll(store);
  
  const maxId = students.length > 0 
    ? Math.max(...students.map(s => s.id)) 
    : 99999;
  
  return maxId + 1;
}

function showImportResults(results) {
  const resultsDiv = document.getElementById('importResults');
  resultsDiv.innerHTML = `
    <div class="mb-3">
      <h6>Resumen de importación:</h6>
      <p>
        Alumnos importados exitosamente: ${results.successful.length}<br>
        Alumnos omitidos (duplicados): ${results.skipped.length}<br>
        Errores: ${results.failed.length}
      </p>
    </div>

    ${results.successful.length > 0 ? `
      <div class="mb-3">
        <h6 class="text-success">Importaciones exitosas:</h6>
        <ul class="list-group">
          ${results.successful.map(student => `
            <li class="list-group-item">
              ${student.name} - ${student.group} (ID: ${student.id})
            </li>
          `).join('')}
        </ul>
      </div>
    ` : ''}

    ${results.skipped.length > 0 ? `
      <div class="mb-3">
        <h6 class="text-warning">Alumnos omitidos (duplicados):</h6>
        <ul class="list-group">
          ${results.skipped.map(item => `
            <li class="list-group-item">
              ${item.student.name} - ID: ${item.student.id}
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
              ${item.student['Nombre'] || 'Sin nombre'} - ${item.reason}
            </li>
          `).join('')}
        </ul>
      </div>
    ` : ''}
  `;

  const modal = new bootstrap.Modal(document.getElementById('importResultsModal'));
  modal.show();
}