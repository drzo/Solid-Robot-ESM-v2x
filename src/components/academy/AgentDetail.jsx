import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAcademyStore } from '../../lib/agent-system';

const AgentDetail = () => {
  const selectedAgentId = useAcademyStore(state => state.selectedAgentId);
  const agent = useAcademyStore(state => {
    return selectedAgentId ? 
      state.agents.find(a => a.id === selectedAgentId) : null;
  });
  const trainingPrograms = useAcademyStore(state => state.trainingPrograms);
  const tasks = useAcademyStore(state => state.tasks);
  const assignTrainingProgram = useAcademyStore(state => state.assignTrainingProgram);
  const assignTask = useAcademyStore(state => state.assignTask);
  const trainAgent = useAcademyStore(state => state.trainAgent);
  
  const [activeTab, setActiveTab] = useState('overview');
  const [trainingSkill, setTrainingSkill] = useState('reasoning');
  const [trainingDuration, setTrainingDuration] = useState(60);
  const [trainingResults, setTrainingResults] = useState(null);
  const [assignResults, setAssignResults] = useState(null);
  
  if (!agent) {
    return (
      <div className="bg-white rounded-lg p-6 text-center">
        <p className="text-gray-500">Select an agent to see details</p>
      </div>
    );
  }
  
  const handleAssignTraining = (programId) => {
    try {
      const results = assignTrainingProgram(agent.id, programId);
      setAssignResults({
        type: 'success',
        title: 'Training Complete',
        message: `${agent.name} completed the training program successfully.`,
        details: results
      });
    } catch (error) {
      setAssignResults({
        type: 'error',
        title: 'Training Failed',
        message: error.message
      });
    }
  };
  
  const handleAssignTask = (taskId) => {
    try {
      const results = assignTask(agent.id, taskId);
      setAssignResults({
        type: 'success',
        title: 'Task Completed',
        message: `${agent.name} completed the task with ${results.results.success ? 'success' : 'failure'}.`,
        details: results
      });
    } catch (error) {
      setAssignResults({
        type: 'error',
        title: 'Task Failed',
        message: error.message
      });
    }
  };
  
  const handleCustomTraining = () => {
    try {
      const results = trainAgent(agent.id, trainingSkill, trainingDuration);
      setTrainingResults({
        type: 'success',
        title: 'Training Complete',
        message: `${agent.name} trained in ${trainingSkill} for ${trainingDuration} minutes.`,
        details: results
      });
    } catch (error) {
      setTrainingResults({
        type: 'error',
        title: 'Training Failed',
        message: error.message
      });
    }
  };
  
  return (
    <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
      <div className="p-6">
        <h2 className="text-2xl font-bold text-gray-800">{agent.name}</h2>
        <p className="text-sm text-gray-600 capitalize">
          {agent.personality} • {agent.specialization.replace("-", " ")} • Level: {agent.level}
        </p>
        
        {/* Tabs */}
        <div className="flex border-b border-gray-200 mt-4">
          <button
            className={`py-2 px-4 font-medium text-sm ${
              activeTab === 'overview' 
                ? 'text-blue-600 border-b-2 border-blue-600' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={`py-2 px-4 font-medium text-sm ${
              activeTab === 'skills' 
                ? 'text-blue-600 border-b-2 border-blue-600' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('skills')}
          >
            Skills
          </button>
          <button
            className={`py-2 px-4 font-medium text-sm ${
              activeTab === 'training' 
                ? 'text-blue-600 border-b-2 border-blue-600' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('training')}
          >
            Training
          </button>
          <button
            className={`py-2 px-4 font-medium text-sm ${
              activeTab === 'tasks' 
                ? 'text-blue-600 border-b-2 border-blue-600' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('tasks')}
          >
            Tasks
          </button>
          <button
            className={`py-2 px-4 font-medium text-sm ${
              activeTab === 'achievements' 
                ? 'text-blue-600 border-b-2 border-blue-600' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('achievements')}
          >
            Achievements
          </button>
        </div>
        
        {/* Tab Content */}
        <div className="mt-4">
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="flex items-start">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-800">Agent Details</h3>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Personality</p>
                      <p className="text-sm text-gray-800 capitalize">{agent.personality}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500">Specialization</p>
                      <p className="text-sm text-gray-800 capitalize">{agent.specialization.replace("-", " ")}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500">Level</p>
                      <p className="text-sm text-gray-800">{agent.level}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500">Experience</p>
                      <p className="text-sm text-gray-800">{agent.experience.toFixed(0)} points</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Top Skills</h3>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {Object.entries(agent.skills)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 6)
                    .map(([skill, level]) => (
                      <div key={skill} className="bg-gray-50 p-2 rounded-md">
                        <p className="text-xs font-medium text-gray-500">{skill}</p>
                        <div className="flex items-center mt-1">
                          <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full" 
                              style={{ width: `${(level / 10) * 100}%` }}
                            ></div>
                          </div>
                          <p className="text-xs text-gray-700">{level.toFixed(1)}</p>
                        </div>
                      </div>
                    ))
                  }
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Recent Activity</h3>
                <div className="mt-2 space-y-2">
                  {agent.achievements.length > 0 ? (
                    agent.achievements
                      .sort((a, b) => b.timestamp - a.timestamp)
                      .slice(0, 5)
                      .map((achievement, index) => (
                        <div key={index} className="border-l-2 border-blue-500 pl-3 py-1">
                          <p className="text-sm font-medium text-gray-800">{achievement.name}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(achievement.timestamp).toLocaleString()}
                          </p>
                        </div>
                      ))
                  ) : (
                    <p className="text-sm text-gray-500">No recent activity</p>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'skills' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Skill Breakdown</h3>
                <div className="mt-3 space-y-3">
                  {Object.entries(agent.skills).map(([skill, level]) => (
                    <div key={skill} className="space-y-1">
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium text-gray-700">{skill}</p>
                        <p className="text-sm text-gray-600">{level.toFixed(1)}/10</p>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div 
                          className={`h-2.5 rounded-full ${
                            level > 7 ? 'bg-green-600' : 
                            level > 5 ? 'bg-blue-600' : 
                            level > 3 ? 'bg-yellow-500' : 
                            'bg-red-500'
                          }`}
                          style={{ width: `${(level / 10) * 100}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500">
                        {level < 3 && 'Basic understanding'}
                        {level >= 3 && level < 5 && 'Developing competence'}
                        {level >= 5 && level < 7 && 'Proficient application'}
                        {level >= 7 && level < 9 && 'Advanced mastery'}
                        {level >= 9 && 'Expert level proficiency'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Skill Analysis</h3>
                <div className="p-4 bg-gray-50 rounded-lg mt-2">
                  <p className="text-sm text-gray-700">
                    <strong>{agent.name}</strong> is specialized in <strong className="capitalize">{agent.specialization.replace("-", " ")}</strong> with 
                    a <strong>{agent.personality}</strong> personality.
                  </p>
                  <p className="text-sm text-gray-700 mt-2">
                    {agent.specialization === 'reasoning' && 'This agent excels at logical analysis and deduction, making it ideal for problem-solving tasks that require careful thought.'}
                    {agent.specialization === 'perception' && 'This agent has heightened awareness and observational skills, allowing it to detect subtle patterns and important details.'}
                    {agent.specialization === 'language' && 'This agent is gifted in language processing and generation, making it excellent for communication and content creation.'}
                    {agent.specialization === 'pattern-recognition' && 'This agent can identify complex patterns and relationships within data, making it valuable for analysis tasks.'}
                    {agent.specialization === 'embodiment' && 'This agent understands physical interactions and spatial relationships, making it suitable for navigation and interaction tasks.'}
                    {agent.specialization === 'creativity' && 'This agent excels at generating novel ideas and approaches, making it perfect for creative problem-solving and innovation.'}
                    {agent.specialization === 'planning' && 'This agent is skilled at developing strategies and organizing actions, making it excellent for project management tasks.'}
                  </p>
                  
                  <p className="text-sm text-gray-700 mt-2">
                    {agent.personality === 'analytical' && 'Their analytical personality enhances their ability to break down complex problems into manageable parts.'}
                    {agent.personality === 'curious' && 'Their curious personality drives them to explore new ideas and continuously expand their knowledge.'}
                    {agent.personality === 'cautious' && 'Their cautious personality ensures thorough validation and verification of all conclusions.'}
                    {agent.personality === 'creative' && 'Their creative personality allows them to think outside conventional boundaries and find innovative solutions.'}
                    {agent.personality === 'diligent' && 'Their diligent personality guarantees meticulous attention to detail and persistence in completing tasks.'}
                    {agent.personality === 'empathetic' && 'Their empathetic personality helps them understand different perspectives and communicate effectively.'}
                    {agent.personality === 'logical' && 'Their logical personality ensures consistent and methodical reasoning in all situations.'}
                  </p>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'training' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Available Training Programs</h3>
                <div className="mt-2 space-y-3">
                  {trainingPrograms.map(program => (
                    <div key={program.id} className="border border-gray-200 rounded-lg p-3">
                      <h4 className="font-medium text-gray-800">{program.name}</h4>
                      <p className="text-sm text-gray-600 mt-1">{program.description}</p>
                      
                      <div className="mt-2">
                        <p className="text-xs font-medium text-gray-500">Skills Trained:</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {program.steps.map((step, index) => (
                            <div key={index} className="text-xs bg-gray-100 px-2 py-1 rounded">
                              {step.skill} ({step.duration} min)
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      <button
                        className="mt-3 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                        onClick={() => handleAssignTraining(program.id)}
                      >
                        Assign Training
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Custom Training</h3>
                <div className="mt-2 p-4 border border-gray-200 rounded-lg">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Skill to Train</label>
                      <select
                        className="mt-1 block w-full py-2 px-3 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        value={trainingSkill}
                        onChange={(e) => setTrainingSkill(e.target.value)}
                      >
                        {Object.keys(agent.skills).map(skill => (
                          <option key={skill} value={skill}>{skill}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Duration (minutes)</label>
                      <input
                        type="number"
                        className="mt-1 block w-full py-2 px-3 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        value={trainingDuration}
                        onChange={(e) => setTrainingDuration(Math.max(1, parseInt(e.target.value) || 0))}
                        min="1"
                      />
                    </div>
                  </div>
                  
                  <button
                    className="mt-3 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                    onClick={handleCustomTraining}
                  >
                    Start Training
                  </button>
                  
                  {trainingResults && (
                    <motion.div 
                      className={`mt-3 p-2 rounded text-sm ${
                        trainingResults.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                      }`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <p className="font-medium">{trainingResults.title}</p>
                      <p>{trainingResults.message}</p>
                      {trainingResults.details && (
                        <div className="mt-1 text-xs">
                          <p>Previous level: {trainingResults.details.oldLevel.toFixed(1)}</p>
                          <p>New level: {trainingResults.details.newLevel.toFixed(1)}</p>
                          <p>Improvement: +{trainingResults.details.improvement.toFixed(2)}</p>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Available Tasks</h3>
                <div className="mt-2 space-y-3">
                  {tasks
                    .filter(task => !task.completed)
                    .map(task => (
                      <div key={task.id} className="border border-gray-200 rounded-lg p-3">
                        <h4 className="font-medium text-gray-800">{task.name}</h4>
                        <p className="text-xs text-gray-500 mt-1 capitalize">Type: {task.type.replace("_", " ")}</p>
                        
                        <button
                          className="mt-3 px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                          onClick={() => handleAssignTask(task.id)}
                        >
                          Assign Task
                        </button>
                      </div>
                    ))}
                  
                  {tasks.filter(task => !task.completed).length === 0 && (
                    <p className="text-sm text-gray-500">No tasks available. Create new tasks from the Tasks tab.</p>
                  )}
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Completed Tasks</h3>
                <div className="mt-2 space-y-3">
                  {tasks
                    .filter(task => task.completed && task.assignedTo === agent.id)
                    .map(task => (
                      <div key={task.id} className="border border-gray-200 rounded-lg p-3">
                        <div className="flex justify-between items-start">
                          <h4 className="font-medium text-gray-800">{task.name}</h4>
                          <span 
                            className={`text-xs px-2 py-1 rounded ${
                              task.results?.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {task.results?.success ? 'Success' : 'Failed'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(task.completedAt).toLocaleString()}
                        </p>
                        
                        <p className="text-sm mt-2">{task.results?.message}</p>
                      </div>
                    ))}
                  
                  {tasks.filter(task => task.completed && task.assignedTo === agent.id).length === 0 && (
                    <p className="text-sm text-gray-500">No completed tasks yet.</p>
                  )}
                </div>
              </div>
              
              {assignResults && (
                <motion.div 
                  className={`p-3 rounded ${
                    assignResults.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                  }`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <p className="font-medium">{assignResults.title}</p>
                  <p className="text-sm">{assignResults.message}</p>
                </motion.div>
              )}
            </div>
          )}
          
          {activeTab === 'achievements' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">Agent Achievements</h3>
              {agent.achievements.length > 0 ? (
                <div className="relative">
                  <div className="absolute h-full w-0.5 bg-gray-200 left-2.5"></div>
                  <ul className="space-y-4">
                    {agent.achievements
                      .sort((a, b) => b.timestamp - a.timestamp)
                      .map((achievement, index) => (
                        <li key={index} className="ml-6 relative">
                          <span className="absolute -left-6 flex h-5 w-5 items-center justify-center rounded-full bg-blue-500 text-white">
                            {achievement.type === 'level_up' ? '⭐' : '✓'}
                          </span>
                          <div className="rounded-lg border border-gray-200 p-3">
                            <p className="font-medium text-gray-800">{achievement.name}</p>
                            <p className="text-xs text-gray-500">
                              {new Date(achievement.timestamp).toLocaleString()}
                            </p>
                            {achievement.details && (
                              <p className="text-sm text-gray-600 mt-1">{achievement.details}</p>
                            )}
                          </div>
                        </li>
                      ))
                    }
                  </ul>
                </div>
              ) : (
                <p className="text-sm text-gray-500">This agent hasn't earned any achievements yet.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AgentDetail;