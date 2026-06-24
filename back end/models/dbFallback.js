import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbFilePath = path.join(__dirname, '..', 'data', 'db.json');

// Helper to ensure data dir exists and load database
function loadDb() {
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  if (!fs.existsSync(dbFilePath)) {
    fs.writeFileSync(dbFilePath, JSON.stringify({ users: [], products: [], orders: [] }, null, 2), 'utf-8');
  }

  try {
    const raw = fs.readFileSync(dbFilePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error("Failed to parse local JSON DB, returning empty state:", err.message);
    return { users: [], products: [], orders: [] };
  }
}

// Helper to save database to file
function saveDb(data) {
  try {
    fs.writeFileSync(dbFilePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error("Failed to write to local JSON DB:", err.message);
  }
}

// Evaluates a MongoDB-like query on a document
function matchQuery(doc, query) {
  if (!query || Object.keys(query).length === 0) return true;
  
  for (const key of Object.keys(query)) {
    if (key === '$or') {
      const clauses = query[key];
      if (!Array.isArray(clauses)) continue;
      const matchedOr = clauses.some(clause => matchQuery(doc, clause));
      if (!matchedOr) return false;
      continue;
    }
    
    const val = query[key];
    const docVal = doc[key];
    
    if (val && typeof val === 'object' && val.$regex !== undefined) {
      const options = val.$options || '';
      const regex = new RegExp(val.$regex, options);
      if (!regex.test(docVal || '')) return false;
    } else {
      const strVal = String(val);
      const strDocVal = String(docVal);
      if (strDocVal !== strVal) return false;
    }
  }
  return true;
}

// Wraps a document object to behave like a Mongoose document
function wrapDoc(collectionName, doc) {
  if (!doc) return null;
  
  // Mongoose models have _id and ID getters
  if (!doc._id) {
    doc._id = Math.random().toString(36).substr(2, 9);
  }
  
  const wrapped = Object.assign({}, doc);
  
  // Define non-enumerable properties
  Object.defineProperty(wrapped, 'save', {
    enumerable: false,
    value: async function() {
      const db = loadDb();
      const collection = db[collectionName] || [];
      const index = collection.findIndex(item => String(item._id) === String(this._id));
      
      const rawDoc = Object.assign({}, this);
      
      if (index !== -1) {
        collection[index] = rawDoc;
      } else {
        collection.push(rawDoc);
      }
      
      db[collectionName] = collection;
      saveDb(db);
      return wrapDoc(collectionName, rawDoc);
    }
  });

  return wrapped;
}

const localDb = {
  find: async (collectionName, query) => {
    const db = loadDb();
    const collection = db[collectionName] || [];
    return collection.filter(doc => matchQuery(doc, query)).map(doc => wrapDoc(collectionName, doc));
  },

  findOne: async (collectionName, query) => {
    const db = loadDb();
    const collection = db[collectionName] || [];
    const doc = collection.find(doc => matchQuery(doc, query));
    return doc ? wrapDoc(collectionName, doc) : null;
  },

  findById: async (collectionName, id) => {
    const db = loadDb();
    const collection = db[collectionName] || [];
    const doc = collection.find(doc => String(doc._id) === String(id));
    return doc ? wrapDoc(collectionName, doc) : null;
  },

  create: async (collectionName, data) => {
    const db = loadDb();
    const collection = db[collectionName] || [];
    
    // Auto-generate timestamps like Mongoose does
    const newDoc = Object.assign({
      _id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, data);
    
    collection.push(newDoc);
    db[collectionName] = collection;
    saveDb(db);
    return wrapDoc(collectionName, newDoc);
  },

  findByIdAndDelete: async (collectionName, id) => {
    const db = loadDb();
    const collection = db[collectionName] || [];
    const index = collection.findIndex(doc => String(doc._id) === String(id));
    if (index !== -1) {
      const deleted = collection.splice(index, 1)[0];
      db[collectionName] = collection;
      saveDb(db);
      return wrapDoc(collectionName, deleted);
    }
    return null;
  },

  countDocuments: async (collectionName, query) => {
    const db = loadDb();
    const collection = db[collectionName] || [];
    return collection.filter(doc => matchQuery(doc, query)).length;
  }
};

export default localDb;
