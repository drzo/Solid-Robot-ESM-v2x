import React, { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase-client';
import { atomspaceStorage } from '../lib/atomspace-storage';
import { sqliteStorage } from '../lib/sqlite-storage';
import ImportAtomspaceModal from './ImportAtomspaceModal';

const DatabaseControls = ({ atomspace, onUpdate }) => {
  const [storageStatus, setStorageStatus] = useState({
    supabase: 'unknown',
    sqlite: 'unknown',
    activeStorage: 'unknown'
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [backupStats, setBackupStats] = useState(null);
  const [sqliteStats, setSqliteStats] = useState(null);
  
  // Check connection status on mount
  useEffect(() => {
    checkConnection();
    getBackupStats();
  }, []);

  // Check if storages are correctly configured and connected
  const checkConnection = async () => {
    setIsLoading(true);
    
    try {
      // Initialize storage to make sure it's connected
      await atomspaceStorage.initialize();
      
      // Get status from storage
      const status = atomspaceStorage.getStatus();
      setStorageStatus(status);
      
      // Get SQLite statistics
      if (status.sqlite === 'initialized') {
        getBackupStats();
      }
    } catch (err) {
      console.error('Failed to check connection status:', err);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Get statistics about SQLite database
  const getBackupStats = async () => {
    try {
      const stats = await sqliteStorage.getStatistics();
      setSqliteStats(stats);
    } catch (error) {
      console.error('Error getting SQLite statistics:', error);
    }
  };

  // Export the atomspace to a JSON file
  const handleExportAtoms = () => {
    const atoms = atomspace.getAtoms();
    
    // Convert to a serializable format
    const serialized = {
      nodes: atoms.filter(atom => atom.constructor.name === 'Node').map(node => ({
        id: node.id,
        type: node.type,
        name: node.name,
        truthValue: node.truthValue,
        attentionValue: node.attentionValue
      })),
      links: atoms.filter(atom => atom.constructor.name === 'Link').map(link => ({
        id: link.id,
        type: link.type,
        outgoingSet: link.outgoingSet.map(outAtom => outAtom.id),
        truthValue: link.truthValue,
        attentionValue: link.attentionValue
      }))
    };
    
    // Create a downloadable file
    const dataStr = JSON.stringify(serialized, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `atomspace-export-${new Date().toISOString()}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };
  
  // Import atomspace from a JSON file
  const handleImportAtoms = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        
        if (!data.nodes || !data.links) {
          alert('Invalid Atomspace export file format');
          return;
        }
        
        // Clear existing atomspace
        atomspace.clear();
        
        // First add all nodes
        const nodeMap = new Map();
        data.nodes.forEach(nodeData => {
          const node = atomspace.addNode(nodeData.type, nodeData.name);
          node.setTruthValue(nodeData.truthValue.strength, nodeData.truthValue.confidence);
          node.setAttentionValue(nodeData.attentionValue || 0);
          nodeMap.set(nodeData.id, node);
        });
        
        // Then add links, referencing the nodes by their IDs
        data.links.forEach(linkData => {
          const outgoingSet = [];
          
          // Find the atoms for each ID in the outgoing set
          linkData.outgoingSet.forEach(id => {
            const atom = nodeMap.get(id);
            if (atom) {
              outgoingSet.push(atom);
            }
          });
          
          if (outgoingSet.length === linkData.outgoingSet.length) {
            const link = atomspace.addLink(linkData.type, outgoingSet);
            link.setTruthValue(linkData.truthValue.strength, linkData.truthValue.confidence);
            link.setAttentionValue(linkData.attentionValue || 0);
          }
        });
        
        onUpdate();
        alert('Atomspace imported successfully!');
      } catch (error) {
        console.error('Error importing atomspace:', error);
        alert(`Error importing atomspace: ${error.message}`);
      }
    };
    reader.readAsText(file);
    
    // Clear the input value so the same file can be selected again
    event.target.value = null;
  };

  // Handle the completion of an import
  const handleImportComplete = () => {
    onUpdate();
    getBackupStats();
  };
  
  // Create a backup to SQLite
  const handleBackupToSqlite = async () => {
    try {
      setIsLoading(true);
      const stats = await atomspaceStorage.backupToSqlite();
      setBackupStats(stats);
      await getBackupStats();
      alert(`Backup completed: ${stats.nodes} nodes and ${stats.links} links saved to SQLite in ${stats.duration}ms`);
    } catch (error) {
      console.error('Error backing up to SQLite:', error);
      alert(`Error during backup: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Export SQLite database as a file
  const handleExportSqliteDatabase = async () => {
    try {
      setIsLoading(true);
      const stats = await atomspaceStorage.exportSqliteDatabase();
      alert(`SQLite database exported (${stats.sizeKB} KB)`);
    } catch (error) {
      console.error('Error exporting SQLite database:', error);
      alert(`Export error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Import SQLite database from a file
  const handleImportSqliteDatabase = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    setIsLoading(true);
    
    atomspaceStorage.importSqliteDatabase(file)
      .then(stats => {
        alert(`SQLite database imported: ${stats.totalNodes} nodes and ${stats.totalLinks} links`);
        onUpdate();
        getBackupStats();
      })
      .catch(error => {
        console.error('Error importing SQLite database:', error);
        alert(`Import error: ${error.message}`);
      })
      .finally(() => {
        setIsLoading(false);
        // Clear the input value so the same file can be selected again
        event.target.value = null;
      });
  };
  
  // Get the appropriate connection status message and color
  const getConnectionStatusInfo = () => {
    // Determine status message based on which storage is active
    const activeStorage = storageStatus.activeStorage;
    
    if (activeStorage === 'supabase') {
      return {
        message: 'Connected to Supabase cloud database',
        color: 'text-green-400'
      };
    } else if (activeStorage === 'sqlite') {
      return {
        message: 'Using SQLite local database (cloud disconnected)',
        color: 'text-yellow-400'
      };
    } else {
      return {
        message: 'Using browser storage only (all databases disconnected)',
        color: 'text-red-400'
      };
    }
  };

  const statusInfo = getConnectionStatusInfo();

  return (
    <div className="p-4 bg-gray-800 rounded-lg">
      <h2 className="text-xl font-bold text-gray-100 mb-2">Database Controls</h2>
      
      <div className="mb-4">
        <div className={`text-sm ${statusInfo.color} font-medium`}>
          {statusInfo.message}
        </div>
        
        {/* Show detailed status */}
        <div className="mt-1 text-xs text-gray-400 grid grid-cols-2 gap-1">
          <div>Supabase:</div>
          <div className={
            storageStatus.supabase === 'connected' ? 'text-green-400' : 
            storageStatus.supabase === 'disconnected' ? 'text-gray-400' : 
            storageStatus.supabase === 'error' ? 'text-red-400' : 'text-yellow-400'
          }>
            {storageStatus.supabase === 'connected' ? 'Connected' : 
             storageStatus.supabase === 'disconnected' ? 'Not configured' : 
             storageStatus.supabase === 'error' ? 'Connection error' : 'Unknown'}
          </div>
          
          <div>SQLite:</div>
          <div className={
            storageStatus.sqlite === 'initialized' ? 'text-green-400' : 
            storageStatus.sqlite === 'error' ? 'text-red-400' : 'text-yellow-400'
          }>
            {storageStatus.sqlite === 'initialized' ? 'Initialized' : 
             storageStatus.sqlite === 'error' ? 'Initialization error' : 'Pending'}
          </div>
          
          {sqliteStats && (
            <>
              <div>Local backup:</div>
              <div className="text-blue-400">{sqliteStats.totalNodes || 0} nodes, {sqliteStats.totalLinks || 0} links</div>
              
              <div>Backup size:</div>
              <div className="text-blue-400">{sqliteStats.databaseSizeKB || 0} KB</div>
            </>
          )}
        </div>
      </div>
      
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={checkConnection}
          disabled={isLoading}
          className={`px-4 py-2 rounded-md text-white ${
            isLoading 
              ? 'bg-gray-600' 
              : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {isLoading ? 'Checking...' : 'Check Connection'}
        </button>
      </div>
      
      <div className="mt-4 border-t border-gray-700 pt-4">
        <h3 className="text-lg font-semibold text-gray-200 mb-2">Local Backup</h3>
        
        <div className="flex flex-wrap gap-2 mb-3">
          <button
            onClick={handleBackupToSqlite}
            disabled={isLoading || storageStatus.sqlite !== 'initialized'}
            className={`px-4 py-2 rounded-md text-white ${
              isLoading || storageStatus.sqlite !== 'initialized'
                ? 'bg-gray-600 cursor-not-allowed' 
                : 'bg-yellow-600 hover:bg-yellow-700'
            }`}
          >
            Backup to SQLite
          </button>
          
          <button
            onClick={handleExportSqliteDatabase}
            disabled={isLoading || storageStatus.sqlite !== 'initialized'}
            className={`px-4 py-2 rounded-md text-white ${
              isLoading || storageStatus.sqlite !== 'initialized'
                ? 'bg-gray-600 cursor-not-allowed' 
                : 'bg-yellow-600 hover:bg-yellow-700'
            }`}
          >
            Export SQLite DB
          </button>
          
          <label 
            className={`px-4 py-2 rounded-md text-white ${
              isLoading || storageStatus.sqlite !== 'initialized'
                ? 'bg-gray-600 cursor-not-allowed' 
                : 'bg-yellow-600 hover:bg-yellow-700 cursor-pointer'
            }`}
          >
            Import SQLite DB
            <input
              type="file"
              accept=".sqlite"
              className="hidden"
              disabled={isLoading || storageStatus.sqlite !== 'initialized'}
              onChange={handleImportSqliteDatabase}
            />
          </label>
        </div>
        
        {backupStats && (
          <div className="mb-3 text-xs text-gray-300 bg-gray-700 p-2 rounded">
            <p>Last backup: {new Date(backupStats.endTime).toLocaleString()}</p>
            <p>Nodes: {backupStats.nodes} | Links: {backupStats.links}</p>
            <p>Duration: {backupStats.duration}ms</p>
          </div>
        )}
      </div>
      
      <div className="mt-4 border-t border-gray-700 pt-4">
        <h3 className="text-lg font-semibold text-gray-200 mb-2">Standard Import/Export</h3>
        
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportAtoms}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-md text-white"
          >
            Export Atomspace
          </button>
          
          <label className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-md text-white cursor-pointer">
            Import from File
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImportAtoms}
            />
          </label>
          
          <button
            onClick={() => setShowImportModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md text-white"
          >
            Import from JSON
          </button>
        </div>
      </div>
      
      <div className="mt-4 text-sm text-gray-400">
        <p>Multi-layered persistence strategy:</p>
        <p>• <span className="text-green-400">Primary:</span> Supabase cloud database (when connected)</p>
        <p>• <span className="text-yellow-400">Backup:</span> SQLite local database (browser-compatible)</p>
        <p>• <span className="text-red-400">Fallback:</span> Browser localStorage (limited storage)</p>
      </div>

      {showImportModal && (
        <ImportAtomspaceModal 
          onClose={() => setShowImportModal(false)}
          onImportComplete={handleImportComplete}
        />
      )}
    </div>
  );
};

export default DatabaseControls;