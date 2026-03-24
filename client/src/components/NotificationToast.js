import React, { useState, useEffect, useCallback } from 'react';
import { VscBell, VscClose, VscCheck, VscEye } from 'react-icons/vsc';
import './NotificationToast.css';

function NotificationToast({ projectData }) {
  const [notifications, setNotifications] = useState([]);
  const [dismissed, setDismissed] = useState(new Set());

  // Generate notifications from file changes
  useEffect(() => {
    if (!projectData?.lastChange) return;

    const { event, file, timestamp } = projectData.lastChange;
    const id = `${event}-${file}-${timestamp}`;

    setNotifications(prev => {
      if (prev.some(n => n.id === id)) return prev;
      const newNotif = {
        id,
        type: event === 'unlink' ? 'warning' : 'info',
        title: `File ${event === 'add' ? 'Added' : event === 'change' ? 'Modified' : event === 'unlink' ? 'Deleted' : 'Changed'}`,
        message: file,
        timestamp,
        event
      };
      return [newNotif, ...prev].slice(0, 10);
    });
  }, [projectData?.lastChange]);

  // Auto-dismiss after 8 seconds
  useEffect(() => {
    const timers = notifications
      .filter(n => !dismissed.has(n.id))
      .map(n => {
        return setTimeout(() => {
          setDismissed(prev => new Set([...prev, n.id]));
        }, 8000);
      });
    return () => timers.forEach(clearTimeout);
  }, [notifications, dismissed]);

  const handleDismiss = useCallback((id) => {
    setDismissed(prev => new Set([...prev, id]));
  }, []);

  const visibleNotifications = notifications.filter(n => !dismissed.has(n.id));

  if (visibleNotifications.length === 0) return null;

  return (
    <div className="toast-container">
      {visibleNotifications.map((notif) => (
        <div key={notif.id} className={`toast toast-${notif.type}`}>
          <div className="toast-header">
            <div className="toast-icon-wrap">
              <VscBell className="toast-bell" />
              {notif.event === 'change' && <VscCheck className="toast-status-icon" />}
            </div>
            <div className="toast-title-area">
              <span className="toast-title">{notif.title}</span>
              <span className="toast-time">
                {new Date(notif.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <button className="toast-close" onClick={() => handleDismiss(notif.id)}>
              <VscClose />
            </button>
          </div>
          <div className="toast-body">
            <p className="toast-message">{notif.message}</p>
          </div>
          <div className="toast-actions">
            <button className="toast-btn primary">
              <VscEye /> View
            </button>
            <button className="toast-btn" onClick={() => handleDismiss(notif.id)}>
              Dismiss
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default NotificationToast;
