import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { importAtomspaceData } from '../lib/import-atomspace';
import { atomspaceStorage } from '../lib/atomspace-storage';

const ImportAtomspaceModal = ({ onClose, onImportComplete }) => {
  const [isImporting, setIsImporting] = useState(false);
  const [importStatus, setImportStatus] = useState(null);
  const [importData, setImportData] = useState(null);
  const [textAreaContent, setTextAreaContent] = useState('');
  const [backupToSqlite, setBackupToSqlite] = useState(true);
  
  const handlePasteJson = async () => {
    try {
      if (!textAreaContent.trim()) {
        setImportStatus({
          success: false,
          message: 'Please paste valid JSON data'
        });
        return;
      }
      
      const jsonData = JSON.parse(textAreaContent);
      setImportData(jsonData);
      setImportStatus({
        success: true,
        message: `Parsed ${jsonData.nodes?.length || 0} nodes and ${jsonData.links?.length || 0} links. Ready to import.`
      });
    } catch (error) {
      setImportStatus({
        success: false,
        message: `Invalid JSON format: ${error.message}`
      });
    }
  };
  
  const handleImport = async () => {
    if (!importData) {
      handlePasteJson();
      return;
    }
    
    setIsImporting(true);
    
    try {
      // First import to the main atomspace
      const success = await importAtomspaceData(importData);
      
      if (success) {
        setImportStatus({
          success: true,
          message: `Successfully imported ${importData.nodes.length} nodes and ${importData.links.length} links!`
        });
        
        // Optional: Backup to SQLite
        if (backupToSqlite) {
          try {
            await atomspaceStorage.backupToSqlite();
            setImportStatus(prevStatus => ({
              ...prevStatus,
              message: `${prevStatus.message} Backup to SQLite completed.`
            }));
          } catch (error) {
            console.error('Error backing up to SQLite:', error);
            setImportStatus(prevStatus => ({
              ...prevStatus,
              message: `${prevStatus.message} Note: SQLite backup failed.`
            }));
          }
        }
        
        // Notify parent component about successful import
        setTimeout(() => {
          onImportComplete && onImportComplete();
          onClose();
        }, 1500);
      } else {
        setImportStatus({
          success: false,
          message: 'Import failed. Check console for details.'
        });
      }
    } catch (error) {
      setImportStatus({
        success: false,
        message: `Error during import: ${error.message}`
      });
    } finally {
      setIsImporting(false);
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <motion.div 
        className="bg-white rounded-lg max-w-2xl w-full mx-4 overflow-hidden"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
      >
        <div className="bg-blue-600 p-4 text-white">
          <h2 className="text-xl font-bold">Import Atomspace Data</h2>
          <p className="text-sm text-blue-100">Paste a JSON export of an atomspace</p>
        </div>
        
        <div className="p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Paste JSON Data:
              </label>
              <textarea
                value={textAreaContent}
                onChange={(e) => setTextAreaContent(e.target.value)}
                className="w-full h-64 p-3 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                placeholder="Paste your atomspace JSON export here..."
              ></textarea>
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="backupToSqlite"
                checked={backupToSqlite}
                onChange={(e) => setBackupToSqlite(e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="backupToSqlite" className="ml-2 block text-sm text-gray-700">
                Backup to local SQLite database
              </label>
            </div>
            
            <div className="flex justify-between">
              <button
                onClick={handlePasteJson}
                disabled={!textAreaContent.trim() || isImporting}
                className={`px-4 py-2 rounded-md ${
                  !textAreaContent.trim() || isImporting
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                }`}
              >
                Validate JSON
              </button>
              
              <button
                onClick={handleImport}
                disabled={isImporting || !importData}
                className={`px-4 py-2 rounded-md ${
                  isImporting || !importData
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {isImporting ? 'Importing...' : 'Import Data'}
              </button>
            </div>
            
            {importStatus && (
              <motion.div 
                className={`p-3 rounded ${
                  importStatus.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                }`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {importStatus.message}
              </motion.div>
            )}
            
            <div className="border-t border-gray-200 pt-4 mt-4">
              <p className="text-sm text-gray-500">
                This will import the provided data into your Atomspace, replacing any existing content.
                {backupToSqlite && " A local SQLite backup will also be created."}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-50 p-4 flex justify-between">
          <button
            onClick={onClose}
            disabled={isImporting}
            className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-200 rounded-md"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default ImportAtomspaceModal;