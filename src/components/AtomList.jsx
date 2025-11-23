import React from 'react';

/**
 * Displays a list of atoms in the Atomspace
 */
const AtomList = ({ atomspace }) => {
  const atoms = atomspace?.getAtoms() || [];
  
  // Group atoms by type
  const atomsByType = atoms.reduce((grouped, atom) => {
    const type = atom.type;
    if (!grouped[type]) {
      grouped[type] = [];
    }
    grouped[type].push(atom);
    return grouped;
  }, {});
  
  // Helper function to format an atom for display
  const formatAtom = (atom) => {
    if (atom.constructor.name === 'Node') {
      return `${atom.name} (TV: ${atom.truthValue.strength.toFixed(2)}, ${atom.truthValue.confidence.toFixed(2)}, STI: ${atom.attentionValue.toFixed(2)})`;
    } else if (atom.constructor.name === 'Link') {
      const outgoingStr = atom.outgoingSet
        .map(outAtom => outAtom.constructor.name === 'Node' ? outAtom.name : `[${outAtom.type}]`)
        .join(', ');
      return `[ ${outgoingStr} ] (TV: ${atom.truthValue.strength.toFixed(2)}, ${atom.truthValue.confidence.toFixed(2)}, STI: ${atom.attentionValue.toFixed(2)})`;
    }
    return String(atom);
  };
  
  return (
    <div className="p-4 bg-gray-800 rounded-lg">
      <h2 className="text-xl font-bold text-gray-100 mb-4">Atoms in Atomspace</h2>
      
      {Object.keys(atomsByType).length === 0 ? (
        <p className="text-gray-400">No atoms in the Atomspace. Try adding some!</p>
      ) : (
        Object.entries(atomsByType).map(([type, typeAtoms]) => (
          <div key={type} className="mb-4">
            <h3 className="text-lg font-semibold text-gray-200 mb-2">{type}</h3>
            <ul className="space-y-1 ml-4">
              {typeAtoms.map((atom) => (
                <li key={atom.id} className="text-gray-300">
                  {formatAtom(atom)}
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </div>
  );
};

export default AtomList;