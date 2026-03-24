# CodeLogic Viewer v1.0

> Real-time project structure and code dependency visualization tool

![Dashboard](screenshots/readme-03-dashboard.png)

## Features

### Project Initialization
Enter a local folder path to start tracking. The input validates the path in real-time with green/red visual feedback.

![Init Screen](screenshots/readme-01-init.png)

### 4-Panel Dashboard
- **Project Tree** (left): Full file/folder structure with type-colored icons and file sizes
- **Code Flow Diagram** (center): Interactive dependency graph powered by React Flow
- **Metrics Panel** (right): Line counts, cyclomatic complexity, fan-in/fan-out, dependency metrics
- **Workflow Bar** (top): Tracking status, elapsed time, last change event

### Code Flow & Dependency Graph
Zoom and pan through your project's import/export relationships. Nodes are color-coded by type (component, hook, service, utility, etc.).

![Flow Zoom](screenshots/readme-04-flow-zoom.png)

### Real-time Missile Propagation Animation

When a file changes, the affected node is highlighted and the impact propagates through the dependency graph like a missile:

**Step 1 - Source Detected**: The changed file node turns red with a pulsing shockwave ring. A banner appears showing the changed file name.

![Missile Source](screenshots/readme-05-missile-source.png)

**Step 2 - Wave 1 Propagation**: Directly connected nodes are hit with orange highlights. Edges animate with missile projectiles traveling along the path.

![Wave 1](screenshots/readme-06-missile-wave1.png)

**Step 3 - Wave 2+ Propagation**: The impact cascades further through the dependency graph. Deeper waves shift from orange to amber to yellow.

![Wave 2](screenshots/readme-07-missile-wave2.png)

**Step 4 - Full Cascade**: All affected nodes across the project are highlighted, showing the full blast radius of a single file change.

![Wave 3](screenshots/readme-08-missile-wave3.png)

### Real-time File Watching
Changes to tracked files are detected instantly via `chokidar` and pushed through Socket.io. The dashboard updates automatically with:
- Updated Project Tree
- Re-analyzed dependency graph
- Refreshed code metrics
- Toast notifications for each file event

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Flow, Socket.io Client, React Icons |
| Backend | Node.js, Express, Socket.io |
| Analysis | Custom AST parser (import/export regex), Dependency graph builder |
| File Watching | Chokidar |
| Styling | CSS Variables, Dark Navy/Charcoal theme |

## Getting Started

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
cd codelogic-viewer

# Install all dependencies
npm run install:all

# Or install individually
npm install                    # Root (concurrently)
cd server && npm install       # Backend
cd ../client && npm install    # Frontend
```

### Running

```bash
# Start both server and client
npm run dev

# Or run individually
npm run server   # Backend on http://localhost:4000
npm run client   # Frontend on http://localhost:3000
```

Open http://localhost:3000 and enter a local project folder path to begin.

## Project Structure

```
codelogic-viewer/
├── package.json                        # Root scripts (dev, install:all)
├── server/
│   ├── server.js                       # Express + Socket.io + Chokidar
│   └── analyzer.js                     # File tree, dependency graph, metrics
└── client/
    ├── public/index.html
    └── src/
        ├── App.js / App.css            # Dark theme CSS variables
        ├── context/LocalPathContext.js  # Global state (useLocalPath)
        ├── hooks/useSocket.js          # Socket.io real-time connection
        └── components/
            ├── InitializeProject.js    # Folder path input form
            ├── MainDashboard.js        # 3-panel layout
            ├── Header.js              # Workflow bar + timer
            ├── ProjectTree.js         # File explorer tree
            ├── CodeFlowDiagram.js     # React Flow + missile animation
            ├── MetricsPanel.js        # Code metrics sidebar
            └── NotificationToast.js   # Real-time change alerts
```

## API

### POST `/api/v1/projects/analyze`

Validates a folder path and returns analysis data.

**Request:**
```json
{ "folderPath": "/path/to/project" }
```

**Response:**
```json
{
  "valid": true,
  "projectName": "my-project",
  "fileTree": { ... },
  "dependencyGraph": {
    "nodes": [{ "id": "src/App.js", "type": "component", "imports": 5, "exports": 1 }],
    "edges": [{ "id": "src/App.js->src/utils.js", "source": "src/App.js", "target": "src/utils.js" }]
  },
  "metrics": {
    "lineCount": 12450,
    "fileCount": 87,
    "cyclomaticComplexity": 340,
    "dependencies": 192
  }
}
```

### Socket.io Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `watch-folder` | Client -> Server | Start watching a folder |
| `stop-watching` | Client -> Server | Stop watching |
| `file-changed` | Server -> Client | File add/change/unlink with updated analysis |
| `watching` | Server -> Client | Confirmation that watching started |

## License

MIT
