/*
  # Training Academy Schema Extension

  1. New Tables
    - `agents` - AI agents in the system
      - `id` (uuid, primary key)
      - `name` (text, not null)
      - `personality` (text, not null)
      - `specialization` (text, not null)
      - `level` (text, not null)
      - `experience` (float, default 0)
      - `avatar_data` (jsonb)
      - `created_at` (timestamptz)
    
    - `agent_skills` - Skills that agents possess
      - `id` (uuid, primary key)
      - `agent_id` (uuid, references agents.id)
      - `skill_name` (text, not null)
      - `skill_level` (float, not null)
      - `last_training` (timestamptz)
    
    - `agent_achievements` - Achievements earned by agents
      - `id` (uuid, primary key)
      - `agent_id` (uuid, references agents.id)
      - `name` (text, not null)
      - `type` (text, not null)
      - `details` (text)
      - `timestamp` (timestamptz)
    
    - `training_programs` - Training programs for agents
      - `id` (uuid, primary key)
      - `name` (text, not null)
      - `description` (text)
      - `created_at` (timestamptz)
    
    - `training_steps` - Steps within training programs
      - `id` (uuid, primary key)
      - `program_id` (uuid, references training_programs.id)
      - `skill` (text, not null)
      - `duration` (integer, not null)
      - `position` (integer, not null)
    
    - `tasks` - Tasks that can be assigned to agents
      - `id` (uuid, primary key)
      - `name` (text, not null)
      - `type` (text, not null)
      - `data` (jsonb)
      - `created_at` (timestamptz)
      - `completed` (boolean, default false)
      - `completed_at` (timestamptz)
      - `assigned_to` (uuid, references agents.id)
      - `results` (jsonb)
    
    - `agent_knowledge` - Tracks knowledge acquired by agents
      - `id` (uuid, primary key)
      - `agent_id` (uuid, references agents.id)
      - `atom_id` (uuid, references atoms.id)
      - `acquired_at` (timestamptz)

  2. Indexes
    - Various indexes to ensure fast queries on most used columns
  
  3. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
*/

-- Agents table
CREATE TABLE IF NOT EXISTS agents (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  personality text NOT NULL,
  specialization text NOT NULL,
  level text NOT NULL DEFAULT 'novice',
  experience float DEFAULT 0,
  avatar_data jsonb,
  created_at timestamptz DEFAULT now()
);

-- Agent skills table
CREATE TABLE IF NOT EXISTS agent_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid REFERENCES agents(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  skill_level float NOT NULL,
  last_training timestamptz DEFAULT now(),
  UNIQUE(agent_id, skill_name)
);

-- Agent achievements table
CREATE TABLE IF NOT EXISTS agent_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid REFERENCES agents(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL,
  details text,
  timestamp timestamptz DEFAULT now()
);

-- Training programs table
CREATE TABLE IF NOT EXISTS training_programs (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Training steps table
CREATE TABLE IF NOT EXISTS training_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid REFERENCES training_programs(id) ON DELETE CASCADE,
  skill text NOT NULL,
  duration integer NOT NULL,
  position integer NOT NULL,
  UNIQUE(program_id, position)
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  type text NOT NULL,
  data jsonb,
  created_at timestamptz DEFAULT now(),
  completed boolean DEFAULT false,
  completed_at timestamptz,
  assigned_to uuid REFERENCES agents(id),
  results jsonb
);

-- Agent knowledge table (links agents to atoms they have learned)
CREATE TABLE IF NOT EXISTS agent_knowledge (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid REFERENCES agents(id) ON DELETE CASCADE,
  atom_id uuid REFERENCES atoms(id) ON DELETE CASCADE,
  acquired_at timestamptz DEFAULT now(),
  UNIQUE(agent_id, atom_id)
);

-- Extended indexes for the atomspace
CREATE INDEX IF NOT EXISTS idx_atoms_attention ON atoms(attention_value);
CREATE INDEX IF NOT EXISTS idx_atoms_truth_strength ON atoms(truth_value_strength);

-- Add additional indexes for the academy schema
CREATE INDEX IF NOT EXISTS idx_agent_skills_agent_id ON agent_skills(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_achievements_agent_id ON agent_achievements(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_achievements_type ON agent_achievements(type);
CREATE INDEX IF NOT EXISTS idx_training_steps_program_id ON training_steps(program_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks(completed);
CREATE INDEX IF NOT EXISTS idx_agent_knowledge_agent_id ON agent_knowledge(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_knowledge_atom_id ON agent_knowledge(atom_id);

-- Enable row level security on all new tables
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_knowledge ENABLE ROW LEVEL SECURITY;

-- Create policies for authenticated users
CREATE POLICY "Enable all for authenticated users" ON agents FOR ALL TO authenticated USING (true);
CREATE POLICY "Enable all for authenticated users" ON agent_skills FOR ALL TO authenticated USING (true);
CREATE POLICY "Enable all for authenticated users" ON agent_achievements FOR ALL TO authenticated USING (true);
CREATE POLICY "Enable all for authenticated users" ON training_programs FOR ALL TO authenticated USING (true);
CREATE POLICY "Enable all for authenticated users" ON training_steps FOR ALL TO authenticated USING (true);
CREATE POLICY "Enable all for authenticated users" ON tasks FOR ALL TO authenticated USING (true);
CREATE POLICY "Enable all for authenticated users" ON agent_knowledge FOR ALL TO authenticated USING (true);