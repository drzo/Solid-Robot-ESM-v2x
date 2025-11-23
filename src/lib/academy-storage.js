import { supabase, isSupabaseConfigured } from './supabase-client';
import { sqliteStorage } from './sqlite-storage';
import { v4 as uuidv4 } from 'uuid';

/**
 * AcademyStorage provides persistence for the Training Academy
 * with Supabase, SQLite, and localStorage options
 */
export class AcademyStorage {
  constructor() {
    this.initialized = false;
    this.useSupabase = isSupabaseConfigured();
    this.useSqlite = true; // Always try to use SQLite as fallback
    this.useLocalStorage = true; // Always have localStorage as final fallback
    
    // Status flags
    this.supabaseStatus = this.useSupabase ? 'unknown' : 'disconnected';
    this.sqliteStatus = 'unknown'; // 'initialized', 'error', 'unknown'
  }

  /**
   * Initialize the storage connection
   */
  async initialize() {
    if (this.initialized) return;

    if (this.useSupabase) {
      try {
        // Check if the user is already authenticated
        const { data: authData } = await supabase.auth.getSession();
        
        if (authData.session) {
          // Already authenticated, test connection
          const { data, error } = await supabase.from('agents').select('id').limit(1);
          if (error) {
            // Check if the error is because the table doesn't exist yet
            if (error.code === '42P01') { // PostgreSQL error code for "table does not exist"
              this.supabaseStatus = 'connected'; // Connected but table doesn't exist yet
            } else {
              console.error('Error connecting to Supabase:', error);
              this.supabaseStatus = 'error';
              this.useSupabase = false;
            }
          } else {
            this.supabaseStatus = 'connected';
          }
        } else {
          // Not authenticated and anonymous auth is disabled
          console.log('Not authenticated with Supabase. Using local storage only.');
          this.supabaseStatus = 'disconnected';
          this.useSupabase = false;
        }
      } catch (err) {
        console.error('Failed to connect to Supabase:', err);
        this.supabaseStatus = 'error';
        this.useSupabase = false;
      }
    } else {
      console.log('Supabase not configured, using local storage only');
      this.supabaseStatus = 'disconnected';
    }
    
    // Initialize SQLite storage
    if (this.useSqlite) {
      try {
        await sqliteStorage.initialize();
        
        // Create academy tables if they don't exist
        await this._createSqliteTables();
        
        // Verify tables were created successfully
        this._verifySqliteTables();
        
        this.sqliteStatus = 'initialized';
      } catch (error) {
        console.error('Error initializing SQLite storage:', error);
        this.sqliteStatus = 'error';
        this.useSqlite = false;
      }
    }

    this.initialized = true;
    console.log(`Academy storage initialized: Supabase=${this.useSupabase}, SQLite=${this.useSqlite}, LocalStorage=${this.useLocalStorage}`);
  }

  /**
   * Get the current storage status
   * @returns {Object} - The storage status
   */
  getStatus() {
    return {
      supabase: this.supabaseStatus,
      sqlite: this.sqliteStatus,
      activeStorage: this.useSupabase ? 'supabase' : (this.useSqlite ? 'sqlite' : 'localStorage')
    };
  }
  
  /**
   * Create academy tables in SQLite
   * @private
   */
  async _createSqliteTables() {
    try {
      // Create agents table
      sqliteStorage.db.run(`
        CREATE TABLE IF NOT EXISTS agents (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          personality TEXT NOT NULL,
          specialization TEXT NOT NULL,
          level TEXT NOT NULL DEFAULT 'novice',
          experience REAL DEFAULT 0,
          avatar_data TEXT,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } catch (error) {
      console.error('Error creating agents table:', error);
    }
    
    try {
      // Create agent_skills table
      sqliteStorage.db.run(`
        CREATE TABLE IF NOT EXISTS agent_skills (
          id TEXT PRIMARY KEY,
          agent_id TEXT NOT NULL,
          skill_name TEXT NOT NULL,
          skill_level REAL NOT NULL,
          last_training TEXT DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
          UNIQUE(agent_id, skill_name)
        )
      `);
    } catch (error) {
      console.error('Error creating agent_skills table:', error);
    }
    
    try {
      // Create agent_achievements table
      sqliteStorage.db.run(`
        CREATE TABLE IF NOT EXISTS agent_achievements (
          id TEXT PRIMARY KEY,
          agent_id TEXT NOT NULL,
          name TEXT NOT NULL,
          type TEXT NOT NULL,
          details TEXT,
          timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE
        )
      `);
    } catch (error) {
      console.error('Error creating agent_achievements table:', error);
    }
    
    try {
      // Create training_programs table
      sqliteStorage.db.run(`
        CREATE TABLE IF NOT EXISTS training_programs (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } catch (error) {
      console.error('Error creating training_programs table:', error);
    }
    
    try {
      // Create training_steps table
      sqliteStorage.db.run(`
        CREATE TABLE IF NOT EXISTS training_steps (
          id TEXT PRIMARY KEY,
          program_id TEXT NOT NULL,
          skill TEXT NOT NULL,
          duration INTEGER NOT NULL,
          position INTEGER NOT NULL,
          FOREIGN KEY (program_id) REFERENCES training_programs(id) ON DELETE CASCADE,
          UNIQUE(program_id, position)
        )
      `);
    } catch (error) {
      console.error('Error creating training_steps table:', error);
    }
    
    try {
      // Create tasks table
      sqliteStorage.db.run(`
        CREATE TABLE IF NOT EXISTS tasks (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          type TEXT NOT NULL,
          data TEXT,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          completed INTEGER DEFAULT 0,
          completed_at TEXT,
          assigned_to TEXT,
          results TEXT,
          FOREIGN KEY (assigned_to) REFERENCES agents(id)
        )
      `);
    } catch (error) {
      console.error('Error creating tasks table:', error);
    }
    
    try {
      // Create agent_knowledge table
      sqliteStorage.db.run(`
        CREATE TABLE IF NOT EXISTS agent_knowledge (
          id TEXT PRIMARY KEY,
          agent_id TEXT NOT NULL,
          atom_id TEXT NOT NULL,
          acquired_at TEXT DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
          UNIQUE(agent_id, atom_id)
        )
      `);
    } catch (error) {
      console.error('Error creating agent_knowledge table:', error);
    }
    
    try {
      // Create indexes
      sqliteStorage.db.run('CREATE INDEX IF NOT EXISTS idx_agent_skills_agent_id ON agent_skills(agent_id)');
      sqliteStorage.db.run('CREATE INDEX IF NOT EXISTS idx_agent_achievements_agent_id ON agent_achievements(agent_id)');
      sqliteStorage.db.run('CREATE INDEX IF NOT EXISTS idx_training_steps_program_id ON training_steps(program_id)');
      sqliteStorage.db.run('CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to)');
      sqliteStorage.db.run('CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks(completed)');
      sqliteStorage.db.run('CREATE INDEX IF NOT EXISTS idx_agent_knowledge_agent_id ON agent_knowledge(agent_id)');
    } catch (error) {
      console.error('Error creating indexes:', error);
    }
    
    // Persist the database after creating tables
    await sqliteStorage._persistDatabase();
  }
  
  /**
   * Verify that all required tables exist in SQLite
   * @private
   */
  _verifySqliteTables() {
    const requiredTables = [
      'agents', 
      'agent_skills', 
      'agent_achievements', 
      'training_programs', 
      'training_steps', 
      'tasks', 
      'agent_knowledge'
    ];
    
    for (const table of requiredTables) {
      try {
        const result = sqliteStorage.db.exec(`SELECT name FROM sqlite_master WHERE type='table' AND name='${table}'`);
        if (!result || result.length === 0 || result[0].values.length === 0) {
          console.error(`Required table '${table}' is missing from SQLite database`);
          throw new Error(`Required table '${table}' is missing`);
        }
      } catch (error) {
        console.error(`Error verifying table '${table}':`, error);
        throw error;
      }
    }
    
    console.log('SQLite tables verification successful: All required tables exist');
  }

  /**
   * Save an agent to the database
   * @param {Object} agent - The agent to save
   * @returns {Promise<Object>} - The saved agent
   */
  async saveAgent(agent) {
    await this.initialize();
    
    // Try Supabase first if available
    if (this.useSupabase) {
      try {
        await this._saveAgentToSupabase(agent);
        
        // Also save to SQLite for local backup
        if (this.useSqlite) {
          try {
            await this._saveAgentToSqlite(agent);
          } catch (error) {
            console.warn('Failed to backup agent to SQLite:', error);
          }
        }
        
        return agent;
      } catch (error) {
        console.error('Error saving agent to Supabase:', error);
        this.supabaseStatus = 'error';
        // Fall through to next storage option
      }
    }
    
    // Try SQLite next if available
    if (this.useSqlite) {
      try {
        await this._saveAgentToSqlite(agent);
        return agent;
      } catch (error) {
        console.error('Error saving agent to SQLite:', error);
        this.sqliteStatus = 'error';
        // Fall through to localStorage
      }
    }
    
    // Final fallback to localStorage
    return this._saveAgentToLocalStorage(agent);
  }
  
  /**
   * Save an agent to Supabase
   * @private
   */
  async _saveAgentToSupabase(agent) {
    try {
      // Save agent base data
      const { error: agentError } = await supabase
        .from('agents')
        .upsert({
          id: agent.id,
          name: agent.name,
          personality: agent.personality,
          specialization: agent.specialization,
          level: agent.level,
          experience: agent.experience,
          avatar_data: agent.avatar
        }, { onConflict: 'id' });
      
      if (agentError) {
        throw agentError;
      }
      
      // Save agent skills
      // First delete existing skills
      const { error: deleteSkillsError } = await supabase
        .from('agent_skills')
        .delete()
        .eq('agent_id', agent.id);
      
      if (deleteSkillsError) throw deleteSkillsError;
      
      // Then insert the current skills
      const skillsData = Object.entries(agent.skills).map(([skillName, level]) => ({
        id: uuidv4(),
        agent_id: agent.id,
        skill_name: skillName,
        skill_level: level,
        last_training: new Date().toISOString()
      }));
      
      if (skillsData.length > 0) {
        const { error: skillsError } = await supabase
          .from('agent_skills')
          .insert(skillsData);
        
        if (skillsError) throw skillsError;
      }
      
      // Save agent achievements
      // First delete existing achievements
      const { error: deleteAchievementsError } = await supabase
        .from('agent_achievements')
        .delete()
        .eq('agent_id', agent.id);
      
      if (deleteAchievementsError) throw deleteAchievementsError;
      
      // Then insert the current achievements
      const achievementsData = agent.achievements.map(achievement => ({
        id: uuidv4(),
        agent_id: agent.id,
        name: achievement.name,
        type: achievement.type,
        details: achievement.details,
        timestamp: new Date(achievement.timestamp).toISOString()
      }));
      
      if (achievementsData.length > 0) {
        const { error: achievementsError } = await supabase
          .from('agent_achievements')
          .insert(achievementsData);
        
        if (achievementsError) throw achievementsError;
      }
      
      // Save agent knowledge
      if (agent.knowledgeBase && agent.knowledgeBase.size > 0) {
        // Convert Set to array of objects
        const knowledgeData = Array.from(agent.knowledgeBase).map(atomId => ({
          id: uuidv4(),
          agent_id: agent.id,
          atom_id: atomId,
          acquired_at: new Date().toISOString()
        }));
        
        // Delete existing knowledge (expensive but ensures consistency)
        const { error: deleteKnowledgeError } = await supabase
          .from('agent_knowledge')
          .delete()
          .eq('agent_id', agent.id);
        
        if (deleteKnowledgeError) throw deleteKnowledgeError;
        
        // Insert new knowledge
        if (knowledgeData.length > 0) {
          const { error: knowledgeError } = await supabase
            .from('agent_knowledge')
            .insert(knowledgeData);
          
          if (knowledgeError) throw knowledgeError;
        }
      }
      
      this.supabaseStatus = 'connected';
      return agent;
    } catch (error) {
      this.supabaseStatus = 'error';
      throw error;
    }
  }
  
  /**
   * Save an agent to SQLite
   * @private
   */
  async _saveAgentToSqlite(agent) {
    try {
      // Begin transaction
      sqliteStorage.db.exec('BEGIN TRANSACTION');
      
      try {
        // Save agent base data
        sqliteStorage.db.run(
          `INSERT OR REPLACE INTO agents 
           (id, name, personality, specialization, level, experience, avatar_data)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            agent.id,
            agent.name,
            agent.personality,
            agent.specialization,
            agent.level,
            agent.experience,
            JSON.stringify(agent.avatar)
          ]
        );
        
        // Save agent skills
        // First delete existing skills
        sqliteStorage.db.run(
          `DELETE FROM agent_skills WHERE agent_id = ?`,
          [agent.id]
        );
        
        // Then insert the current skills
        for (const [skillName, level] of Object.entries(agent.skills)) {
          sqliteStorage.db.run(
            `INSERT INTO agent_skills 
             (id, agent_id, skill_name, skill_level)
             VALUES (?, ?, ?, ?)`,
            [uuidv4(), agent.id, skillName, level]
          );
        }
        
        // Save agent achievements
        // First delete existing achievements
        sqliteStorage.db.run(
          `DELETE FROM agent_achievements WHERE agent_id = ?`,
          [agent.id]
        );
        
        // Then insert the current achievements
        for (const achievement of agent.achievements) {
          sqliteStorage.db.run(
            `INSERT INTO agent_achievements 
             (id, agent_id, name, type, details, timestamp)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              uuidv4(),
              agent.id,
              achievement.name,
              achievement.type,
              achievement.details || null,
              new Date(achievement.timestamp).toISOString()
            ]
          );
        }
        
        // Save agent knowledge
        if (agent.knowledgeBase && agent.knowledgeBase.size > 0) {
          // Delete existing knowledge
          sqliteStorage.db.run(
            `DELETE FROM agent_knowledge WHERE agent_id = ?`,
            [agent.id]
          );
          
          // Insert new knowledge
          for (const atomId of agent.knowledgeBase) {
            sqliteStorage.db.run(
              `INSERT INTO agent_knowledge 
               (id, agent_id, atom_id)
               VALUES (?, ?, ?)`,
              [uuidv4(), agent.id, atomId]
            );
          }
        }
        
        // Commit transaction
        sqliteStorage.db.exec('COMMIT');
        
        // Persist the database
        await sqliteStorage._persistDatabase();
        
        return agent;
      } catch (error) {
        // Rollback on error
        sqliteStorage.db.exec('ROLLBACK');
        throw error;
      }
    } catch (error) {
      console.error('Error saving agent to SQLite:', error);
      throw error;
    }
  }
  
  /**
   * Save an agent to localStorage
   * @private
   */
  _saveAgentToLocalStorage(agent) {
    // Get existing agents data
    const agents = JSON.parse(localStorage.getItem('academy_agents') || '[]');
    
    // Check if agent already exists
    const existingIndex = agents.findIndex(a => a.id === agent.id);
    
    if (existingIndex >= 0) {
      // Update existing agent
      agents[existingIndex] = agent;
    } else {
      // Add new agent
      agents.push(agent);
    }
    
    // Save back to localStorage
    localStorage.setItem('academy_agents', JSON.stringify(agents));
    
    return agent;
  }
  
  /**
   * Load all agents from storage
   * @returns {Promise<Array>} - Array of agents
   */
  async loadAllAgents() {
    await this.initialize();
    
    // Try Supabase first if available
    if (this.useSupabase) {
      try {
        const agents = await this._loadAgentsFromSupabase();
        this.supabaseStatus = 'connected';
        return agents;
      } catch (error) {
        console.error('Error loading agents from Supabase:', error);
        this.supabaseStatus = 'error';
        // Fall through to next storage option
      }
    }
    
    // Try SQLite next if available
    if (this.useSqlite) {
      try {
        const agents = await this._loadAgentsFromSqlite();
        return agents;
      } catch (error) {
        console.error('Error loading agents from SQLite:', error);
        this.sqliteStatus = 'error';
        // Fall through to localStorage
      }
    }
    
    // Final fallback to localStorage
    return this._loadAgentsFromLocalStorage();
  }
  
  /**
   * Load all agents from Supabase
   * @private
   */
  async _loadAgentsFromSupabase() {
    try {
      // Load agents base data
      const { data: agentsData, error: agentsError } = await supabase
        .from('agents')
        .select('*');
      
      if (agentsError) throw agentsError;
      
      // Create a map of agent IDs to agent objects
      const agentsMap = new Map();
      
      for (const agentData of agentsData) {
        agentsMap.set(agentData.id, {
          id: agentData.id,
          name: agentData.name,
          personality: agentData.personality,
          specialization: agentData.specialization,
          level: agentData.level,
          experience: agentData.experience,
          avatar: agentData.avatar_data,
          skills: {},
          achievements: [],
          knowledgeBase: new Set(),
          lastTrainingTimestamp: Date.now()
        });
      }
      
      // Load agent skills
      const { data: skillsData, error: skillsError } = await supabase
        .from('agent_skills')
        .select('*');
      
      if (skillsError) throw skillsError;
      
      // Add skills to agents
      for (const skill of skillsData) {
        const agent = agentsMap.get(skill.agent_id);
        if (agent) {
          agent.skills[skill.skill_name] = skill.skill_level;
        }
      }
      
      // Load agent achievements
      const { data: achievementsData, error: achievementsError } = await supabase
        .from('agent_achievements')
        .select('*')
        .order('timestamp', { ascending: false });
      
      if (achievementsError) throw achievementsError;
      
      // Add achievements to agents
      for (const achievement of achievementsData) {
        const agent = agentsMap.get(achievement.agent_id);
        if (agent) {
          agent.achievements.push({
            type: achievement.type,
            name: achievement.name,
            details: achievement.details,
            timestamp: new Date(achievement.timestamp).getTime()
          });
        }
      }
      
      // Load agent knowledge
      const { data: knowledgeData, error: knowledgeError } = await supabase
        .from('agent_knowledge')
        .select('*');
      
      if (knowledgeError) throw knowledgeError;
      
      // Add knowledge to agents
      for (const knowledge of knowledgeData) {
        const agent = agentsMap.get(knowledge.agent_id);
        if (agent) {
          agent.knowledgeBase.add(knowledge.atom_id);
        }
      }
      
      return Array.from(agentsMap.values());
    } catch (error) {
      console.error('Error loading agents from Supabase:', error);
      throw error;
    }
  }
  
  /**
   * Load all agents from SQLite
   * @private
   */
  async _loadAgentsFromSqlite() {
    try {
      // Load agents base data
      const agentsResult = sqliteStorage.db.exec('SELECT * FROM agents');
      
      // Handle case when table is empty or doesn't exist
      if (!agentsResult || agentsResult.length === 0) {
        return [];
      }
      
      const agentsData = sqliteStorage._convertResultToObjects(agentsResult[0]);
      
      // Create a map of agent IDs to agent objects
      const agentsMap = new Map();
      
      for (const agentData of agentsData) {
        agentsMap.set(agentData.id, {
          id: agentData.id,
          name: agentData.name,
          personality: agentData.personality,
          specialization: agentData.specialization,
          level: agentData.level,
          experience: agentData.experience,
          avatar: JSON.parse(agentData.avatar_data || '{}'),
          skills: {},
          achievements: [],
          knowledgeBase: new Set(),
          lastTrainingTimestamp: Date.now()
        });
      }
      
      // Load agent skills
      const skillsResult = sqliteStorage.db.exec('SELECT * FROM agent_skills');
      
      if (skillsResult && skillsResult.length > 0) {
        const skillsData = sqliteStorage._convertResultToObjects(skillsResult[0]);
        
        // Add skills to agents
        for (const skill of skillsData) {
          const agent = agentsMap.get(skill.agent_id);
          if (agent) {
            agent.skills[skill.skill_name] = skill.skill_level;
          }
        }
      }
      
      // Load agent achievements
      const achievementsResult = sqliteStorage.db.exec(`
        SELECT * FROM agent_achievements 
        ORDER BY timestamp DESC
      `);
      
      if (achievementsResult && achievementsResult.length > 0) {
        const achievementsData = sqliteStorage._convertResultToObjects(achievementsResult[0]);
        
        // Add achievements to agents
        for (const achievement of achievementsData) {
          const agent = agentsMap.get(achievement.agent_id);
          if (agent) {
            agent.achievements.push({
              type: achievement.type,
              name: achievement.name,
              details: achievement.details,
              timestamp: new Date(achievement.timestamp).getTime()
            });
          }
        }
      }
      
      // Load agent knowledge
      const knowledgeResult = sqliteStorage.db.exec('SELECT * FROM agent_knowledge');
      
      if (knowledgeResult && knowledgeResult.length > 0) {
        const knowledgeData = sqliteStorage._convertResultToObjects(knowledgeResult[0]);
        
        // Add knowledge to agents
        for (const knowledge of knowledgeData) {
          const agent = agentsMap.get(knowledge.agent_id);
          if (agent) {
            agent.knowledgeBase.add(knowledge.atom_id);
          }
        }
      }
      
      return Array.from(agentsMap.values());
    } catch (error) {
      console.error('Error loading agents from SQLite:', error);
      throw error;
    }
  }
  
  /**
   * Load agents from localStorage
   * @private
   */
  _loadAgentsFromLocalStorage() {
    return JSON.parse(localStorage.getItem('academy_agents') || '[]');
  }
  
  /**
   * Save a training program
   * @param {Object} program - The training program to save
   * @returns {Promise<Object>} - The saved program
   */
  async saveTrainingProgram(program) {
    await this.initialize();
    
    // Try Supabase first if available
    if (this.useSupabase) {
      try {
        await this._saveProgramToSupabase(program);
        
        // Also save to SQLite for local backup
        if (this.useSqlite) {
          try {
            await this._saveProgramToSqlite(program);
          } catch (error) {
            console.warn('Failed to backup program to SQLite:', error);
          }
        }
        
        return program;
      } catch (error) {
        console.error('Error saving program to Supabase:', error);
        this.supabaseStatus = 'error';
        // Fall through to next storage option
      }
    }
    
    // Try SQLite next if available
    if (this.useSqlite) {
      try {
        await this._saveProgramToSqlite(program);
        return program;
      } catch (error) {
        console.error('Error saving program to SQLite:', error);
        this.sqliteStatus = 'error';
        // Fall through to localStorage
      }
    }
    
    // Final fallback to localStorage
    return this._saveProgramToLocalStorage(program);
  }
  
  /**
   * Save a training program to Supabase
   * @private
   */
  async _saveProgramToSupabase(program) {
    try {
      // Save program base data
      const { error: programError } = await supabase
        .from('training_programs')
        .upsert({
          id: program.id,
          name: program.name,
          description: program.description,
          created_at: new Date(program.createdAt).toISOString()
        }, { onConflict: 'id' });
      
      if (programError) throw programError;
      
      // Save program steps
      // First delete existing steps
      const { error: deleteStepsError } = await supabase
        .from('training_steps')
        .delete()
        .eq('program_id', program.id);
      
      if (deleteStepsError) throw deleteStepsError;
      
      // Then insert the current steps
      const stepsData = program.steps.map((step, index) => ({
        id: uuidv4(),
        program_id: program.id,
        skill: step.skill,
        duration: step.duration,
        position: index
      }));
      
      if (stepsData.length > 0) {
        const { error: stepsError } = await supabase
          .from('training_steps')
          .insert(stepsData);
        
        if (stepsError) throw stepsError;
      }
      
      this.supabaseStatus = 'connected';
      return program;
    } catch (error) {
      this.supabaseStatus = 'error';
      throw error;
    }
  }
  
  /**
   * Save a training program to SQLite
   * @private
   */
  async _saveProgramToSqlite(program) {
    try {
      // Begin transaction
      sqliteStorage.db.exec('BEGIN TRANSACTION');
      
      try {
        // Save program base data
        sqliteStorage.db.run(
          `INSERT OR REPLACE INTO training_programs 
           (id, name, description, created_at)
           VALUES (?, ?, ?, ?)`,
          [
            program.id,
            program.name,
            program.description,
            new Date(program.createdAt).toISOString()
          ]
        );
        
        // Save program steps
        // First delete existing steps
        sqliteStorage.db.run(
          `DELETE FROM training_steps WHERE program_id = ?`,
          [program.id]
        );
        
        // Then insert the current steps
        for (let i = 0; i < program.steps.length; i++) {
          const step = program.steps[i];
          sqliteStorage.db.run(
            `INSERT INTO training_steps 
             (id, program_id, skill, duration, position)
             VALUES (?, ?, ?, ?, ?)`,
            [uuidv4(), program.id, step.skill, step.duration, i]
          );
        }
        
        // Commit transaction
        sqliteStorage.db.exec('COMMIT');
        
        // Persist the database
        await sqliteStorage._persistDatabase();
        
        return program;
      } catch (error) {
        // Rollback on error
        sqliteStorage.db.exec('ROLLBACK');
        throw error;
      }
    } catch (error) {
      console.error('Error saving program to SQLite:', error);
      throw error;
    }
  }
  
  /**
   * Save a training program to localStorage
   * @private
   */
  _saveProgramToLocalStorage(program) {
    // Get existing programs data
    const programs = JSON.parse(localStorage.getItem('academy_programs') || '[]');
    
    // Check if program already exists
    const existingIndex = programs.findIndex(p => p.id === program.id);
    
    if (existingIndex >= 0) {
      // Update existing program
      programs[existingIndex] = program;
    } else {
      // Add new program
      programs.push(program);
    }
    
    // Save back to localStorage
    localStorage.setItem('academy_programs', JSON.stringify(programs));
    
    return program;
  }
  
  /**
   * Load all training programs
   * @returns {Promise<Array>} - Array of training programs
   */
  async loadAllTrainingPrograms() {
    await this.initialize();
    
    // Try Supabase first if available
    if (this.useSupabase) {
      try {
        const programs = await this._loadProgramsFromSupabase();
        this.supabaseStatus = 'connected';
        return programs;
      } catch (error) {
        console.error('Error loading programs from Supabase:', error);
        this.supabaseStatus = 'error';
        // Fall through to next storage option
      }
    }
    
    // Try SQLite next if available
    if (this.useSqlite) {
      try {
        const programs = await this._loadProgramsFromSqlite();
        return programs;
      } catch (error) {
        console.error('Error loading programs from SQLite:', error);
        this.sqliteStatus = 'error';
        // Fall through to localStorage
      }
    }
    
    // Final fallback to localStorage
    return this._loadProgramsFromLocalStorage();
  }
  
  /**
   * Load training programs from Supabase
   * @private
   */
  async _loadProgramsFromSupabase() {
    try {
      // Load programs base data
      const { data: programsData, error: programsError } = await supabase
        .from('training_programs')
        .select('*');
      
      if (programsError) throw programsError;
      
      // Create a map of program IDs to program objects
      const programsMap = new Map();
      
      for (const programData of programsData) {
        programsMap.set(programData.id, {
          id: programData.id,
          name: programData.name,
          description: programData.description,
          createdAt: new Date(programData.created_at).getTime(),
          steps: []
        });
      }
      
      // Load program steps
      const { data: stepsData, error: stepsError } = await supabase
        .from('training_steps')
        .select('*')
        .order('position', { ascending: true });
      
      if (stepsError) throw stepsError;
      
      // Add steps to programs
      for (const step of stepsData) {
        const program = programsMap.get(step.program_id);
        if (program) {
          program.steps.push({
            skill: step.skill,
            duration: step.duration
          });
        }
      }
      
      return Array.from(programsMap.values());
    } catch (error) {
      console.error('Error loading programs from Supabase:', error);
      throw error;
    }
  }
  
  /**
   * Load training programs from SQLite
   * @private
   */
  async _loadProgramsFromSqlite() {
    try {
      // Load programs base data
      const programsResult = sqliteStorage.db.exec('SELECT * FROM training_programs');
      
      // Handle case when table is empty or doesn't exist
      if (!programsResult || programsResult.length === 0) {
        return [];
      }
      
      const programsData = sqliteStorage._convertResultToObjects(programsResult[0]);
      
      // Create a map of program IDs to program objects
      const programsMap = new Map();
      
      for (const programData of programsData) {
        programsMap.set(programData.id, {
          id: programData.id,
          name: programData.name,
          description: programData.description,
          createdAt: new Date(programData.created_at).getTime(),
          steps: []
        });
      }
      
      // Load program steps
      const stepsResult = sqliteStorage.db.exec(`
        SELECT * FROM training_steps 
        ORDER BY program_id, position
      `);
      
      if (stepsResult && stepsResult.length > 0) {
        const stepsData = sqliteStorage._convertResultToObjects(stepsResult[0]);
        
        // Add steps to programs
        for (const step of stepsData) {
          const program = programsMap.get(step.program_id);
          if (program) {
            program.steps.push({
              skill: step.skill,
              duration: step.duration
            });
          }
        }
      }
      
      return Array.from(programsMap.values());
    } catch (error) {
      console.error('Error loading programs from SQLite:', error);
      throw error;
    }
  }
  
  /**
   * Load training programs from localStorage
   * @private
   */
  _loadProgramsFromLocalStorage() {
    return JSON.parse(localStorage.getItem('academy_programs') || '[]');
  }
  
  /**
   * Save a task
   * @param {Object} task - The task to save
   * @returns {Promise<Object>} - The saved task
   */
  async saveTask(task) {
    await this.initialize();
    
    // Try Supabase first if available
    if (this.useSupabase) {
      try {
        await this._saveTaskToSupabase(task);
        
        // Also save to SQLite for local backup
        if (this.useSqlite) {
          try {
            await this._saveTaskToSqlite(task);
          } catch (error) {
            console.warn('Failed to backup task to SQLite:', error);
          }
        }
        
        return task;
      } catch (error) {
        console.error('Error saving task to Supabase:', error);
        this.supabaseStatus = 'error';
        // Fall through to next storage option
      }
    }
    
    // Try SQLite next if available
    if (this.useSqlite) {
      try {
        await this._saveTaskToSqlite(task);
        return task;
      } catch (error) {
        console.error('Error saving task to SQLite:', error);
        this.sqliteStatus = 'error';
        // Fall through to localStorage
      }
    }
    
    // Final fallback to localStorage
    return this._saveTaskToLocalStorage(task);
  }
  
  /**
   * Save a task to Supabase
   * @private
   */
  async _saveTaskToSupabase(task) {
    try {
      // Save task data
      const { error: taskError } = await supabase
        .from('tasks')
        .upsert({
          id: task.id,
          name: task.name,
          type: task.type,
          data: task.data,
          created_at: new Date(task.createdAt).toISOString(),
          completed: task.completed,
          completed_at: task.completedAt ? new Date(task.completedAt).toISOString() : null,
          assigned_to: task.assignedTo,
          results: task.results
        }, { onConflict: 'id' });
      
      if (taskError) throw taskError;
      
      this.supabaseStatus = 'connected';
      return task;
    } catch (error) {
      this.supabaseStatus = 'error';
      throw error;
    }
  }
  
  /**
   * Save a task to SQLite
   * @private
   */
  async _saveTaskToSqlite(task) {
    try {
      // Check if tasks table exists
      const result = sqliteStorage.db.exec(`SELECT name FROM sqlite_master WHERE type='table' AND name='tasks'`);
      if (!result || result.length === 0 || result[0].values.length === 0) {
        console.warn('Tasks table does not exist, recreating...');
        // Recreate the tasks table
        sqliteStorage.db.run(`
          CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            type TEXT NOT NULL,
            data TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            completed INTEGER DEFAULT 0,
            completed_at TEXT,
            assigned_to TEXT,
            results TEXT,
            FOREIGN KEY (assigned_to) REFERENCES agents(id)
          )
        `);
        
        // Create indexes for the tasks table
        sqliteStorage.db.run('CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to)');
        sqliteStorage.db.run('CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks(completed)');
        
        // Persist changes immediately
        await sqliteStorage._persistDatabase();
      }
      
      // Save task data
      sqliteStorage.db.run(
        `INSERT OR REPLACE INTO tasks 
         (id, name, type, data, created_at, completed, completed_at, assigned_to, results)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          task.id,
          task.name,
          task.type,
          JSON.stringify(task.data),
          new Date(task.createdAt).toISOString(),
          task.completed ? 1 : 0,
          task.completedAt ? new Date(task.completedAt).toISOString() : null,
          task.assignedTo,
          task.results ? JSON.stringify(task.results) : null
        ]
      );
      
      // Persist the database
      await sqliteStorage._persistDatabase();
      
      return task;
    } catch (error) {
      console.error('Error saving task to SQLite:', error);
      throw error;
    }
  }
  
  /**
   * Save a task to localStorage
   * @private
   */
  _saveTaskToLocalStorage(task) {
    // Get existing tasks data
    const tasks = JSON.parse(localStorage.getItem('academy_tasks') || '[]');
    
    // Check if task already exists
    const existingIndex = tasks.findIndex(t => t.id === task.id);
    
    if (existingIndex >= 0) {
      // Update existing task
      tasks[existingIndex] = task;
    } else {
      // Add new task
      tasks.push(task);
    }
    
    // Save back to localStorage
    localStorage.setItem('academy_tasks', JSON.stringify(tasks));
    
    return task;
  }
  
  /**
   * Load all tasks
   * @returns {Promise<Array>} - Array of tasks
   */
  async loadAllTasks() {
    await this.initialize();
    
    // Try Supabase first if available
    if (this.useSupabase) {
      try {
        const tasks = await this._loadTasksFromSupabase();
        this.supabaseStatus = 'connected';
        return tasks;
      } catch (error) {
        console.error('Error loading tasks from Supabase:', error);
        this.supabaseStatus = 'error';
        // Fall through to next storage option
      }
    }
    
    // Try SQLite next if available
    if (this.useSqlite) {
      try {
        const tasks = await this._loadTasksFromSqlite();
        return tasks;
      } catch (error) {
        console.error('Error loading tasks from SQLite:', error);
        this.sqliteStatus = 'error';
        // Fall through to localStorage
      }
    }
    
    // Final fallback to localStorage
    return this._loadTasksFromLocalStorage();
  }
  
  /**
   * Load all tasks from Supabase
   * @private
   */
  async _loadTasksFromSupabase() {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*');
      
      if (error) throw error;
      
      return data.map(task => ({
        id: task.id,
        name: task.name,
        type: task.type,
        data: task.data,
        createdAt: new Date(task.created_at).getTime(),
        completed: task.completed,
        completedAt: task.completed_at ? new Date(task.completed_at).getTime() : null,
        assignedTo: task.assigned_to,
        results: task.results
      }));
    } catch (error) {
      console.error('Error loading tasks from Supabase:', error);
      throw error;
    }
  }
  
  /**
   * Load all tasks from SQLite
   * @private
   */
  async _loadTasksFromSqlite() {
    try {
      // Check if tasks table exists
      const tableCheck = sqliteStorage.db.exec(`SELECT name FROM sqlite_master WHERE type='table' AND name='tasks'`);
      if (!tableCheck || tableCheck.length === 0 || tableCheck[0].values.length === 0) {
        console.warn('Tasks table does not exist, returning empty array');
        return [];
      }
      
      // Load tasks data
      const tasksResult = sqliteStorage.db.exec('SELECT * FROM tasks');
      
      // Handle case when table is empty
      if (!tasksResult || tasksResult.length === 0) {
        return [];
      }
      
      const tasksData = sqliteStorage._convertResultToObjects(tasksResult[0]);
      
      return tasksData.map(task => ({
        id: task.id,
        name: task.name,
        type: task.type,
        data: JSON.parse(task.data || '{}'),
        createdAt: new Date(task.created_at).getTime(),
        completed: task.completed === 1,
        completedAt: task.completed_at ? new Date(task.completed_at).getTime() : null,
        assignedTo: task.assigned_to,
        results: task.results ? JSON.parse(task.results) : null
      }));
    } catch (error) {
      console.error('Error loading tasks from SQLite:', error);
      throw error;
    }
  }
  
  /**
   * Load tasks from localStorage
   * @private
   */
  _loadTasksFromLocalStorage() {
    return JSON.parse(localStorage.getItem('academy_tasks') || '[]');
  }
  
  /**
   * Delete an agent from all storage
   * @param {string} id - The agent ID
   * @returns {Promise<boolean>} - Success status
   */
  async deleteAgent(id) {
    await this.initialize();
    
    let success = true;
    
    // Delete from Supabase if available
    if (this.useSupabase) {
      try {
        const { error } = await supabase
          .from('agents')
          .delete()
          .eq('id', id);
        
        if (error) throw error;
      } catch (error) {
        console.error('Error deleting agent from Supabase:', error);
        this.supabaseStatus = 'error';
        success = false;
      }
    }
    
    // Delete from SQLite if available
    if (this.useSqlite) {
      try {
        sqliteStorage.db.run('DELETE FROM agents WHERE id = ?', [id]);
        await sqliteStorage._persistDatabase();
      } catch (error) {
        console.error('Error deleting agent from SQLite:', error);
        this.sqliteStatus = 'error';
        success = false;
      }
    }
    
    // Delete from localStorage
    try {
      const agents = JSON.parse(localStorage.getItem('academy_agents') || '[]');
      const filteredAgents = agents.filter(a => a.id !== id);
      localStorage.setItem('academy_agents', JSON.stringify(filteredAgents));
    } catch (error) {
      console.error('Error deleting agent from localStorage:', error);
      success = false;
    }
    
    return success;
  }
  
  /**
   * Delete a training program from all storage
   * @param {string} id - The program ID
   * @returns {Promise<boolean>} - Success status
   */
  async deleteTrainingProgram(id) {
    await this.initialize();
    
    let success = true;
    
    // Delete from Supabase if available
    if (this.useSupabase) {
      try {
        const { error } = await supabase
          .from('training_programs')
          .delete()
          .eq('id', id);
        
        if (error) throw error;
      } catch (error) {
        console.error('Error deleting program from Supabase:', error);
        this.supabaseStatus = 'error';
        success = false;
      }
    }
    
    // Delete from SQLite if available
    if (this.useSqlite) {
      try {
        sqliteStorage.db.run('DELETE FROM training_programs WHERE id = ?', [id]);
        await sqliteStorage._persistDatabase();
      } catch (error) {
        console.error('Error deleting program from SQLite:', error);
        this.sqliteStatus = 'error';
        success = false;
      }
    }
    
    // Delete from localStorage
    try {
      const programs = JSON.parse(localStorage.getItem('academy_programs') || '[]');
      const filteredPrograms = programs.filter(p => p.id !== id);
      localStorage.setItem('academy_programs', JSON.stringify(filteredPrograms));
    } catch (error) {
      console.error('Error deleting program from localStorage:', error);
      success = false;
    }
    
    return success;
  }
  
  /**
   * Delete a task from all storage
   * @param {string} id - The task ID
   * @returns {Promise<boolean>} - Success status
   */
  async deleteTask(id) {
    await this.initialize();
    
    let success = true;
    
    // Delete from Supabase if available
    if (this.useSupabase) {
      try {
        const { error } = await supabase
          .from('tasks')
          .delete()
          .eq('id', id);
        
        if (error) throw error;
      } catch (error) {
        console.error('Error deleting task from Supabase:', error);
        this.supabaseStatus = 'error';
        success = false;
      }
    }
    
    // Delete from SQLite if available
    if (this.useSqlite) {
      try {
        // Check if tasks table exists
        const result = sqliteStorage.db.exec(`SELECT name FROM sqlite_master WHERE type='table' AND name='tasks'`);
        if (result && result.length > 0 && result[0].values.length > 0) {
          sqliteStorage.db.run('DELETE FROM tasks WHERE id = ?', [id]);
          await sqliteStorage._persistDatabase();
        }
      } catch (error) {
        console.error('Error deleting task from SQLite:', error);
        this.sqliteStatus = 'error';
        success = false;
      }
    }
    
    // Delete from localStorage
    try {
      const tasks = JSON.parse(localStorage.getItem('academy_tasks') || '[]');
      const filteredTasks = tasks.filter(t => t.id !== id);
      localStorage.setItem('academy_tasks', JSON.stringify(filteredTasks));
    } catch (error) {
      console.error('Error deleting task from localStorage:', error);
      success = false;
    }
    
    return success;
  }
}

// Create a singleton instance
export const academyStorage = new AcademyStorage();