import { useState, useEffect, useRef } from 'react';
import { playNotificationSound, isNotificationSoundEnabled, toggleNotificationSound, initAudio } from '../utils/notificationSound';
import './NotificationBell.css';

const BellIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
        <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
    </svg>
);

const CheckIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
);

const SoundOnIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
    </svg>
);

const SoundOffIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <line x1="23" y1="9" x2="17" y2="15"></line>
        <line x1="17" y1="9" x2="23" y2="15"></line>
    </svg>
);

const NotificationBell = ({ notifications = [], onMarkAllRead, onNotificationClick }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(isNotificationSoundEnabled());
    const [isShaking, setIsShaking] = useState(false);
    const [toast, setToast] = useState(null);
    const dropdownRef = useRef(null);
    const prevUnreadCountRef = useRef(-1);

    // Only use provided notifications - no dummy data
    const displayNotifications = notifications;
    const unreadCount = displayNotifications.filter(n => !n.read).length;

    // Initialize audio on first user interaction
    useEffect(() => {
        const handleInteraction = () => {
            initAudio();
            document.removeEventListener('click', handleInteraction);
        };
        document.addEventListener('click', handleInteraction);
        return () => document.removeEventListener('click', handleInteraction);
    }, []);

    // Play sound and show toast when new notification arrives
    useEffect(() => {
        // Skip the very first render (initial mount with no data)
        if (prevUnreadCountRef.current === -1) {
            prevUnreadCountRef.current = unreadCount;
            return;
        }
        
        // Check if there are new unread notifications
        if (unreadCount > prevUnreadCountRef.current) {
            // New notification arrived!
            playNotificationSound();
            
            // Trigger bell shake animation
            setIsShaking(true);
            setTimeout(() => setIsShaking(false), 1000);

            // Show toast for the newest notification
            const newestUnread = displayNotifications.find(n => !n.read);
            if (newestUnread) {
                setToast(newestUnread);
                // Clear existing timer if any
                const timer = setTimeout(() => setToast(null), 5000);
                return () => clearTimeout(timer);
            }
        }
        prevUnreadCountRef.current = unreadCount;
    }, [unreadCount, displayNotifications]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleToggle = () => {
        setIsOpen(!isOpen);
    };

    const handleMarkAllRead = () => {
        if (onMarkAllRead) {
            onMarkAllRead();
        }
    };

    const handleNotificationClick = (notification) => {
        if (onNotificationClick) {
            onNotificationClick(notification);
        }
        setIsOpen(false);
    };

    const handleToggleSound = (e) => {
        e.stopPropagation();
        const newState = toggleNotificationSound();
        setSoundEnabled(newState);
        if (newState) {
            playNotificationSound(); // Play a test sound
        }
    };

    const handleToastClick = () => {
        if (toast && onNotificationClick) {
            onNotificationClick(toast);
        }
        setToast(null);
    };

    const getTypeColor = (type) => {
        switch (type) {
            case 'appraisal': return '#8b5cf6';
            case 'leave': return '#22c55e';
            case 'profile': return '#3b82f6';
            case 'system': return '#f59e0b';
            default: return '#6b7280';
        }
    };

    // Close with delay to allow moving mouse to dropdown
    const closeTimeoutRef = useRef(null);

    const handleMouseLeave = () => {
        closeTimeoutRef.current = setTimeout(() => {
            setIsOpen(false);
        }, 250); // 250ms delay
    };

    const handleMouseEnter = () => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
            closeTimeoutRef.current = null;
        }
    };

    useEffect(() => {
        return () => {
            if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
        };
    }, []);

    return (
        <>
            <div 
                className="notification-bell-container" 
                ref={dropdownRef}
                onMouseLeave={handleMouseLeave}
                onMouseEnter={handleMouseEnter}
            >
                <button 
                    className={`notification-bell-btn ${unreadCount > 0 ? 'has-notifications' : ''} ${isShaking ? 'shake' : ''}`}
                    onClick={handleToggle}
                    aria-label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}
                >
                    <BellIcon />
                    {unreadCount > 0 && (
                        <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                    )}
                </button>

                {isOpen && (
                    <div className="notification-dropdown">
                        <div className="notification-header">
                            <h3>
                                <BellIcon /> Notifications
                                {unreadCount > 0 && <span className="count">({unreadCount})</span>}
                            </h3>
                            <div className="header-actions">
                                <button 
                                    className="sound-toggle-btn" 
                                    onClick={handleToggleSound}
                                    title={soundEnabled ? 'Mute notifications' : 'Unmute notifications'}
                                >
                                    {soundEnabled ? <SoundOnIcon /> : <SoundOffIcon />}
                                </button>
                                {unreadCount > 0 && (
                                    <button className="mark-all-btn" onClick={handleMarkAllRead}>
                                        <CheckIcon /> Mark all
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="notification-list">
                            {displayNotifications.length === 0 ? (
                                <div className="no-notifications">
                                    <span>🔔</span>
                                    <p>No notifications yet</p>
                                </div>
                            ) : (
                                displayNotifications.map((notification) => (
                                    <div 
                                        key={notification.id}
                                        className={`notification-item ${notification.read ? 'read' : 'unread'}`}
                                        onClick={() => handleNotificationClick(notification)}
                                    >
                                        <div 
                                            className="notification-icon" 
                                            style={{ background: `${getTypeColor(notification.type)}15`, color: getTypeColor(notification.type) }}
                                        >
                                            {notification.icon}
                                        </div>
                                        <div className="notification-content">
                                            <span className="notification-title">{notification.title}</span>
                                            <p className="notification-message">{notification.message}</p>
                                            <span className="notification-time">{notification.time}</span>
                                        </div>
                                        {!notification.read && <span className="unread-dot"></span>}
                                    </div>
                                ))
                            )}
                        </div>

                        {displayNotifications.length > 0 && (
                            <div className="notification-footer">
                                <button className="view-all-btn">View All Notifications</button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Toast Notification */}
            {toast && (
                <div className="notification-toast" onClick={handleToastClick}>
                    <div 
                        className="toast-icon" 
                        style={{ background: `${getTypeColor(toast.type)}15`, color: getTypeColor(toast.type) }}
                    >
                        {toast.icon}
                    </div>
                    <div className="toast-content">
                        <span className="toast-title">{toast.title}</span>
                        <p className="toast-message">{toast.message}</p>
                    </div>
                    <button className="toast-close" onClick={(e) => { e.stopPropagation(); setToast(null); }}>×</button>
                </div>
            )}
        </>
    );
};

export default NotificationBell;

