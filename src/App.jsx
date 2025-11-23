import { useState, useEffect } from 'react';
import { atomspace, createExampleKnowledgeBase } from './lib/atomspace';
import AtomGraph from './components/AtomGraph';
import AtomspaceControls from './components/AtomspaceControls';
import AtomList from './components/AtomList';
import ReasoningControls from './components/ReasoningControls';
import AttentionControls from './components/AttentionControls';
import PatternMatcherControls from './components/PatternMatcherControls';
import DatabaseControls from './components/DatabaseControls';
import AcademyDashboard from './components/academy/AcademyDashboard';

function App() {
  const [, setUpdateTime] = useState(Date.now());
  const [activeView, setActiveView] = useState('atomspace'); // 'atomspace' or 'academy'
  
  // Force a re-render when atomspace changes
  const handleAtomspaceUpdate = () => {
    setUpdateTime(Date.now());
  };
  
  // Initialize with example data
  useEffect(() => {
    // Wait for atomspace to load from storage before possibly creating example data
    const timer = setTimeout(() => {
      // Only create example data if the atomspace is empty
      if (atomspace.getAtoms().length === 0) {
        createExampleKnowledgeBase();
      }
      handleAtomspaceUpdate();
    }, 500);
    
    return () => clearTimeout(timer);
  }, []);
  
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <header className="bg-gray-800 py-4 border-b border-gray-700">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold">OpenCog Web</h1>
              <p className="text-gray-400">A simplified web implementation of OpenCog's Cognitive Architecture</p>
            </div>
            
            <div className="space-x-2">
              <button 
                onClick={() => setActiveView('atomspace')}
                className={`px-4 py-2 rounded-md font-medium ${
                  activeView === 'atomspace' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                }`}
              >
                Atomspace Explorer
              </button>
              <button 
                onClick={() => setActiveView('academy')}
                className={`px-4 py-2 rounded-md font-medium ${
                  activeView === 'academy' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                }`}
              >
                Training Academy
              </button>
            </div>
          </div>
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-8">
        {activeView === 'atomspace' ? (
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Left sidebar with controls */}
            <div className="w-full lg:w-1/3 space-y-6">
              <AtomspaceControls 
                atomspace={atomspace} 
                onUpdate={handleAtomspaceUpdate} 
              />
              
              <DatabaseControls
                atomspace={atomspace}
                onUpdate={handleAtomspaceUpdate}
              />
              
              <AttentionControls
                onUpdate={handleAtomspaceUpdate}
              />
              
              <ReasoningControls 
                onUpdate={handleAtomspaceUpdate}
              />
              
              <PatternMatcherControls
                onUpdate={handleAtomspaceUpdate}
              />
              
              <AtomList atomspace={atomspace} />
            </div>
            
            {/* Main content area with graph visualization */}
            <div className="w-full lg:w-2/3">
              <div className="p-4 bg-gray-800 rounded-lg">
                <h2 className="text-xl font-bold text-gray-100 mb-4">Atomspace Visualization</h2>
                <AtomGraph atomspace={atomspace} />
              </div>
              
              <div className="mt-6 p-4 bg-gray-800 rounded-lg">
                <h2 className="text-xl font-bold text-gray-100 mb-4">About OpenCog and Atomspace</h2>
                <p className="text-gray-300">
                  This is a simplified web-based implementation of OpenCog's Atomspace - the fundamental knowledge 
                  representation framework that stores information as a hypergraph of Atoms (Nodes and Links).
                </p>
                <p className="text-gray-300 mt-2">
                  The visualizer above shows Nodes (concepts, predicates) and Links (relationships between Atoms). 
                  You can create new Nodes and Links using the controls, or generate an example knowledge base.
                </p>
                <p className="text-gray-300 mt-2">
                  The system demonstrates several key OpenCog components:
                </p>
                <ul className="list-disc pl-6 text-gray-300 mt-2">
                  <li><strong>Atomspace</strong> - Knowledge representation as a hypergraph</li>
                  <li><strong>URE (Unified Rule Engine)</strong> - Automated reasoning to infer new knowledge</li>
                  <li><strong>ECAN (Economic Attention Allocation)</strong> - Focuses cognitive resources on important information</li>
                  <li><strong>Pattern Matcher</strong> - Finds subgraphs matching specified patterns</li>
                  <li><strong>Database Integration</strong> - Persistent storage using Supabase</li>
                </ul>
                <p className="text-gray-300 mt-2">
                  Learn more about the concepts in the <a href="/docs/" className="text-blue-400 hover:underline">documentation</a>.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <AcademyDashboard />
        )}
      </main>
    </div>
  );
}

export default App;