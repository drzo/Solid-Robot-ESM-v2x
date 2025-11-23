import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAcademyStore } from '../../lib/agent-system';

const TrainingProgramCreation = ({ onClose }) => {
  const createTrainingProgram = useAcademyStore(state => state.createTrainingProgram);
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState([
    { skill: 'reasoning', duration: 60 }
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const handleAddStep = () => {
    setSteps([...steps, { skill: 'reasoning', duration: 60 }]);
  };
  
  const handleRemoveStep = (index) => {
    setSteps(steps.filter((_, i) => i !== index));
  };
  
  const handleChangeStep = (index, field, value) => {
    const newSteps = [...steps];
    newSteps[index][field] = value;
    setSteps(newSteps);
  };
  
  const handleCreateProgram = () => {
    // Validation
    if (!name.trim() || !description.trim() || steps.length === 0) {
      return;
    }
    
    setIsProcessing(true);
    
    // Create the training program
    createTrainingProgram(name, description, steps);
    
    // Close the modal after a short delay
    setTimeout(() => {
      setIsProcessing(false);
      onClose();
    }, 600);
  };
  
  const isFormValid = () => {
    return (
      name.trim().length >= 3 && 
      description.trim().length >= 10 && 
      steps.length > 0 &&
      steps.every(step => step.duration >= 15)
    );
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <motion.div 
        className="bg-white rounded-lg max-w-md w-full mx-4 overflow-hidden"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
      >
        <div className="bg-purple-600 p-4 text-white">
          <h2 className="text-xl font-bold">Create Training Program</h2>
          <p className="text-sm text-purple-100">Design a new skill development program</p>
        </div>
        
        <div className="p-6 max-h-[70vh] overflow-y-auto">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Program Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
                placeholder="E.g., Advanced Reasoning"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
                placeholder="Describe what this program teaches..."
                rows={3}
              />
            </div>
            
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-gray-700">
                  Training Steps
                </label>
                <button
                  type="button"
                  onClick={handleAddStep}
                  className="text-sm text-purple-600 hover:text-purple-800"
                >
                  + Add Step
                </button>
              </div>
              
              <div className="space-y-3">
                {steps.map((step, index) => (
                  <div key={index} className="flex items-center space-x-2 p-2 bg-gray-50 rounded-md">
                    <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center text-purple-800 text-xs font-medium">
                      {index + 1}
                    </div>
                    
                    <select
                      value={step.skill}
                      onChange={(e) => handleChangeStep(index, 'skill', e.target.value)}
                      className="flex-1 p-1.5 text-sm border border-gray-300 rounded-md"
                    >
                      <option value="reasoning">Reasoning</option>
                      <option value="perception">Perception</option>
                      <option value="language">Language</option>
                      <option value="patternRecognition">Pattern Recognition</option>
                      <option value="embodiment">Embodiment</option>
                      <option value="creativity">Creativity</option>
                      <option value="planning">Planning</option>
                    </select>
                    
                    <div className="flex items-center">
                      <input
                        type="number"
                        value={step.duration}
                        onChange={(e) => handleChangeStep(index, 'duration', Math.max(15, parseInt(e.target.value) || 15))}
                        className="w-16 p-1.5 text-sm border border-gray-300 rounded-md"
                        min="15"
                      />
                      <span className="ml-1 text-sm text-gray-500">min</span>
                    </div>
                    
                    <button
                      type="button"
                      onClick={() => handleRemoveStep(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      &times;
                    </button>
                  </div>
                ))}
                
                {steps.length === 0 && (
                  <p className="text-sm text-gray-500 italic">No steps added yet</p>
                )}
              </div>
            </div>
            
            <div className="bg-gray-50 p-3 rounded-md mt-2">
              <p className="text-sm text-gray-700 font-medium">Program Summary</p>
              <p className="text-sm text-gray-600 mt-1">
                Total training time: {steps.reduce((total, step) => total + step.duration, 0)} minutes
              </p>
              <p className="text-sm text-gray-600">
                Skills trained: {Array.from(new Set(steps.map(s => s.skill))).join(', ')}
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
            onClick={handleCreateProgram}
            disabled={!isFormValid() || isProcessing}
            className={`px-4 py-2 rounded-md font-medium ${
              !isFormValid() || isProcessing
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-purple-600 text-white hover:bg-purple-700'
            }`}
          >
            {isProcessing ? 'Creating...' : 'Create Program'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default TrainingProgramCreation;