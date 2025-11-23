import { atomspaceStorage } from './atomspace-storage';
import { v4 as uuidv4 } from 'uuid';

/**
 * A simplified implementation of OpenCog's Atomspace
 * 
 * This class provides basic functionality for creating and querying Atoms
 * (Nodes and Links) similar to the concepts described in the OpenCog documentation.
 */

// Atom Types
export const AtomType = {
  // Node Types
  NODE: 'Node',
  CONCEPT_NODE: 'ConceptNode',
  PREDICATE_NODE: 'PredicateNode',
  VARIABLE_NODE: 'VariableNode',
  NUMBER_NODE: 'NumberNode',

  // Link Types
  LINK: 'Link',
  INHERITANCE_LINK: 'InheritanceLink',
  EVALUATION_LINK: 'EvaluationLink',
  LIST_LINK: 'ListLink',
  MEMBER_LINK: 'MemberLink',
  AND_LINK: 'AndLink',
  OR_LINK: 'OrLink',
};

/**
 * TruthValue class represents the truth value of an Atom
 */
export class TruthValue {
  constructor(strength = 1.0, confidence = 1.0) {
    this.strength = Math.max(0, Math.min(1, strength)); // Between 0 and 1
    this.confidence = Math.max(0, Math.min(1, confidence)); // Between 0 and 1
  }
  
  toString() {
    return `(strength=${this.strength.toFixed(2)}, confidence=${this.confidence.toFixed(2)})`;
  }
}

/**
 * Class representing an Atom in the Atomspace
 */
export class Atom {
  constructor(type, id = null) {
    this.type = type;
    this.id = id || uuidv4();
    this.truthValue = new TruthValue();
    this.attentionValue = 0; // Simple attention value from 0 to 1
  }

  setTruthValue(strength, confidence) {
    this.truthValue = new TruthValue(strength, confidence);
    return this;
  }
  
  setAttentionValue(value) {
    this.attentionValue = Math.max(0, Math.min(1, value));
    return this;
  }
}

/**
 * Class representing a Node in the Atomspace
 */
export class Node extends Atom {
  constructor(type, name, id = null) {
    super(type, id);
    this.name = name;
  }

  toString() {
    return `${this.type} "${this.name}" ${this.truthValue.toString()}`;
  }
}

/**
 * Class representing a Link in the Atomspace
 */
export class Link extends Atom {
  constructor(type, outgoingSet = [], id = null) {
    super(type, id);
    this.outgoingSet = [...outgoingSet];
  }

  toString() {
    return `${this.type} (${this.outgoingSet.map(atom => atom.toString()).join(', ')}) ${this.truthValue.toString()}`;
  }
}

/**
 * The Atomspace class manages a collection of Atoms
 */
export class Atomspace {
  constructor() {
    this.atoms = new Map(); // Maps IDs to Atoms
    this.nodesByName = new Map(); // Maps type+name to Node IDs
    this.loadCompleted = false; // Flag to track if initial load is complete
    
    // Load atoms from storage on creation
    this._loadFromStorage();
  }

  /**
   * Load atoms from persistent storage
   * @private
   */
  async _loadFromStorage() {
    try {
      const { nodes, links } = await atomspaceStorage.loadAllAtoms();
      
      // Clear current state
      this.atoms.clear();
      this.nodesByName.clear();
      
      // Add all nodes first
      for (const nodeData of nodes) {
        const node = new Node(nodeData.type, nodeData.name, nodeData.id);
        node.setTruthValue(nodeData.truthValue.strength, nodeData.truthValue.confidence);
        node.setAttentionValue(nodeData.attentionValue);
        
        this.atoms.set(node.id, node);
        this.nodesByName.set(`${node.type}:${node.name}`, node.id);
      }
      
      // Then add links (which reference the nodes)
      for (const linkData of links) {
        // Ensure all atoms in outgoingSet exist in the Atomspace
        const validOutgoingSet = linkData.outgoingSet.map(outAtom => {
          return this.atoms.get(outAtom.id) || outAtom;
        });
        
        const link = new Link(linkData.type, validOutgoingSet, linkData.id);
        link.setTruthValue(linkData.truthValue.strength, linkData.truthValue.confidence);
        link.setAttentionValue(linkData.attentionValue);
        
        this.atoms.set(link.id, link);
      }
      
      this.loadCompleted = true;
      console.log(`Loaded ${nodes.length} nodes and ${links.length} links from storage`);
    } catch (error) {
      console.error('Error loading atoms from storage:', error);
      this.loadCompleted = true; // Still mark as complete to allow operations
    }
  }

  /**
   * Add a Node to the Atomspace
   * @param {string} type - Type of the Node
   * @param {string} name - Name of the Node
   * @param {string} id - Optional ID for the node
   * @returns {Node} - The created or existing Node
   */
  addNode(type, name, id = null) {
    const key = `${type}:${name}`;
    
    // Return existing node if it exists
    if (this.nodesByName.has(key)) {
      return this.atoms.get(this.nodesByName.get(key));
    }
    
    // Create new node
    const node = new Node(type, name, id);
    this.atoms.set(node.id, node);
    this.nodesByName.set(key, node.id);
    
    // Persist to storage if loading is complete
    if (this.loadCompleted) {
      atomspaceStorage.saveAtom(node);
    }
    
    return node;
  }

  /**
   * Add a Link to the Atomspace
   * @param {string} type - Type of the Link
   * @param {Atom[]} outgoingSet - Array of Atoms this Link connects
   * @param {string} id - Optional ID for the link
   * @returns {Link} - The created Link
   */
  addLink(type, outgoingSet, id = null) {
    // Make sure all atoms in outgoingSet are in the Atomspace
    const validOutgoingSet = outgoingSet.map(atom => {
      if (this.atoms.has(atom.id)) {
        return this.atoms.get(atom.id);
      }
      this.atoms.set(atom.id, atom);
      return atom;
    });
    
    // Create new link
    const link = new Link(type, validOutgoingSet, id);
    this.atoms.set(link.id, link);
    
    // Persist to storage if loading is complete
    if (this.loadCompleted) {
      atomspaceStorage.saveAtom(link);
    }
    
    return link;
  }

  /**
   * Get all Atoms in the Atomspace
   * @returns {Atom[]} - Array of all Atoms
   */
  getAtoms() {
    return Array.from(this.atoms.values());
  }

  /**
   * Find Nodes by type and optional name pattern
   * @param {string} type - Type of Nodes to find
   * @param {string|RegExp} pattern - Optional name pattern to match
   * @returns {Node[]} - Array of matching Nodes
   */
  getNodes(type = null, pattern = null) {
    return this.getAtoms().filter(atom => {
      if (!(atom instanceof Node)) return false;
      if (type !== null && atom.type !== type) return false;
      if (pattern !== null) {
        if (pattern instanceof RegExp) {
          return pattern.test(atom.name);
        }
        return atom.name === pattern;
      }
      return true;
    });
  }

  /**
   * Find Links by type
   * @param {string} type - Type of Links to find
   * @returns {Link[]} - Array of matching Links
   */
  getLinks(type = null) {
    return this.getAtoms().filter(atom => 
      atom instanceof Link && (type === null || atom.type === type)
    );
  }

  /**
   * Get Links containing a specific Atom
   * @param {Atom} atom - The Atom to find in Links
   * @returns {Link[]} - Array of Links containing the Atom
   */
  getIncomingLinks(atom) {
    return this.getAtoms().filter(a => 
      a instanceof Link && a.outgoingSet.some(outAtom => outAtom.id === atom.id)
    );
  }

  /**
   * Remove an atom from the Atomspace
   * @param {Atom|string} atom - The atom or atom ID to remove
   * @returns {boolean} - Whether removal was successful
   */
  removeAtom(atom) {
    const id = typeof atom === 'string' ? atom : atom.id;
    
    // Check if this is a link and has incoming links
    if (this.atoms.has(id)) {
      const targetAtom = this.atoms.get(id);
      
      // Delete from nodesByName map if it's a node
      if (targetAtom instanceof Node) {
        const key = `${targetAtom.type}:${targetAtom.name}`;
        this.nodesByName.delete(key);
      }
      
      // Delete the atom from the map
      this.atoms.delete(id);
      
      // Delete from storage
      if (this.loadCompleted) {
        atomspaceStorage.deleteAtom(id);
      }
      
      return true;
    }
    
    return false;
  }

  /**
   * Clear the Atomspace
   */
  clear() {
    this.atoms.clear();
    this.nodesByName.clear();
    
    // Clear storage
    if (this.loadCompleted) {
      atomspaceStorage.clearAllAtoms();
    }
  }
  
  /**
   * Update an atom's properties and persist the changes
   * @param {Atom} atom - The atom to update
   */
  updateAtom(atom) {
    if (atom && this.atoms.has(atom.id)) {
      this.atoms.set(atom.id, atom);
      
      // Persist to storage if loading is complete
      if (this.loadCompleted) {
        atomspaceStorage.saveAtom(atom);
      }
    }
  }
}

// Create a singleton instance
export const atomspace = new Atomspace();

// Example helper function to create a simple knowledge base
export function createExampleKnowledgeBase() {
  atomspace.clear();
  
  // Create basic concepts
  const cat = atomspace.addNode(AtomType.CONCEPT_NODE, "cat");
  const mammal = atomspace.addNode(AtomType.CONCEPT_NODE, "mammal");
  const animal = atomspace.addNode(AtomType.CONCEPT_NODE, "animal");
  const fluffy = atomspace.addNode(AtomType.CONCEPT_NODE, "Fluffy");
  const fido = atomspace.addNode(AtomType.CONCEPT_NODE, "Fido");
  const dog = atomspace.addNode(AtomType.CONCEPT_NODE, "dog");
  const pet = atomspace.addNode(AtomType.CONCEPT_NODE, "pet");
  const isA = atomspace.addNode(AtomType.PREDICATE_NODE, "isA");
  
  // Create inheritance relationships
  atomspace.addLink(AtomType.INHERITANCE_LINK, [cat, mammal])
    .setTruthValue(1.0, 0.9);  
  atomspace.addLink(AtomType.INHERITANCE_LINK, [mammal, animal])
    .setTruthValue(1.0, 0.9);
  atomspace.addLink(AtomType.INHERITANCE_LINK, [dog, mammal])
    .setTruthValue(1.0, 0.9);
  atomspace.addLink(AtomType.INHERITANCE_LINK, [dog, pet])
    .setTruthValue(0.95, 0.8);
  atomspace.addLink(AtomType.INHERITANCE_LINK, [cat, pet])
    .setTruthValue(0.9, 0.8);
  
  // Create instances with member links
  atomspace.addLink(AtomType.MEMBER_LINK, [fluffy, cat])
    .setTruthValue(1.0, 0.9);
  atomspace.addLink(AtomType.MEMBER_LINK, [fido, dog])
    .setTruthValue(1.0, 0.9);
    
  // Create a predicate evaluation
  const isFluffy = atomspace.addNode(AtomType.PREDICATE_NODE, "isFluffy");
  const listLink = atomspace.addLink(AtomType.LIST_LINK, [fluffy]);
  atomspace.addLink(AtomType.EVALUATION_LINK, [isFluffy, listLink])
    .setTruthValue(0.8, 0.7);
    
  return atomspace;
}