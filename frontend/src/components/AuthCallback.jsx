import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import './AuthPages.css';

export default function AuthCallback() {
  const { handleOAuthCallback } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const error = params.get('error');

    if (error) {
      window.location.href = `/login?error=${error}`;
      return;
    }

    if (token) {
      handleOAuthCallback(token);
      // Redirect to home after processing
      setTimeout(() => {
        window.location.href = '/';
      }, 500);
    } else {
      window.location.href = '/login';
    }
  }, [handleOAuthCallback]);

  return (
    <div className="auth-callback">
      <div className="spinner"></div>
      <p>Signing you in...</p>
    </div>
  );
}
