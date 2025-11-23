/*
  # Atomspace Schema

  1. New Tables
    - `atoms` (base table for all atoms)
      - `id` (uuid, primary key)
      - `type` (text, not null) - The type of atom (ConceptNode, InheritanceLink, etc.)
      - `created_at` (timestamp)
      - `truth_value_strength` (float, default 1.0)
      - `truth_value_confidence` (float, default 1.0)
      - `attention_value` (float, default 0.0)
    
    - `nodes` (extends atoms for node-specific properties)
      - `id` (uuid, references atoms.id)
      - `name` (text, not null)
    
    - `links` (extends atoms for link-specific properties)
      - `id` (uuid, references atoms.id)
    
    - `outgoing_set` (junction table linking atoms to links)
      - `id` (uuid, primary key)
      - `link_id` (uuid, references links.id)
      - `atom_id` (uuid, references atoms.id)
      - `position` (integer) - Position in the outgoing set (0-based index)
  
  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to read/write their data
*/

-- Base table for all atoms
CREATE TABLE IF NOT EXISTS atoms (
  id uuid PRIMARY KEY,
  type text NOT NULL,
  created_at timestamptz DEFAULT now(),
  truth_value_strength float DEFAULT 1.0,
  truth_value_confidence float DEFAULT 1.0,
  attention_value float DEFAULT 0.0
);

-- Nodes extend atoms with a name
CREATE TABLE IF NOT EXISTS nodes (
  id uuid PRIMARY KEY REFERENCES atoms(id) ON DELETE CASCADE,
  name text NOT NULL
);

-- Links extend atoms (they connect to other atoms via outgoing_set)
CREATE TABLE IF NOT EXISTS links (
  id uuid PRIMARY KEY REFERENCES atoms(id) ON DELETE CASCADE
);

-- Junction table showing which atoms are in a link's outgoing set
CREATE TABLE IF NOT EXISTS outgoing_set (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id uuid REFERENCES links(id) ON DELETE CASCADE,
  atom_id uuid REFERENCES atoms(id) ON DELETE CASCADE,
  position integer NOT NULL,
  UNIQUE(link_id, position)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_nodes_name ON nodes(name);
CREATE INDEX IF NOT EXISTS idx_atoms_type ON atoms(type);
CREATE INDEX IF NOT EXISTS idx_outgoing_link_id ON outgoing_set(link_id);
CREATE INDEX IF NOT EXISTS idx_outgoing_atom_id ON outgoing_set(atom_id);

-- Enable row level security
ALTER TABLE atoms ENABLE ROW LEVEL SECURITY;
ALTER TABLE nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE links ENABLE ROW LEVEL SECURITY;
ALTER TABLE outgoing_set ENABLE ROW LEVEL SECURITY;

-- Create policies that allow all operations for authenticated users
-- In a real application, you would create more restrictive policies
CREATE POLICY "Enable all for authenticated users" ON atoms FOR ALL TO authenticated USING (true);
CREATE POLICY "Enable all for authenticated users" ON nodes FOR ALL TO authenticated USING (true);
CREATE POLICY "Enable all for authenticated users" ON links FOR ALL TO authenticated USING (true);
CREATE POLICY "Enable all for authenticated users" ON outgoing_set FOR ALL TO authenticated USING (true);