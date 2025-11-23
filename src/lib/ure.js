import { atomspace, AtomType, TruthValue, Link, Node } from './atomspace';
import { ecan } from './ecan';

/**
 * Simplified version of OpenCog's Unified Rule Engine (URE)
 * 
 * This class provides basic rule-based inference capabilities
 * to automatically derive new knowledge from existing knowledge
 * in the Atomspace.
 */
export class URE {
  constructor(atomspace) {
    this.atomspace = atomspace;
    this.rules = [];
    this.attentionThreshold = 0.0; // Attention threshold for rule application
    this.useAttention = true; // Whether to prioritize high-attention atoms
  }

  /**
   * Add a rule to the engine
   * @param {Function} condition - Function that tests if rule applies (returns true/false)
   * @param {Function} action - Function that creates new atoms if condition is met
   * @param {string} name - Human-readable name for the rule
   */
  addRule(condition, action, name) {
    this.rules.push({ condition, action, name });
  }

  /**
   * Set whether to use attention values for rule application
   * @param {boolean} use - Whether to use attention
   * @param {number} threshold - Attention threshold (0.0 to 1.0)
   */
  setUseAttention(use, threshold = 0.0) {
    this.useAttention = use;
    this.attentionThreshold = threshold;
    return this;
  }

  /**
   * Run a single iteration of the inference engine
   * @returns {Array} - Array of new atoms created during this iteration
   */
  runStep() {
    const newAtoms = [];
    
    // Apply each rule to the current state of the Atomspace
    for (const rule of this.rules) {
      let result;
      
      if (this.useAttention) {
        // Focus on high-attention atoms when applying rules
        result = rule.condition(this.atomspace, this.attentionThreshold);
      } else {
        // Standard rule application without attention filtering
        result = rule.condition(this.atomspace);
      }
      
      if (result) {
        // If rule condition is met, apply the rule's action
        const createdAtoms = rule.action(this.atomspace, result);
        newAtoms.push(...createdAtoms);
        
        // Stimulate newly created atoms to draw attention to them
        for (const atom of createdAtoms) {
          ecan.stimulateAtom(atom, 0.3); // Give new atoms a moderate attention boost
        }
      }
    }
    
    return newAtoms;
  }

  /**
   * Run the inference engine for a specified number of iterations
   * @param {number} iterations - Number of iterations to run
   * @returns {Array} - Array of all new atoms created
   */
  run(iterations = 1) {
    const allNewAtoms = [];
    
    for (let i = 0; i < iterations; i++) {
      const iterationAtoms = this.runStep();
      allNewAtoms.push(...iterationAtoms);
      
      // If no new atoms were created, we can stop
      if (iterationAtoms.length === 0) break;
    }
    
    return allNewAtoms;
  }
}

/**
 * Create standard inference rules for the URE
 * @param {URE} ure - The URE instance to add rules to
 */
export function createStandardRules(ure) {
  // Transitivity rule for InheritanceLinks
  // If A inherits from B, and B inherits from C, then A inherits from C
  ure.addRule(
    // Condition: find InheritanceLinks that form a chain
    (atomspace, attentionThreshold = 0) => {
      const inheritanceLinks = atomspace.getLinks(AtomType.INHERITANCE_LINK)
        .filter(link => !ure.useAttention || link.attentionValue >= attentionThreshold);
      
      const chains = [];
      
      for (const link1 of inheritanceLinks) {
        const [childA, parentB] = link1.outgoingSet;
        
        // Skip if attentionThreshold is used and childA doesn't meet it
        if (ure.useAttention && childA.attentionValue < attentionThreshold) {
          continue;
        }
        
        for (const link2 of inheritanceLinks) {
          const [childB, parentC] = link2.outgoingSet;
          
          // If the parent in first link is the child in second link
          if (childB.id === parentB.id) {
            // Check if the conclusion already exists
            const existingLinks = atomspace.getLinks(AtomType.INHERITANCE_LINK)
              .filter(link => 
                link.outgoingSet[0].id === childA.id && 
                link.outgoingSet[1].id === parentC.id
              );
              
            if (existingLinks.length === 0) {
              chains.push({
                childA,
                parentB,
                parentC,
                link1,
                link2
              });
            }
          }
        }
      }
      
      return chains.length > 0 ? chains : false;
    },
    
    // Action: create new InheritanceLinks for transitive relationships
    (atomspace, chains) => {
      const newAtoms = [];
      
      for (const chain of chains) {
        const { childA, parentC, link1, link2 } = chain;
        
        // Calculate new truth value based on input links
        const tv1 = link1.truthValue;
        const tv2 = link2.truthValue;
        
        // Simple formula for deduction: strength = s1 * s2, confidence = c1 * c2
        const newStrength = tv1.strength * tv2.strength;
        const newConfidence = tv1.confidence * tv2.confidence;
        
        // Create new link
        const newLink = atomspace.addLink(AtomType.INHERITANCE_LINK, [childA, parentC]);
        newLink.setTruthValue(newStrength, newConfidence);
        
        newAtoms.push(newLink);
      }
      
      return newAtoms;
    },
    
    "TransitivityRule"
  );
  
  // Deduction rule for instance membership
  // If A is a member of B, and B inherits from C, then A is a member of C
  ure.addRule(
    // Condition: find MemberLinks and matching InheritanceLinks
    (atomspace, attentionThreshold = 0) => {
      const memberLinks = atomspace.getLinks(AtomType.MEMBER_LINK)
        .filter(link => !ure.useAttention || link.attentionValue >= attentionThreshold);
      
      const inheritanceLinks = atomspace.getLinks(AtomType.INHERITANCE_LINK)
        .filter(link => !ure.useAttention || link.attentionValue >= attentionThreshold);
      
      const deductions = [];
      
      for (const memberLink of memberLinks) {
        const [instanceA, classB] = memberLink.outgoingSet;
        
        // Skip if attentionThreshold is used and instanceA doesn't meet it
        if (ure.useAttention && instanceA.attentionValue < attentionThreshold) {
          continue;
        }
        
        for (const inheritanceLink of inheritanceLinks) {
          const [childB, classC] = inheritanceLink.outgoingSet;
          
          // If the class in member link is the child in inheritance link
          if (classB.id === childB.id) {
            // Check if the conclusion already exists
            const existingLinks = atomspace.getLinks(AtomType.MEMBER_LINK)
              .filter(link => 
                link.outgoingSet[0].id === instanceA.id && 
                link.outgoingSet[1].id === classC.id
              );
              
            if (existingLinks.length === 0) {
              deductions.push({
                instanceA,
                classB,
                classC,
                memberLink,
                inheritanceLink
              });
            }
          }
        }
      }
      
      return deductions.length > 0 ? deductions : false;
    },
    
    // Action: create new MemberLinks for deduced memberships
    (atomspace, deductions) => {
      const newAtoms = [];
      
      for (const deduction of deductions) {
        const { instanceA, classC, memberLink, inheritanceLink } = deduction;
        
        // Calculate new truth value
        const tv1 = memberLink.truthValue;
        const tv2 = inheritanceLink.truthValue;
        
        const newStrength = tv1.strength * tv2.strength;
        const newConfidence = tv1.confidence * tv2.confidence;
        
        // Create new link
        const newLink = atomspace.addLink(AtomType.MEMBER_LINK, [instanceA, classC]);
        newLink.setTruthValue(newStrength, newConfidence);
        
        newAtoms.push(newLink);
      }
      
      return newAtoms;
    },
    
    "MemberDeductionRule"
  );
  
  return ure;
}

// Create a singleton instance
export const ure = new URE(atomspace);
createStandardRules(ure);