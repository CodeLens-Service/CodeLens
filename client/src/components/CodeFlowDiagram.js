import React, { useMemo, useEffect, useRef, useState } from 'react';
import ReactFlow, {
  Background, Controls, MiniMap, Handle,
  useNodesState, useEdgesState, useReactFlow, ReactFlowProvider,
  MarkerType, Position, BaseEdge, getSmoothStepPath
} from 'reactflow';
import 'reactflow/dist/style.css';
import './CodeFlowDiagram.css';

const NODE_COLORS = {
  component: { bg: '#1a3a5c', border: '#2d6ab0', text: '#8ec8f8' },
  service:   { bg: '#3a2a1a', border: '#b06a2d', text: '#f8c88e' },
  utility:   { bg: '#1a3a2a', border: '#2db06a', text: '#8ef8c8' },
  hook:      { bg: '#2a1a3a', border: '#6a2db0', text: '#c88ef8' },
  state:     { bg: '#3a1a2a', border: '#b02d6a', text: '#f88ec8' },
  router:    { bg: '#1a2a3a', border: '#2d8ab0', text: '#8edcf8' },
  model:     { bg: '#2a3a1a', border: '#8ab02d', text: '#dcf88e' },
  config:    { bg: '#2a2a2a', border: '#6b6b6b', text: '#c8c8c8' },
  test:      { bg: '#1a2a2a', border: '#2db0a0', text: '#8ef8e8' },
  style:     { bg: '#2a1a2a', border: '#a02db0', text: '#e88ef8' },
  module:    { bg: '#1c2333', border: '#30475e', text: '#a8c0d8' },
};

/* ─── Custom Node with highlight states ─── */
function CustomNode({ data }) {
  const colors = NODE_COLORS[data.nodeType] || NODE_COLORS.module;
  const hitLevel = data.hitLevel; // 'source' | 'wave-1' | 'wave-2' | ... | null

  const isSource = hitLevel === 'source';
  const waveNum = hitLevel?.startsWith('wave-') ? parseInt(hitLevel.split('-')[1]) : null;
  const isHit = isSource || waveNum !== null;

  const getBorderColor = () => {
    if (isSource) return '#ff3333';
    if (waveNum === 1) return '#ff6b35';
    if (waveNum === 2) return '#ff9f1c';
    if (waveNum >= 3) return '#ffcc02';
    return colors.border;
  };

  const getGlow = () => {
    if (isSource) return '0 0 30px rgba(255, 51, 51, 0.7), 0 0 60px rgba(255, 51, 51, 0.3)';
    if (waveNum === 1) return '0 0 24px rgba(255, 107, 53, 0.5), 0 0 48px rgba(255, 107, 53, 0.2)';
    if (waveNum === 2) return '0 0 18px rgba(255, 159, 28, 0.4)';
    if (waveNum >= 3) return '0 0 12px rgba(255, 204, 2, 0.3)';
    return '0 2px 8px rgba(0,0,0,0.3)';
  };

  const hitClass = isSource ? 'hit-source' : waveNum ? `hit-wave hit-wave-${Math.min(waveNum, 4)}` : '';

  return (
    <div
      className={`flow-node ${hitClass}`}
      style={{
        background: isSource ? '#3a0a0a' : (isHit ? '#2a1a0a' : colors.bg),
        borderColor: getBorderColor(),
        boxShadow: getGlow(),
        borderWidth: isHit ? '2px' : '1.5px',
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: '#30475e', width: 6, height: 6, border: '1px solid #0d1117' }} />
      <Handle type="source" position={Position.Right} style={{ background: '#30475e', width: 6, height: 6, border: '1px solid #0d1117' }} />
      <div className="flow-node-header" style={{ borderBottomColor: isHit ? getBorderColor() : colors.border }}>
        <span className="flow-node-type" style={{ color: isHit ? '#fff' : colors.text }}>
          {data.nodeType}
        </span>
        {isSource && <span className="flow-node-hit-badge">CHANGED</span>}
        {waveNum && <span className="flow-node-wave-badge">WAVE {waveNum}</span>}
      </div>
      <div className="flow-node-title">{data.label}</div>
      <div className="flow-node-meta">
        <span className="flow-node-path">{data.path}</span>
      </div>
      {(data.exports > 0 || data.imports > 0) && (
        <div className="flow-node-stats">
          {data.imports > 0 && (
            <span className="flow-stat import">
              <span className="flow-stat-arrow">&#8592;</span> {data.imports}
            </span>
          )}
          {data.exports > 0 && (
            <span className="flow-stat export">
              <span className="flow-stat-arrow">&#8594;</span> {data.exports}
            </span>
          )}
          {data.lines > 0 && (
            <span className="flow-stat lines">{data.lines}L</span>
          )}
        </div>
      )}
      {data.exportNames && data.exportNames.length > 0 && (
        <div className="flow-node-exports">
          {data.exportNames.slice(0, 4).map((name, i) => (
            <span key={i} className="export-tag">{name}</span>
          ))}
          {data.exportNames.length > 4 && (
            <span className="export-tag more">+{data.exportNames.length - 4}</span>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Custom Edge with missile animation ─── */
function MissileEdge({
  id, sourceX, sourceY, targetX, targetY,
  sourcePosition, targetPosition, data, style = {}
}) {
  const [edgePath] = getSmoothStepPath({
    sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition,
    borderRadius: 16,
  });

  const missileState = data?.missileState; // 'idle' | 'firing' | 'hit' | 'fading'
  const waveNum = data?.waveNum || 0;

  const getEdgeColor = () => {
    if (missileState === 'firing') return '#ff3333';
    if (missileState === 'hit') {
      if (waveNum <= 1) return '#ff6b35';
      if (waveNum === 2) return '#ff9f1c';
      return '#ffcc02';
    }
    if (missileState === 'fading') return '#664422';
    return style.stroke || '#30475e';
  };

  const edgeColor = getEdgeColor();

  return (
    <>
      {/* Base edge path */}
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          ...style,
          stroke: edgeColor,
          strokeWidth: missileState === 'firing' ? 3 : (missileState === 'hit' ? 2.5 : 1.5),
          strokeOpacity: missileState === 'fading' ? 0.4 : (missileState ? 1 : 0.6),
          transition: 'stroke 0.3s, stroke-width 0.3s, stroke-opacity 0.5s',
        }}
      />
      {/* Missile projectile - animated dot traveling along path */}
      {missileState === 'firing' && (
        <>
          <circle r="5" fill="#ff3333" filter="url(#missileGlow)">
            <animateMotion dur="0.6s" repeatCount="1" path={edgePath} />
            <animate attributeName="r" values="5;3;5" dur="0.6s" repeatCount="1" />
          </circle>
          <circle r="3" fill="#ffffff">
            <animateMotion dur="0.6s" repeatCount="1" path={edgePath} />
          </circle>
          {/* Trail particles */}
          <circle r="3" fill="#ff6b35" opacity="0.7">
            <animateMotion dur="0.6s" repeatCount="1" path={edgePath} begin="0.05s" />
            <animate attributeName="r" values="3;1;0" dur="0.6s" repeatCount="1" begin="0.05s" />
          </circle>
          <circle r="2" fill="#ff9f1c" opacity="0.5">
            <animateMotion dur="0.6s" repeatCount="1" path={edgePath} begin="0.1s" />
            <animate attributeName="r" values="2;1;0" dur="0.6s" repeatCount="1" begin="0.1s" />
          </circle>
        </>
      )}
    </>
  );
}

const nodeTypes = { custom: CustomNode };
const edgeTypes = { missile: MissileEdge };

/* ─── Layout ─── */
function layoutNodes(graphNodes, graphEdges) {
  const groups = {};
  graphNodes.forEach(n => {
    const type = n.type || 'module';
    if (!groups[type]) groups[type] = [];
    groups[type].push(n);
  });

  const typeOrder = ['router', 'component', 'hook', 'state', 'service', 'utility', 'model', 'config', 'test', 'style', 'module'];
  const sortedTypes = typeOrder.filter(t => groups[t]);

  const nodes = [];
  const CARD_W = 240, CARD_H = 150, GAP_X = 80, GAP_Y = 50;
  // Auto-calculate columns based on node count for a wider layout
  const totalNodes = graphNodes.length;
  const COLS = Math.max(4, Math.min(8, Math.ceil(Math.sqrt(totalNodes * 1.5))));
  let currentY = 40;

  for (const type of sortedTypes) {
    const group = groups[type];
    group.forEach((gNode, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      nodes.push({
        id: gNode.id,
        type: 'custom',
        position: { x: 40 + col * (CARD_W + GAP_X), y: currentY + row * (CARD_H + GAP_Y) },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        data: {
          label: gNode.name, path: gNode.path, nodeType: gNode.type || 'module',
          imports: gNode.imports || 0, exports: gNode.exports || 0,
          lines: gNode.lines || 0, exportNames: gNode.exportNames || [],
          hitLevel: null,
        }
      });
    });
    currentY += Math.ceil(group.length / COLS) * (CARD_H + GAP_Y) + 30;
  }

  const edges = graphEdges.map(e => ({
    id: e.id, source: e.source, target: e.target,
    type: 'smoothstep',
    animated: false,
    data: { missileState: 'idle', waveNum: 0 },
    style: { stroke: '#30475e', strokeWidth: 1.5 },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#30475e', width: 16, height: 16 },
  }));

  return { nodes, edges };
}

/* ─── BFS wave propagation ─── */
function computePropagationWaves(changedNodeId, allEdges) {
  // Build adjacency: both directions (files importing changed file + files changed file imports)
  const adj = {};
  for (const e of allEdges) {
    if (!adj[e.source]) adj[e.source] = [];
    if (!adj[e.target]) adj[e.target] = [];
    adj[e.source].push({ neighbor: e.target, edgeId: e.id, direction: 'out' });
    adj[e.target].push({ neighbor: e.source, edgeId: e.id, direction: 'in' });
  }

  const waves = []; // [{ nodeIds: Set, edgeIds: Set }]
  const visited = new Set([changedNodeId]);
  let frontier = [changedNodeId];

  while (frontier.length > 0) {
    const nextFrontier = [];
    const waveEdges = new Set();
    const waveNodes = new Set();

    for (const nodeId of frontier) {
      const neighbors = adj[nodeId] || [];
      for (const { neighbor, edgeId } of neighbors) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          nextFrontier.push(neighbor);
          waveNodes.add(neighbor);
          waveEdges.add(edgeId);
        }
      }
    }

    if (waveNodes.size > 0) {
      waves.push({ nodeIds: waveNodes, edgeIds: waveEdges });
    }
    frontier = nextFrontier;
  }

  return waves; // wave[0] = direct neighbors, wave[1] = 2nd degree, etc.
}

/* ─── Inner Flow Component (needs ReactFlowProvider ancestor) ─── */
function FlowInner({ dependencyGraph, changedFile, changeKey }) {
  const reactFlowInstance = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const animTimers = useRef([]);
  const [changeBanner, setChangeBanner] = useState(null);

  // Layout on graph data change
  const { layoutedNodes, layoutedEdges } = useMemo(() => {
    if (!dependencyGraph || !dependencyGraph.nodes || !dependencyGraph.nodes.length) {
      return { layoutedNodes: [], layoutedEdges: [] };
    }
    const { nodes, edges } = layoutNodes(dependencyGraph.nodes, dependencyGraph.edges || []);
    return { layoutedNodes: nodes, layoutedEdges: edges };
  }, [dependencyGraph]);

  useEffect(() => {
    if (!layoutedNodes || !layoutedEdges) return;
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
    // fitView after nodes are rendered
    if (layoutedNodes.length > 0 && reactFlowInstance) {
      setTimeout(() => {
        try { reactFlowInstance.fitView({ padding: 0.15, duration: 400 }); } catch {}
      }, 150);
    }
  }, [layoutedNodes, layoutedEdges, setNodes, setEdges, reactFlowInstance]);

  // ─── MISSILE PROPAGATION on file change ───
  useEffect(() => {
    if (!changeKey || !changedFile || !dependencyGraph || !dependencyGraph.nodes || !layoutedEdges || !layoutedNodes) return;

    // Clear previous animations
    animTimers.current.forEach(t => clearTimeout(t));
    animTimers.current = [];

    // Find the changed node - match by file path
    const changedNodeId = dependencyGraph.nodes.find(n => {
      return changedFile === n.path || changedFile === n.name ||
             n.path.endsWith(changedFile) || changedFile.endsWith(n.path);
    })?.id;

    if (!changedNodeId) return;

    const waves = computePropagationWaves(changedNodeId, layoutedEdges);

    // Show change banner
    setChangeBanner({ file: changedFile, waves: waves.length });
    const bannerTimer = setTimeout(() => setChangeBanner(null), 5000);
    animTimers.current.push(bannerTimer);

    // Step 1: Highlight source node + pan to it
    setNodes(nds => nds.map(n => ({
      ...n,
      data: { ...n.data, hitLevel: n.id === changedNodeId ? 'source' : null }
    })));

    // Pan viewport to the changed node
    const targetNode = layoutedNodes.find(n => n.id === changedNodeId);
    if (targetNode && reactFlowInstance) {
      setTimeout(() => {
        try {
          reactFlowInstance.setCenter(
            targetNode.position.x + 110,
            targetNode.position.y + 80,
            { zoom: 1.2, duration: 800 }
          );
        } catch {}
      }, 100);
    }

    // Reset all edges to default
    setEdges(eds => eds.map(e => ({
      ...e,
      type: 'smoothstep',
      animated: false,
      style: { stroke: '#30475e', strokeWidth: 1.5 },
      data: { ...e.data, missileState: 'idle', waveNum: 0 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#30475e', width: 16, height: 16 },
    })));

    // Step 2: Propagate wave by wave
    const WAVE_DELAY = 800;
    const MISSILE_DURATION = 600;

    waves.forEach((wave, waveIdx) => {
      const waveNum = waveIdx + 1;
      const startDelay = 600 + waveIdx * WAVE_DELAY;

      // Fire missiles - switch to missile edge type + animate
      const t1 = setTimeout(() => {
        setEdges(eds => eds.map(e => {
          if (wave.edgeIds.has(e.id)) {
            return {
              ...e,
              type: 'missile',
              animated: true,
              style: { stroke: '#ff3333', strokeWidth: 3 },
              data: { ...e.data, missileState: 'firing', waveNum },
              markerEnd: { type: MarkerType.ArrowClosed, color: '#ff3333', width: 20, height: 20 },
            };
          }
          return e;
        }));
      }, startDelay);
      animTimers.current.push(t1);

      // Missiles hit → highlight target nodes + change edge color
      const t2 = setTimeout(() => {
        const hitColor = waveNum <= 1 ? '#ff6b35' : waveNum === 2 ? '#ff9f1c' : '#ffcc02';
        setEdges(eds => eds.map(e => {
          if (wave.edgeIds.has(e.id)) {
            return {
              ...e,
              type: 'smoothstep',
              animated: true,
              style: { stroke: hitColor, strokeWidth: 2.5 },
              data: { ...e.data, missileState: 'hit' },
              markerEnd: { type: MarkerType.ArrowClosed, color: hitColor, width: 18, height: 18 },
            };
          }
          return e;
        }));

        setNodes(nds => nds.map(n => {
          if (wave.nodeIds.has(n.id)) {
            return { ...n, data: { ...n.data, hitLevel: `wave-${waveNum}` } };
          }
          return n;
        }));
      }, startDelay + MISSILE_DURATION);
      animTimers.current.push(t2);
    });

    // Step 3: Fade out after propagation
    const totalDuration = 600 + waves.length * WAVE_DELAY + MISSILE_DURATION + 4000;
    const t3 = setTimeout(() => {
      setEdges(eds => eds.map(e => ({
        ...e,
        style: {
          ...e.style,
          stroke: e.data?.missileState === 'idle' ? '#30475e' : '#664422',
          strokeWidth: 1.5,
          strokeOpacity: e.data?.missileState === 'idle' ? 0.6 : 0.4,
        },
        animated: false,
      })));
    }, totalDuration);
    animTimers.current.push(t3);

    // Full reset
    const t4 = setTimeout(() => {
      setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, hitLevel: null } })));
      setEdges(eds => eds.map(e => ({
        ...e,
        type: 'smoothstep',
        animated: false,
        style: { stroke: '#30475e', strokeWidth: 1.5 },
        data: { ...e.data, missileState: 'idle', waveNum: 0 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#30475e', width: 16, height: 16 },
      })));
    }, totalDuration + 1500);
    animTimers.current.push(t4);

    return () => {
      animTimers.current.forEach(t => clearTimeout(t));
      clearTimeout(bannerTimer);
    };
  }, [changeKey]); // eslint-disable-line

  return (
    <>
      {/* SVG filter for missile glow */}
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id="missileGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="glow" />
            <feMerge>
              <feMergeNode in="glow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {/* Change banner */}
      {changeBanner && (
        <div className="change-banner">
          <div className="change-banner-icon">
            <span className="missile-icon" />
          </div>
          <div className="change-banner-text">
            <span className="change-banner-file">{changeBanner.file}</span>
            <span className="change-banner-info">
              Propagating {changeBanner.waves} wave{changeBanner.waves !== 1 ? 's' : ''}...
            </span>
          </div>
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{ type: 'missile' }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#1c2333" gap={20} size={1} />
        <Controls showInteractive={false} className="flow-controls" />
        <MiniMap
          nodeColor={(node) => {
            if (node.data?.hitLevel === 'source') return '#ff3333';
            if (node.data?.hitLevel?.startsWith('wave-')) return '#ff9f1c';
            const colors = NODE_COLORS[node.data?.nodeType];
            return colors ? colors.border : '#30475e';
          }}
          maskColor="rgba(13, 17, 23, 0.8)"
          className="flow-minimap"
        />
      </ReactFlow>
    </>
  );
}

/* ─── Wrapper with Provider ─── */
function CodeFlowDiagram({ dependencyGraph, changedFile, changeKey }) {
  return (
    <div className="codeflow-panel">
      <div className="panel-header">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="panel-header-icon">
          <circle cx="3" cy="3" r="2" fill="#58a6ff" />
          <circle cx="11" cy="3" r="2" fill="#e3b341" />
          <circle cx="7" cy="11" r="2" fill="#3fb950" />
          <line x1="4.5" y1="4" x2="6" y2="9.5" stroke="#30475e" strokeWidth="1" />
          <line x1="9.5" y1="4" x2="8" y2="9.5" stroke="#30475e" strokeWidth="1" />
        </svg>
        <span>Code Flow & Component Diagram</span>
        {dependencyGraph && dependencyGraph.nodes && (
          <span className="panel-header-badge">
            {dependencyGraph.nodes.length} nodes / {(dependencyGraph.edges || []).length} edges
          </span>
        )}
      </div>
      <div className="codeflow-container">
        {(!dependencyGraph || !dependencyGraph.nodes || dependencyGraph.nodes.length === 0) ? (
          <div className="codeflow-empty">
            <p>No analyzable source files found.</p>
            <p className="codeflow-empty-hint">Add .js, .jsx, .ts, or .tsx files to see the dependency graph.</p>
          </div>
        ) : (
          <ReactFlowProvider>
            <FlowInner dependencyGraph={dependencyGraph} changedFile={changedFile} changeKey={changeKey} />
          </ReactFlowProvider>
        )}
      </div>
    </div>
  );
}

export default CodeFlowDiagram;
