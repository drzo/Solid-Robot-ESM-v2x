import { atomspace, AtomType } from './atomspace';

/**
 * Pattern Matcher
 * 
 * A simplified implementation of OpenCog's Pattern Matcher
 * that can find subgraphs within the Atomspace that match
 * specified patterns.
 */
export class PatternMatcher {
  constructor(atomspace) {
    this.atomspace = atomspace;
  }

  /**
   * Find atoms matching a pattern
   * @param {Object} pattern - Pattern specification
   * @returns {Array} - Array of matching results
   */
  findPatterns(pattern) {
    if (!pattern || typeof pattern !== 'object') {
      throw new Error('Pattern must be an object');
    }

    // Based on the pattern type, call the appropriate search function
    switch (pattern.type) {
      case 'nodeByType':
        return this.findNodesByType(pattern.nodeType, pattern.namePattern);
      case 'linkByType':
        return this.findLinksByType(pattern.linkType);
      case 'relation':
        return this.findRelationPattern(
          pattern.sourceType, pattern.sourceName,
          pattern.linkType,
          pattern.targetType, pattern.targetName
        );
      case 'transitiveRelation':
        return this.findTransitivePattern(pattern.linkType, pattern.depth);
      case 'starPattern':
        return this.findStarPattern(pattern.centerType, pattern.centerName, pattern.linkTypes);
      default:
        throw new Error(`Unknown pattern type: ${pattern.type}`);
    }
  }

  /**
   * Find nodes by type and optional name pattern
   * @param {string} nodeType - Type of node to search for
   * @param {string|RegExp} namePattern - Optional pattern to match against node names
   * @returns {Array} - Matching nodes
   */
  findNodesByType(nodeType, namePattern = null) {
    return this.atomspace.getNodes(nodeType, namePattern);
  }

  /**
   * Find links by type
   * @param {string} linkType - Type of link to search for
   * @returns {Array} - Matching links
   */
  findLinksByType(linkType) {
    return this.atomspace.getLinks(linkType);
  }

  /**
   * Find patterns where a source connects to a target through a specific link type
   * @param {string} sourceType - Type of source node
   * @param {string|null} sourceName - Name of source node (null for any)
   * @param {string} linkType - Type of link connecting source to target
   * @param {string} targetType - Type of target node
   * @param {string|null} targetName - Name of target node (null for any)
   * @returns {Array} - Array of {source, link, target} objects
   */
  findRelationPattern(sourceType, sourceName, linkType, targetType, targetName) {
    const results = [];
    const links = this.atomspace.getLinks(linkType);

    for (const link of links) {
      if (link.outgoingSet.length !== 2) continue; // Skip links that don't have exactly 2 targets

      const [source, target] = link.outgoingSet;

      // Check if source matches criteria
      const sourceMatches = 
        (!sourceType || source.type === sourceType) &&
        (!sourceName || source.name === sourceName);

      // Check if target matches criteria
      const targetMatches = 
        (!targetType || target.type === targetType) &&
        (!targetName || target.name === targetName);

      if (sourceMatches && targetMatches) {
        results.push({ source, link, target });
      }
    }

    return results;
  }

  /**
   * Find transitive patterns: chains of relationships of the same type
   * @param {string} linkType - Type of link (e.g., InheritanceLink)
   * @param {number} maxDepth - Maximum length of chain to find
   * @returns {Array} - Array of relationship chains
   */
  findTransitivePattern(linkType, maxDepth = 3) {
    // Start with all links of the specified type
    const links = this.atomspace.getLinks(linkType);
    const results = [];
    
    // Build a graph representation for faster traversal
    const graph = new Map();
    
    for (const link of links) {
      if (link.outgoingSet.length !== 2) continue;
      
      const [source, target] = link.outgoingSet;
      
      if (!graph.has(source.id)) {
        graph.set(source.id, []);
      }
      
      graph.get(source.id).push({
        target: target,
        link: link
      });
    }
    
    // For each link, try to find chains starting from its source
    for (const link of links) {
      if (link.outgoingSet.length !== 2) continue;
      
      const [startNode] = link.outgoingSet;
      
      // Use depth-first search to find chains
      this._findChains(startNode, [], graph, results, maxDepth, 0);
    }
    
    return results;
  }
  
  /**
   * Helper method for depth-first search of chains
   * @private
   */
  _findChains(currentNode, currentPath, graph, results, maxDepth, depth) {
    // Base case: if we've reached maximum depth, stop
    if (depth >= maxDepth) return;
    
    // Get all connections from the current node
    const connections = graph.get(currentNode.id) || [];
    
    for (const { target, link } of connections) {
      // Add this link to the current path
      const newPath = [...currentPath, { source: currentNode, link, target }];
      
      // If path has at least one link, add it to results
      if (newPath.length > 0) {
        results.push([...newPath]);
      }
      
      // Continue the search from the target node
      this._findChains(target, newPath, graph, results, maxDepth, depth + 1);
    }
  }

  /**
   * Find "star" patterns - a center node connected to multiple other nodes
   * @param {string} centerType - Type of the center node
   * @param {string|null} centerName - Name of center node (null for any)
   * @param {Array} linkTypes - Array of link types to follow
   * @returns {Array} - Array of {center, connections} objects
   */
  findStarPattern(centerType, centerName, linkTypes = null) {
    // Get potential center nodes
    const centerNodes = this.findNodesByType(centerType, centerName);
    const results = [];

    for (const centerNode of centerNodes) {
      // Get all incoming links to this node
      const incomingLinks = this.atomspace.getIncomingLinks(centerNode);
      
      // Filter by link types if specified
      const filteredLinks = linkTypes 
        ? incomingLinks.filter(link => linkTypes.includes(link.type))
        : incomingLinks;
      
      if (filteredLinks.length > 0) {
        // Create a map of connections by link type
        const connections = new Map();
        
        for (const link of filteredLinks) {
          if (!connections.has(link.type)) {
            connections.set(link.type, []);
          }
          
          // Find the other node(s) in this link
          const otherNodes = link.outgoingSet.filter(node => node.id !== centerNode.id);
          
          connections.get(link.type).push({
            link: link,
            nodes: otherNodes
          });
        }
        
        results.push({
          center: centerNode,
          connections: Object.fromEntries(connections)
        });
      }
    }

    return results;
  }
}

// Create singleton instance
export const patternMatcher = new PatternMatcher(atomspace);