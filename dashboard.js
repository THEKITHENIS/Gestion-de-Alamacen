import { getDb } from '../database.js';

async function getDashboardStats() {
  const db = getDb();
  const totalTools = await countStore('tools');
  const activeLoans = await countActiveLoans();
  const { yearlyConsumption, monthlyConsumption, lowStockProducts } = await getProductStats();
  const groupConsumption = await getGroupConsumption();
  const pendingOrders = await getPendingOrdersCount();
  
  return {
    totalTools,
    activeLoan: activeLoans,
    available: totalTools - activeLoans,
    activeStudents: await countStore('students'),
    yearlyConsumption,
    monthlyConsumption,
    lowStockProducts,
    groupConsumption,
    pendingOrders
  };
}

// Add new function to get pending orders count
async function getPendingOrdersCount() {
  const db = getDb();
  const transaction = db.transaction(['products'], 'readonly');
  const productsStore = transaction.objectStore('products');
  const products = await getAll(productsStore);
  
  return products.filter(p => p.stock <= p.minStock).length;
}

// Add new function to get group consumption data
async function getGroupConsumption() {
  const db = getDb();
  const transaction = db.transaction(['history', 'students'], 'readonly');
  const historyStore = transaction.objectStore('history');
  const studentsStore = transaction.objectStore('students');

  const history = await getAll(historyStore);
  const students = await getAll(studentsStore);
  const studentsMap = new Map(students.map(s => [s.id, s]));

  // Calculate consumption by group
  const groupConsumption = new Map();
  
  history
    .filter(record => record.type === 'consumption')
    .forEach(record => {
      const student = studentsMap.get(record.studentId);
      if (student) {
        const group = student.group || 'Sin Grupo';
        const currentAmount = groupConsumption.get(group) || 0;
        groupConsumption.set(group, currentAmount + record.cost);
      }
    });

  // Convert to array and sort by consumption
  return Array.from(groupConsumption.entries())
    .map(([group, amount]) => ({ group, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export async function loadDashboard(container) {
  const stats = await getDashboardStats();
  
  container.innerHTML = `
    <h2>Dashboard</h2>
    <div class="row">
      <div class="col-md-3">
        <div class="dashboard-card">
          <h3>Total Herramientas</h3>
          <div class="dashboard-stat">${stats.totalTools}</div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="dashboard-card">
          <h3>En Préstamo ${stats.activeLoan > 0 ? `
            <button class="btn btn-link btn-sm p-0" data-bs-toggle="modal" data-bs-target="#activeLoansModal" title="Ver préstamos activos">
              <i class="bi bi-eye"></i>
            </button>` : ''}</h3>
          <div class="dashboard-stat">${stats.activeLoan}</div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="dashboard-card">
          <h3>Disponibles</h3>
          <div class="dashboard-stat">${stats.available}</div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="dashboard-card ${stats.pendingOrders > 0 ? 'bg-warning' : ''}" 
             ${stats.pendingOrders > 0 ? 'style="cursor: pointer;"' : ''}
             ${stats.pendingOrders > 0 ? 'onclick="window.location.href=\'#/pedidos\'"' : ''}>
          <h3>Pedidos Pendientes ${stats.pendingOrders > 0 ? 
            '<i class="bi bi-exclamation-triangle-fill text-danger"></i>' : ''}</h3>
          <div class="dashboard-stat">
            ${stats.pendingOrders}
            ${stats.pendingOrders > 0 ? 
              `<small class="d-block text-danger">¡Atención! Hay productos que requieren pedido</small>` : 
              '<small class="d-block text-success">No hay pedidos pendientes</small>'}
          </div>
        </div>
      </div>
    </div>
    <div class="row mt-4">
      <div class="col-md-6">
        <div class="dashboard-card">
          <div class="row">
            <div class="col-md-6">
              <h3>Consumo de Productos</h3>
              <div class="consumption-stats">
                <p>Consumo Anual: <strong style="color: #007bff">${stats.yearlyConsumption.toFixed(2)} €</strong></p>
                <p>Consumo Este Mes: <strong style="color: #28a745">${stats.monthlyConsumption.toFixed(2)} €</strong></p>
                <p>Productos en Stock Bajo: <strong style="color: ${stats.lowStockProducts > 0 ? '#dc3545' : '#28a745'}">${stats.lowStockProducts}</strong></p>
              </div>
            </div>
            <div class="col-md-6">
              <h4 class="text-center">Consumo por Grupo</h4>
              <canvas id="groupConsumptionChart"></canvas>
            </div>
          </div>
        </div>
      </div>
      <div class="col-md-6">
        <div class="dashboard-card">
          <h3>Préstamos Recientes</h3>
          <div id="recent-loans">
            ${await getRecentLoansHTML()}
          </div>
        </div>
      </div>
    </div>
    <div class="row mt-4">
      <div class="col-md-12">
        <div class="dashboard-card">
          <h3>Gráfica de Consumo</h3>
          <div class="row mb-3">
            <div class="col-md-3">
              <select class="form-select" id="consumptionPeriod">
                <option value="day">Hoy</option>
                <option value="month">Este Mes</option>
                <option value="year">Este Año</option>
                <option value="custom">Personalizado</option>
              </select>
            </div>
            <div class="col-md-7" id="dateRangeContainer" style="display: none;">
              <div class="row">
                <div class="col-md-5">
                  <input type="date" class="form-control" id="startDate">
                </div>
                <div class="col-md-5">
                  <input type="date" class="form-control" id="endDate">
                </div>
                <div class="col-md-2">
                  <button class="btn btn-primary" id="updateDateRange">Actualizar</button>
                </div>
              </div>
            </div>
            <div class="col-md-2 text-end">
              <button class="btn btn-success" id="exportConsumptionData" title="Exportar a Excel">
                <i class="bi bi-file-earmark-excel"></i>
              </button>
            </div>
          </div>
          <canvas id="consumptionChart"></canvas>
        </div>
      </div>
    </div>

    <!-- Modal para mostrar préstamos activos -->
    <div class="modal fade" id="activeLoansModal" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Herramientas No Devueltas</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            ${await getActiveLoansHTML()}
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary" id="exportActiveLoans">
              <i class="bi bi-file-earmark-excel"></i> Exportar
            </button>
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
          </div>
        </div>
      </div>
    </div>
  `;

  setupConsumptionChart();
  setupGroupConsumptionChart(stats.groupConsumption);
  setupActiveLoansListeners();
}

async function getActiveLoansHTML() {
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

  const activeLoans = loans.filter(loan => !loan.returned);

  if (activeLoans.length === 0) {
    return '<p class="text-center">No hay herramientas pendientes de devolución</p>';
  }

  return `
    <div class="table-responsive">
      <table class="table table-hover">
        <thead>
          <tr>
            <th>Herramienta</th>
            <th>Código</th>
            <th>Ubicación</th>
            <th>Alumno</th>
            <th>Grupo</th>
            <th>Fecha Préstamo</th>
            <th>Días Transcurridos</th>
          </tr>
        </thead>
        <tbody>
          ${activeLoans.map(loan => {
            const tool = toolsMap.get(loan.toolBarcode);
            const student = studentsMap.get(loan.studentId);
            const daysElapsed = Math.floor((new Date() - new Date(loan.date)) / (1000 * 60 * 60 * 24));
            
            return `
              <tr class="${daysElapsed > 30 ? 'table-danger' : daysElapsed > 15 ? 'table-warning' : ''}">
                <td>${tool?.name || 'Desconocida'}</td>
                <td>${loan.toolBarcode}</td>
                <td>${tool?.location || 'No especificada'}</td>
                <td>${student?.name || 'Desconocido'}</td>
                <td>${student?.group || 'N/A'}</td>
                <td>${new Date(loan.date).toLocaleDateString()}</td>
                <td>${daysElapsed}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function setupActiveLoansListeners() {
  const exportButton = document.getElementById('exportActiveLoans');
  if (exportButton) {
    exportButton.addEventListener('click', exportActiveLoans);
  }
}

async function exportActiveLoans() {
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

  const activeLoans = loans.filter(loan => !loan.returned);

  const exportData = activeLoans.map(loan => {
    const tool = toolsMap.get(loan.toolBarcode);
    const student = studentsMap.get(loan.studentId);
    const daysElapsed = Math.floor((new Date() - new Date(loan.date)) / (1000 * 60 * 60 * 24));

    return {
      'Herramienta': tool?.name || 'Desconocida',
      'Código': loan.toolBarcode,
      'Ubicación': tool?.location || 'No especificada',
      'Alumno': student?.name || 'Desconocido',
      'Grupo': student?.group || 'N/A',
      'Fecha Préstamo': new Date(loan.date).toLocaleDateString(),
      'Días Transcurridos': daysElapsed
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  XLSX.utils.book_append_sheet(wb, ws, "Préstamos Activos");
  
  const date = new Date().toISOString().split('T')[0];
  const fileName = `prestamos_activos_${date}.xlsx`;
  
  XLSX.writeFile(wb, fileName);
}

async function setupConsumptionChart() {
  const select = document.getElementById('consumptionPeriod');
  const dateRangeContainer = document.getElementById('dateRangeContainer');
  const startDateInput = document.getElementById('startDate');
  const endDateInput = document.getElementById('endDate');
  const updateButton = document.getElementById('updateDateRange');
  const exportButton = document.getElementById('exportConsumptionData');

  const today = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(today.getDate() - 30);
  
  startDateInput.value = thirtyDaysAgo.toISOString().split('T')[0];
  endDateInput.value = today.toISOString().split('T')[0];

  select.addEventListener('change', () => {
    if (select.value === 'custom') {
      dateRangeContainer.style.display = 'block';
    } else {
      dateRangeContainer.style.display = 'none';
      updateChart();
    }
  });

  updateButton.addEventListener('click', updateChart);
  exportButton.addEventListener('click', exportConsumptionData);
  await updateChart();
}

async function updateChart() {
  const period = document.getElementById('consumptionPeriod').value;
  const startDate = document.getElementById('startDate').value;
  const endDate = document.getElementById('endDate').value;
  const data = await getConsumptionData(period, startDate, endDate);
  
  const ctx = document.getElementById('consumptionChart').getContext('2d');
  
  if (window.consumptionChart instanceof Chart) {
    window.consumptionChart.destroy();
  }

  window.consumptionChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [{
        label: 'Consumo (€)',
        data: data.values,
        backgroundColor: 'rgba(0, 123, 255, 0.5)',
        borderColor: 'rgba(0, 123, 255, 1)',
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return value + ' €';
            }
          }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.parsed.y.toFixed(2) + ' €';
            }
          }
        }
      }
    }
  });
}

async function getConsumptionData(period, startDate, endDate) {
  const db = getDb();
  const transaction = db.transaction(['history'], 'readonly');
  const historyStore = transaction.objectStore('history');
  const history = await getAll(historyStore);
  
  const consumptionRecords = history.filter(record => record.type === 'consumption');
  const now = new Date();
  let labels = [];
  let values = [];

  switch (period) {
    case 'custom': {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999); 

      const daysDiff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
      const dailyData = new Array(daysDiff + 1).fill(0);

      consumptionRecords.forEach(record => {
        const date = new Date(record.date);
        if (date >= start && date <= end) {
          const dayIndex = Math.floor((date - start) / (1000 * 60 * 60 * 24));
          dailyData[dayIndex] += record.cost;
        }
      });

      for (let i = 0; i <= daysDiff; i++) {
        const currentDate = new Date(start);
        currentDate.setDate(start.getDate() + i);
        labels.push(currentDate.toLocaleDateString());
        values.push(dailyData[i]);
      }
      break;
    }

    case 'day':
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const hourlyData = new Array(24).fill(0);
      
      consumptionRecords.forEach(record => {
        const date = new Date(record.date);
        if (date >= today) {
          hourlyData[date.getHours()] += record.cost;
        }
      });

      for (let i = 0; i < 24; i++) {
        labels.push(i.toString().padStart(2, '0') + ':00');
        values.push(hourlyData[i]);
      }
      break;

    case 'month':
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const daysInMonth = lastDay.getDate();
      const dailyData = new Array(daysInMonth).fill(0);

      consumptionRecords.forEach(record => {
        const date = new Date(record.date);
        if (date >= firstDay && date <= lastDay) {
          dailyData[date.getDate() - 1] += record.cost;
        }
      });

      for (let i = 0; i < daysInMonth; i++) {
        labels.push((i + 1).toString());
        values.push(dailyData[i]);
      }
      break;

    case 'year':
      const monthlyData = new Array(12).fill(0);
      const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 
                         'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

      consumptionRecords.forEach(record => {
        const date = new Date(record.date);
        if (date.getFullYear() === now.getFullYear()) {
          monthlyData[date.getMonth()] += record.cost;
        }
      });

      labels.push(...monthNames);
      values.push(...monthlyData);
      break;
  }

  return { labels, values };
}

async function exportConsumptionData() {
  const period = document.getElementById('consumptionPeriod').value;
  const startDate = document.getElementById('startDate').value;
  const endDate = document.getElementById('endDate').value;
  const data = await getConsumptionData(period, startDate, endDate);

  const exportData = data.labels.map((label, index) => ({
    'Fecha': label,
    'Consumo (€)': data.values[index].toFixed(2)
  }));

  // Create workbook
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);

  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, "Consumo");

  // Generate filename with current date and period
  const now = new Date().toISOString().split('T')[0];
  let periodText;
  switch (period) {
    case 'day':
      periodText = 'diario';
      break;
    case 'month':
      periodText = 'mensual';
      break;
    case 'year':
      periodText = 'anual';
      break;
    case 'custom':
      periodText = `${startDate}_a_${endDate}`;
      break;
  }
  
  const fileName = `consumo_${periodText}_${now}.xlsx`;
  
  // Save file
  XLSX.writeFile(wb, fileName);
}

function setupGroupConsumptionChart(groupConsumption) {
  const ctx = document.getElementById('groupConsumptionChart').getContext('2d');
  
  // Get top 5 groups by consumption
  const topGroups = groupConsumption.slice(0, 5);
  
  // Calculate others if there are more groups
  let othersAmount = 0;
  if (groupConsumption.length > 5) {
    othersAmount = groupConsumption
      .slice(5)
      .reduce((sum, item) => sum + item.amount, 0);
  }

  // Prepare data for the chart
  const data = {
    labels: [
      ...topGroups.map(item => item.group),
      ...(othersAmount > 0 ? ['Otros'] : [])
    ],
    datasets: [{
      data: [
        ...topGroups.map(item => item.amount),
        ...(othersAmount > 0 ? [othersAmount] : [])
      ],
      backgroundColor: [
        '#FF6384',
        '#36A2EB',
        '#FFCE56',
        '#4BC0C0',
        '#9966FF',
        '#C9CBCF'
      ]
    }]
  };

  new Chart(ctx, {
    type: 'pie',
    data: data,
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'right',
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.raw;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = ((value / total) * 100).toFixed(1);
              return `${context.label}: ${value.toFixed(2)}€ (${percentage}%)`;
            }
          }
        }
      }
    }
  });
}

async function getRecentLoansHTML() {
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

  const recentLoans = loans
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  if (recentLoans.length === 0) {
    return '<p class="text-muted">No hay préstamos recientes</p>';
  }

  return `
    <div class="table-responsive">
      <table class="table table-hover">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Herramienta</th>
            <th>Alumno</th>
            <th>Grupo</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          ${recentLoans.map(loan => {
            const student = studentsMap.get(loan.studentId);
            return `
              <tr>
                <td>${new Date(loan.date).toLocaleString()}</td>
                <td>${toolsMap.get(loan.toolBarcode)?.name || 'Desconocida'}</td>
                <td>${student?.name || 'Desconocido'}</td>
                <td>${student?.group || 'N/A'}</td>
                <td>
                  <span class="badge ${loan.returned ? 'bg-success' : 'bg-primary'}">
                    ${loan.returned ? 'Devuelto' : 'En préstamo'}
                  </span>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function countStore(storeName) {
  return new Promise((resolve) => {
    const transaction = getDb().transaction(storeName, 'readonly');
    const store = transaction.objectStore(storeName);
    const countRequest = store.count();
    countRequest.onsuccess = () => resolve(countRequest.result);
  });
}

async function countActiveLoans() {
  const db = getDb();
  const transaction = db.transaction(['loans'], 'readonly');
  const store = transaction.objectStore('loans');
  
  return new Promise((resolve) => {
    const items = [];
    const request = store.openCursor();
    
    request.onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        if (!cursor.value.returned) {
          items.push(cursor.value);
        }
        cursor.continue();
      } else {
        resolve(items.length);
      }
    };
  });
}

async function getProductStats() {
  const db = getDb();
  const transaction = db.transaction(['products', 'consumption', 'history'], 'readonly');
  const productsStore = transaction.objectStore('products');
  const historyStore = transaction.objectStore('history');

  const products = await getAll(productsStore);
  const history = await getAll(historyStore);

  // Calculate yearly consumption
  const now = new Date();
  const firstDayOfYear = new Date(now.getFullYear(), 0, 1);
  const yearlyConsumption = history
    .filter(record => 
      record.type === 'consumption' && 
      new Date(record.date) >= firstDayOfYear
    )
    .reduce((total, record) => total + record.cost, 0);

  // Calculate monthly consumption
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthlyConsumption = history
    .filter(record => 
      record.type === 'consumption' && 
      new Date(record.date) >= firstDayOfMonth
    )
    .reduce((total, record) => total + record.cost, 0);

  const lowStockProducts = products.filter(p => p.stock <= p.minStock).length;

  return { yearlyConsumption, monthlyConsumption, lowStockProducts };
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