import React, { useState, useCallback } from 'react';
import { useLocalPath } from '../context/LocalPathContext';
import { VscFolder, VscFolderOpened, VscCheck, VscError, VscLoading } from 'react-icons/vsc';
import './InitializeProject.css';

function InitializeProject() {
  const [path, setPath] = useState('');
  const [status, setStatus] = useState('idle'); // idle | validating | valid | invalid
  const [error, setError] = useState('');
  const { startTracking } = useLocalPath();

  const validatePath = useCallback(async (value) => {
    if (!value.trim()) {
      setStatus('idle');
      setError('');
      return;
    }
    setStatus('validating');
    setError('');

    try {
      const res = await fetch('http://localhost:4000/api/v1/projects/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderPath: value.trim() })
      });
      const data = await res.json();

      if (res.ok && data.valid) {
        setStatus('valid');
        setError('');
        return data;
      } else {
        setStatus('invalid');
        setError(data.error || 'Invalid path');
        return null;
      }
    } catch {
      setStatus('invalid');
      setError('Cannot connect to server. Is the backend running?');
      return null;
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = await validatePath(path);
    if (data) {
      startTracking(data.path, data.projectName, data);
    }
  };

  const handleChange = (e) => {
    const value = e.target.value;
    setPath(value);
    if (status !== 'idle') {
      setStatus('idle');
      setError('');
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'validating':
        return <VscLoading className="status-icon spinning" />;
      case 'valid':
        return <VscCheck className="status-icon valid" />;
      case 'invalid':
        return <VscError className="status-icon invalid" />;
      default:
        return path ? <VscFolderOpened className="status-icon idle" /> : <VscFolder className="status-icon idle" />;
    }
  };

  return (
    <div className="init-container">
      <div className="init-bg-grid" />
      <div className="init-card">
        <div className="init-logo">
          <div className="init-logo-icon">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <rect x="2" y="2" width="36" height="36" rx="8" stroke="#3fb950" strokeWidth="2" />
              <path d="M12 14L20 20L12 26" stroke="#e3b341" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="22" y1="26" x2="30" y2="26" stroke="#58a6ff" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="init-title">CodeLogic Viewer <span className="version">v1.0</span></h1>
        </div>

        <p className="init-subtitle">
          시작하려면 프로젝트의 로컬 폴더 경로를 입력하세요.
        </p>

        <form className="init-form" onSubmit={handleSubmit}>
          <div className={`init-input-wrapper ${status}`}>
            <div className="init-input-icon">
              {getStatusIcon()}
            </div>
            <input
              type="text"
              className="init-input"
              placeholder="/Users/username/projects/my-app"
              value={path}
              onChange={handleChange}
              spellCheck={false}
              autoFocus
            />
            {path && (
              <button
                type="button"
                className="init-clear-btn"
                onClick={() => { setPath(''); setStatus('idle'); setError(''); }}
              >
                &times;
              </button>
            )}
          </div>

          {error && (
            <div className="init-error">
              <VscError /> {error}
            </div>
          )}

          {status === 'valid' && (
            <div className="init-success">
              <VscCheck /> Path validated successfully
            </div>
          )}

          <button
            type="submit"
            className={`init-submit-btn ${status === 'validating' ? 'loading' : ''}`}
            disabled={!path.trim() || status === 'validating'}
          >
            {status === 'validating' ? (
              <>
                <VscLoading className="spinning" />
                분석 중...
              </>
            ) : (
              <>
                <VscFolderOpened />
                트래킹 시작
              </>
            )}
          </button>
        </form>

        <div className="init-hints">
          <div className="init-hint">
            <span className="hint-key">Enter</span>
            <span className="hint-desc">경로 검증 및 시작</span>
          </div>
          <div className="init-hint">
            <span className="hint-key">Esc</span>
            <span className="hint-desc">입력 초기화</span>
          </div>
        </div>

        <div className="init-features">
          <div className="feature-item">
            <div className="feature-icon tree">&#128194;</div>
            <span>Project Tree</span>
          </div>
          <div className="feature-item">
            <div className="feature-icon flow">&#128300;</div>
            <span>Code Flow</span>
          </div>
          <div className="feature-item">
            <div className="feature-icon metrics">&#128202;</div>
            <span>Metrics</span>
          </div>
          <div className="feature-item">
            <div className="feature-icon realtime">&#9889;</div>
            <span>Real-time</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InitializeProject;
