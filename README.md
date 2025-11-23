# OpenCog Web - Atomspace Explorer & AI Training Academy

A modern web-based implementation of OpenCog's cognitive architecture, featuring an interactive Atomspace explorer and a kawaii-themed AI agent training academy. This project demonstrates key concepts from OpenCog including knowledge representation, reasoning, attention allocation, and pattern matching through an intuitive web interface.

![OpenCog Web Interface](https://images.pexels.com/photos/2599244/pexels-photo-2599244.jpeg?auto=compress&cs=tinysrgb&w=1200)

## 🌟 Features

### Core Cognitive Architecture
- **Atomspace**: Hypergraph-based knowledge representation with Nodes and Links
- **URE (Unified Rule Engine)**: Automated reasoning and inference
- **ECAN (Economic Attention Allocation)**: Dynamic attention management
- **Pattern Matcher**: Advanced graph pattern recognition
- **Truth Values**: Probabilistic logic with strength and confidence
- **Attention Values**: Focus-based cognitive resource allocation

### AI Training Academy
- **Kawaii Agent System**: Create and train adorable AI agents with unique personalities
- **Skill Development**: 7 core skills (reasoning, perception, language, pattern recognition, embodiment, creativity, planning)
- **Training Programs**: Structured learning curricula for agents
- **Task Assignment**: Challenge agents with various cognitive tasks
- **Achievement System**: Track agent progress and milestones
- **Performance Analytics**: Comprehensive metrics and insights

### Data Persistence
- **Multi-tier Storage**: Supabase (cloud) → SQLite (local) → localStorage (fallback)
- **Automatic Backup**: Seamless data synchronization across storage layers
- **Import/Export**: JSON-based data portability
- **Real-time Sync**: Live updates across storage systems

### Interactive Visualization
- **Force-directed Graph**: Beautiful D3.js visualization of the Atomspace
- **Attention Highlighting**: Visual representation of cognitive focus
- **Real-time Updates**: Live graph updates during reasoning
- **Interactive Controls**: Drag, zoom, and explore knowledge structures

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Modern web browser with WebAssembly support
- (Optional) Supabase account for cloud persistence

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd opencog-web
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables** (optional)
   ```bash
   cp .env.example .env
   # Edit .env with your Supabase credentials if using cloud storage
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:5173`

## 🏗️ Architecture Overview

### System Components

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Atomspace     │◄──►│   Training      │◄──►│   Cognitive     │
│   Explorer      │    │   Academy       │    │   Systems       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ • Atomspace     │    │ • Agents        │    │ • URE           │
│ • Visualization │    │ • Skills        │    │ • ECAN          │
│ • Controls      │    │ • Training      │    │ • Pattern Match │
│ • Database      │    │ • Tasks         │    │ • NLP Pipeline  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Storage Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Supabase      │───►│     SQLite      │───►│  localStorage   │
│   (Cloud)       │    │    (Local)      │    │   (Fallback)    │
│                 │    │                 │    │                 │
│ • Primary       │    │ • Backup        │    │ • Emergency     │
│ • Multi-user    │    │ • Offline       │    │ • Browser-only  │
│ • Scalable      │    │ • Fast access   │    │ • Limited size  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Agent Specializations

| Specialization | Primary Skills | Personality Traits |
|---|---|---|
| **Reasoning** | Logic, Planning | Analytical, Logical |
| **Perception** | Awareness, Pattern Recognition | Curious, Cautious |
| **Language** | Communication, Creativity | Creative, Empathetic |
| **Pattern Recognition** | Data Analysis, Perception | Analytical, Diligent |
| **Embodiment** | Physical Interaction, Perception | Diligent, Cautious |
| **Creativity** | Innovation, Language | Creative, Curious |
| **Planning** | Strategy, Reasoning | Logical, Diligent |

## 📖 Usage Guide

### Creating Your First Agent

1. **Switch to Training Academy**
   - Click the "Training Academy" tab in the header

2. **Create an Agent**
   - Click "Create New Agent" 
   - Choose a name, personality, and specialization
   - Watch your agent appear with a unique kawaii avatar

3. **Train Your Agent**
   - Select your agent to view details
   - Use custom training or assign training programs
   - Watch skills improve over time

4. **Assign Tasks**
   - Create tasks of different types (inference, pattern finding, etc.)
   - Assign tasks to agents based on their skills
   - Review results and agent performance

### Working with the Atomspace

1. **Create Knowledge**
   - Add Nodes (concepts, predicates, variables, numbers)
   - Create Links (inheritance, evaluation, membership, etc.)
   - Set Truth Values and Attention Values

2. **Run Reasoning**
   - Use the URE to discover new relationships
   - Enable automatic inference for continuous reasoning
   - Watch new knowledge emerge from existing facts

3. **Manage Attention**
   - Stimulate important atoms to increase focus
   - Run ECAN cycles to spread attention
   - Observe how attention affects reasoning priorities

4. **Find Patterns**
   - Search for nodes by type or name
   - Find relational patterns between concepts
   - Discover transitive relationships and star patterns

## 🧪 Example Scenarios

### Scenario 1: Basic Knowledge Building
```javascript
// Create a simple taxonomy
cat → mammal → animal
dog → mammal → animal

// Let URE discover transitivity
cat → animal (inferred)
dog → animal (inferred)
```

### Scenario 2: Agent Training Pipeline
```javascript
// Create a reasoning specialist
Agent "Kuro" (Analytical, Reasoning)
├── Train: Advanced Logic Program
├── Assign: Inference Task
└── Result: Discovers 5 new relationships
```

### Scenario 3: Attention-Driven Reasoning
```javascript
// Focus on important concepts
Stimulate("BatteryLevel") → High Attention
ECAN spreads attention to related concepts
URE prioritizes battery-related reasoning
```

## 🔧 Configuration

### Environment Variables
```bash
# Supabase Configuration (optional)
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### Storage Options
- **Cloud-first**: Configure Supabase for multi-user, persistent storage
- **Local-only**: Use SQLite for fast, offline-capable storage
- **Browser-only**: Rely on localStorage for simple, temporary storage

## 🤝 Contributing

We welcome contributions! Here's how to get started:

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Make your changes**
   - Follow the existing code style
   - Add tests for new features
   - Update documentation as needed
4. **Commit your changes**
   ```bash
   git commit -m "Add amazing feature"
   ```
5. **Push to your fork**
   ```bash
   git push origin feature/amazing-feature
   ```
6. **Create a Pull Request**

### Development Guidelines

- **Code Style**: Use ESLint and Prettier configurations
- **Architecture**: Follow the modular system design
- **Testing**: Add unit tests for new cognitive systems
- **Documentation**: Update README and inline comments
- **Performance**: Consider attention allocation in new features

## 📚 Technical References

### OpenCog Concepts Implemented
- [Atomspace Hypergraph](https://wiki.opencog.org/w/Atomspace)
- [PLN Probabilistic Logic](https://wiki.opencog.org/w/Probabilistic_Logic_Networks)
- [URE Unified Rule Engine](https://wiki.opencog.org/w/Unified_Rule_Engine)
- [ECAN Attention Allocation](https://wiki.opencog.org/w/Attention_allocation)
- [Pattern Matcher](https://wiki.opencog.org/w/Pattern_matcher)

### Technology Stack
- **Frontend**: React 18, Vite, Tailwind CSS
- **Visualization**: D3.js force-directed graphs
- **Storage**: Supabase (PostgreSQL), SQLite (sql.js), IndexedDB
- **State Management**: Zustand
- **Animation**: Framer Motion
- **Build Tool**: Vite with ESBuild

## 🐛 Troubleshooting

### Common Issues

**SQLite initialization fails**
- Ensure WebAssembly is supported in your browser
- Check that sql.js WASM file is accessible
- Clear browser cache and reload

**Supabase connection errors**
- Verify environment variables are set correctly
- Check that Supabase project is active
- Ensure RLS policies are configured for authenticated users

**Graph visualization not loading**
- Confirm D3.js is properly installed
- Check browser console for JavaScript errors
- Verify Atomspace has data to visualize

**Agent creation fails**
- Check that academy storage is initialized
- Verify database schema is up to date
- Review browser console for specific errors

### Performance Tips

- **Large Atomspaces**: Use attention filtering to focus visualization
- **Many Agents**: Implement pagination in agent views
- **Slow Reasoning**: Adjust URE iteration counts and attention thresholds
- **Memory Usage**: Regularly clean up unused atoms and agent data

## 📄 License

This project is licensed under the GNU Affero General Public License v3.0 - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OpenCog Foundation** for the original cognitive architecture concepts
- **Supabase** for the excellent backend-as-a-service platform
- **sql.js project** for bringing SQLite to the browser
- **D3.js community** for powerful data visualization tools
- **React ecosystem** for the solid foundation and tooling

## 🌟 Roadmap

### Near-term Goals
- [ ] Enhanced NLP pipeline with actual text processing
- [ ] More sophisticated reasoning rules and inference patterns
- [ ] Advanced agent communication and collaboration features
- [ ] Real-time multi-user collaboration on shared Atomspaces

### Long-term Vision
- [ ] Integration with external knowledge bases (Wikipedia, etc.)
- [ ] Natural language interface for Atomspace queries
- [ ] 3D visualization of complex knowledge structures
- [ ] Mobile app with simplified agent training interface
- [ ] Plugin system for custom cognitive modules

---

**Ready to explore the fascinating world of cognitive architectures?** 🧠✨

Start by creating your first kawaii AI agent and watch it learn and grow in the OpenCog universe!
