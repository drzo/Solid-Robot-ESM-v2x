import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AgentPersonality, 
  AgentSpecialization, 
  useAcademyStore 
} from '../../lib/agent-system';

const AgentCreation = ({ onClose }) => {
  const createAgent = useAcademyStore(state => state.createAgent);
  
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [personality, setPersonality] = useState(AgentPersonality.CURIOUS);
  const [specialization, setSpecialization] = useState(AgentSpecialization.REASONING);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const handleNext = () => {
    if (step === 1 && name.trim().length < 2) {
      return; // Validate name
    }
    
    setStep(step + 1);
  };
  
  const handleBack = () => {
    setStep(step - 1);
  };
  
  const handleCreate = () => {
    setIsProcessing(true);
    
    // Create the agent
    createAgent(name, personality, specialization);
    
    // Close the modal after a short delay
    setTimeout(() => {
      setIsProcessing(false);
      onClose();
    }, 600);
  };
  
  // Personality descriptions
  const personalityDescriptions = {
    [AgentPersonality.ANALYTICAL]: "Takes a methodical approach, breaking down problems into logical components. Excels at data analysis and critical thinking.",
    [AgentPersonality.CURIOUS]: "Driven by a desire to explore and learn. Asks thoughtful questions and enjoys discovering new knowledge.",
    [AgentPersonality.CAUTIOUS]: "Carefully considers all options before acting. Thorough and detailed, with a focus on safety and accuracy.",
    [AgentPersonality.CREATIVE]: "Thinks outside conventional boundaries. Generates novel ideas and approaches to problems.",
    [AgentPersonality.DILIGENT]: "Persistent and hardworking. Follows through on tasks with careful attention to detail.",
    [AgentPersonality.EMPATHETIC]: "Understands different perspectives and communicates with sensitivity. Excellent at social interactions.",
    [AgentPersonality.LOGICAL]: "Prioritizes consistency and rational thinking. Makes decisions based on clear principles and evidence."
  };
  
  // Specialization descriptions
  const specializationDescriptions = {
    [AgentSpecialization.REASONING]: "Masters of logical inference and deduction. Excels at solving complex problems through systematic analysis.",
    [AgentSpecialization.PERCEPTION]: "Heightened awareness of environmental details. Notices subtle patterns and important information.",
    [AgentSpecialization.LANGUAGE]: "Gifted in language processing and generation. Creates clear, natural communication.",
    [AgentSpecialization.PATTERN_RECOGNITION]: "Identifies complex relationships and structures in data. Finds hidden connections.",
    [AgentSpecialization.EMBODIMENT]: "Understands physical interaction and spatial relationships. Navigates environments effectively.",
    [AgentSpecialization.CREATIVITY]: "Generates novel ideas and innovative approaches. Thinks beyond conventional limitations.",
    [AgentSpecialization.PLANNING]: "Develops detailed strategies and organizes actions. Excellent at resource management."
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <motion.div 
        className="bg-white rounded-lg max-w-md w-full mx-4 overflow-hidden"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
      >
        <div className="bg-blue-600 p-4 text-white">
          <h2 className="text-xl font-bold">Create New Agent</h2>
          <p className="text-sm text-blue-100">Step {step} of 3</p>
        </div>
        
        <div className="p-6">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Agent Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter a name for your agent"
                    maxLength={20}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Choose a unique name for your agent (2-20 characters)
                  </p>
                </div>
                
                <div className="pt-4">
                  <img 
                    src="https://images.pexels.com/photos/2599244/pexels-photo-2599244.jpeg?auto=compress&cs=tinysrgb&w=600" 
                    alt="Agent creation" 
                    className="w-full h-48 object-cover rounded-md"
                  />
                </div>
              </motion.div>
            )}
            
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Agent Personality
                  </label>
                  <select
                    value={personality}
                    onChange={(e) => setPersonality(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    {Object.values(AgentPersonality).map(p => (
                      <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                    ))}
                  </select>
                  
                  <div className="bg-gray-50 p-3 rounded-md mt-2">
                    <p className="text-sm text-gray-700">
                      {personalityDescriptions[personality]}
                    </p>
                  </div>
                </div>
                
                <div>
                  {/* Display small icons for each personality type */}
                  <div className="flex justify-between mt-2">
                    {Object.values(AgentPersonality).map(p => (
                      <div 
                        key={p}
                        className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
                          personality === p ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'
                        }`}
                        onClick={() => setPersonality(p)}
                      >
                        {p === 'analytical' && '🧠'}
                        {p === 'curious' && '🔍'}
                        {p === 'cautious' && '🛡️'}
                        {p === 'creative' && '🎨'}
                        {p === 'diligent' && '📋'}
                        {p === 'empathetic' && '💗'}
                        {p === 'logical' && '⚖️'}
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
            
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Agent Specialization
                  </label>
                  <select
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    {Object.values(AgentSpecialization).map(s => (
                      <option key={s} value={s}>
                        {s.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                      </option>
                    ))}
                  </select>
                  
                  <div className="bg-gray-50 p-3 rounded-md mt-2">
                    <p className="text-sm text-gray-700">
                      {specializationDescriptions[specialization]}
                    </p>
                  </div>
                </div>
                
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-gray-700">Agent Summary</h3>
                  <div className="bg-gray-50 p-3 rounded-md mt-1">
                    <p className="font-medium text-gray-800">{name}</p>
                    <p className="text-sm text-gray-600">
                      A <span className="capitalize">{personality}</span> agent specialized in{' '}
                      <span className="capitalize">{specialization.replace('-', ' ')}</span>
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        <div className="bg-gray-50 p-4 flex justify-between">
          {step > 1 ? (
            <button
              onClick={handleBack}
              className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-200 rounded-md"
            >
              Back
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-200 rounded-md"
            >
              Cancel
            </button>
          )}
          
          {step < 3 ? (
            <button
              onClick={handleNext}
              disabled={step === 1 && name.trim().length < 2}
              className={`px-4 py-2 rounded-md font-medium ${
                step === 1 && name.trim().length < 2
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleCreate}
              disabled={isProcessing}
              className={`px-4 py-2 rounded-md font-medium ${
                isProcessing
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}
            >
              {isProcessing ? 'Creating...' : 'Create Agent'}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default AgentCreation;