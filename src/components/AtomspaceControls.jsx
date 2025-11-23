import React, { useState } from 'react';
import { AtomType, createExampleKnowledgeBase } from '../lib/atomspace';

const AtomspaceControls = ({ atomspace, onUpdate }) => {
  const [nodeType, setNodeType] = useState(AtomType.CONCEPT_NODE);
  const [nodeName, setNodeName] = useState('');
  const [linkType, setLinkType] = useState(AtomType.INHERITANCE_LINK);
  const [source, setSource] = useState('');
  const [target, setTarget] = useState('');
  const [strength, setStrength] = useState(1.0);
  const [confidence, setConfidence] = useState(0.9);

  // Create a new node
  const handleAddNode = (e) => {
    e.preventDefault();
    if (!nodeName.trim()) return;
    
    atomspace.addNode(nodeType, nodeName.trim())
      .setTruthValue(strength, confidence);
    
    setNodeName('');
    onUpdate();
  };

  // Create a new link
  const handleAddLink = (e) => {
    e.preventDefault();
    if (!source.trim() || !target.trim()) return;
    
    // Try to find nodes by name
    const sourceNodes = atomspace.getNodes(null, source.trim());
    const targetNodes = atomspace.getNodes(null, target.trim());
    
    if (sourceNodes.length === 0 || targetNodes.length === 0) {
      alert(`Couldn't find nodes: ${sourceNodes.length === 0 ? source : ''} ${targetNodes.length === 0 ? target : ''}`);
      return;
    }
    
    atomspace.addLink(linkType, [sourceNodes[0], targetNodes[0]])
      .setTruthValue(strength, confidence);
    
    setSource('');
    setTarget('');
    onUpdate();
  };

  // Generate example knowledge base
  const handleCreateExample = () => {
    // Use the imported function directly
    createExampleKnowledgeBase();
    onUpdate();
  };

  // Clear the atomspace
  const handleClear = () => {
    atomspace.clear();
    onUpdate();
  };

  return (
    <div className="p-4 bg-gray-800 rounded-lg space-y-6">
      <h2 className="text-xl font-bold text-gray-100">Atomspace Controls</h2>
      
      {/* Node Creation Form */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-gray-200">Add Node</h3>
        <form onSubmit={handleAddNode} className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <select
              value={nodeType}
              onChange={(e) => setNodeType(e.target.value)}
              className="px-3 py-2 bg-gray-700 rounded-md text-white"
            >
              <option value={AtomType.CONCEPT_NODE}>ConceptNode</option>
              <option value={AtomType.PREDICATE_NODE}>PredicateNode</option>
              <option value={AtomType.VARIABLE_NODE}>VariableNode</option>
              <option value={AtomType.NUMBER_NODE}>NumberNode</option>
            </select>
            
            <input
              type="text"
              value={nodeName}
              onChange={(e) => setNodeName(e.target.value)}
              placeholder="Node name"
              className="px-3 py-2 bg-gray-700 rounded-md text-white flex-grow"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-white">Truth Value:</label>
            <input
              type="number"
              value={strength}
              onChange={(e) => setStrength(parseFloat(e.target.value))}
              min="0" max="1" step="0.1"
              className="w-20 px-2 py-1 bg-gray-700 rounded-md text-white"
            />
            <input
              type="number"
              value={confidence}
              onChange={(e) => setConfidence(parseFloat(e.target.value))}
              min="0" max="1" step="0.1"
              className="w-20 px-2 py-1 bg-gray-700 rounded-md text-white"
            />
          </div>
          
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md text-white"
          >
            Add Node
          </button>
        </form>
      </div>
      
      {/* Link Creation Form */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-gray-200">Add Link</h3>
        <form onSubmit={handleAddLink} className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <select
              value={linkType}
              onChange={(e) => setLinkType(e.target.value)}
              className="px-3 py-2 bg-gray-700 rounded-md text-white"
            >
              <option value={AtomType.INHERITANCE_LINK}>InheritanceLink</option>
              <option value={AtomType.EVALUATION_LINK}>EvaluationLink</option>
              <option value={AtomType.LIST_LINK}>ListLink</option>
              <option value={AtomType.MEMBER_LINK}>MemberLink</option>
              <option value={AtomType.AND_LINK}>AndLink</option>
              <option value={AtomType.OR_LINK}>OrLink</option>
            </select>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Source node name"
              className="px-3 py-2 bg-gray-700 rounded-md text-white flex-grow"
            />
            
            <input
              type="text"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Target node name"
              className="px-3 py-2 bg-gray-700 rounded-md text-white flex-grow"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-white">Truth Value:</label>
            <input
              type="number"
              value={strength}
              onChange={(e) => setStrength(parseFloat(e.target.value))}
              min="0" max="1" step="0.1"
              className="w-20 px-2 py-1 bg-gray-700 rounded-md text-white"
            />
            <input
              type="number"
              value={confidence}
              onChange={(e) => setConfidence(parseFloat(e.target.value))}
              min="0" max="1" step="0.1"
              className="w-20 px-2 py-1 bg-gray-700 rounded-md text-white"
            />
          </div>
          
          <button
            type="submit"
            className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-md text-white"
          >
            Add Link
          </button>
        </form>
      </div>
      
      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={handleCreateExample}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-md text-white"
        >
          Create Example Knowledge Base
        </button>
        
        <button
          onClick={handleClear}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-md text-white"
        >
          Clear Atomspace
        </button>
      </div>
    </div>
  );
};

export default AtomspaceControls;