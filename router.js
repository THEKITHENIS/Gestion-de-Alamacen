import { loadDashboard } from './views/dashboard.js';
import { loadTools } from './views/tools.js';
import { loadLoans } from './views/loans.js';
import { loadStudents } from './views/students.js';
import { loadHistory } from './views/history.js';
import { loadProducts } from './views/products.js';
import { loadSuppliers } from './views/suppliers.js';
import { loadOrders } from './views/orders.js';

export function initRouter() {
  window.addEventListener('hashchange', handleRoute);
  handleRoute(); // Handle initial route
}

function handleRoute() {
  const hash = window.location.hash || '#/';
  const mainContent = document.getElementById('main-content');

  switch(hash) {
    case '#/':
      loadDashboard(mainContent);
      break;
    case '#/herramientas':
      loadTools(mainContent);
      break;
    case '#/prestamos':
      loadLoans(mainContent);
      break;
    case '#/alumnos':
      loadStudents(mainContent);
      break;
    case '#/historial':
      loadHistory(mainContent);
      break;
    case '#/productos':
      loadProducts(mainContent);
      break;
    case '#/proveedores':
      loadSuppliers(mainContent);
      break;
    case '#/pedidos':
      loadOrders(mainContent);
      break;
    default:
      mainContent.innerHTML = '<h2>Página no encontrada</h2>';
  }
}