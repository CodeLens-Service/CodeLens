import React, { useState, useCallback } from 'react';
import {
  VscChevronRight, VscChevronDown, VscFolder, VscFolderOpened,
  VscFile, VscJson, VscCode, VscSymbolClass, VscMarkdown,
  VscSettingsGear, VscFileMedia, VscDatabase
} from 'react-icons/vsc';
import './ProjectTree.css';

const FILE_ICONS = {
  js: { icon: VscCode, color: '#e3b341' },
  jsx: { icon: VscCode, color: '#61dafb' },
  ts: { icon: VscCode, color: '#3178c6' },
  tsx: { icon: VscCode, color: '#3178c6' },
  json: { icon: VscJson, color: '#e3b341' },
  css: { icon: VscSymbolClass, color: '#563d7c' },
  scss: { icon: VscSymbolClass, color: '#bf4080' },
  html: { icon: VscCode, color: '#e34c26' },
  md: { icon: VscMarkdown, color: '#58a6ff' },
  yml: { icon: VscSettingsGear, color: '#cb171e' },
  yaml: { icon: VscSettingsGear, color: '#cb171e' },
  png: { icon: VscFileMedia, color: '#a371f7' },
  jpg: { icon: VscFileMedia, color: '#a371f7' },
  svg: { icon: VscFileMedia, color: '#f0883e' },
  sql: { icon: VscDatabase, color: '#e5a00d' },
  env: { icon: VscSettingsGear, color: '#3fb950' },
};

function getFileIcon(extension) {
  return FILE_ICONS[extension] || { icon: VscFile, color: '#8b949e' };
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function TreeNode({ node, depth = 0, selectedFile, onSelect }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const isDir = node.type === 'directory';

  const handleToggle = useCallback(() => {
    if (isDir) setExpanded(prev => !prev);
    onSelect(node);
  }, [isDir, node, onSelect]);

  const isSelected = selectedFile?.id === node.id;

  if (isDir) {
    return (
      <div className="tree-node-group">
        <div
          className={`tree-node dir ${isSelected ? 'selected' : ''}`}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={handleToggle}
        >
          <span className="tree-arrow">
            {expanded ? <VscChevronDown /> : <VscChevronRight />}
          </span>
          <span className="tree-icon dir-icon">
            {expanded ? <VscFolderOpened /> : <VscFolder />}
          </span>
          <span className="tree-name">{node.name}</span>
          {node.children && (
            <span className="tree-count">{node.children.length}</span>
          )}
        </div>
        {expanded && node.children && (
          <div className="tree-children">
            {node.children.map((child) => (
              <TreeNode
                key={child.id}
                node={child}
                depth={depth + 1}
                selectedFile={selectedFile}
                onSelect={onSelect}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const fileStyle = getFileIcon(node.extension);
  const FileIcon = fileStyle.icon;

  return (
    <div
      className={`tree-node file ${isSelected ? 'selected' : ''}`}
      style={{ paddingLeft: `${depth * 16 + 28}px` }}
      onClick={() => onSelect(node)}
    >
      <span className="tree-icon file-icon" style={{ color: fileStyle.color }}>
        <FileIcon />
      </span>
      <span className="tree-name">{node.name}</span>
      {node.size !== undefined && (
        <span className="tree-size">{formatSize(node.size)}</span>
      )}
    </div>
  );
}

function ProjectTree({ fileTree }) {
  const [selectedFile, setSelectedFile] = useState(null);

  const handleSelect = useCallback((node) => {
    setSelectedFile(node);
  }, []);

  if (!fileTree) {
    return (
      <div className="project-tree-panel">
        <div className="panel-header">
          <VscFolder className="panel-header-icon" />
          <span>Project Tree</span>
        </div>
        <div className="tree-empty">No project loaded</div>
      </div>
    );
  }

  return (
    <div className="project-tree-panel">
      <div className="panel-header">
        <VscFolder className="panel-header-icon" />
        <span>Project Tree</span>
      </div>
      <div className="tree-container">
        <TreeNode
          node={fileTree}
          depth={0}
          selectedFile={selectedFile}
          onSelect={handleSelect}
        />
      </div>
    </div>
  );
}

export default ProjectTree;
