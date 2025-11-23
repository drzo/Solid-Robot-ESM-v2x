import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAcademyStore } from '../../lib/agent-system';

const TaskCreation = ({ onClose }) => {
  const createTask = useAcademyStore(state => state.createTask);
  
  const [name, setName] = useState('');
  const [type, setType] = useState('inference');
  const [data, setData] = useState({
    minConfidence: 0.6
  });
  const [isProcessing, setIsProcessing] = useState(false);
  
  const handleDataChange = (field, value) => {
    setData({
      ...data,
      [field]: value
    });
  };
  
  const handleCreateTask = () => {
    // Validation
    if (!name.trim()) {
      return;
    }
    
    setIsProcessing(true);
    
    // Create the task
    createTask(name, type, data);
    
    // Close the modal after a short delay
    setTimeout(() => {
      setIsProcessing(false);
      onClose();
    }, 600);
  };
  
  const renderTaskSpecificFields = () => {
    switch (type) {
      case 'inference':
        return (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Minimum Confidence
            </label>
            <input
              type="number"
              value={data.minConfidence}
              onChange={(e) => handleDataChange('minConfidence', Math.max(0, Math.min(1, parseFloat(e.target.value) || 0)))}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
              step="0.1"
              min="0"
              max="1"
            />
            <p className="text-xs text-gray-500 mt-1">
              The minimum confidence threshold for accepting inferences (0-1)
            </p>
          </div>
        );
        
      case 'pattern_finding':
        return (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Pattern Type
            </label>
            <select
              value={data.patternType || 'relation'}
              onChange={(e) => handleDataChange('patternType', e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
            >
              <option value="nodeByType">Nodes by Type</option>
              <option value="linkByType">Links by Type</option>
              <option value="relation">Relational Pattern</option>
              <option value="transitiveRelation">Transitive Pattern</option>
              <option value="starPattern">Star Pattern</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              The type of pattern the agent should look for
            </p>
          </div>
        );
        
      case 'knowledge_creation':
        return (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Concept (optional)
            </label>
            <input
              type="text"
              value={data.concept || ''}
              onChange={(e) => handleDataChange('concept', e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
              placeholder="E.g., Harmony, Balance, etc."
            />
            <p className="text-xs text-gray-500 mt-1">
              A specific concept the agent should create, or leave empty for any concept
            </p>
          </div>
        );
        
      case 'perception':
        return (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Threshold
            </label>
            <input
              type="number"
              value={data.threshold || 0.5}
              onChange={(e) => handleDataChange('threshold', Math.max(0, Math.min(1, parseFloat(e.target.value) || 0)))}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
              step="0.1"
              min="0"
              max="1"
            />
            <p className="text-xs text-gray-500 mt-1">
              The attention threshold for important atoms (0-1)
            </p>
          </div>
        );
        
      default:
        return null;
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <motion.div 
        className="bg-white rounded-lg max-w-md w-full mx-4 overflow-hidden"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
      >
        <div className="bg-green-600 p-4 text-white">
          <h2 className="text-xl font-bold">Create New Task</h2>
          <p className="text-sm text-green-100">Design a task for agents to complete</p>
        </div>
        
        <div className="p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Task Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
                placeholder="E.g., Find Patterns in Knowledge Base"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Task Type
              </label>
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  // Reset data for new task type
                  switch (e.target.value) {
                    case 'inference':
                      setData({ minConfidence: 0.6 });
                      break;
                    case 'pattern_finding':
                      setData({ patternType: 'relation' });
                      break;
                    case 'knowledge_creation':
                      setData({ concept: '' });
                      break;
                    case 'perception':
                      setData({ threshold: 0.5 });
                      break;
                    default:
                      setData({});
                  }
                }}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
              >
                <option value="inference">Inference Task</option>
                <option value="pattern_finding">Pattern Finding</option>
                <option value="knowledge_creation">Knowledge Creation</option>
                <option value="perception">Perception Task</option>
              </select>
              
              <div className="bg-gray-50 p-3 rounded-md mt-2">
                <p className="text-sm text-gray-700">
                  {type === 'inference' && 'Agent will use reasoning to discover new relationships between concepts.'}
                  {type === 'pattern_finding' && 'Agent will search for patterns in the knowledge base.'}
                  {type === 'knowledge_creation' && 'Agent will create new concepts and relationships.'}
                  {type === 'perception' && 'Agent will identify important elements in the knowledge base.'}
                </p>
              </div>
            </div>
            
            {/* Task-specific parameters */}
            {renderTaskSpecificFields()}
            
            <div className="bg-green-50 p-3 rounded-md mt-4">
              <p className="text-sm text-gray-800 font-medium">Task Difficulty</p>
              <p className="text-sm text-gray-600">
                {type === 'inference' && (
                  <>
                    <span className="font-medium">Moderate.</span> Success depends primarily on the agent's reasoning skill.
                  </>
                )}
                {type === 'pattern_finding' && (
                  <>
                    <span className="font-medium">Hard.</span> Requires strong pattern recognition abilities.
                  </>
                )}
                {type === 'knowledge_creation' && (
                  <>
                    <span className="font-medium">Moderate-Hard.</span> Depends on the agent's creativity and language skills.
                  </>
                )}
                {type === 'perception' && (
                  <>
                    <span className="font-medium">Easy-Moderate.</span> Success based on the agent's perception skill.
                  </>
                )}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                Best suited for agents with high{' '}
                {type === 'inference' && 'reasoning'}
                {type === 'pattern_finding' && 'pattern recognition'}
                {type === 'knowledge_creation' && 'creativity and language'}
                {type === 'perception' && 'perception'}
                {' '}skills.
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-50 p-4 flex justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-200 rounded-md"
          >
            Cancel
          </button>
          
          <button
            onClick={handleCreateTask}
            disabled={!name.trim() || isProcessing}
            className={`px-4 py-2 rounded-md font-medium ${
              !name.trim() || isProcessing
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-green-600 text-white hover:bg-green-700'
            }`}
          >
            {isProcessing ? 'Creating...' : 'Create Task'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default TaskCreation;