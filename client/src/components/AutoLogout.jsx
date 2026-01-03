import { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

const AutoLogout = () => {
  const { logout, user } = useAuth();
  const timerRef = useRef(null);
  
  // 1 hour in milliseconds
  const MAX_IDLE_TIMEOUT = 60 * 60 * 1000; 

  const resetTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      logout();
      window.location.href = '/login'; // Force redirect to login
    }, MAX_IDLE_TIMEOUT);
  };

  useEffect(() => {
    if (!user) return;

    // Events to track user activity
    const events = [
      'mousemove',
      'keydown',
      'click',
      'scroll',
      'touchstart'
    ];

    // Initialize timer
    resetTimer();

    // Add event listeners
    const handleActivity = () => {
      resetTimer();
    };

    events.forEach(event => {
      window.addEventListener(event, handleActivity);
    });

    // Cleanup
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach(event => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [user, logout]);

  return null; // This component doesn't render anything
};

export default AutoLogout;
