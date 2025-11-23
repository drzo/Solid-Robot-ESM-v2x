import { atomspace } from './atomspace';

/**
 * Economic Attention Allocation Network (ECAN)
 * 
 * This module implements a simplified version of OpenCog's ECAN,
 * which manages the allocation of attention to atoms in the Atomspace.
 * It helps the system focus its computational resources on the most
 * relevant or important atoms at any given moment.
 */
export class ECAN {
  constructor(atomspace) {
    this.atomspace = atomspace;
    this.decayRate = 0.95; // How quickly STI decays over time (0.95 = 5% decay)
    this.spreadProportion = 0.25; // How much STI spreads to neighbors (0.25 = 25%)
    this.attentionFocusThreshold = 0.5; // Atoms with STI above this are in the attentional focus
    this.stimulusAmount = 0.2; // Default amount of attention to add when stimulating an atom
  }

  /**
   * Run a single ECAN cycle
   * - Decay attention values
   * - Spread attention between atoms
   * - Update atoms' attention values in the Atomspace
   */
  runCycle() {
    const atoms = this.atomspace.getAtoms();
    const updatedValues = new Map(); // Map from atom ID to new attention value
    
    // Calculate new values (decay first)
    for (const atom of atoms) {
      updatedValues.set(atom.id, atom.attentionValue * this.decayRate);
    }
    
    // Spread attention from links to their connected atoms
    for (const atom of atoms) {
      if (atom.constructor.name === 'Link' && atom.attentionValue > 0) {
        // Calculate the amount to spread
        const spreadAmount = atom.attentionValue * this.spreadProportion / atom.outgoingSet.length;
        
        // Spread to each connected atom
        for (const connectedAtom of atom.outgoingSet) {
          const currentValue = updatedValues.get(connectedAtom.id) || 0;
          updatedValues.set(connectedAtom.id, currentValue + spreadAmount);
        }
      }
    }
    
    // Spread attention from nodes to their connected links
    for (const atom of atoms) {
      if (atom.constructor.name === 'Node' && atom.attentionValue > 0) {
        // Get links connected to this node
        const connectedLinks = this.atomspace.getIncomingLinks(atom);
        
        if (connectedLinks.length > 0) {
          // Calculate the amount to spread
          const spreadAmount = atom.attentionValue * this.spreadProportion / connectedLinks.length;
          
          // Spread to each connected link
          for (const link of connectedLinks) {
            const currentValue = updatedValues.get(link.id) || 0;
            updatedValues.set(link.id, currentValue + spreadAmount);
          }
        }
      }
    }
    
    // Apply updated values
    for (const [atomId, newValue] of updatedValues) {
      const atom = this.atomspace.atoms.get(atomId);
      if (atom) {
        atom.setAttentionValue(newValue);
      }
    }
    
    return atoms.filter(atom => atom.attentionValue > this.attentionFocusThreshold);
  }
  
  /**
   * Stimulate a specific atom (increase its attention value)
   * @param {Atom} atom - The atom to stimulate
   * @param {number} amount - Amount of attention to add (optional)
   */
  stimulateAtom(atom, amount = this.stimulusAmount) {
    if (atom) {
      const newValue = Math.min(1.0, atom.attentionValue + amount);
      atom.setAttentionValue(newValue);
      return true;
    }
    return false;
  }
  
  /**
   * Stimulate atoms by name
   * @param {string} name - Name of the atom to stimulate
   * @param {number} amount - Amount of attention to add (optional)
   * @returns {boolean} - Whether any atoms were stimulated
   */
  stimulateAtomsByName(name, amount = this.stimulusAmount) {
    const matchingAtoms = this.atomspace.getNodes(null, name);
    
    for (const atom of matchingAtoms) {
      this.stimulateAtom(atom, amount);
    }
    
    return matchingAtoms.length > 0;
  }
  
  /**
   * Get atoms in the attentional focus (high attention)
   * @returns {Atom[]} - Atoms with attention above the focus threshold
   */
  getAttentionalFocus() {
    return this.atomspace.getAtoms().filter(
      atom => atom.attentionValue > this.attentionFocusThreshold
    );
  }
}

// Create a singleton instance
export const ecan = new ECAN(atomspace);