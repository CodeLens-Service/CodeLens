import React, { useState, useEffect } from 'react';
import { useLocalPath } from '../context/LocalPathContext';
import { VscPulse, VscFolder, VscDebugStop, VscSymbolEvent } from 'react-icons/vsc';
import './Header.css';

function Header({ onStop }) {
  const { projectName, startTime, projectData } = useLocalPath();
  const [elapsed, setElapsed] = useState('00:00:00');

  useEffect(() => {
    if (!startTime) return;
    const timer = setInterval(() => {
      const diff = Date.now() - startTime;
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
      setElapsed(`${h}:${m}:${s}`);
    }, 1000);
    return () => clearInterval(timer);
  }, [startTime]);

  const lastChange = projectData?.lastChange;

  return (
    <header className="header">
      <div className="header-left">
        <div className="header-brand">
          <svg width="20" height="20" viewBox="0 0 40 40" fill="none">
            <rect x="2" y="2" width="36" height="36" rx="8" stroke="#3fb950" strokeWidth="2.5" />
            <path d="M12 14L20 20L12 26" stroke="#e3b341" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="22" y1="26" x2="30" y2="26" stroke="#58a6ff" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <span className="header-brand-text">CodeLogic Viewer v1.0</span>
        </div>
      </div>

      <div className="header-workflow">
        <div className="workflow-segment tracking">
          <VscFolder className="wf-icon" />
          <span className="wf-label">Tracking:</span>
          <span className="wf-value">{projectName}</span>
        </div>

        <div className="workflow-divider" />

        <div className="workflow-segment status">
          <VscPulse className="wf-icon pulse-anim" />
          <span className="wf-label">Status:</span>
          <span className="wf-value status-active">Analyzing...</span>
        </div>

        <div className="workflow-divider" />

        <div className="workflow-segment stage">
          <VscSymbolEvent className="wf-icon" />
          <span className="wf-label">Stage:</span>
          <div className="stage-badges">
            <span className="stage-badge done">Fetching</span>
            <span className="stage-badge done">Analyzing</span>
            <span className="stage-badge active">Watching</span>
          </div>
        </div>

        <div className="workflow-divider" />

        {lastChange && (
          <>
            <div className="workflow-segment change">
              <span className="wf-label">Last:</span>
              <span className="wf-value change-event">{lastChange.event}</span>
              <span className="wf-value change-file">{lastChange.file}</span>
            </div>
            <div className="workflow-divider" />
          </>
        )}

        <div className="workflow-segment timer">
          <span className="wf-label">Time Elapsed:</span>
          <span className="wf-value timer-value">{elapsed}</span>
        </div>
      </div>

      <div className="header-right">
        <button className="header-stop-btn" onClick={onStop} title="Stop Tracking">
          <VscDebugStop />
          <span>Stop</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
