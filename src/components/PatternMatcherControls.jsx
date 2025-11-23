import React, { useState } from 'react';
import { AtomType } from '../lib/atomspace';
import { patternMatcher } from '../lib/pattern-matcher';
import { ecan } from '../lib/ecan';

const PatternMatcherControls = ({ onUpdate }) => {
  const [patternType, setPatternType] = useState('nodeByType');
  const [nodeType, setNodeType] = useState(AtomType.CONCEPT_NODE);
  const [nodeName, setNodeName] = useState('');
  const [linkType, setLinkType] = useState(AtomType.INHERITANCE_LINK);
  const [sourceType, setSourceType] = useState(AtomType.CONCEPT_NODE);
  const [sourceName, setSourceName] = useState('');
  const [targetType, setTargetType] = useState(AtomType.CONCEPT_NODE);
  const [targetName, setTargetName] = useState('');
  const [maxDepth, setMaxDepth] = useState(2);
  const [results, setResults] = useState([]);
  const [isShowingResults, setIsShowingResults] = useState(false);

  const handleRunPatternMatcher = () => {
    try {
      let pattern;
      
      // Build the pattern based on the selected type
      switch (patternType) {
        case 'nodeByType':
          pattern = {
            type: 'nodeByType',
            nodeType,
            namePattern: nodeName.trim() || null
          };
          break;
        case 'linkByType':
          pattern = {
            type: 'linkByType',
            linkType
          };
          break;
        case 'relation':
          pattern = {
            type: 'relation',
            sourceType,
            sourceName: sourceName.trim() || null,
            linkType,
            targetType,
            targetName: targetName.trim() || null
          };
          break;
        case 'transitiveRelation':
          pattern = {
            type: 'transitiveRelation',
            linkType,
            depth: maxDepth
          };
          break;
        case 'starPattern':
          pattern = {
            type: 'starPattern',
            centerType: nodeType,
            centerName: nodeName.trim() || null,
            linkTypes: null // Match any link type
          };
          break;
        default:
          throw new Error(`Unknown pattern type: ${patternType}`);
      }
      
      // Run the pattern matcher
      const matchResults = patternMatcher.findPatterns(pattern);
      setResults(matchResults);
      setIsShowingResults(true);
      
      // Update any atoms' attention values that were found in the results
      // This helps to visualize the matched patterns
      if (matchResults.length > 0) {
        // Different strategies for stimulating atoms based on the pattern type
        if (patternType === 'nodeByType') {
          matchResults.forEach(atom => ecan.stimulateAtom(atom, 0.2));
        } else if (patternType === 'linkByType') {
          matchResults.forEach(link => {
            ecan.stimulateAtom(link, 0.2);
            link.outgoingSet.forEach(atom => ecan.stimulateAtom(atom, 0.1));
          });
        } else if (patternType === 'relation') {
          matchResults.forEach(({ source, link, target }) => {
            ecan.stimulateAtom(source, 0.2);
            ecan.stimulateAtom(link, 0.2);
            ecan.stimulateAtom(target, 0.2);
          });
        } else if (patternType === 'transitiveRelation') {
          matchResults.forEach(chain => {
            chain.forEach(({ source, link, target }) => {
              ecan.stimulateAtom(source, 0.2);
              ecan.stimulateAtom(link, 0.2);
              ecan.stimulateAtom(target, 0.2);
            });
          });
        } else if (patternType === 'starPattern') {
          matchResults.forEach(({ center, connections }) => {
            ecan.stimulateAtom(center, 0.3);
            Object.values(connections).forEach(conns => {
              conns.forEach(({ link, nodes }) => {
                ecan.stimulateAtom(link, 0.2);
                nodes.forEach(node => ecan.stimulateAtom(node, 0.1));
              });
            });
          });
        }
      }
      
      onUpdate();
    } catch (error) {
      console.error('Pattern matching error:', error);
      alert(`Error in pattern matching: ${error.message}`);
    }
  };

  const renderPatternForm = () => {
    switch (patternType) {
      case 'nodeByType':
        return (
          <>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Node Type:</label>
              <select
                value={nodeType}
                onChange={(e) => setNodeType(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              >
                <option value={AtomType.CONCEPT_NODE}>ConceptNode</option>
                <option value={AtomType.PREDICATE_NODE}>PredicateNode</option>
                <option value={AtomType.VARIABLE_NODE}>VariableNode</option>
                <option value={AtomType.NUMBER_NODE}>NumberNode</option>
              </select>
            </div>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Node Name (optional):</label>
              <input
                type="text"
                value={nodeName}
                onChange={(e) => setNodeName(e.target.value)}
                placeholder="Leave empty to match any name"
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              />
            </div>
          </>
        );
        
      case 'linkByType':
        return (
          <div className="mb-2">
            <label className="block text-gray-300 mb-1">Link Type:</label>
            <select
              value={linkType}
              onChange={(e) => setLinkType(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
            >
              <option value={AtomType.INHERITANCE_LINK}>InheritanceLink</option>
              <option value={AtomType.EVALUATION_LINK}>EvaluationLink</option>
              <option value={AtomType.LIST_LINK}>ListLink</option>
              <option value={AtomType.MEMBER_LINK}>MemberLink</option>
              <option value={AtomType.AND_LINK}>AndLink</option>
              <option value={AtomType.OR_LINK}>OrLink</option>
            </select>
          </div>
        );
        
      case 'relation':
        return (
          <>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Source Node Type:</label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              >
                <option value={AtomType.CONCEPT_NODE}>ConceptNode</option>
                <option value={AtomType.PREDICATE_NODE}>PredicateNode</option>
                <option value={AtomType.VARIABLE_NODE}>VariableNode</option>
                <option value={AtomType.NUMBER_NODE}>NumberNode</option>
              </select>
            </div>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Source Node Name (optional):</label>
              <input
                type="text"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="Leave empty to match any name"
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              />
            </div>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Link Type:</label>
              <select
                value={linkType}
                onChange={(e) => setLinkType(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              >
                <option value={AtomType.INHERITANCE_LINK}>InheritanceLink</option>
                <option value={AtomType.EVALUATION_LINK}>EvaluationLink</option>
                <option value={AtomType.LIST_LINK}>ListLink</option>
                <option value={AtomType.MEMBER_LINK}>MemberLink</option>
                <option value={AtomType.AND_LINK}>AndLink</option>
                <option value={AtomType.OR_LINK}>OrLink</option>
              </select>
            </div>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Target Node Type:</label>
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              >
                <option value={AtomType.CONCEPT_NODE}>ConceptNode</option>
                <option value={AtomType.PREDICATE_NODE}>PredicateNode</option>
                <option value={AtomType.VARIABLE_NODE}>VariableNode</option>
                <option value={AtomType.NUMBER_NODE}>NumberNode</option>
              </select>
            </div>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Target Node Name (optional):</label>
              <input
                type="text"
                value={targetName}
                onChange={(e) => setTargetName(e.target.value)}
                placeholder="Leave empty to match any name"
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              />
            </div>
          </>
        );
        
      case 'transitiveRelation':
        return (
          <>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Link Type:</label>
              <select
                value={linkType}
                onChange={(e) => setLinkType(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              >
                <option value={AtomType.INHERITANCE_LINK}>InheritanceLink</option>
                <option value={AtomType.MEMBER_LINK}>MemberLink</option>
              </select>
            </div>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Maximum Depth:</label>
              <input
                type="number"
                value={maxDepth}
                onChange={(e) => setMaxDepth(Math.max(1, parseInt(e.target.value) || 1))}
                min="1"
                max="5"
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              />
            </div>
          </>
        );
        
      case 'starPattern':
        return (
          <>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Center Node Type:</label>
              <select
                value={nodeType}
                onChange={(e) => setNodeType(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              >
                <option value={AtomType.CONCEPT_NODE}>ConceptNode</option>
                <option value={AtomType.PREDICATE_NODE}>PredicateNode</option>
                <option value={AtomType.VARIABLE_NODE}>VariableNode</option>
                <option value={AtomType.NUMBER_NODE}>NumberNode</option>
              </select>
            </div>
            <div className="mb-2">
              <label className="block text-gray-300 mb-1">Center Node Name (optional):</label>
              <input
                type="text"
                value={nodeName}
                onChange={(e) => setNodeName(e.target.value)}
                placeholder="Leave empty to match any name"
                className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
              />
            </div>
          </>
        );
        
      default:
        return null;
    }
  };
  
  // Format the results for display based on pattern type
  const formatResults = () => {
    if (!results || results.length === 0) {
      return <p className="text-gray-400">No matching patterns found.</p>;
    }
    
    switch (patternType) {
      case 'nodeByType':
        return (
          <ul className="space-y-1">
            {results.map((node, index) => (
              <li key={index} className="text-gray-300">
                {node.type}: {node.name}
              </li>
            ))}
          </ul>
        );
        
      case 'linkByType':
        return (
          <ul className="space-y-1">
            {results.map((link, index) => (
              <li key={index} className="text-gray-300">
                {link.type}: [
                {link.outgoingSet.map(node => 
                  node.constructor.name === 'Node' ? node.name : `[${node.type}]`
                ).join(', ')}
                ]
              </li>
            ))}
          </ul>
        );
        
      case 'relation':
        return (
          <ul className="space-y-1">
            {results.map((rel, index) => (
              <li key={index} className="text-gray-300">
                {rel.source.name} --({rel.link.type})--&gt; {rel.target.name}
              </li>
            ))}
          </ul>
        );
      
      case 'transitiveRelation':
        return (
          <ul className="space-y-2">
            {results.map((chain, index) => (
              <li key={index} className="text-gray-300 border-b border-gray-700 pb-1">
                Chain {index + 1}: {chain.map((step, i) => (
                  <span key={i}>
                    {i > 0 ? ' → ' : ''}
                    {step.source.name}
                    {i === chain.length - 1 ? ` → ${step.target.name}` : ''}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        );
      
      case 'starPattern':
        return (
          <ul className="space-y-2">
            {results.map((star, index) => (
              <li key={index} className="text-gray-300 border-b border-gray-700 pb-1">
                <div>Center: {star.center.name} ({star.center.type})</div>
                <div className="pl-4 mt-1">Connections:</div>
                {Object.entries(star.connections).map(([linkType, connections]) => (
                  <div key={linkType} className="pl-6">
                    <div className="text-gray-400">{linkType}:</div>
                    <ul className="pl-2">
                      {connections.map((conn, i) => (
                        <li key={i}>
                          {conn.nodes.map(node => node.name).join(', ')}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </li>
            ))}
          </ul>
        );
        
      default:
        return <p className="text-gray-400">Unsupported result format</p>;
    }
  };

  return (
    <div className="p-4 bg-gray-800 rounded-lg">
      <h2 className="text-xl font-bold text-gray-100 mb-4">Pattern Matcher</h2>
      
      <div className="mb-4">
        <label className="block text-gray-300 mb-1">Pattern Type:</label>
        <select
          value={patternType}
          onChange={(e) => setPatternType(e.target.value)}
          className="w-full px-3 py-2 bg-gray-700 rounded-md text-white"
        >
          <option value="nodeByType">Find Nodes by Type</option>
          <option value="linkByType">Find Links by Type</option>
          <option value="relation">Find Relational Pattern</option>
          <option value="transitiveRelation">Find Transitive Pattern</option>
          <option value="starPattern">Find Star Pattern</option>
        </select>
      </div>
      
      {renderPatternForm()}
      
      <button
        onClick={handleRunPatternMatcher}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md text-white mt-2"
      >
        Find Patterns
      </button>
      
      {isShowingResults && (
        <div className="mt-4">
          <h3 className="text-lg font-semibold text-gray-200 mb-2">Results ({results.length} matches):</h3>
          <div className="bg-gray-700 p-3 rounded-md max-h-60 overflow-y-auto">
            {formatResults()}
          </div>
        </div>
      )}
      
      <div className="mt-4 text-sm text-gray-400">
        <p>The Pattern Matcher searches for subgraphs in the Atomspace that match specified patterns.</p>
        <p>• <strong>Find Nodes by Type:</strong> Locate nodes of a specific type</p>
        <p>• <strong>Find Links by Type:</strong> Locate links of a specific type</p>
        <p>• <strong>Find Relational Pattern:</strong> Find source→target relationships</p>
        <p>• <strong>Find Transitive Pattern:</strong> Find chains of relationships</p>
        <p>• <strong>Find Star Pattern:</strong> Find nodes connected to many others</p>
      </div>
    </div>
  );
};

export default PatternMatcherControls;