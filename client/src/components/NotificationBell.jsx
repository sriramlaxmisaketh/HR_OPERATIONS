import { useState, useEffect, useRef } from 'react';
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

const NotificationBell = ({ notifications = [], onMarkAllRead, onNotificationClick }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    // Only use provided notifications - no dummy data
    const displayNotifications = notifications;
    const unreadCount = displayNotifications.filter(n => !n.read).length;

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

    const getTypeColor = (type) => {
        switch (type) {
            case 'appraisal': return '#8b5cf6';
            case 'leave': return '#22c55e';
            case 'profile': return '#3b82f6';
            case 'system': return '#f59e0b';
            default: return '#6b7280';
        }
    };

    return (
        <div className="notification-bell-container" ref={dropdownRef}>
            <button 
                className={`notification-bell-btn ${unreadCount > 0 ? 'has-notifications' : ''}`}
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
                        {unreadCount > 0 && (
                            <button className="mark-all-btn" onClick={handleMarkAllRead}>
                                <CheckIcon /> Mark all
                            </button>
                        )}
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
    );
};

export default NotificationBell;
