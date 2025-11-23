import React from 'react';
import { motion } from 'framer-motion';
import { SkillLevel } from '../../lib/agent-system';

// SVG kawaii agent avatars based on agent properties
const getAvatarSvg = (agent) => {
  const { colorScheme, style, accessory } = agent.avatar;
  
  // Color palette for agents
  const colors = [
    { primary: '#FF9AA2', secondary: '#FFB7B2', accent: '#FFDAC1' }, // Pink
    { primary: '#E2F0CB', secondary: '#B5EAD7', accent: '#C7CEEA' }, // Green
    { primary: '#FF99C8', secondary: '#FCF6BD', accent: '#E4C1F9' }, // Purple
    { primary: '#A9DEF9', secondary: '#D0F4DE', accent: '#E4C1F9' }, // Blue
    { primary: '#F1C0E8', secondary: '#CFBAF0', accent: '#A3C4F3' }, // Lavender
    { primary: '#FFC6FF', secondary: '#BDFFFD', accent: '#FFADAD' }, // Cyan
    { primary: '#FDFFB6', secondary: '#CAFFBF', accent: '#9BF6FF' }, // Yellow
    { primary: '#FFD6A5', secondary: '#FFADAD', accent: '#BDB2FF' }, // Orange
    { primary: '#FFFFFC', secondary: '#FFC6FF', accent: '#BDB2FF' }, // White
    { primary: '#A0C4FF', secondary: '#BDB2FF', accent: '#FFC6FF' }  // Light Blue
  ];
  
  // Get color scheme
  const color = colors[colorScheme % colors.length];
  
  // Head style variations
  const heads = [
    <circle cx="100" cy="100" r="80" fill={color.primary} stroke="#000" strokeWidth="3" />,
    <rect x="20" y="20" width="160" height="160" rx="20" fill={color.primary} stroke="#000" strokeWidth="3" />,
    <polygon points="100,20 180,100 100,180 20,100" fill={color.primary} stroke="#000" strokeWidth="3" />,
    <ellipse cx="100" cy="100" rx="90" ry="70" fill={color.primary} stroke="#000" strokeWidth="3" />,
    <path d="M50,20 C20,40 20,160 50,180 L150,180 C180,160 180,40 150,20 Z" fill={color.primary} stroke="#000" strokeWidth="3" />,
    <path d="M100,20 C140,20 170,60 170,100 C170,140 140,180 100,180 C60,180 30,140 30,100 C30,60 60,20 100,20 Z" fill={color.primary} stroke="#000" strokeWidth="3" />
  ];
  
  // Accessories variation
  const accessories = [
    <g></g>, // No accessory
    <g><rect x="70" y="30" width="60" height="20" rx="10" fill={color.accent} stroke="#000" strokeWidth="2" /></g>, // Hair bow
    <g><path d="M30,60 C40,30 160,30 170,60" fill="none" stroke="#000" strokeWidth="3" /></g>, // Headphones
    <g><circle cx="140" cy="60" r="15" fill={color.accent} stroke="#000" strokeWidth="2" /></g>, // Earring
    <g><rect x="70" y="20" width="60" height="30" rx="5" fill={color.accent} stroke="#000" strokeWidth="2" /></g>, // Hat top
    <g><path d="M40,70 C60,50 140,50 160,70" stroke="#000" strokeWidth="3" fill="none" /></g>, // Top smile
    <g><circle cx="60" cy="140" r="10" fill={color.accent} stroke="#000" strokeWidth="2" /><circle cx="140" cy="140" r="10" fill={color.accent} stroke="#000" strokeWidth="2" /></g>, // Cheeks
    <g><path d="M70,50 L130,50" stroke="#000" strokeWidth="3" /></g> // Serious face
  ];
  
  // Base eyes based on specialization
  let eyes;
  switch (agent.specialization) {
    case 'reasoning':
      eyes = <g><circle cx="70" cy="80" r="10" fill="#000" /><circle cx="130" cy="80" r="10" fill="#000" /><line x1="70" y1="110" x2="130" y2="110" stroke="#000" strokeWidth="3" /></g>;
      break;
    case 'language':
      eyes = <g><circle cx="70" cy="80" r="12" fill="#000" /><circle cx="130" cy="80" r="12" fill="#000" /><path d="M70,120 C85,130 115,130 130,120" stroke="#000" strokeWidth="3" fill="none" /></g>;
      break;
    case 'perception':
      eyes = <g><circle cx="70" cy="80" r="15" fill="#fff" stroke="#000" strokeWidth="2" /><circle cx="130" cy="80" r="15" fill="#fff" stroke="#000" strokeWidth="2" /><circle cx="70" cy="80" r="7" fill="#000" /><circle cx="130" cy="80" r="7" fill="#000" /><line x1="80" y1="120" x2="120" y2="120" stroke="#000" strokeWidth="3" /></g>;
      break;
    case 'pattern-recognition':
      eyes = <g><rect x="60" y="70" width="20" height="20" fill="#000" /><rect x="120" y="70" width="20" height="20" fill="#000" /><path d="M70,120 C85,110 115,110 130,120" stroke="#000" strokeWidth="3" fill="none" /></g>;
      break;
    case 'embodiment':
      eyes = <g><circle cx="70" cy="80" r="10" fill="#000" /><circle cx="130" cy="80" r="10" fill="#000" /><rect x="75" y="110" width="50" height="10" fill="#000" rx="5" /></g>;
      break;
    case 'creativity':
      eyes = <g><path d="M60,80 L80,80 L70,95 Z" fill="#000" /><path d="M120,80 L140,80 L130,95 Z" fill="#000" /><path d="M80,120 C95,130 105,130 120,120" stroke="#000" strokeWidth="3" fill="none" /></g>;
      break;
    case 'planning':
      eyes = <g><rect x="60" y="70" width="20" height="15" rx="5" fill="#000" /><rect x="120" y="70" width="20" height="15" rx="5" fill="#000" /><line x1="70" y1="110" x2="130" y2="110" stroke="#000" strokeWidth="3" /></g>;
      break;
    default:
      eyes = <g><circle cx="70" cy="80" r="10" fill="#000" /><circle cx="130" cy="80" r="10" fill="#000" /><path d="M80,120 C95,130 105,130 120,120" stroke="#000" strokeWidth="3" fill="none" /></g>;
  }
  
  // Combine all elements
  return (
    <svg width="200" height="200" viewBox="0 0 200 200">
      {/* Base head */}
      {heads[style % heads.length]}
      
      {/* Secondary features */}
      <circle cx="100" cy="150" r="30" fill={color.secondary} opacity="0.6" />
      
      {/* Eyes and expression */}
      {eyes}
      
      {/* Accessory */}
      {accessories[accessory % accessories.length]}
    </svg>
  );
};

// Badge based on skill level
const LevelBadge = ({ level }) => {
  let bgColor = "bg-gray-200";
  let textColor = "text-gray-700";
  
  switch (level) {
    case SkillLevel.NOVICE:
      bgColor = "bg-green-100";
      textColor = "text-green-800";
      break;
    case SkillLevel.APPRENTICE:
      bgColor = "bg-blue-100";
      textColor = "text-blue-800";
      break;
    case SkillLevel.ADEPT:
      bgColor = "bg-purple-100";
      textColor = "text-purple-800";
      break;
    case SkillLevel.EXPERT:
      bgColor = "bg-yellow-100";
      textColor = "text-yellow-800";
      break;
    case SkillLevel.MASTER:
      bgColor = "bg-red-100";
      textColor = "text-red-800";
      break;
  }
  
  return (
    <div className={`px-2 py-1 rounded-full text-xs font-medium ${bgColor} ${textColor}`}>
      {level}
    </div>
  );
};

const AgentCard = ({ agent, onClick, isSelected }) => {
  if (!agent) return null;
  
  const borderColor = isSelected 
    ? "border-blue-500 shadow-lg" 
    : "border-gray-200 hover:border-gray-300";
  
  return (
    <motion.div 
      className={`bg-white rounded-lg border-2 ${borderColor} overflow-hidden cursor-pointer transition-all duration-200`}
      onClick={() => onClick(agent.id)}
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.98 }}
      layout
    >
      <div className="p-4">
        <div className="flex items-start">
          <div className="w-24 h-24 mr-3 rounded-md overflow-hidden flex-shrink-0">
            {getAvatarSvg(agent)}
          </div>
          
          <div className="flex-1">
            <div className="flex justify-between items-start">
              <h3 className="text-lg font-bold text-gray-800">{agent.name}</h3>
              <LevelBadge level={agent.level} />
            </div>
            
            <p className="text-sm text-gray-600 capitalize">
              {agent.personality} • {agent.specialization.replace("-", " ")}
            </p>
            
            <div className="mt-2">
              <p className="text-xs font-semibold text-gray-700">Top Skills:</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {Object.entries(agent.skills)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 3)
                  .map(([skill, level]) => (
                    <div 
                      key={skill} 
                      className="px-2 py-1 bg-gray-100 rounded-md text-xs"
                    >
                      {skill}: {level.toFixed(1)}
                    </div>
                  ))
                }
              </div>
            </div>
          </div>
        </div>
        
        <div className="mt-2 pt-2 border-t border-gray-100">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full" 
              style={{ 
                width: `${Math.min(100, (agent.experience / 
                  (agent.level === SkillLevel.NOVICE ? 1000 : 
                   agent.level === SkillLevel.APPRENTICE ? 5000 :
                   agent.level === SkillLevel.ADEPT ? 15000 :
                   agent.level === SkillLevel.EXPERT ? 50000 : 100000)) * 100)}%` 
              }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Experience: {agent.experience.toFixed(0)} points
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export default AgentCard;