import React, { useState, useEffect } from 'react';
import { ecan } from '../lib/ecan';

const AttentionControls = ({ onUpdate }) => {
  const [atomName, setAtomName] = useState('');
  const [stimulusAmount, setStimulusAmount] = useState(0.2);
  const [attentionalFocus, setAttentionalFocus] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  
  // Run ECAN cycles periodically when enabled
  useEffect(() => {
    let intervalId = null;
    
    if (isRunning) {
      intervalId = setInterval(() => {
        const focusedAtoms = ecan.runCycle();
        setAttentionalFocus(focusedAtoms);
        onUpdate();
      }, 2000); // Run every 2 seconds
    }
    
    return () => {
      if (intervalId !== null) {
        clearInterval(intervalId);
      }
    };
  }, [isRunning, onUpdate]);
  
  // Stimulate a specific atom by name
  const handleStimulateAtom = (e) => {
    e.preventDefault();
    if (!atomName.trim()) return;
    
    const success = ecan.stimulateAtomsByName(atomName.trim(), stimulusAmount);
    
    if (success) {
      onUpdate();
    } else {
      alert(`No atoms found with name: ${atomName}`);
    }
  };
  
  // Run a single ECAN cycle manually
  const handleRunCycle = () => {
    const focusedAtoms = ecan.runCycle();
    setAttentionalFocus(focusedAtoms);
    onUpdate();
  };
  
  // Toggle automatic ECAN cycles
  const toggleRunning = () => {
    setIsRunning(!isRunning);
  };
  
  // Format atom for display
  const formatAtom = (atom) => {
    if (atom.constructor.name === 'Node') {
      return `${atom.type}: ${atom.name} (STI: ${atom.attentionValue.toFixed(2)})`;
    } else if (atom.constructor.name === 'Link') {
      const outgoingStr = atom.outgoingSet
        .map(outAtom => outAtom.constructor.name === 'Node' ? outAtom.name : `[${outAtom.type}]`)
        .join(', ');
      return `${atom.type}: [ ${outgoingStr} ] (STI: ${atom.attentionValue.toFixed(2)})`;
    }
    return String(atom);
  };

  return (
    <div className="p-4 bg-gray-800 rounded-lg">
      <h2 className="text-xl font-bold text-gray-100 mb-4">Attention Allocation (ECAN)</h2>
      
      <div className="mb-4">
        <form onSubmit={handleStimulateAtom} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={atomName}
            onChange={(e) => setAtomName(e.target.value)}
            placeholder="Atom name to stimulate"
            className="px-3 py-2 bg-gray-700 rounded-md text-white flex-grow"
          />
          
          <input
            type="number"
            value={stimulusAmount}
            onChange={(e) => setStimulusAmount(parseFloat(e.target.value))}
            min="0.1" max="1.0" step="0.1"
            className="w-20 px-2 py-1 bg-gray-700 rounded-md text-white"
          />
          
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md text-white"
          >
            Stimulate
          </button>
        </form>
      </div>
      
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={handleRunCycle}
          className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-md text-white"
        >
          Run Cycle
        </button>
        
        <button
          onClick={toggleRunning}
          className={`px-4 py-2 rounded-md text-white ${
            isRunning ? 'bg-red-600 hover:bg-red-700' : 'bg-purple-600 hover:bg-purple-700'
          }`}
        >
          {isRunning ? 'Stop Auto-Cycle' : 'Start Auto-Cycle'}
        </button>
      </div>
      
      <div className="mt-4">
        <h3 className="text-lg font-semibold text-gray-200 mb-2">Attentional Focus</h3>
        {attentionalFocus.length > 0 ? (
          <div className="bg-gray-700 p-3 rounded-md max-h-40 overflow-y-auto">
            <ul className="space-y-1">
              {attentionalFocus.map((atom, index) => (
                <li key={index} className="text-gray-300">
                  {formatAtom(atom)}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-gray-400">No atoms in the attentional focus yet.</p>
        )}
      </div>
      
      <div className="mt-4 text-sm text-gray-400">
        <p>The ECAN system automatically manages attention allocation in the Atomspace.</p>
        <p>• Stimulate atoms to increase their attention value</p>
        <p>• Higher attention atoms appear brighter in the graph</p>
        <p>• The reasoning engine prioritizes high-attention atoms</p>
      </div>
    </div>
  );
};

export default AttentionControls;