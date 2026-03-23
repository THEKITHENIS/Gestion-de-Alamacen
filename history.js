import { getDb } from '../database.js';

export async function loadHistory(container) {
  container.innerHTML = `
    <h2>Historial de Movimientos</h2>
    <div class="row mb-4">
      <div class="col">
        <input type="text" class="form-control" id="historySearch" placeholder="Buscar en historial...">
      </div>
    </div>

    <div id="historyList" class="table-responsive">
      <!-- El historial se cargará aquí -->
    </div>
  `;

  await loadHistoryList();
  setupHistoryEventListeners();
}

async function loadHistoryList() {
  const db = getDb();
  const transaction = db.transaction(['history', 'students', 'tools', 'products'], 'readonly');
  const historyStore = transaction.objectStore('history');
  const studentsStore = transaction.objectStore('students');
  const toolsStore = transaction.objectStore('tools');
  const productsStore = transaction.objectStore('products');

  const history = await getAll(historyStore);
  const students = await getAll(studentsStore);
  const tools = await getAll(toolsStore);
  const products = await getAll(productsStore);

  const studentsMap = new Map(students.map(s => [s.id, s]));
  const toolsMap = new Map(tools.map(t => [t.barcode, t]));
  const productsMap = new Map(products.map(p => [p.id, p]));

  const historyList = document.getElementById('historyList');
  historyList.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>Fecha</th>
          <th>Tipo</th>
          <th>Item</th>
          <th>Alumno</th>
          <th>Grupo</th>
          <th>Detalles</th>
        </tr>
      </thead>
      <tbody>
        ${history.sort((a, b) => new Date(b.date) - new Date(a.date)).map(item => {
          const student = studentsMap.get(item.studentId);
          const returnStudent = item.returnedById ? studentsMap.get(item.returnedById) : null;
          
          let itemDetails;
          let typeText;
          let typeClass;
          let details = '';

          switch(item.type) {
            case 'loan':
              itemDetails = toolsMap.get(item.toolBarcode)?.name || 'Desconocida';
              typeText = 'Préstamo';
              typeClass = 'bg-primary';
              break;
            case 'return':
              itemDetails = toolsMap.get(item.toolBarcode)?.name || 'Desconocida';
              typeText = 'Devolución';
              typeClass = 'bg-success';
              details = returnStudent ? `Devuelto por: ${returnStudent.name}` : '';
              break;
            case 'consumption':
              const product = productsMap.get(item.productId);
              itemDetails = product?.name || 'Desconocido';
              typeText = 'Consumo';
              typeClass = 'bg-warning text-dark';
              details = `Cantidad: ${item.quantity} ${product?.unit || ''}, Coste: ${item.cost.toFixed(2)}€`;
              break;
          }

          return `
            <tr>
              <td>${new Date(item.date).toLocaleString()}</td>
              <td>
                <span class="badge ${typeClass}">
                  ${typeText}
                </span>
              </td>
              <td>${itemDetails}</td>
              <td>${student?.name || 'Desconocido'}</td>
              <td>${student?.group || 'N/A'}</td>
              <td>${details}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}

function setupHistoryEventListeners() {
  const searchInput = document.getElementById('historySearch');
  searchInput.addEventListener('input', handleHistorySearch);
}

function handleHistorySearch(event) {
  const searchTerm = event.target.value.toLowerCase();
  const rows = document.querySelectorAll('#historyList tbody tr');
  
  rows.forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(searchTerm) ? '' : 'none';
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