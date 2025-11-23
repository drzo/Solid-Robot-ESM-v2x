import React, { useState, useEffect } from 'react';
import { ure } from '../lib/ure';

const ReasoningControls = ({ onUpdate }) => {
  const [iterationCount, setIterationCount] = useState(1);
  const [inferenceResults, setInferenceResults] = useState([]);
  const [isInferenceEnabled, setIsInferenceEnabled] = useState(false);
  
  const handleRunInference = () => {
    const newAtoms = ure.run(iterationCount);
    setInferenceResults(newAtoms);
    onUpdate();
  };
  
  // Enable automatic inference when toggled on
  const toggleAutomaticInference = () => {
    setIsInferenceEnabled(!isInferenceEnabled);
  };
  
  // Run inference automatically when new atoms are added (if enabled)
  useEffect(() => {
    if (isInferenceEnabled) {
      const inferenceTimer = setInterval(() => {
        const newAtoms = ure.runStep();
        if (newAtoms.length > 0) {
          setInferenceResults(newAtoms);
          onUpdate();
        }
      }, 2000); // Run every 2 seconds
      
      return () => clearInterval(inferenceTimer);
    }
  }, [isInferenceEnabled, onUpdate]);
  
  // Format atom for display
  const formatAtom = (atom) => {
    if (atom.constructor.name === 'Node') {
      return `${atom.type}: ${atom.name} (${atom.truthValue.strength.toFixed(2)}, ${atom.truthValue.confidence.toFixed(2)})`;
    } else if (atom.constructor.name === 'Link') {
      const outgoingStr = atom.outgoingSet
        .map(outAtom => outAtom.constructor.name === 'Node' ? outAtom.name : `[${outAtom.type}]`)
        .join(', ');
      return `${atom.type}: [ ${outgoingStr} ] (${atom.truthValue.strength.toFixed(2)}, ${atom.truthValue.confidence.toFixed(2)})`;
    }
    return String(atom);
  };

  return (
    <div className="p-4 bg-gray-800 rounded-lg">
      <h2 className="text-xl font-bold text-gray-100 mb-4">Reasoning Engine</h2>
      
      <div className="mb-4">
        <label className="block text-gray-300 mb-2">
          Number of inference iterations:
          <input
            type="number"
            value={iterationCount}
            onChange={(e) => setIterationCount(Math.max(1, parseInt(e.target.value) || 1))}
            min="1"
            className="ml-2 w-20 px-2 py-1 bg-gray-700 rounded-md text-white"
          />
        </label>
      </div>
      
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={handleRunInference}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md text-white"
        >
          Run Inference
        </button>
        
        <div className="flex items-center">
          <label className="flex items-center text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isInferenceEnabled}
              onChange={toggleAutomaticInference}
              className="mr-2"
            />
            Automatic inference
          </label>
        </div>
      </div>
      
      {inferenceResults.length > 0 ? (
        <div className="bg-gray-700 p-3 rounded-md">
          <h3 className="text-lg font-semibold text-gray-200 mb-2">Inference Results:</h3>
          <ul className="space-y-1 ml-4">
            {inferenceResults.map((atom, index) => (
              <li key={index} className="text-gray-300">
                {formatAtom(atom)}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-gray-400">No inferences made yet. Try running the reasoning engine.</p>
      )}
      
      <div className="mt-4 text-gray-400 text-sm">
        <p>Currently implemented rules:</p>
        <ul className="list-disc ml-5">
          <li>Transitivity: If A inherits from B, and B inherits from C, then A inherits from C</li>
          <li>Member Deduction: If A is a member of B, and B inherits from C, then A is a member of C</li>
        </ul>
      </div>
    </div>
  );
};

export default ReasoningControls;