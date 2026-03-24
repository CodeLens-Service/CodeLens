const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const chokidar = require('chokidar');
const { buildFileTree, buildDependencyGraph, computeMetrics } = require('./analyzer');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: 'http://localhost:3000', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());

// Store active watchers per socket
const activeWatchers = new Map();

// Validate and analyze a project path
app.post('/api/v1/projects/analyze', (req, res) => {
  const { folderPath } = req.body;

  if (!folderPath) {
    return res.status(400).json({ error: 'folderPath is required' });
  }

  const resolvedPath = path.resolve(folderPath);

  if (!fs.existsSync(resolvedPath)) {
    return res.status(404).json({ error: 'Path does not exist', valid: false });
  }

  const stats = fs.statSync(resolvedPath);
  if (!stats.isDirectory()) {
    return res.status(400).json({ error: 'Path is not a directory', valid: false });
  }

  try {
    const fileTree = buildFileTree(resolvedPath);
    const dependencyGraph = buildDependencyGraph(resolvedPath);
    const metrics = computeMetrics(resolvedPath);

    res.json({
      valid: true,
      projectName: path.basename(resolvedPath),
      path: resolvedPath,
      fileTree,
      dependencyGraph,
      metrics,
      timestamp: Date.now()
    });
  } catch (err) {
    console.error('Analysis error:', err);
    res.status(500).json({ error: 'Failed to analyze project', details: err.message });
  }
});

// Socket.io connection for real-time file watching
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('watch-folder', (folderPath) => {
    const resolvedPath = path.resolve(folderPath);

    if (!fs.existsSync(resolvedPath)) {
      socket.emit('watch-error', { error: 'Path does not exist' });
      return;
    }

    // Clean up previous watcher
    if (activeWatchers.has(socket.id)) {
      activeWatchers.get(socket.id).close();
    }

    console.log(`Watching folder: ${resolvedPath} for socket: ${socket.id}`);

    const watcher = chokidar.watch(resolvedPath, {
      ignored: [
        /(^|[/\\])\./,
        '**/node_modules/**',
        '**/dist/**',
        '**/build/**',
        '**/.git/**',
        '**/coverage/**'
      ],
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 300, pollInterval: 100 }
    });

    let debounceTimer = null;

    const emitUpdate = (eventType, filePath) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        try {
          const fileTree = buildFileTree(resolvedPath);
          const dependencyGraph = buildDependencyGraph(resolvedPath);
          const metrics = computeMetrics(resolvedPath);

          socket.emit('file-changed', {
            event: eventType,
            file: path.relative(resolvedPath, filePath),
            fileTree,
            dependencyGraph,
            metrics,
            timestamp: Date.now()
          });
        } catch (err) {
          console.error('Re-analysis error:', err);
          socket.emit('file-changed', {
            event: eventType,
            file: path.relative(resolvedPath, filePath),
            error: 'Re-analysis failed',
            timestamp: Date.now()
          });
        }
      }, 500);
    };

    watcher
      .on('add', (fp) => emitUpdate('add', fp))
      .on('change', (fp) => emitUpdate('change', fp))
      .on('unlink', (fp) => emitUpdate('unlink', fp))
      .on('addDir', (fp) => emitUpdate('addDir', fp))
      .on('unlinkDir', (fp) => emitUpdate('unlinkDir', fp));

    activeWatchers.set(socket.id, watcher);
    socket.emit('watching', { path: resolvedPath, status: 'active' });
  });

  socket.on('stop-watching', () => {
    if (activeWatchers.has(socket.id)) {
      activeWatchers.get(socket.id).close();
      activeWatchers.delete(socket.id);
      console.log(`Stopped watching for socket: ${socket.id}`);
    }
  });

  socket.on('disconnect', () => {
    if (activeWatchers.has(socket.id)) {
      activeWatchers.get(socket.id).close();
      activeWatchers.delete(socket.id);
    }
    console.log(`Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`CodeLogic Viewer server running on port ${PORT}`);
});
