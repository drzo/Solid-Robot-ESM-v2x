import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AtomType } from '../lib/atomspace';

/**
 * Component that visualizes the Atomspace as a force-directed graph
 */
const AtomGraph = ({ atomspace }) => {
  const svgRef = useRef(null);
  
  // Convert Atomspace to graph data format
  const convertToGraphData = () => {
    const atoms = atomspace.getAtoms();
    
    // Create nodes array
    const nodes = atoms.map(atom => ({
      id: atom.id,
      type: atom.type,
      name: atom instanceof Node ? atom.name : atom.type,
      isNode: atom.constructor.name === 'Node',
      strength: atom.truthValue.strength,
      confidence: atom.truthValue.confidence,
      attention: atom.attentionValue,
    }));
    
    // Create links array
    const links = [];
    atoms.forEach(atom => {
      if (atom.constructor.name === 'Link') {
        atom.outgoingSet.forEach(outAtom => {
          links.push({
            source: atom.id,
            target: outAtom.id,
            type: atom.type
          });
        });
      }
    });
    
    return { nodes, links };
  };
  
  useEffect(() => {
    if (!atomspace || atomspace.getAtoms().length === 0) return;
    
    const { nodes, links } = convertToGraphData();
    const width = svgRef.current.clientWidth;
    const height = 600;
    
    // Clear previous visualization
    d3.select(svgRef.current).selectAll("*").remove();
    
    // Create SVG element
    const svg = d3.select(svgRef.current)
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", [0, 0, width, height]);
      
    // Define node colors by type
    const nodeColors = {
      [AtomType.CONCEPT_NODE]: "#4285F4", // Blue
      [AtomType.PREDICATE_NODE]: "#EA4335", // Red
      [AtomType.VARIABLE_NODE]: "#FBBC05", // Yellow
      [AtomType.NUMBER_NODE]: "#34A853", // Green
      [AtomType.INHERITANCE_LINK]: "#7E57C2", // Purple
      [AtomType.EVALUATION_LINK]: "#FF7043", // Orange
      [AtomType.LIST_LINK]: "#9E9E9E", // Grey
      [AtomType.MEMBER_LINK]: "#26A69A", // Teal
      [AtomType.AND_LINK]: "#5C6BC0", // Indigo
      [AtomType.OR_LINK]: "#EC407A", // Pink
    };
    
    // Default color for types not specified above
    const defaultColor = "#9E9E9E";
    
    // Create simulation
    const simulation = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id(d => d.id).distance(100))
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius(50));
    
    // Create links
    const link = svg.append("g")
      .attr("stroke", "#999")
      .attr("stroke-opacity", 0.6)
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke-width", 2);
    
    // Create nodes
    const node = svg.append("g")
      .selectAll("g")
      .data(nodes)
      .join("g")
      .call(drag(simulation));
    
    // Node circles with attention-based opacity
    node.append("circle")
      .attr("r", d => d.isNode ? 20 : 15)
      .attr("fill", d => nodeColors[d.type] || defaultColor)
      .attr("stroke", "#fff")
      .attr("stroke-width", 1.5)
      .attr("opacity", d => 0.3 + 0.7 * d.attention); // Attention affects opacity
    
    // Outer glow for high-attention atoms
    node.append("circle")
      .filter(d => d.attention > 0.5) // Only add glow to high-attention atoms
      .attr("r", d => (d.isNode ? 20 : 15) + 5)
      .attr("fill", "none")
      .attr("stroke", d => nodeColors[d.type] || defaultColor)
      .attr("stroke-width", d => 2 + 3 * d.attention)
      .attr("opacity", d => 0.3 * d.attention)
      .attr("stroke-dasharray", "3,3");
    
    // Node labels
    node.append("text")
      .attr("x", 0)
      .attr("y", d => d.isNode ? -25 : -20)
      .attr("text-anchor", "middle")
      .attr("fill", d => d.attention > 0.5 ? "#fff" : "#ccc") // Brighter text for high attention
      .style("font-size", "12px")
      .text(d => d.name)
      .clone(true).lower()
      .attr("fill", "none")
      .attr("stroke", "#000")
      .attr("stroke-width", 3);
    
    // Type labels
    node.append("text")
      .attr("x", 0)
      .attr("y", d => d.isNode ? 30 : 25)
      .attr("text-anchor", "middle")
      .attr("fill", "#ccc")
      .style("font-size", "10px")
      .text(d => d.type);
    
    // Small indicator for attention value
    node.append("text")
      .filter(d => d.attention > 0)
      .attr("x", d => d.isNode ? 25 : 20)
      .attr("y", 0)
      .attr("text-anchor", "start")
      .attr("fill", d => {
        if (d.attention > 0.7) return "#ff9900";
        if (d.attention > 0.5) return "#ffcc00";
        return "#ccc";
      })
      .style("font-size", "10px")
      .text(d => "★".repeat(Math.ceil(d.attention * 3))); // Show stars based on attention
    
    // Update node and link positions on simulation tick
    simulation.on("tick", () => {
      link
        .attr("x1", d => d.source.x)
        .attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x)
        .attr("y2", d => d.target.y);
        
      node.attr("transform", d => `translate(${d.x},${d.y})`);
    });
    
    // Define drag behavior for nodes
    function drag(simulation) {
      function dragstarted(event) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        event.subject.fx = event.subject.x;
        event.subject.fy = event.subject.y;
      }
      
      function dragged(event) {
        event.subject.fx = event.x;
        event.subject.fy = event.y;
      }
      
      function dragended(event) {
        if (!event.active) simulation.alphaTarget(0);
        event.subject.fx = null;
        event.subject.fy = null;
      }
      
      return d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended);
    }
    
    // Cleanup
    return () => {
      simulation.stop();
    };
  }, [atomspace]);
  
  return (
    <div className="w-full overflow-hidden border rounded-lg bg-gray-900">
      <svg ref={svgRef} className="w-full" />
    </div>
  );
};

export default AtomGraph;