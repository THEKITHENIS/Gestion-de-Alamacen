export function setupEventListeners() {
  // Manejar eventos globales de la aplicación aquí
  window.addEventListener('error', handleError);
}

function handleError(error) {
  console.error('Application Error:', error);
  alert('Ha ocurrido un error en la aplicación. Por favor, intente nuevamente.');
}