/**
 * Notification Sound Utility
 * 
 * Provides sound playback for notifications with user preference support
 */

// Create audio context lazily (browsers require user interaction first)
let audioContext = null;

/**
 * Initialize audio context (call on user interaction)
 */
export const initAudio = () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioContext;
};

/**
 * Play notification sound using Web Audio API
 * This creates a pleasant "ding" sound without needing an external audio file
 */
export const playNotificationSound = () => {
  // Check if sound is enabled in preferences
  const soundEnabled = localStorage.getItem('notification-sound') !== 'false';
  if (!soundEnabled) return;

  try {
    // Initialize audio context if not already done
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    // Resume context if suspended (browser autoplay policy)
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    const now = audioContext.currentTime;

    // Create oscillator for the main tone
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    // Connect nodes
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Set up a pleasant notification sound
    oscillator.frequency.setValueAtTime(880, now); // A5 note
    oscillator.frequency.exponentialRampToValueAtTime(440, now + 0.1); // Drop to A4
    oscillator.type = 'sine';

    // Envelope: quick attack, medium decay
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.3, now + 0.01); // Quick attack
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3); // Decay

    // Play the sound
    oscillator.start(now);
    oscillator.stop(now + 0.3);

    // Add a second tone for a "ding-dong" effect
    const oscillator2 = audioContext.createOscillator();
    const gainNode2 = audioContext.createGain();
    oscillator2.connect(gainNode2);
    gainNode2.connect(audioContext.destination);

    oscillator2.frequency.setValueAtTime(660, now + 0.15); // E5 note
    oscillator2.type = 'sine';

    gainNode2.gain.setValueAtTime(0, now + 0.15);
    gainNode2.gain.linearRampToValueAtTime(0.2, now + 0.16);
    gainNode2.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    oscillator2.start(now + 0.15);
    oscillator2.stop(now + 0.5);

  } catch (error) {
    console.warn('Could not play notification sound:', error);
  }
};

/**
 * Toggle notification sound preference
 */
export const toggleNotificationSound = () => {
  const current = localStorage.getItem('notification-sound') !== 'false';
  localStorage.setItem('notification-sound', !current ? 'true' : 'false');
  return !current;
};

/**
 * Check if notification sound is enabled
 */
export const isNotificationSoundEnabled = () => {
  return localStorage.getItem('notification-sound') !== 'false';
};

/**
 * Request desktop notification permission
 */
export const requestNotificationPermission = async () => {
  if (!('Notification' in window)) {
    return false;
  }
  
  if (Notification.permission === 'granted') {
    return true;
  }
  
  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
  
  return false;
};

/**
 * Show desktop notification
 */
export const showDesktopNotification = (title, options = {}) => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return null;
  }
  
  return new Notification(title, {
    icon: '/logo.png',
    badge: '/logo.png',
    ...options
  });
};

export default playNotificationSound;
