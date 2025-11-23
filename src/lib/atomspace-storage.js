import { supabase, isSupabaseConfigured } from './supabase-client';
import { v4 as uuidv4 } from 'uuid';
import { sqliteStorage } from './sqlite-storage';

/**
 * AtomspaceStorage provides persistence for the Atomspace using Supabase
 * with SQLite and localStorage fallbacks
 */
export class AtomspaceStorage {
  constructor() {
    this.initialized = false;
    this.useSupabase = isSupabaseConfigured();
    this.useSqlite = true; // Always try to use SQLite as fallback
    this.useLocalStorage = true; // Always have localStorage as final fallback
    
    // Status flags
    this.supabaseStatus = this.useSupabase ? 'unknown' : 'disconnected';
    this.sqliteStatus = 'unknown'; // 'initialized', 'error', 'unknown'
  }

  /**
   * Initialize the storage connection
   */
  async initialize() {
    if (this.initialized) return;

    if (this.useSupabase) {
      try {
        // Check if the user is already authenticated
        const { data: authData } = await supabase.auth.getSession();
        
        if (authData.session) {
          // Already authenticated, test connection
          const { data, error } = await supabase.from('atoms').select('id').limit(1);
          if (error) {
            console.error('Error connecting to Supabase:', error);
            this.supabaseStatus = 'error';
            this.useSupabase = false;
          } else {
            this.supabaseStatus = 'connected';
          }
        } else {
          // Not authenticated and anonymous auth is disabled
          console.log('Not authenticated with Supabase and anonymous auth is disabled. Using local storage only.');
          this.supabaseStatus = 'disconnected';
          this.useSupabase = false;
        }
      } catch (err) {
        console.error('Failed to connect to Supabase:', err);
        this.supabaseStatus = 'error';
        this.useSupabase = false;
      }
    } else {
      console.log('Supabase not configured, using local storage only');
      this.supabaseStatus = 'disconnected';
    }
    
    // Initialize SQLite storage
    if (this.useSqlite) {
      try {
        await sqliteStorage.initialize();
        this.sqliteStatus = 'initialized';
      } catch (error) {
        console.error('Error initializing SQLite storage:', error);
        this.sqliteStatus = 'error';
        this.useSqlite = false;
      }
    }

    this.initialized = true;
    console.log(`Storage initialized: Supabase=${this.useSupabase}, SQLite=${this.useSqlite}, LocalStorage=${this.useLocalStorage}`);
  }

  /**
   * Get the current storage status
   * @returns {Object} - The storage status
   */
  getStatus() {
    return {
      supabase: this.supabaseStatus,
      sqlite: this.sqliteStatus,
      activeStorage: this.useSupabase ? 'supabase' : (this.useSqlite ? 'sqlite' : 'localStorage')
    };
  }

  /**
   * Save an atom to the database
   * @param {Object} atom - The atom to save
   * @returns {Promise} - The saved atom
   */
  async saveAtom(atom) {
    await this.initialize();

    // Try Supabase first if available
    if (this.useSupabase) {
      try {
        const result = await this._saveAtomToSupabase(atom);
        
        // Also save to SQLite for local backup
        if (this.useSqlite) {
          try {
            await sqliteStorage.saveAtom(atom);
          } catch (error) {
            console.warn('Failed to backup atom to SQLite:', error);
          }
        }
        
        return result;
      } catch (error) {
        console.error('Error saving atom to Supabase:', error);
        this.supabaseStatus = 'error';
        // Fall through to next storage option
      }
    }
    
    // Try SQLite next if available
    if (this.useSqlite) {
      try {
        return await sqliteStorage.saveAtom(atom);
      } catch (error) {
        console.error('Error saving atom to SQLite:', error);
        this.sqliteStatus = 'error';
        // Fall through to localStorage
      }
    }
    
    // Final fallback to localStorage
    return this._saveAtomToLocalStorage(atom);
  }

  /**
   * Load all atoms from the database
   * @returns {Promise<Object>} - Object with nodes and links arrays
   */
  async loadAllAtoms() {
    await this.initialize();

    // Try Supabase first if available
    if (this.useSupabase) {
      try {
        const result = await this._loadAtomsFromSupabase();
        this.supabaseStatus = 'connected';
        return result;
      } catch (error) {
        console.error('Error loading atoms from Supabase:', error);
        this.supabaseStatus = 'error';
        // Fall through to next storage option
      }
    }
    
    // Try SQLite next if available
    if (this.useSqlite) {
      try {
        const result = await sqliteStorage.loadAllAtoms();
        return result;
      } catch (error) {
        console.error('Error loading atoms from SQLite:', error);
        this.sqliteStatus = 'error';
        // Fall through to localStorage
      }
    }
    
    // Final fallback to localStorage
    return this._loadAtomsFromLocalStorage();
  }

  /**
   * Delete an atom from the database
   * @param {string} id - The ID of the atom to delete
   * @returns {Promise<boolean>} - Whether the deletion was successful
   */
  async deleteAtom(id) {
    await this.initialize();

    let success = true;
    
    // Delete from Supabase if available
    if (this.useSupabase) {
      try {
        await this._deleteAtomFromSupabase(id);
      } catch (error) {
        console.error('Error deleting atom from Supabase:', error);
        this.supabaseStatus = 'error';
        success = false;
      }
    }
    
    // Delete from SQLite if available
    if (this.useSqlite) {
      try {
        await sqliteStorage.deleteAtom(id);
      } catch (error) {
        console.error('Error deleting atom from SQLite:', error);
        this.sqliteStatus = 'error';
        success = false;
      }
    }
    
    // Always delete from localStorage
    const localSuccess = this._deleteAtomFromLocalStorage(id);
    
    return success && localSuccess;
  }

  /**
   * Clear all atoms from the database
   * @returns {Promise<boolean>} - Whether the clear operation was successful
   */
  async clearAllAtoms() {
    await this.initialize();

    let success = true;
    
    // Clear from Supabase if available
    if (this.useSupabase) {
      try {
        await this._clearAtomsFromSupabase();
      } catch (error) {
        console.error('Error clearing atoms from Supabase:', error);
        this.supabaseStatus = 'error';
        success = false;
      }
    }
    
    // Clear from SQLite if available
    if (this.useSqlite) {
      try {
        await sqliteStorage.clearAllAtoms();
      } catch (error) {
        console.error('Error clearing atoms from SQLite:', error);
        this.sqliteStatus = 'error';
        success = false;
      }
    }
    
    // Always clear localStorage
    localStorage.removeItem('atomspace_atoms');
    localStorage.removeItem('atomspace_nodes');
    localStorage.removeItem('atomspace_links');
    
    return success;
  }
  
  /**
   * Backup the Atomspace to SQLite
   * @returns {Promise<Object>} - Statistics about the backup
   */
  async backupToSqlite() {
    await this.initialize();
    
    if (!this.useSqlite) {
      throw new Error('SQLite storage is not available');
    }
    
    // Get current atoms
    const atomsData = this.useSupabase 
      ? await this._loadAtomsFromSupabase() 
      : this._loadAtomsFromLocalStorage();
    
    // Clear SQLite database first
    await sqliteStorage.clearAllAtoms();
    
    // Add all nodes first
    const stats = {
      nodes: 0,
      links: 0,
      startTime: Date.now()
    };
    
    for (const node of atomsData.nodes) {
      await sqliteStorage.saveAtom(node);
      stats.nodes++;
    }
    
    // Then add all links
    for (const link of atomsData.links) {
      await sqliteStorage.saveAtom(link);
      stats.links++;
    }
    
    stats.endTime = Date.now();
    stats.duration = stats.endTime - stats.startTime;
    
    return stats;
  }
  
  /**
   * Export the SQLite database as a downloadable file
   */
  async exportSqliteDatabase() {
    await this.initialize();
    
    if (!this.useSqlite) {
      throw new Error('SQLite storage is not available');
    }
    
    const dbData = await sqliteStorage.exportDatabase();
    
    // Create a blob from the binary data
    const blob = new Blob([dbData], { type: 'application/x-sqlite3' });
    
    // Create a download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `atomspace-backup-${new Date().toISOString()}.sqlite`;
    
    // Trigger the download
    document.body.appendChild(link);
    link.click();
    
    // Cleanup
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    return { 
      size: dbData.length,
      sizeKB: Math.round(dbData.length / 1024 * 100) / 100
    };
  }
  
  /**
   * Import a SQLite database from a file
   * @param {File} file - The SQLite database file
   * @returns {Promise<Object>} - Import statistics
   */
  async importSqliteDatabase(file) {
    await this.initialize();
    
    if (!this.useSqlite) {
      throw new Error('SQLite storage is not available');
    }
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = async (event) => {
        try {
          const arrayBuffer = event.target.result;
          const uint8Array = new Uint8Array(arrayBuffer);
          
          await sqliteStorage.importDatabase(uint8Array);
          
          // Get statistics about imported database
          const stats = await sqliteStorage.getStatistics();
          resolve(stats);
        } catch (error) {
          reject(error);
        }
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read SQLite database file'));
      };
      
      reader.readAsArrayBuffer(file);
    });
  }

  // ========== Supabase Methods ==========

  async _saveAtomToSupabase(atom) {
    const isNode = atom.constructor.name === 'Node';

    try {
      // First, save the base atom data
      const { error: atomError } = await supabase
        .from('atoms')
        .upsert({
          id: atom.id,
          type: atom.type,
          truth_value_strength: atom.truthValue.strength,
          truth_value_confidence: atom.truthValue.confidence,
          attention_value: atom.attentionValue
        }, { onConflict: 'id' });

      if (atomError) {
        // If we get an RLS error, try to refresh the session
        if (atomError.message && atomError.message.includes('row-level security policy')) {
          console.warn('RLS policy violation, user is not authenticated');
          this.useSupabase = false;
          this.supabaseStatus = 'disconnected';
          throw new Error('Authentication required for Supabase operations');
        } else {
          throw atomError;
        }
      }

      // Then, save the node-specific or link-specific data
      if (isNode) {
        const { error: nodeError } = await supabase
          .from('nodes')
          .upsert({
            id: atom.id,
            name: atom.name
          }, { onConflict: 'id' });

        if (nodeError) throw nodeError;
      } else {
        // It's a link
        const { error: linkError } = await supabase
          .from('links')
          .upsert({
            id: atom.id
          }, { onConflict: 'id' });

        if (linkError) throw linkError;

        // Save the outgoing set
        if (atom.outgoingSet && atom.outgoingSet.length > 0) {
          // First delete existing outgoing set entries
          const { error: deleteError } = await supabase
            .from('outgoing_set')
            .delete()
            .eq('link_id', atom.id);

          if (deleteError) throw deleteError;

          // Then insert the current outgoing set
          const outgoingSetData = atom.outgoingSet.map((outAtom, index) => ({
            id: uuidv4(),
            link_id: atom.id,
            atom_id: outAtom.id,
            position: index
          }));

          const { error: outgoingError } = await supabase
            .from('outgoing_set')
            .insert(outgoingSetData);

          if (outgoingError) throw outgoingError;
        }
      }
      
      this.supabaseStatus = 'connected';
      return atom;
    } catch (error) {
      this.supabaseStatus = 'error';
      throw error;
    }
  }

  async _loadAtomsFromSupabase() {
    try {
      // First, get all atoms with their basic properties
      let { data: atomsData, error: atomsError } = await supabase
        .from('atoms')
        .select('*');

      if (atomsError) {
        // If we get an RLS error, user is not authenticated
        if (atomsError.message && atomsError.message.includes('row-level security policy')) {
          console.warn('RLS policy violation, user is not authenticated');
          this.useSupabase = false;
          this.supabaseStatus = 'disconnected';
          throw new Error('Authentication required for Supabase operations');
        } else {
          throw atomsError;
        }
      }

      // Get all nodes with their specific properties
      const { data: nodesData, error: nodesError } = await supabase
        .from('nodes')
        .select('id, name');

      if (nodesError) throw nodesError;

      // Get all links with their specific properties
      const { data: linksData, error: linksError } = await supabase
        .from('links')
        .select('id');

      if (linksError) throw linksError;

      // Get the outgoing sets for all links
      const { data: outgoingData, error: outgoingError } = await supabase
        .from('outgoing_set')
        .select('*')
        .order('position', { ascending: true });

      if (outgoingError) throw outgoingError;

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
      
      this.supabaseStatus = 'connected';
      
      return {
        nodes: Array.from(nodesMap.values()),
        links
      };
    } catch (error) {
      this.supabaseStatus = 'error';
      throw error;
    }
  }

  async _deleteAtomFromSupabase(id) {
    try {
      // Deleting from atoms cascades to nodes/links tables
      const { error } = await supabase
        .from('atoms')
        .delete()
        .eq('id', id);

      if (error) {
        // If we get an RLS error, user is not authenticated
        if (error.message && error.message.includes('row-level security policy')) {
          console.warn('RLS policy violation, user is not authenticated');
          this.useSupabase = false;
          this.supabaseStatus = 'disconnected';
          throw new Error('Authentication required for Supabase operations');
        } else {
          throw error;
        }
      }
      
      this.supabaseStatus = 'connected';
      return true;
    } catch (error) {
      this.supabaseStatus = 'error';
      throw error;
    }
  }

  async _clearAtomsFromSupabase() {
    try {
      // Clear outgoing_set first due to foreign key constraints
      const { error: outgoingError } = await supabase
        .from('outgoing_set')
        .delete()
        .not('link_id', 'is', null);
      
      if (outgoingError) {
        // If we get an RLS error, user is not authenticated
        if (outgoingError.message && outgoingError.message.includes('row-level security policy')) {
          console.warn('RLS policy violation, user is not authenticated');
          this.useSupabase = false;
          this.supabaseStatus = 'disconnected';
          throw new Error('Authentication required for Supabase operations');
        } else {
          throw outgoingError;
        }
      }

      // Clear links
      const { error: linksError } = await supabase
        .from('links')
        .delete()
        .not('id', 'is', null);
      
      if (linksError) throw linksError;

      // Clear nodes
      const { error: nodesError } = await supabase
        .from('nodes')
        .delete()
        .not('id', 'is', null);
      
      if (nodesError) throw nodesError;

      // Clear atoms (this should cascade to the other tables too)
      const { error: atomsError } = await supabase
        .from('atoms')
        .delete()
        .not('id', 'is', null);
      
      if (atomsError) throw atomsError;
      
      this.supabaseStatus = 'connected';
      return true;
    } catch (error) {
      this.supabaseStatus = 'error';
      throw error;
    }
  }

  // ========== Local Storage Fallback Methods ==========

  _saveAtomToLocalStorage(atom) {
    const isNode = atom.constructor.name === 'Node';
    
    // Get existing data from localStorage
    const atoms = JSON.parse(localStorage.getItem('atomspace_atoms') || '[]');
    const nodes = JSON.parse(localStorage.getItem('atomspace_nodes') || '[]');
    const links = JSON.parse(localStorage.getItem('atomspace_links') || '[]');
    
    // Update or add the atom
    const atomData = {
      id: atom.id,
      type: atom.type,
      truthValue: atom.truthValue,
      attentionValue: atom.attentionValue
    };
    
    const existingAtomIndex = atoms.findIndex(a => a.id === atom.id);
    if (existingAtomIndex >= 0) {
      atoms[existingAtomIndex] = atomData;
    } else {
      atoms.push(atomData);
    }
    
    // Handle node or link specific data
    if (isNode) {
      const nodeData = {
        id: atom.id,
        name: atom.name
      };
      
      const existingNodeIndex = nodes.findIndex(n => n.id === atom.id);
      if (existingNodeIndex >= 0) {
        nodes[existingNodeIndex] = nodeData;
      } else {
        nodes.push(nodeData);
      }
    } else {
      // It's a link
      const linkData = {
        id: atom.id,
        outgoingSet: atom.outgoingSet.map(outAtom => outAtom.id)
      };
      
      const existingLinkIndex = links.findIndex(l => l.id === atom.id);
      if (existingLinkIndex >= 0) {
        links[existingLinkIndex] = linkData;
      } else {
        links.push(linkData);
      }
    }
    
    // Save back to localStorage
    localStorage.setItem('atomspace_atoms', JSON.stringify(atoms));
    localStorage.setItem('atomspace_nodes', JSON.stringify(nodes));
    localStorage.setItem('atomspace_links', JSON.stringify(links));
    
    return atom;
  }

  _loadAtomsFromLocalStorage() {
    const atoms = JSON.parse(localStorage.getItem('atomspace_atoms') || '[]');
    const nodes = JSON.parse(localStorage.getItem('atomspace_nodes') || '[]');
    const links = JSON.parse(localStorage.getItem('atomspace_links') || '[]');
    
    // Create a map of node IDs to node objects
    const nodesMap = new Map();
    nodes.forEach(nodeData => {
      const atomData = atoms.find(a => a.id === nodeData.id);
      if (atomData) {
        nodesMap.set(nodeData.id, {
          id: nodeData.id,
          type: atomData.type,
          name: nodeData.name,
          truthValue: atomData.truthValue,
          attentionValue: atomData.attentionValue || 0
        });
      }
    });
    
    // Create link objects with references to the node objects
    const linksData = links.map(linkData => {
      const atomData = atoms.find(a => a.id === linkData.id);
      return {
        id: linkData.id,
        type: atomData ? atomData.type : 'Link',
        outgoingSet: linkData.outgoingSet.map(id => nodesMap.get(id) || { id }),
        truthValue: atomData ? atomData.truthValue : { strength: 1.0, confidence: 1.0 },
        attentionValue: atomData ? atomData.attentionValue || 0 : 0
      };
    });
    
    return {
      nodes: Array.from(nodesMap.values()),
      links: linksData
    };
  }

  _deleteAtomFromLocalStorage(id) {
    const atoms = JSON.parse(localStorage.getItem('atomspace_atoms') || '[]');
    const nodes = JSON.parse(localStorage.getItem('atomspace_nodes') || '[]');
    const links = JSON.parse(localStorage.getItem('atomspace_links') || '[]');
    
    // Filter out the atom with the given ID
    const newAtoms = atoms.filter(a => a.id !== id);
    const newNodes = nodes.filter(n => n.id !== id);
    
    // For links, we need to handle both removing links with this ID and
    // updating links that reference this atom in their outgoingSet
    const newLinks = links.filter(l => {
      if (l.id === id) return false;
      
      // Update outgoingSet to remove references to the deleted atom
      l.outgoingSet = l.outgoingSet.filter(outId => outId !== id);
      return true;
    });
    
    // Save back to localStorage
    localStorage.setItem('atomspace_atoms', JSON.stringify(newAtoms));
    localStorage.setItem('atomspace_nodes', JSON.stringify(newNodes));
    localStorage.setItem('atomspace_links', JSON.stringify(newLinks));
    
    return true;
  }
}

// Create a singleton instance
export const atomspaceStorage = new AtomspaceStorage();