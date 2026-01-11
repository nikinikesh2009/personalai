import { motion } from 'framer-motion'
import { 
  Sparkles, 
  TrendingUp, 
  Dumbbell, 
  Target,
  ChevronRight,
  Brain,
  Zap,
  Shield,
  Crown
} from 'lucide-react'
import './CompanionHub.css'

const COMPANIONS = [
  {
    id: 'life_study',
    name: 'Life & Study',
    subtitle: 'Your calm companion',
    mode: 'soft',
    modeLabel: 'Soft Mode',
    emoji: '🌿',
    icon: Sparkles,
    color: '#10b981',
    gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    description: 'A gentle guide who listens first. Never pushes, never rushes. Helps with life and learning at your own pace.',
    traits: ['Listens First', 'No Pressure', 'One Step at a Time'],
    modeIcon: Shield
  },
  {
    id: 'social_media',
    name: 'Growth Strategist',
    subtitle: 'Content & growth coach',
    mode: 'hard',
    modeLabel: 'Hard Mode',
    emoji: '📈',
    icon: TrendingUp,
    color: '#f59e0b',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    description: 'Results over feelings. Analyzes your metrics, criticizes strategy, and tells you what actually works.',
    traits: ['Data-Driven', 'Direct Feedback', 'Strategy First'],
    modeIcon: Zap
  },
  {
    id: 'gym',
    name: 'Performance Coach',
    subtitle: 'Body optimization',
    mode: 'hard',
    modeLabel: 'Hard Mode',
    emoji: '💪',
    icon: Dumbbell,
    color: '#ef4444',
    gradient: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
    description: 'Tracks workouts, nutrition, and recovery. Calls out poor form, overtraining, and diet mismatches.',
    traits: ['Training Logic', 'Nutrition Aware', 'Recovery Focus'],
    modeIcon: Zap
  },
  {
    id: 'success',
    name: 'Success Advisor',
    subtitle: 'Strategic life counsel',
    mode: 'executive',
    modeLabel: 'Executive Mode',
    emoji: '🎯',
    icon: Target,
    color: '#8b5cf6',
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
    description: 'Sees across all domains. Detects drift, calls out wasted effort, and forces strategic clarity.',
    traits: ['Cross-Domain Vision', 'Blunt Honesty', 'Decision Support'],
    modeIcon: Crown
  }
]

function CompanionHub({ onSelectCompanion }) {
  return (
    <div className="companion-hub">
      <header className="hub-header">
        <div className="hub-title">
          <Brain className="hub-icon" />
          <div>
            <h1>AI Companions</h1>
            <p>One brain, multiple personalities. Choose who you need right now.</p>
          </div>
        </div>
      </header>

      <div className="companions-grid">
        {COMPANIONS.map((companion, index) => {
          const ModeIcon = companion.modeIcon
          return (
            <motion.div
              key={companion.id}
              className={`companion-card companion-${companion.mode}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => onSelectCompanion(companion.id)}
              style={{ '--card-color': companion.color, '--card-gradient': companion.gradient }}
            >
              <div className="card-header">
                <div className="companion-avatar-large" style={{ background: companion.gradient }}>
                  <span>{companion.emoji}</span>
                </div>
                <div className="mode-indicator">
                  <ModeIcon size={14} />
                  <span>{companion.modeLabel}</span>
                </div>
              </div>

              <div className="card-body">
                <h3>{companion.name}</h3>
                <span className="subtitle">{companion.subtitle}</span>
                <p className="description">{companion.description}</p>
              </div>

              <div className="card-traits">
                {companion.traits.map((trait, i) => (
                  <span key={i} className="trait">{trait}</span>
                ))}
              </div>

              <div className="card-action">
                <span>Start conversation</span>
                <ChevronRight size={18} />
              </div>
            </motion.div>
          )
        })}
      </div>

      <div className="hub-footer">
        <div className="memory-indicator">
          <Brain size={16} />
          <span>All companions share the same memory. They know what you've shared across domains.</span>
        </div>
      </div>
    </div>
  )
}

export default CompanionHub
