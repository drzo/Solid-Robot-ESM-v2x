import { atomspace } from './atomspace';
import { v4 as uuidv4 } from 'uuid';

/**
 * Imports atomspace data from a JSON object
 * @param {Object} data - The atomspace data (nodes and links)
 * @returns {Promise<boolean>} - Whether the import was successful
 */
export async function importAtomspaceData(data) {
  if (!data || !data.nodes || !data.links) {
    console.error("Invalid atomspace export data format");
    return false;
  }

  try {
    // Clear existing atomspace first
    atomspace.clear();
    
    console.log(`Importing ${data.nodes.length} nodes and ${data.links.length} links...`);
    
    // Create a map to store nodes by ID for reference by links later
    const nodeMap = new Map();
    
    // First pass: Create all nodes
    for (const nodeData of data.nodes) {
      const node = atomspace.addNode(nodeData.type, nodeData.name, nodeData.id);
      node.setTruthValue(
        nodeData.truthValue.strength, 
        nodeData.truthValue.confidence
      );
      node.setAttentionValue(nodeData.attentionValue || 0);
      
      // Store node reference by ID
      nodeMap.set(nodeData.id, node);
    }
    
    // Second pass: Create all links
    for (const linkData of data.links) {
      // Ensure all atoms in outgoingSet exist
      const outgoingSet = [];
      
      for (const outgoingId of linkData.outgoingSet) {
        const atom = nodeMap.get(outgoingId);
        if (!atom) {
          console.warn(`Node with ID ${outgoingId} not found for link ${linkData.id}`);
          continue;
        }
        outgoingSet.push(atom);
      }
      
      // Only create the link if all outgoing atoms were found
      if (outgoingSet.length === linkData.outgoingSet.length) {
        const link = atomspace.addLink(linkData.type, outgoingSet, linkData.id);
        link.setTruthValue(
          linkData.truthValue.strength, 
          linkData.truthValue.confidence
        );
        link.setAttentionValue(linkData.attentionValue || 0);
      } else {
        console.warn(`Skipped link ${linkData.id} due to missing outgoing atoms`);
      }
    }
    
    console.log("Import completed successfully");
    return true;
  } catch (error) {
    console.error("Error importing atomspace data:", error);
    return false;
  }
}

/**
 * Imports atomspace data from a JSON string
 * @param {string} jsonString - The atomspace data as a JSON string
 * @returns {Promise<boolean>} - Whether the import was successful
 */
export async function importAtomspaceFromJson(jsonString) {
  try {
    const data = JSON.parse(jsonString);
    return await importAtomspaceData(data);
  } catch (error) {
    console.error("Error parsing JSON for atomspace import:", error);
    return false;
  }
}