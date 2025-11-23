import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  useAcademyStore, 
  createExampleAcademy 
} from '../../lib/agent-system';
import AgentCard from './AgentCard';
import AgentDetail from './AgentDetail';
import AgentCreation from './AgentCreation';
import TrainingProgramCreation from './TrainingProgramCreation';
import TaskCreation from './TaskCreation';

const AcademyDashboard = () => {
  const [isCreatingAgent, setIsCreatingAgent] = useState(false);
  const [isCreatingProgram, setIsCreatingProgram] = useState(false);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [activeTab, setActiveTab] = useState('agents');
  const [analyticsData, setAnalyticsData] = useState(null);
  
  // Access academy state
  const { 
    agents, 
    trainingPrograms, 
    tasks, 
    selectedAgentId,
    selectAgent, 
    initializeStore,
    getPerformanceAnalytics
  } = useAcademyStore();
  
  // Initialize the store on component mount
  useEffect(() => {
    // Create example academy if it doesn't exist
    if (agents.length === 0) {
      createExampleAcademy();
    }
    
    // Initialize the store
    initializeStore();
    
    // Generate analytics
    setAnalyticsData(getPerformanceAnalytics());
  }, [agents.length, initializeStore, getPerformanceAnalytics]);
  
  // Update analytics when agents or tasks change
  useEffect(() => {
    setAnalyticsData(getPerformanceAnalytics());
  }, [agents, tasks, getPerformanceAnalytics]);
  
  // Render the main tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case 'agents':
        return (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">AI Agents</h2>
              <button
                onClick={() => setIsCreatingAgent(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Create New Agent
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {agents.map(agent => (
                <AgentCard 
                  key={agent.id} 
                  agent={agent} 
                  onClick={selectAgent}
                  isSelected={agent.id === selectedAgentId}
                />
              ))}
              
              {agents.length === 0 && (
                <div className="col-span-2 bg-gray-50 p-6 rounded-lg text-center">
                  <p className="text-gray-500">No agents created yet. Create your first agent to get started.</p>
                </div>
              )}
            </div>
          </div>
        );
        
      case 'training':
        return (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Training Programs</h2>
              <button
                onClick={() => setIsCreatingProgram(true)}
                className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
              >
                Create New Program
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {trainingPrograms.map(program => (
                <div 
                  key={program.id}
                  className="bg-white p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
                >
                  <h3 className="font-bold text-gray-800">{program.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">{program.description}</p>
                  
                  <div className="mt-3">
                    <p className="text-xs font-medium text-gray-500">Skills Trained:</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {program.steps.map((step, i) => (
                        <div key={i} className="px-2 py-1 bg-purple-50 text-purple-700 text-xs rounded">
                          {step.skill} ({step.duration}m)
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="mt-3 text-xs text-gray-500">
                    Total duration: {program.steps.reduce((acc, step) => acc + step.duration, 0)} minutes
                  </div>
                </div>
              ))}
              
              {trainingPrograms.length === 0 && (
                <div className="col-span-3 bg-gray-50 p-6 rounded-lg text-center">
                  <p className="text-gray-500">No training programs created yet.</p>
                </div>
              )}
            </div>
          </div>
        );
        
      case 'tasks':
        return (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Tasks</h2>
              <button
                onClick={() => setIsCreatingTask(true)}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                Create New Task
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold text-gray-700 mb-2">Available Tasks</h3>
                {tasks.filter(task => !task.completed).length > 0 ? (
                  <div className="space-y-2">
                    {tasks
                      .filter(task => !task.completed)
                      .map(task => (
                        <div 
                          key={task.id}
                          className="bg-white p-4 border border-gray-200 rounded-lg"
                        >
                          <h4 className="font-medium text-gray-800">{task.name}</h4>
                          <p className="text-xs text-gray-500 mt-1 capitalize">
                            Type: {task.type.replace('_', ' ')}
                          </p>
                          <p className="text-xs text-gray-500">
                            Created: {new Date(task.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    }
                  </div>
                ) : (
                  <div className="bg-gray-50 p-4 rounded-lg text-center">
                    <p className="text-gray-500">No available tasks.</p>
                  </div>
                )}
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-700 mb-2">Completed Tasks</h3>
                {tasks.filter(task => task.completed).length > 0 ? (
                  <div className="space-y-2">
                    {tasks
                      .filter(task => task.completed)
                      .map(task => (
                        <div 
                          key={task.id}
                          className="bg-white p-4 border border-gray-200 rounded-lg"
                        >
                          <div className="flex justify-between">
                            <h4 className="font-medium text-gray-800">{task.name}</h4>
                            <span 
                              className={`text-xs px-2 py-1 rounded ${
                                task.results?.success 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {task.results?.success ? 'Success' : 'Failed'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            Completed by: {agents.find(a => a.id === task.assignedTo)?.name || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(task.completedAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    }
                  </div>
                ) : (
                  <div className="bg-gray-50 p-4 rounded-lg text-center">
                    <p className="text-gray-500">No completed tasks yet.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
        
      case 'analytics':
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-800">Academy Analytics</h2>
            
            {analyticsData && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 border border-gray-200 rounded-lg">
                  <h3 className="text-sm font-medium text-gray-500">Total Agents</h3>
                  <p className="text-2xl font-bold text-gray-800 mt-1">{analyticsData.totalAgents}</p>
                </div>
                
                <div className="bg-white p-4 border border-gray-200 rounded-lg">
                  <h3 className="text-sm font-medium text-gray-500">Task Completion Rate</h3>
                  <p className="text-2xl font-bold text-gray-800 mt-1">
                    {(analyticsData.taskCompletionRate * 100).toFixed(0)}%
                  </p>
                </div>
                
                <div className="bg-white p-4 border border-gray-200 rounded-lg">
                  <h3 className="text-sm font-medium text-gray-500">Top Specialization</h3>
                  <p className="text-2xl font-bold text-gray-800 mt-1 capitalize">
                    {Object.entries(analyticsData.specializationDistribution || {})
                      .sort((a, b) => b[1] - a[1])
                      .map(([spec]) => spec.replace('-', ' '))[0] || 'None'}
                  </p>
                </div>
                
                <div className="bg-white p-4 border border-gray-200 rounded-lg">
                  <h3 className="text-sm font-medium text-gray-500">Average Skill Level</h3>
                  <p className="text-2xl font-bold text-gray-800 mt-1">
                    {Object.values(analyticsData.averageSkillLevels || {}).length > 0
                      ? (Object.values(analyticsData.averageSkillLevels)
                          .reduce((sum, { total, count }) => sum + (total / count), 0) / 
                          Object.values(analyticsData.averageSkillLevels).length
                        ).toFixed(1)
                      : '0.0'
                    }
                  </p>
                </div>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div className="bg-white p-4 border border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-3">Specialization Distribution</h3>
                {analyticsData && (
                  <div className="space-y-2">
                    {Object.entries(analyticsData.specializationDistribution || {})
                      .sort((a, b) => b[1] - a[1])
                      .map(([specialization, count]) => (
                        <div key={specialization} className="flex items-center space-x-2">
                          <div className="w-24 text-sm capitalize">{specialization.replace('-', ' ')}</div>
                          <div className="flex-1 h-4 bg-gray-200 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-500"
                              style={{
                                width: `${(count / analyticsData.totalAgents) * 100}%`
                              }}
                            ></div>
                          </div>
                          <div className="text-sm text-gray-600">{count}</div>
                        </div>
                      ))
                    }
                  </div>
                )}
              </div>
              
              <div className="bg-white p-4 border border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-3">Average Skill Levels</h3>
                {analyticsData && (
                  <div className="space-y-2">
                    {Object.entries(analyticsData.averageSkillLevels || {})
                      .sort((a, b) => (b[1].total / b[1].count) - (a[1].total / a[1].count))
                      .map(([skill, { total, count }]) => (
                        <div key={skill} className="flex items-center space-x-2">
                          <div className="w-32 text-sm">{skill}</div>
                          <div className="flex-1 h-4 bg-gray-200 rounded-full overflow-hidden">
                            <div 
                              className={`h-full ${
                                (total / count) > 7 ? 'bg-green-500' :
                                (total / count) > 5 ? 'bg-blue-500' :
                                (total / count) > 3 ? 'bg-yellow-500' :
                                'bg-red-500'
                              }`}
                              style={{
                                width: `${(total / count) * 10}%`
                              }}
                            ></div>
                          </div>
                          <div className="text-sm text-gray-600">{(total / count).toFixed(1)}</div>
                        </div>
                      ))
                    }
                  </div>
                )}
              </div>
              
              <div className="bg-white p-4 border border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-3">Top Performers</h3>
                {analyticsData && analyticsData.topPerformers.length > 0 ? (
                  <div className="space-y-3">
                    {analyticsData.topPerformers.map((agent, index) => (
                      <div 
                        key={agent.id}
                        className="flex items-center p-2 bg-gray-50 rounded-md"
                      >
                        <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-sm mr-2">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{agent.name}</p>
                          <p className="text-xs text-gray-500">
                            {agent.level} • {agent.experience.toFixed(0)} XP
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No data available</p>
                )}
              </div>
              
              <div className="bg-white p-4 border border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-3">Recent Activity</h3>
                <div className="space-y-2">
                  {tasks
                    .filter(task => task.completed)
                    .sort((a, b) => b.completedAt - a.completedAt)
                    .slice(0, 5)
                    .map(task => (
                      <div key={task.id} className="text-sm border-l-2 border-gray-300 pl-3 py-1">
                        <p className="font-medium text-gray-800">
                          {agents.find(a => a.id === task.assignedTo)?.name || 'Unknown'} completed "{task.name}"
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(task.completedAt).toLocaleString()}
                        </p>
                      </div>
                    ))
                  }
                  
                  {tasks.filter(task => task.completed).length === 0 && (
                    <p className="text-gray-500 text-sm">No recent activity</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
        
      default:
        return <div>Unknown tab</div>;
    }
  };
  
  return (
    <div className="bg-gray-100 p-6 rounded-lg">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">OpenCog Training Academy</h1>
        <div className="space-x-1">
          <button
            onClick={() => setActiveTab('agents')}
            className={`px-3 py-2 text-sm font-medium rounded ${
              activeTab === 'agents' 
                ? 'bg-blue-600 text-white' 
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Agents
          </button>
          <button
            onClick={() => setActiveTab('training')}
            className={`px-3 py-2 text-sm font-medium rounded ${
              activeTab === 'training' 
                ? 'bg-blue-600 text-white' 
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Training
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`px-3 py-2 text-sm font-medium rounded ${
              activeTab === 'tasks' 
                ? 'bg-blue-600 text-white' 
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Tasks
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-3 py-2 text-sm font-medium rounded ${
              activeTab === 'analytics' 
                ? 'bg-blue-600 text-white' 
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Analytics
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          {renderTabContent()}
        </div>
        
        <div className="md:col-span-1">
          <AgentDetail />
        </div>
      </div>
      
      {/* Modal dialogs */}
      {isCreatingAgent && (
        <AgentCreation onClose={() => setIsCreatingAgent(false)} />
      )}
      
      {isCreatingProgram && (
        <TrainingProgramCreation onClose={() => setIsCreatingProgram(false)} />
      )}
      
      {isCreatingTask && (
        <TaskCreation onClose={() => setIsCreatingTask(false)} />
      )}
    </div>
  );
};

export default AcademyDashboard;