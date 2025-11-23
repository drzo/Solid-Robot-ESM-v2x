import { atomspace, AtomType } from './atomspace';
import { v4 as uuidv4 } from 'uuid';
import { ure } from './ure';
import { ecan } from './ecan';
import { patternMatcher } from './pattern-matcher';
import { create } from 'zustand';
import { academyStorage } from './academy-storage';

/**
 * Agent System for OpenCog Training Academy
 * 
 * This implements a system for creating and training virtual agents
 * with specialized skills within the OpenCog framework.
 */

// Agent specialization types
export const AgentSpecialization = {
  REASONING: 'reasoning',
  PERCEPTION: 'perception',
  LANGUAGE: 'language',
  PATTERN_RECOGNITION: 'pattern-recognition',
  EMBODIMENT: 'embodiment',
  CREATIVITY: 'creativity',
  PLANNING: 'planning',
};

// Agent personalities
export const AgentPersonality = {
  ANALYTICAL: 'analytical',
  CURIOUS: 'curious',
  CAUTIOUS: 'cautious',
  CREATIVE: 'creative',
  DILIGENT: 'diligent',
  EMPATHETIC: 'empathetic',
  LOGICAL: 'logical',
};

// Agent skill levels
export const SkillLevel = {
  NOVICE: 'novice',
  APPRENTICE: 'apprentice',
  ADEPT: 'adept',
  EXPERT: 'expert',
  MASTER: 'master',
};

/**
 * Agent class represents a virtual agent in the system
 */
export class Agent {
  constructor(name, personality, specialization) {
    this.id = uuidv4();
    this.name = name;
    this.personality = personality;
    this.specialization = specialization;
    this.skills = {};
    this.experience = 0;
    this.level = SkillLevel.NOVICE;
    this.achievements = [];
    this.lastTrainingTimestamp = Date.now();
    this.avatar = this._generateAvatar();
    this.knowledgeBase = new Set(); // IDs of atoms this agent has learned
    
    // Initialize skills based on specialization
    this._initializeSkills();
    
    // Create agent representation in Atomspace
    this._createAtomspaceRepresentation();
    
    // Save agent to storage
    this._saveAgent();
  }
  
  /**
   * Generate an avatar identifier for the agent
   * @private
   */
  _generateAvatar() {
    // Simple algorithm to deterministically generate an avatar based on name and specialization
    const seed = this.name + this.specialization;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = ((hash << 5) - hash) + seed.charCodeAt(i);
      hash |= 0; // Convert to 32bit integer
    }
    
    // Use the hash to select avatar properties
    const colorIndex = Math.abs(hash) % 10;
    const styleIndex = Math.abs(hash >> 8) % 6;
    const accessoryIndex = Math.abs(hash >> 16) % 8;
    
    return {
      colorScheme: colorIndex,
      style: styleIndex,
      accessory: accessoryIndex
    };
  }
  
  /**
   * Initialize skills based on specialization
   * @private
   */
  _initializeSkills() {
    // Base skills all agents have
    this.skills = {
      reasoning: 1,
      perception: 1,
      language: 1,
      patternRecognition: 1,
      embodiment: 1,
      creativity: 1,
      planning: 1,
    };
    
    // Boost main specialization
    switch (this.specialization) {
      case AgentSpecialization.REASONING:
        this.skills.reasoning = 3;
        this.skills.planning += 1;
        break;
      case AgentSpecialization.PERCEPTION:
        this.skills.perception = 3;
        this.skills.patternRecognition += 1;
        break;
      case AgentSpecialization.LANGUAGE:
        this.skills.language = 3;
        this.skills.creativity += 1;
        break;
      case AgentSpecialization.PATTERN_RECOGNITION:
        this.skills.patternRecognition = 3;
        this.skills.perception += 1;
        break;
      case AgentSpecialization.EMBODIMENT:
        this.skills.embodiment = 3;
        this.skills.perception += 1;
        break;
      case AgentSpecialization.CREATIVITY:
        this.skills.creativity = 3;
        this.skills.language += 1;
        break;
      case AgentSpecialization.PLANNING:
        this.skills.planning = 3;
        this.skills.reasoning += 1;
        break;
    }
    
    // Personality modifiers
    switch (this.personality) {
      case AgentPersonality.ANALYTICAL:
        this.skills.reasoning += 1;
        this.skills.patternRecognition += 1;
        break;
      case AgentPersonality.CURIOUS:
        this.skills.perception += 1;
        this.skills.creativity += 1;
        break;
      case AgentPersonality.CAUTIOUS:
        this.skills.planning += 1;
        this.skills.reasoning += 1;
        break;
      case AgentPersonality.CREATIVE:
        this.skills.creativity += 2;
        break;
      case AgentPersonality.DILIGENT:
        this.skills.planning += 1;
        this.skills.embodiment += 1;
        break;
      case AgentPersonality.EMPATHETIC:
        this.skills.language += 1;
        this.skills.perception += 1;
        break;
      case AgentPersonality.LOGICAL:
        this.skills.reasoning += 2;
        break;
    }
  }
  
  /**
   * Create a representation of this agent in the Atomspace
   * @private
   */
  _createAtomspaceRepresentation() {
    // Create a ConceptNode for the agent
    const agentNode = atomspace.addNode(AtomType.CONCEPT_NODE, this.name);
    
    // Add attributes as PredicateNodes and EvaluationLinks
    const isAgentNode = atomspace.addNode(AtomType.PREDICATE_NODE, "IsAgent");
    const specialization = atomspace.addNode(AtomType.CONCEPT_NODE, this.specialization);
    const personality = atomspace.addNode(AtomType.CONCEPT_NODE, this.personality);
    
    // Create ListLink for evaluation
    const listLink = atomspace.addLink(AtomType.LIST_LINK, [agentNode]);
    
    // Create EvaluationLink to mark this as an agent
    atomspace.addLink(AtomType.EVALUATION_LINK, [isAgentNode, listLink]);
    
    // Add specialization
    const hasSpecialization = atomspace.addNode(AtomType.PREDICATE_NODE, "HasSpecialization");
    const specListLink = atomspace.addLink(AtomType.LIST_LINK, [agentNode, specialization]);
    atomspace.addLink(AtomType.EVALUATION_LINK, [hasSpecialization, specListLink]);
    
    // Add personality
    const hasPersonality = atomspace.addNode(AtomType.PREDICATE_NODE, "HasPersonality");
    const persListLink = atomspace.addLink(AtomType.LIST_LINK, [agentNode, personality]);
    atomspace.addLink(AtomType.EVALUATION_LINK, [hasPersonality, persListLink]);
    
    // Add skills
    const hasSkill = atomspace.addNode(AtomType.PREDICATE_NODE, "HasSkill");
    
    Object.entries(this.skills).forEach(([skillName, level]) => {
      const skillNode = atomspace.addNode(AtomType.CONCEPT_NODE, skillName);
      const levelNode = atomspace.addNode(AtomType.NUMBER_NODE, level.toString());
      
      const skillListLink = atomspace.addLink(AtomType.LIST_LINK, [agentNode, skillNode, levelNode]);
      atomspace.addLink(AtomType.EVALUATION_LINK, [hasSkill, skillListLink]);
    });
    
    // Give the agent node some attention to make it prominent
    agentNode.setAttentionValue(0.7);
    ecan.stimulateAtom(agentNode, 0.5);
  }
  
  /**
   * Save agent to storage
   * @private
   */
  async _saveAgent() {
    try {
      await academyStorage.saveAgent(this);
    } catch (error) {
      console.error('Error saving agent:', error);
    }
  }
  
  /**
   * Train the agent on a specific skill
   * @param {string} skill - The skill to train
   * @param {number} duration - Training duration in minutes
   * @returns {object} - Training results
   */
  train(skill, duration) {
    if (!this.skills[skill]) {
      throw new Error(`Unknown skill: ${skill}`);
    }
    
    // Calculate skill improvement based on duration and agent factors
    const baseImprovement = (duration / 60) * 0.1; // 0.1 points per hour of training
    
    // Apply personality modifiers
    let personalityMultiplier = 1.0;
    
    if ((this.personality === AgentPersonality.ANALYTICAL && 
        (skill === 'reasoning' || skill === 'patternRecognition')) ||
        (this.personality === AgentPersonality.CURIOUS && 
        (skill === 'perception' || skill === 'creativity')) ||
        (this.personality === AgentPersonality.CREATIVE && 
        skill === 'creativity')) {
      personalityMultiplier = 1.5;
    }
    
    // Calculate actual improvement
    const oldLevel = this.skills[skill];
    const improvement = baseImprovement * personalityMultiplier;
    
    // Apply the improvement
    this.skills[skill] += improvement;
    
    // Cap at 10
    this.skills[skill] = Math.min(10, this.skills[skill]);
    
    // Add experience
    this.experience += duration * 0.2;
    
    // Check for level up
    this._checkLevelUp();
    
    // Add this training to the Atomspace
    this._recordTrainingInAtomspace(skill, improvement);
    
    // Update timestamp
    this.lastTrainingTimestamp = Date.now();
    
    // Save agent to storage
    this._saveAgent();
    
    return {
      skill,
      oldLevel,
      newLevel: this.skills[skill],
      improvement,
      duration
    };
  }
  
  /**
   * Record agent training in the Atomspace
   * @private
   */
  _recordTrainingInAtomspace(skill, improvement) {
    const agentNode = atomspace.getNodes(AtomType.CONCEPT_NODE, this.name)[0];
    const skillNode = atomspace.getNodes(AtomType.CONCEPT_NODE, skill)[0];
    const trained = atomspace.addNode(AtomType.PREDICATE_NODE, "Trained");
    const timestamp = atomspace.addNode(AtomType.NUMBER_NODE, Date.now().toString());
    const improvementNode = atomspace.addNode(AtomType.NUMBER_NODE, improvement.toString());
    
    const trainingListLink = atomspace.addLink(AtomType.LIST_LINK, 
      [agentNode, skillNode, improvementNode, timestamp]);
      
    atomspace.addLink(AtomType.EVALUATION_LINK, [trained, trainingListLink]);
    
    // Stimulate the nodes to increase attention
    ecan.stimulateAtom(agentNode, 0.3);
    ecan.stimulateAtom(skillNode, 0.2);
  }
  
  /**
   * Check if the agent should level up
   * @private
   */
  _checkLevelUp() {
    const oldLevel = this.level;
    
    if (this.experience >= 1000 && this.level === SkillLevel.NOVICE) {
      this.level = SkillLevel.APPRENTICE;
      this.achievements.push({
        type: 'level_up',
        name: 'Reached Apprentice Level',
        timestamp: Date.now()
      });
    } else if (this.experience >= 5000 && this.level === SkillLevel.APPRENTICE) {
      this.level = SkillLevel.ADEPT;
      this.achievements.push({
        type: 'level_up',
        name: 'Reached Adept Level',
        timestamp: Date.now()
      });
    } else if (this.experience >= 15000 && this.level === SkillLevel.ADEPT) {
      this.level = SkillLevel.EXPERT;
      this.achievements.push({
        type: 'level_up',
        name: 'Reached Expert Level',
        timestamp: Date.now()
      });
    } else if (this.experience >= 50000 && this.level === SkillLevel.EXPERT) {
      this.level = SkillLevel.MASTER;
      this.achievements.push({
        type: 'level_up',
        name: 'Reached Master Level',
        timestamp: Date.now()
      });
    }
    
    // If level changed, record it in Atomspace
    if (oldLevel !== this.level) {
      const agentNode = atomspace.getNodes(AtomType.CONCEPT_NODE, this.name)[0];
      const hasLevel = atomspace.addNode(AtomType.PREDICATE_NODE, "HasLevel");
      const levelNode = atomspace.addNode(AtomType.CONCEPT_NODE, this.level);
      
      const levelListLink = atomspace.addLink(AtomType.LIST_LINK, [agentNode, levelNode]);
      atomspace.addLink(AtomType.EVALUATION_LINK, [hasLevel, levelListLink]);
      
      // Give a strong attention boost for level up
      ecan.stimulateAtom(agentNode, 0.8);
      
      // Save agent to storage
      this._saveAgent();
    }
  }
  
  /**
   * Perform a task using agent skills
   * @param {string} taskType - Type of task
   * @param {object} taskData - Task details
   * @returns {object} - Task results
   */
  performTask(taskType, taskData) {
    let result = { success: false, message: "Task not implemented" };
    
    switch (taskType) {
      case 'inference':
        result = this._performInferenceTask(taskData);
        break;
      case 'pattern_finding':
        result = this._performPatternFindingTask(taskData);
        break;
      case 'knowledge_creation':
        result = this._performKnowledgeCreationTask(taskData);
        break;
      case 'perception':
        result = this._performPerceptionTask(taskData);
        break;
    }
    
    // Record task in achievements if successful
    if (result.success) {
      this.achievements.push({
        type: 'task_completed',
        name: `Completed ${taskType} task`,
        details: result.message,
        timestamp: Date.now()
      });
      
      // Add some experience
      this.experience += 10;
      this._checkLevelUp();
    }
    
    // Save agent to storage
    this._saveAgent();
    
    return result;
  }
  
  /**
   * Perform an inference task
   * @private
   */
  _performInferenceTask(taskData) {
    // Use the agent's reasoning skill to determine success
    const successProbability = this.skills.reasoning * 0.1;
    const isSuccessful = Math.random() < successProbability;
    
    if (isSuccessful) {
      // Run the URE for actual inference
      const iterations = Math.floor(this.skills.reasoning / 2);
      const newAtoms = ure.run(iterations);
      
      return {
        success: true,
        message: `Successfully performed inference and discovered ${newAtoms.length} new relationships`,
        inferences: newAtoms.length,
        details: newAtoms.map(atom => atom.toString())
      };
    } else {
      return {
        success: false,
        message: "Failed to find significant inferences with current reasoning ability",
        inferences: 0
      };
    }
  }
  
  /**
   * Perform a pattern finding task
   * @private
   */
  _performPatternFindingTask(taskData) {
    // Use the agent's pattern recognition skill
    const successProbability = this.skills.patternRecognition * 0.1;
    const isSuccessful = Math.random() < successProbability;
    
    if (isSuccessful) {
      // Use pattern matcher to find actual patterns
      const patternType = taskData.patternType || 'nodeByType';
      const patterns = patternMatcher.findPatterns({
        type: patternType,
        nodeType: AtomType.CONCEPT_NODE,
        linkType: AtomType.INHERITANCE_LINK,
        depth: Math.floor(this.skills.patternRecognition / 2)
      });
      
      return {
        success: true,
        message: `Successfully found ${patterns.length} patterns in the knowledge base`,
        patterns: patterns.length,
        details: "Found patterns of " + patternType
      };
    } else {
      return {
        success: false,
        message: "Failed to identify meaningful patterns with current pattern recognition ability",
        patterns: 0
      };
    }
  }
  
  /**
   * Perform a knowledge creation task
   * @private
   */
  _performKnowledgeCreationTask(taskData) {
    // Use the agent's creativity and language skills
    const skillAverage = (this.skills.creativity + this.skills.language) / 2;
    const successProbability = skillAverage * 0.1;
    const isSuccessful = Math.random() < successProbability;
    
    if (isSuccessful) {
      // Create new concepts and relationships based on existing knowledge
      const conceptName = taskData.concept || `Concept_${Math.floor(Math.random() * 1000)}`;
      const concept = atomspace.addNode(AtomType.CONCEPT_NODE, conceptName);
      
      // Link to existing concepts
      const existingConcepts = atomspace.getNodes(AtomType.CONCEPT_NODE)
        .filter(node => node.id !== concept.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 2);
      
      const links = [];
      if (existingConcepts.length > 0) {
        const link = atomspace.addLink(AtomType.INHERITANCE_LINK, [concept, existingConcepts[0]]);
        link.setTruthValue(0.8, 0.7);
        links.push(link);
      }
      
      if (existingConcepts.length > 1) {
        const predicateNode = atomspace.addNode(AtomType.PREDICATE_NODE, `relates_to_${existingConcepts[1].name}`);
        const listLink = atomspace.addLink(AtomType.LIST_LINK, [concept, existingConcepts[1]]);
        const evalLink = atomspace.addLink(AtomType.EVALUATION_LINK, [predicateNode, listLink]);
        evalLink.setTruthValue(0.7, 0.6);
        links.push(evalLink);
      }
      
      return {
        success: true,
        message: `Created new concept "${conceptName}" with ${links.length} relationships`,
        concept: conceptName,
        relationships: links.length
      };
    } else {
      return {
        success: false,
        message: "Failed to create meaningful new knowledge with current creativity level",
        concept: null,
        relationships: 0
      };
    }
  }
  
  /**
   * Perform a perception task
   * @private
   */
  _performPerceptionTask(taskData) {
    // Use the agent's perception skill
    const successProbability = this.skills.perception * 0.1;
    const isSuccessful = Math.random() < successProbability;
    
    if (isSuccessful) {
      // Identify important atoms based on attention values
      const threshold = 0.5 - (this.skills.perception * 0.05);
      const focusedAtoms = atomspace.getAtoms().filter(atom => atom.attentionValue > threshold);
      
      // Increase agent's focus on these atoms
      focusedAtoms.forEach(atom => {
        ecan.stimulateAtom(atom, this.skills.perception * 0.02);
        this.knowledgeBase.add(atom.id);
      });
      
      return {
        success: true,
        message: `Successfully perceived ${focusedAtoms.length} important elements in the knowledge base`,
        perceptions: focusedAtoms.length,
        attentionThreshold: threshold
      };
    } else {
      return {
        success: false,
        message: "Failed to identify important elements with current perception ability",
        perceptions: 0
      };
    }
  }
  
  /**
   * Generate a status report about the agent
   */
  generateStatusReport() {
    const topSkills = Object.entries(this.skills)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([skill, level]) => `${skill}: ${level.toFixed(1)}`);
      
    return {
      id: this.id,
      name: this.name,
      personality: this.personality,
      specialization: this.specialization,
      level: this.level,
      experience: this.experience,
      topSkills,
      recentAchievements: this.achievements
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 5),
      knowledgeBaseSize: this.knowledgeBase.size
    };
  }
}

/**
 * Academy for managing multiple agents
 */
export class Academy {
  constructor() {
    this.agents = new Map();
    this.tasks = [];
    this.trainingPrograms = [];
    this.initialized = false;
    
    // Initialize from storage
    this._initializeFromStorage();
  }
  
  /**
   * Initialize academy from persistent storage
   * @private
   */
  async _initializeFromStorage() {
    try {
      // Initialize storage
      await academyStorage.initialize();
      
      // Load agents
      const agents = await academyStorage.loadAllAgents();
      
      // Create agent instances
      agents.forEach(agentData => {
        // Rehydrate the agent from data
        const agent = new Agent(
          agentData.name,
          agentData.personality,
          agentData.specialization
        );
        
        // Update agent fields from data
        agent.id = agentData.id;
        agent.level = agentData.level;
        agent.experience = agentData.experience;
        agent.skills = { ...agentData.skills };
        agent.achievements = [...agentData.achievements];
        agent.avatar = agentData.avatar;
        agent.knowledgeBase = new Set(agentData.knowledgeBase);
        agent.lastTrainingTimestamp = agentData.lastTrainingTimestamp || Date.now();
        
        // Add to map
        this.agents.set(agent.id, agent);
      });
      
      // Load training programs
      this.trainingPrograms = await academyStorage.loadAllTrainingPrograms();
      
      // Load tasks
      this.tasks = await academyStorage.loadAllTasks();
      
      this.initialized = true;
      console.log(`Academy initialized with ${this.agents.size} agents, ${this.trainingPrograms.length} programs, and ${this.tasks.length} tasks`);
    } catch (error) {
      console.error('Error initializing Academy from storage:', error);
      this.initialized = true; // Mark as initialized anyway to allow operations
    }
  }
  
  /**
   * Make sure the academy is initialized
   * @private
   */
  async _ensureInitialized() {
    if (!this.initialized) {
      await this._initializeFromStorage();
    }
  }
  
  /**
   * Add a new agent to the academy
   * @param {string} name - Agent name
   * @param {string} personality - Agent personality
   * @param {string} specialization - Agent specialization
   * @returns {Agent} - The created agent
   */
  createAgent(name, personality, specialization) {
    const agent = new Agent(name, personality, specialization);
    this.agents.set(agent.id, agent);
    return agent;
  }
  
  /**
   * Get an agent by ID
   * @param {string} id - Agent ID
   * @returns {Agent} - The agent
   */
  async getAgent(id) {
    await this._ensureInitialized();
    return this.agents.get(id);
  }
  
  /**
   * Get all agents
   * @returns {Array} - All agents
   */
  async getAllAgents() {
    await this._ensureInitialized();
    return Array.from(this.agents.values());
  }
  
  /**
   * Delete an agent
   * @param {string} id - Agent ID
   * @returns {boolean} - Success flag
   */
  async removeAgent(id) {
    await this._ensureInitialized();
    const result = this.agents.delete(id);
    
    if (result) {
      await academyStorage.deleteAgent(id);
    }
    
    return result;
  }
  
  /**
   * Create a new training program
   * @param {string} name - Program name
   * @param {string} description - Program description
   * @param {Array} steps - Training steps
   * @returns {object} - The created program
   */
  async createTrainingProgram(name, description, steps) {
    await this._ensureInitialized();
    
    const program = {
      id: uuidv4(),
      name,
      description,
      steps,
      createdAt: Date.now()
    };
    
    this.trainingPrograms.push(program);
    
    // Save to storage
    try {
      await academyStorage.saveTrainingProgram(program);
    } catch (error) {
      console.error('Error saving training program:', error);
    }
    
    return program;
  }
  
  /**
   * Assign a training program to an agent
   * @param {string} agentId - Agent ID
   * @param {string} programId - Program ID
   * @returns {object} - Results of the training
   */
  async assignTrainingProgram(agentId, programId) {
    await this._ensureInitialized();
    
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent not found: ${agentId}`);
    }
    
    const program = this.trainingPrograms.find(p => p.id === programId);
    if (!program) {
      throw new Error(`Training program not found: ${programId}`);
    }
    
    const results = [];
    
    // Execute each step of the program
    for (const step of program.steps) {
      const result = agent.train(step.skill, step.duration);
      results.push(result);
    }
    
    return {
      agentId,
      programId,
      programName: program.name,
      results
    };
  }
  
  /**
   * Create a task for agents to perform
   * @param {string} name - Task name
   * @param {string} type - Task type
   * @param {object} data - Task data
   * @returns {object} - The created task
   */
  async createTask(name, type, data) {
    await this._ensureInitialized();
    
    const task = {
      id: uuidv4(),
      name,
      type,
      data,
      createdAt: Date.now(),
      completed: false,
      results: null,
      assignedTo: null
    };
    
    this.tasks.push(task);
    
    // Save to storage
    try {
      await academyStorage.saveTask(task);
    } catch (error) {
      console.error('Error saving task:', error);
    }
    
    return task;
  }
  
  /**
   * Assign a task to an agent
   * @param {string} agentId - Agent ID
   * @param {string} taskId - Task ID
   * @returns {object} - Task results
   */
  async assignTask(agentId, taskId) {
    await this._ensureInitialized();
    
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent not found: ${agentId}`);
    }
    
    const task = this.tasks.find(t => t.id === taskId && !t.completed);
    if (!task) {
      throw new Error(`Task not found or already completed: ${taskId}`);
    }
    
    const result = agent.performTask(task.type, task.data);
    
    // Update the task
    task.completed = true;
    task.completedAt = Date.now();
    task.assignedTo = agentId;
    task.results = result;
    
    // Save updated task
    try {
      await academyStorage.saveTask(task);
    } catch (error) {
      console.error('Error saving task after completion:', error);
    }
    
    return {
      agentId,
      taskId,
      taskName: task.name,
      results: result
    };
  }
  
  /**
   * Get agent performance analytics
   * @returns {object} - Performance data
   */
  getPerformanceAnalytics() {
    const agents = Array.from(this.agents.values());
    
    return {
      totalAgents: agents.length,
      specializationDistribution: agents.reduce((acc, agent) => {
        acc[agent.specialization] = (acc[agent.specialization] || 0) + 1;
        return acc;
      }, {}),
      averageSkillLevels: agents.reduce((acc, agent) => {
        Object.entries(agent.skills).forEach(([skill, level]) => {
          if (!acc[skill]) acc[skill] = { total: 0, count: 0 };
          acc[skill].total += level;
          acc[skill].count += 1;
        });
        return acc;
      }, {}),
      taskCompletionRate: this.tasks.length 
        ? this.tasks.filter(t => t.completed).length / this.tasks.length 
        : 0,
      topPerformers: agents
        .sort((a, b) => b.experience - a.experience)
        .slice(0, 3)
        .map(a => ({
          id: a.id,
          name: a.name,
          experience: a.experience,
          level: a.level
        }))
    };
  }
}

// Create a singleton instance
export const academy = new Academy();

// Create Zustand store for managing academy state in React
export const useAcademyStore = create((set, get) => ({
  agents: [],
  trainingPrograms: [],
  tasks: [],
  selectedAgentId: null,
  isInitialized: false,
  status: {
    supabase: 'unknown',
    sqlite: 'unknown',
    activeStorage: 'unknown'
  },
  
  // Initialize store with data from academy
  initializeStore: async () => {
    // Ensure academy is initialized from storage
    await academy._ensureInitialized();
    
    set({
      agents: await academy.getAllAgents(),
      trainingPrograms: academy.trainingPrograms,
      tasks: academy.tasks,
      isInitialized: true,
      status: academyStorage.getStatus()
    });
  },
  
  // Create a new agent
  createAgent: async (name, personality, specialization) => {
    const agent = await academy.createAgent(name, personality, specialization);
    set({ agents: await academy.getAllAgents() });
    return agent;
  },
  
  // Create a training program
  createTrainingProgram: async (name, description, steps) => {
    const program = await academy.createTrainingProgram(name, description, steps);
    set({ trainingPrograms: [...academy.trainingPrograms] });
    return program;
  },
  
  // Create a task
  createTask: async (name, type, data) => {
    const task = await academy.createTask(name, type, data);
    set({ tasks: [...academy.tasks] });
    return task;
  },
  
  // Assign training program to agent
  assignTrainingProgram: async (agentId, programId) => {
    const results = await academy.assignTrainingProgram(agentId, programId);
    set({ agents: await academy.getAllAgents() });
    return results;
  },
  
  // Assign task to agent
  assignTask: async (agentId, taskId) => {
    const results = await academy.assignTask(agentId, taskId);
    set({ 
      agents: await academy.getAllAgents(),
      tasks: [...academy.tasks]
    });
    return results;
  },
  
  // Select an agent
  selectAgent: (agentId) => {
    set({ selectedAgentId: agentId });
  },
  
  // Get the selected agent
  getSelectedAgent: () => {
    const { selectedAgentId, agents } = get();
    if (!selectedAgentId) return null;
    return agents.find(a => a.id === selectedAgentId);
  },
  
  // Train a specific agent
  trainAgent: async (agentId, skill, duration) => {
    const agent = await academy.getAgent(agentId);
    if (!agent) throw new Error(`Agent not found: ${agentId}`);
    
    const result = agent.train(skill, duration);
    set({ agents: await academy.getAllAgents() });
    return result;
  },
  
  // Get performance analytics
  getPerformanceAnalytics: () => {
    return academy.getPerformanceAnalytics();
  },
  
  // Get storage status
  getStorageStatus: async () => {
    const status = academyStorage.getStatus();
    set({ status });
    return status;
  }
}));

// Create example agents and training programs
export async function createExampleAcademy() {
  // Make sure storage is initialized
  await academyStorage.initialize();
  
  // Check if agents already exist
  const existingAgents = await academy.getAllAgents();
  if (existingAgents.length > 0) {
    console.log('Example academy already exists, skipping creation');
    return academy;
  }
  
  console.log('Creating example academy...');
  
  // Create agents
  const miku = await academy.createAgent(
    "Miku", 
    AgentPersonality.CREATIVE, 
    AgentSpecialization.LANGUAGE
  );
  
  const kuro = await academy.createAgent(
    "Kuro", 
    AgentPersonality.ANALYTICAL, 
    AgentSpecialization.REASONING
  );
  
  const hana = await academy.createAgent(
    "Hana", 
    AgentPersonality.CURIOUS, 
    AgentSpecialization.PERCEPTION
  );
  
  const aki = await academy.createAgent(
    "Aki", 
    AgentPersonality.LOGICAL, 
    AgentSpecialization.PATTERN_RECOGNITION
  );
  
  // Create training programs
  await academy.createTrainingProgram(
    "Beginner Logic",
    "Fundamental logical reasoning skills training",
    [
      { skill: "reasoning", duration: 60 },
      { skill: "patternRecognition", duration: 30 },
      { skill: "planning", duration: 30 }
    ]
  );
  
  await academy.createTrainingProgram(
    "Creative Expression",
    "Develop expressive language and creative thinking",
    [
      { skill: "creativity", duration: 60 },
      { skill: "language", duration: 60 },
      { skill: "perception", duration: 30 }
    ]
  );
  
  await academy.createTrainingProgram(
    "Pattern Hunter",
    "Advanced pattern recognition techniques",
    [
      { skill: "patternRecognition", duration: 90 },
      { skill: "perception", duration: 45 },
      { skill: "reasoning", duration: 45 }
    ]
  );
  
  // Create sample tasks
  await academy.createTask(
    "Infer New Relationships",
    "inference",
    { minConfidence: 0.6 }
  );
  
  await academy.createTask(
    "Discover Patterns",
    "pattern_finding",
    { patternType: "relation" }
  );
  
  await academy.createTask(
    "Create New Concept",
    "knowledge_creation",
    { concept: "Harmony" }
  );
  
  console.log('Example academy created');
  return academy;
}