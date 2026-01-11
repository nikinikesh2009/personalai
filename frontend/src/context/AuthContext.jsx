import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const API_URL = '';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [teams, setTeams] = useState([]);
  const [activeContext, setActiveContext] = useState({ type: 'personal', teamId: null });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Get token from localStorage
  const getToken = () => localStorage.getItem('lumana_token');
  const setToken = (token) => {
    if (token) {
      localStorage.setItem('lumana_token', token);
    } else {
      localStorage.removeItem('lumana_token');
    }
  };

  // Fetch current user with timeout
  const fetchUser = async () => {
    const token = getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    try {
      const res = await fetch(`${API_URL}/api/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` },
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const text = await res.text();
        if (text) {
          const data = JSON.parse(text);
          setUser(data.user);
          setTeams(data.teams || []);
          setActiveContext(data.activeContext || { type: 'personal', teamId: null });
        }
      } else {
        // Token invalid
        setToken(null);
        setUser(null);
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        console.warn('Auth check timed out');
      } else {
        console.error('Auth fetch error:', err);
      }
      // Keep token but don't block app loading
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  // Register
  const register = async (email, password, displayName) => {
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, displayName })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      setToken(data.token);
      setUser(data.user);
      setTeams([]);
      setActiveContext({ type: 'personal', teamId: null });
      return { success: true };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  // Login
  const login = async (email, password) => {
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      setToken(data.token);
      setUser(data.user);
      await fetchUser(); // Get full user data including teams
      return { success: true };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  // Handle OAuth callback
  const handleOAuthCallback = async (token) => {
    setToken(token);
    await fetchUser();
  };

  // Logout
  const logout = () => {
    setToken(null);
    setUser(null);
    setTeams([]);
    setActiveContext({ type: 'personal', teamId: null });
  };

  // Switch context (personal/team)
  const switchContext = async (type, teamId = null) => {
    const token = getToken();
    try {
      const res = await fetch(`${API_URL}/api/auth/switch-context`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ type, teamId })
      });

      const data = await res.json();

      if (res.ok) {
        setToken(data.token);
        setActiveContext(data.activeContext);
        return { success: true };
      }
    } catch (err) {
      console.error('Switch context error:', err);
    }
    return { success: false };
  };

  // Create team
  const createTeam = async (name, description) => {
    const token = getToken();
    try {
      const res = await fetch(`${API_URL}/api/auth/teams`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, description })
      });

      const data = await res.json();

      if (res.ok) {
        await fetchUser(); // Refresh teams
        return { success: true, team: data.team };
      } else {
        return { success: false, error: data.error };
      }
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  // Get auth header for API calls
  const getAuthHeader = () => {
    const token = getToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  };

  const value = {
    user,
    teams,
    activeContext,
    isLoading,
    error,
    isAuthenticated: !!user,
    register,
    login,
    logout,
    handleOAuthCallback,
    switchContext,
    createTeam,
    getAuthHeader,
    refreshUser: fetchUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
