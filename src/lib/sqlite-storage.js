import initSqlJs from 'sql.js';
import { v4 as uuidv4 } from 'uuid';

// Use IndexedDB to store the SQLite database file
import { openDB } from 'idb';

/**
 * SqliteStorage provides a browser-compatible SQLite implementation for Atomspace persistence
 * using sql.js (WebAssembly SQLite) with IndexedDB for file storage
 */
export class SqliteStorage {
  constructor() {
    this.db = null;
    this.SQL = null;
    this.initialized = false;
    this.dbName = 'opencog-atomspace';
  }

  /**
   * Initialize the SQLite database
   */
  async initialize() {
    if (this.initialized) return;

    try {
      console.log('Initializing SQLite storage...');
      
      // Initialize sql.js
      this.SQL = await initSqlJs({
        // Use a direct path to the wasm file with a stable version
        locateFile: file => `/node_modules/sql.js/dist/${file}`
      });
      
      // Open/create IndexedDB to store the SQLite database file
      this.idb = await openDB('atomspace-sqlite', 1, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('sqlite-data')) {
            db.createObjectStore('sqlite-data');
          }
        }
      });

      // Try to load existing database from IndexedDB
      const dbData = await this.idb.get('sqlite-data', 'database');
      
      if (dbData) {
        // Load existing database
        this.db = new this.SQL.Database(dbData);
        console.log('Loaded existing SQLite database from IndexedDB');
      } else {
        // Create a new database
        this.db = new this.SQL.Database();
        console.log('Created new SQLite database');
        
        // Create the schema
        this._createSchema();
        
        // Save the initial database
        await this._persistDatabase();
      }

      this.initialized = true;
      console.log('SQLite storage initialized successfully');
    } catch (error) {
      console.error('Error initializing SQLite storage:', error);
      throw error;
    }
  }

  /**
   * Create the database schema
   * @private
   */
  _createSchema() {
    try {
      // Create atoms table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS atoms (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          truth_value_strength REAL DEFAULT 1.0,
          truth_value_confidence REAL DEFAULT 1.0,
          attention_value REAL DEFAULT 0.0
        )
      `);

      // Create nodes table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS nodes (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          FOREIGN KEY (id) REFERENCES atoms(id) ON DELETE CASCADE
        )
      `);

      // Create links table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS links (
          id TEXT PRIMARY KEY,
          FOREIGN KEY (id) REFERENCES atoms(id) ON DELETE CASCADE
        )
      `);

      // Create outgoing_set table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS outgoing_set (
          id TEXT PRIMARY KEY,
          link_id TEXT NOT NULL,
          atom_id TEXT NOT NULL,
          position INTEGER NOT NULL,
          FOREIGN KEY (link_id) REFERENCES links(id) ON DELETE CASCADE,
          FOREIGN KEY (atom_id) REFERENCES atoms(id) ON DELETE CASCADE,
          UNIQUE(link_id, position)
        )
      `);
      
      // Create indexes
      this.db.run('CREATE INDEX IF NOT EXISTS idx_atoms_type ON atoms(type)');
      this.db.run('CREATE INDEX IF NOT EXISTS idx_nodes_name ON nodes(name)');
      this.db.run('CREATE INDEX IF NOT EXISTS idx_outgoing_link_id ON outgoing_set(link_id)');
      this.db.run('CREATE INDEX IF NOT EXISTS idx_outgoing_atom_id ON outgoing_set(atom_id)');
      
      console.log('SQLite schema created successfully');
    } catch (error) {
      console.error('Error creating SQLite schema:', error);
      throw error;
    }
  }

  /**
   * Save the SQLite database to IndexedDB
   * @private
   */
  async _persistDatabase() {
    try {
      if (!this.db) return;
      
      // Export the database to a Uint8Array
      const data = this.db.export();
      
      // Save to IndexedDB
      await this.idb.put('sqlite-data', data, 'database');
      
      console.log('SQLite database persisted to IndexedDB');
    } catch (error) {
      console.error('Error persisting SQLite database:', error);
    }
  }

  /**
   * Save an atom to the database
   * @param {Object} atom - The atom to save
   * @returns {Promise} - The saved atom
   */
  async saveAtom(atom) {
    try {
      await this.initialize();
      
      const isNode = atom.constructor.name === 'Node';
      
      // Begin transaction
      this.db.exec('BEGIN TRANSACTION');
      
      try {
        // First, save the base atom data
        this.db.run(
          `INSERT OR REPLACE INTO atoms 
           (id, type, truth_value_strength, truth_value_confidence, attention_value)
           VALUES (?, ?, ?, ?, ?)`,
          [
            atom.id, 
            atom.type, 
            atom.truthValue.strength, 
            atom.truthValue.confidence, 
            atom.attentionValue
          ]
        );

        // Then, save the node-specific or link-specific data
        if (isNode) {
          this.db.run(
            `INSERT OR REPLACE INTO nodes (id, name) VALUES (?, ?)`,
            [atom.id, atom.name]
          );
        } else {
          // It's a link
          this.db.run(
            `INSERT OR REPLACE INTO links (id) VALUES (?)`,
            [atom.id]
          );

          // Save the outgoing set
          if (atom.outgoingSet && atom.outgoingSet.length > 0) {
            // First delete existing outgoing set entries
            this.db.run(
              `DELETE FROM outgoing_set WHERE link_id = ?`,
              [atom.id]
            );

            // Then insert the current outgoing set
            for (let i = 0; i < atom.outgoingSet.length; i++) {
              const outAtom = atom.outgoingSet[i];
              this.db.run(
                `INSERT INTO outgoing_set (id, link_id, atom_id, position)
                 VALUES (?, ?, ?, ?)`,
                [uuidv4(), atom.id, outAtom.id, i]
              );
            }
          }
        }
        
        // Commit transaction
        this.db.exec('COMMIT');
        
        // Persist the database
        await this._persistDatabase();
        
        return atom;
      } catch (error) {
        // Rollback on error
        this.db.exec('ROLLBACK');
        throw error;
      }
    } catch (error) {
      console.error('Error saving atom to SQLite:', error);
      throw error;
    }
  }

  /**
   * Load all atoms from the database
   * @returns {Promise<Object>} - Object with nodes and links arrays
   */
  async loadAllAtoms() {
    try {
      await this.initialize();
      
      // Get all atoms with their basic properties
      const atomsResult = this.db.exec('SELECT * FROM atoms');
      
      // Handle case when database is empty
      if (!atomsResult || atomsResult.length === 0) {
        return { nodes: [], links: [] };
      }
      
      const atomsData = this._convertResultToObjects(atomsResult[0]);
      
      // Get all nodes with their specific properties
      const nodesResult = this.db.exec('SELECT id, name FROM nodes');
      const nodesData = nodesResult.length > 0 
        ? this._convertResultToObjects(nodesResult[0]) 
        : [];
      
      // Get all links with their specific properties
      const linksResult = this.db.exec('SELECT id FROM links');
      const linksData = linksResult.length > 0 
        ? this._convertResultToObjects(linksResult[0]) 
        : [];
      
      // Get the outgoing sets for all links
      const outgoingResult = this.db.exec(`
        SELECT link_id, atom_id, position 
        FROM outgoing_set
        ORDER BY link_id, position
      `);
      
      const outgoingData = outgoingResult.length > 0 
        ? this._convertResultToObjects(outgoingResult[0]) 
        : [];
      
      // Create a map of node IDs to nodes
      const nodesMap = new Map();
      nodesData.forEach(nodeData => {
        const atomData = atomsData.find(a => a.id === nodeData.id);
        if (atomData) {
          nodesMap.set(nodeData.id, {
            id: nodeData.id,
            type: atomData.type,
            name: nodeData.name,
            truthValue: {
              strength: atomData.truth_value_strength,
              confidence: atomData.truth_value_confidence
            },
            attentionValue: atomData.attention_value
          });
        }
      });
      
      // Create a map of link IDs to their outgoing atom IDs in order
      const outgoingMap = new Map();
      outgoingData.forEach(entry => {
        if (!outgoingMap.has(entry.link_id)) {
          outgoingMap.set(entry.link_id, []);
        }
        outgoingMap.get(entry.link_id)[entry.position] = entry.atom_id;
      });
      
      // Create links referencing the node objects
      const links = [];
      linksData.forEach(linkData => {
        const atomData = atomsData.find(a => a.id === linkData.id);
        if (atomData) {
          const outgoingIds = outgoingMap.get(linkData.id) || [];
          links.push({
            id: linkData.id,
            type: atomData.type,
            outgoingSet: outgoingIds.map(id => nodesMap.get(id) || { id }),
            truthValue: {
              strength: atomData.truth_value_strength,
              confidence: atomData.truth_value_confidence
            },
            attentionValue: atomData.attention_value
          });
        }
      });
      
      return {
        nodes: Array.from(nodesMap.values()),
        links
      };
    } catch (error) {
      console.error('Error loading atoms from SQLite:', error);
      throw error;
    }
  }
  
  /**
   * Convert a sql.js result to an array of objects
   * @private
   */
  _convertResultToObjects(result) {
    const { columns, values } = result;
    return values.map(row => {
      const obj = {};
      columns.forEach((col, i) => {
        obj[col] = row[i];
      });
      return obj;
    });
  }

  /**
   * Delete an atom from the database
   * @param {string} id - The ID of the atom to delete
   * @returns {Promise<boolean>} - Whether the deletion was successful
   */
  async deleteAtom(id) {
    try {
      await this.initialize();
      
      // Deleting from atoms should cascade to nodes/links due to foreign key constraints
      this.db.run('DELETE FROM atoms WHERE id = ?', [id]);
      
      // Persist the database
      await this._persistDatabase();
      
      return true;
    } catch (error) {
      console.error('Error deleting atom from SQLite:', error);
      throw error;
    }
  }

  /**
   * Clear all atoms from the database
   * @returns {Promise<boolean>} - Whether the clear operation was successful
   */
  async clearAllAtoms() {
    try {
      await this.initialize();
      
      // Begin transaction
      this.db.exec('BEGIN TRANSACTION');
      
      try {
        // Clear tables in order to respect foreign key constraints
        this.db.exec('DELETE FROM outgoing_set');
        this.db.exec('DELETE FROM links');
        this.db.exec('DELETE FROM nodes');
        this.db.exec('DELETE FROM atoms');
        
        // Commit transaction
        this.db.exec('COMMIT');
        
        // Persist the empty database
        await this._persistDatabase();
        
        return true;
      } catch (error) {
        // Rollback on error
        this.db.exec('ROLLBACK');
        throw error;
      }
    } catch (error) {
      console.error('Error clearing atoms from SQLite:', error);
      throw error;
    }
  }
  
  /**
   * Export the database as a binary blob
   * @returns {Promise<Uint8Array>} - The database as a binary blob
   */
  async exportDatabase() {
    try {
      await this.initialize();
      return this.db.export();
    } catch (error) {
      console.error('Error exporting SQLite database:', error);
      throw error;
    }
  }
  
  /**
   * Import a database from a binary blob
   * @param {Uint8Array} data - The database binary data
   * @returns {Promise<boolean>} - Whether the import was successful
   */
  async importDatabase(data) {
    try {
      // Close existing database if any
      if (this.db) {
        this.db.close();
      }
      
      // Create a new database with the imported data
      this.db = new this.SQL.Database(data);
      
      // Persist the database
      await this._persistDatabase();
      
      return true;
    } catch (error) {
      console.error('Error importing SQLite database:', error);
      throw error;
    }
  }
  
  /**
   * Get statistics about the database
   * @returns {Promise<Object>} - Database statistics
   */
  async getStatistics() {
    try {
      await this.initialize();
      
      const stats = {};
      
      // Count total atoms
      const atomsResult = this.db.exec('SELECT COUNT(*) as count FROM atoms');
      if (atomsResult.length > 0) {
        stats.totalAtoms = this._convertResultToObjects(atomsResult[0])[0].count;
      }
      
      // Count nodes
      const nodesResult = this.db.exec('SELECT COUNT(*) as count FROM nodes');
      if (nodesResult.length > 0) {
        stats.totalNodes = this._convertResultToObjects(nodesResult[0])[0].count;
      }
      
      // Count links
      const linksResult = this.db.exec('SELECT COUNT(*) as count FROM links');
      if (linksResult.length > 0) {
        stats.totalLinks = this._convertResultToObjects(linksResult[0])[0].count;
      }
      
      // Get database size
      const dbSize = this.db.export().length;
      stats.databaseSizeBytes = dbSize;
      stats.databaseSizeKB = Math.round(dbSize / 1024 * 100) / 100;
      
      return stats;
    } catch (error) {
      console.error('Error getting SQLite statistics:', error);
      throw error;
    }
  }
}

// Create a singleton instance
export const sqliteStorage = new SqliteStorage();