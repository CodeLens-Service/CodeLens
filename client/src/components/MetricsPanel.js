import React, { useState } from 'react';
import { VscGraph, VscSymbolField, VscListTree, VscFilter } from 'react-icons/vsc';
import './MetricsPanel.css';

function MetricsPanel({ metrics, dependencyGraph }) {
  const [showFilter, setShowFilter] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [levelOfDetail, setLevelOfDetail] = useState(true);
  const [toggleNormal, setToggleNormal] = useState(false);

  const filterOptions = [
    { label: 'Api Calls', checked: true },
    { label: 'External Service', checked: true },
    { label: 'Errors / Warning', checked: false },
  ];

  const functionCategories = [
    { label: 'Function Interaction', checked: true },
    { label: 'Detectors', checked: true },
    { label: 'Api Call', checked: true },
    { label: 'External Kenigo Integration', checked: false },
  ];

  if (!metrics) {
    return (
      <div className="metrics-panel">
        <div className="panel-header">
          <VscGraph className="panel-header-icon" />
          <span>Code Metrics</span>
        </div>
        <div className="metrics-empty">Awaiting analysis data...</div>
      </div>
    );
  }

  const formatBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(2)} MB`;
  };

  return (
    <div className="metrics-panel">
      {/* Levels of Detail Section */}
      <div className="metrics-section">
        <div className="metrics-section-title">
          <VscFilter className="section-icon" />
          <span>Levels of Detail</span>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={levelOfDetail}
              onChange={() => setLevelOfDetail(!levelOfDetail)}
            />
            <span className="toggle-slider" />
          </label>
        </div>

        {levelOfDetail && (
          <div className="metrics-toggle-group">
            <div className="toggle-row">
              <span>Toggle to normal</span>
              <label className="toggle-switch small">
                <input
                  type="checkbox"
                  checked={toggleNormal}
                  onChange={() => setToggleNormal(!toggleNormal)}
                />
                <span className="toggle-slider" />
              </label>
            </div>
            {filterOptions.map((opt, i) => (
              <div key={i} className="checkbox-row">
                <input type="checkbox" defaultChecked={opt.checked} className="custom-checkbox" />
                <span>{opt.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Keywords Section */}
      <div className="metrics-section">
        <div className="metrics-section-title">
          <VscSymbolField className="section-icon" />
          <span>Keywords</span>
        </div>
        <input
          type="text"
          className="metrics-keyword-input"
          placeholder="Keywords"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      {/* Functions Section */}
      <div className="metrics-section">
        <div className="metrics-section-title">
          <VscListTree className="section-icon" />
          <span>Functions</span>
        </div>
        <select className="metrics-select">
          <option>Directory</option>
          <option>By Type</option>
          <option>By Dependency</option>
        </select>
        <div className="metrics-toggle-group">
          {functionCategories.map((cat, i) => (
            <div key={i} className="checkbox-row">
              <input type="checkbox" defaultChecked={cat.checked} className="custom-checkbox" />
              <span>{cat.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Code Metrics Section */}
      <div className="metrics-section">
        <div className="metrics-section-title">
          <VscGraph className="section-icon" />
          <span>Code Metrics</span>
        </div>
        <div className="metrics-table">
          <div className="metric-row">
            <span className="metric-label">Line counts</span>
            <span className="metric-value">{metrics.lineCount?.toLocaleString()}</span>
          </div>
          <div className="metric-row">
            <span className="metric-label">File counts</span>
            <span className="metric-value">{metrics.fileCount}</span>
          </div>
          <div className="metric-row">
            <span className="metric-label">Cyclomatic Complexity</span>
            <span className="metric-value">{metrics.cyclomaticComplexity}</span>
          </div>
          <div className="metric-row">
            <span className="metric-label">Avg File Size</span>
            <span className="metric-value">{formatBytes(metrics.avgFileSize || 0)}</span>
          </div>
          <div className="metric-row">
            <span className="metric-label">File Sizes</span>
            <span className="metric-value">{formatBytes(metrics.totalSize || 0)}</span>
          </div>
          <div className="metric-row">
            <span className="metric-label">Dependencies</span>
            <span className="metric-value">{metrics.dependencies}</span>
          </div>
          {metrics.dependencyMetrics && (
            <>
              <div className="metric-row sub">
                <span className="metric-label">Avg Fan-In</span>
                <span className="metric-value">{metrics.dependencyMetrics.avgFanIn}</span>
              </div>
              <div className="metric-row sub">
                <span className="metric-label">Avg Fan-Out</span>
                <span className="metric-value">{metrics.dependencyMetrics.avgFanOut}</span>
              </div>
              <div className="metric-row sub">
                <span className="metric-label">Total Couplings</span>
                <span className="metric-value">{metrics.dependencyMetrics.totalCouplings}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default MetricsPanel;
