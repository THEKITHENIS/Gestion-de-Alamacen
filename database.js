let db;

export async function initDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ToolsDB', 5);  

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Add new store for processed orders if upgrading from version 4
      if (event.oldVersion < 5) {
        const processedOrdersStore = db.createObjectStore('processedOrders', { 
          keyPath: 'id', 
          autoIncrement: true 
        });
        processedOrdersStore.createIndex('date', 'date', { unique: false });
      }

      // Create suppliers store if it doesn't exist
      if (!db.objectStoreNames.contains('suppliers')) {
        const suppliersStore = db.createObjectStore('suppliers', { keyPath: 'id', autoIncrement: true });
        suppliersStore.createIndex('taxId', 'taxId', { unique: true });
        suppliersStore.createIndex('name', 'name', { unique: false });
      }

      // Add supplierId field to products store if upgrading from version 2
      if (event.oldVersion < 3) {
        const productStore = db.objectStoreNames.contains('products') ? 
          event.target.transaction.objectStore('products') : 
          db.createObjectStore('products', { keyPath: 'id', autoIncrement: true });
        
        if (!productStore.indexNames.contains('supplierId')) {
          productStore.createIndex('supplierId', 'supplierId', { unique: false });
        }
      }

      // Existing stores
      if (!db.objectStoreNames.contains('tools')) {
        const toolsStore = db.createObjectStore('tools', { keyPath: 'barcode' });
        toolsStore.createIndex('name', 'name', { unique: false });
      }

      if (!db.objectStoreNames.contains('students')) {
        const studentsStore = db.createObjectStore('students', { keyPath: 'id' });
        studentsStore.createIndex('name', 'name', { unique: false });
      }

      if (!db.objectStoreNames.contains('loans')) {
        const loansStore = db.createObjectStore('loans', { keyPath: 'id', autoIncrement: true });
        loansStore.createIndex('toolBarcode', 'toolBarcode', { unique: false });
        loansStore.createIndex('studentId', 'studentId', { unique: false });
      }

      if (!db.objectStoreNames.contains('history')) {
        const historyStore = db.createObjectStore('history', { keyPath: 'id', autoIncrement: true });
        historyStore.createIndex('date', 'date', { unique: false });
      }

      // New stores for products
      if (!db.objectStoreNames.contains('products')) {
        const productsStore = db.createObjectStore('products', { keyPath: 'id', autoIncrement: true });
        productsStore.createIndex('name', 'name', { unique: false });
      }

      if (!db.objectStoreNames.contains('consumption')) {
        const consumptionStore = db.createObjectStore('consumption', { keyPath: 'id', autoIncrement: true });
        consumptionStore.createIndex('productId', 'productId', { unique: false });
        consumptionStore.createIndex('date', 'date', { unique: false });
      }
    };
  });
}

export function getDb() {
  return db;
}