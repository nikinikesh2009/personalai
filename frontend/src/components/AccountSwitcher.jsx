import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, Plus, LogOut, User, Users } from 'lucide-react';
import './AuthPages.css';

export default function AccountSwitcher() {
  const { user, teams, activeContext, switchContext, createTeam, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDesc, setNewTeamDesc] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  if (!user) return null;

  const getActiveLabel = () => {
    if (activeContext.type === 'team' && activeContext.teamId) {
      const team = teams.find(t => t.id === activeContext.teamId);
      return team ? team.name : 'Team';
    }
    return 'Personal';
  };

  const handleSwitchPersonal = async () => {
    await switchContext('personal');
    setIsOpen(false);
  };

  const handleSwitchTeam = async (teamId) => {
    await switchContext('team', teamId);
    setIsOpen(false);
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;

    setIsCreating(true);
    const result = await createTeam(newTeamName, newTeamDesc);
    
    if (result.success) {
      setShowCreateTeam(false);
      setNewTeamName('');
      setNewTeamDesc('');
    }
    setIsCreating(false);
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      <div className="account-switcher">
        <button 
          className="account-btn"
          onClick={() => setIsOpen(!isOpen)}
        >
          <div className="account-avatar">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.displayName} />
            ) : (
              getInitials(user.displayName)
            )}
          </div>
          <div className="account-info">
            <div className="account-name">{user.displayName}</div>
            <div className="account-context">{getActiveLabel()}</div>
          </div>
          <ChevronDown size={16} style={{ 
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease'
          }} />
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div 
              className="account-dropdown"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              <div className="dropdown-section">
                <div className="dropdown-label">Account</div>
                <button 
                  className={`dropdown-item ${activeContext.type === 'personal' ? 'active' : ''}`}
                  onClick={handleSwitchPersonal}
                >
                  <User size={18} />
                  <span>Personal Account</span>
                  {activeContext.type === 'personal' && (
                    <Check size={16} className="checkmark" />
                  )}
                </button>
              </div>

              {teams.length > 0 && (
                <div className="dropdown-section">
                  <div className="dropdown-label">Teams</div>
                  {teams.map(team => (
                    <button 
                      key={team.id}
                      className={`dropdown-item ${activeContext.teamId === team.id ? 'active' : ''}`}
                      onClick={() => handleSwitchTeam(team.id)}
                    >
                      <div className="team-avatar">
                        {getInitials(team.name)}
                      </div>
                      <span>{team.name}</span>
                      {activeContext.teamId === team.id && (
                        <Check size={16} className="checkmark" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              <div className="dropdown-section">
                <button 
                  className="dropdown-item create-team-btn"
                  onClick={() => { setShowCreateTeam(true); setIsOpen(false); }}
                >
                  <Plus size={18} />
                  <span>Create Team</span>
                </button>
                <button 
                  className="dropdown-item logout-btn"
                  onClick={logout}
                >
                  <LogOut size={18} />
                  <span>Sign out</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Create Team Modal */}
      <AnimatePresence>
        {showCreateTeam && (
          <motion.div 
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCreateTeam(false)}
          >
            <motion.div 
              className="modal-content"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={e => e.stopPropagation()}
            >
              <h2>Create a Team</h2>
              <form onSubmit={handleCreateTeam}>
                <div className="form-group">
                  <label htmlFor="teamName">Team Name</label>
                  <input
                    type="text"
                    id="teamName"
                    value={newTeamName}
                    onChange={e => setNewTeamName(e.target.value)}
                    placeholder="My Awesome Team"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="teamDesc">Description (optional)</label>
                  <input
                    type="text"
                    id="teamDesc"
                    value={newTeamDesc}
                    onChange={e => setNewTeamDesc(e.target.value)}
                    placeholder="What's this team for?"
                  />
                </div>
                <div className="modal-actions">
                  <button 
                    type="button" 
                    className="cancel-btn"
                    onClick={() => setShowCreateTeam(false)}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="submit-btn"
                    disabled={isCreating}
                  >
                    {isCreating ? 'Creating...' : 'Create Team'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
