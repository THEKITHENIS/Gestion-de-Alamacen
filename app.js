import { initRouter } from './router.js';
import { initDatabase } from './database.js';
import { setupEventListeners } from './events.js';

async function initApp() {
  await initDatabase();
  initRouter();
  setupEventListeners();
}

document.addEventListener('DOMContentLoaded', initApp);