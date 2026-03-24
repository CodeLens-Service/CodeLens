const fs = require('fs');
const path = require('path');

const IGNORED_DIRS = new Set([
  'node_modules', '.git', '.next', 'dist', 'build', 'target',
  '.cache', 'coverage', '__pycache__', '.vscode', '.idea',
  '.gradle', '.mvn', 'bin', 'out', '.vite'
]);

const IGNORED_FILES = new Set([
  '.DS_Store', 'Thumbs.db', '.env', '.env.local'
]);

function buildFileTree(dirPath, relativePath = '') {
  const stats = fs.statSync(dirPath);
  const name = path.basename(dirPath);

  if (!stats.isDirectory()) {
    return {
      id: relativePath || name,
      name,
      type: 'file',
      extension: path.extname(name).slice(1),
      size: stats.size,
      modified: stats.mtimeMs
    };
  }

  let children = [];
  try {
    const entries = fs.readdirSync(dirPath);
    children = entries
      .filter(entry => !IGNORED_DIRS.has(entry) && !IGNORED_FILES.has(entry))
      .sort((a, b) => {
        const aIsDir = fs.statSync(path.join(dirPath, a)).isDirectory();
        const bIsDir = fs.statSync(path.join(dirPath, b)).isDirectory();
        if (aIsDir && !bIsDir) return -1;
        if (!aIsDir && bIsDir) return 1;
        return a.localeCompare(b);
      })
      .map(entry => {
        const entryRelPath = relativePath ? `${relativePath}/${entry}` : entry;
        return buildFileTree(path.join(dirPath, entry), entryRelPath);
      });
  } catch {
    // permission denied
  }

  return {
    id: relativePath || name,
    name,
    type: 'directory',
    children
  };
}

function analyzeImports(filePath) {
  const ext = path.extname(filePath);
  const jsExts = ['.js', '.jsx', '.ts', '.tsx', '.mjs'];
  const javaExts = ['.java', '.kt'];
  const pyExts = ['.py'];
  const goExts = ['.go'];

  if (![...jsExts, ...javaExts, ...pyExts, ...goExts].includes(ext)) return [];

  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const imports = [];
    let match;

    if (jsExts.includes(ext)) {
      // ES module imports
      const esImportRegex = /import\s+(?:(?:\{[^}]*\}|\*\s+as\s+\w+|\w+)\s*,?\s*)*\s*from\s*['"]([^'"]+)['"]/g;
      while ((match = esImportRegex.exec(content)) !== null) {
        imports.push({ source: match[1], type: 'import' });
      }
      // require()
      const requireRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
      while ((match = requireRegex.exec(content)) !== null) {
        imports.push({ source: match[1], type: 'require' });
      }
      // dynamic imports
      const dynamicRegex = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
      while ((match = dynamicRegex.exec(content)) !== null) {
        imports.push({ source: match[1], type: 'dynamic' });
      }
    } else if (javaExts.includes(ext)) {
      // Java/Kotlin imports: import com.example.MyClass;
      const javaImportRegex = /import\s+(?:static\s+)?([a-zA-Z0-9_.]+(?:\.\*)?)\s*;/g;
      while ((match = javaImportRegex.exec(content)) !== null) {
        imports.push({ source: match[1], type: 'import' });
      }
    } else if (pyExts.includes(ext)) {
      // Python: import foo / from foo import bar
      const pyImportRegex = /(?:from\s+([a-zA-Z0-9_.]+)\s+import|import\s+([a-zA-Z0-9_.]+))/g;
      while ((match = pyImportRegex.exec(content)) !== null) {
        imports.push({ source: match[1] || match[2], type: 'import' });
      }
    } else if (goExts.includes(ext)) {
      // Go: import "fmt" / import ( "fmt" )
      const goImportRegex = /import\s+(?:\(\s*(?:"([^"]+)"\s*)+\)|"([^"]+)")/g;
      while ((match = goImportRegex.exec(content)) !== null) {
        imports.push({ source: match[1] || match[2], type: 'import' });
      }
    }

    return imports;
  } catch {
    return [];
  }
}

function extractExports(filePath) {
  const ext = path.extname(filePath);
  const supported = ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.java', '.kt', '.py', '.go'];
  if (!supported.includes(ext)) return [];

  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const exports = [];

    const jsExts = ['.js', '.jsx', '.ts', '.tsx', '.mjs'];
    let match;

    if (jsExts.includes(ext)) {
      // named exports
      const namedExportRegex = /export\s+(?:const|let|var|function|class|async\s+function)\s+(\w+)/g;
      while ((match = namedExportRegex.exec(content)) !== null) {
        exports.push({ name: match[1], type: 'named' });
      }
      // default export
      if (/export\s+default/.test(content)) {
        const defaultMatch = content.match(/export\s+default\s+(?:function|class)?\s*(\w+)?/);
        exports.push({ name: defaultMatch?.[1] || 'default', type: 'default' });
      }
    } else if (['.java', '.kt'].includes(ext)) {
      // Java: public class/interface/enum + public methods
      const classRegex = /(?:public\s+)?(?:abstract\s+)?(?:class|interface|enum|record)\s+(\w+)/g;
      while ((match = classRegex.exec(content)) !== null) {
        exports.push({ name: match[1], type: 'class' });
      }
      const methodRegex = /(?:public|protected)\s+(?:static\s+)?(?:[\w<>\[\]]+)\s+(\w+)\s*\(/g;
      while ((match = methodRegex.exec(content)) !== null) {
        if (!['if', 'for', 'while', 'switch', 'catch'].includes(match[1])) {
          exports.push({ name: match[1], type: 'method' });
        }
      }
    } else if (ext === '.py') {
      // Python: class and def at top level (no indent)
      const pyClassRegex = /^class\s+(\w+)/gm;
      while ((match = pyClassRegex.exec(content)) !== null) {
        exports.push({ name: match[1], type: 'class' });
      }
      const pyFuncRegex = /^def\s+(\w+)/gm;
      while ((match = pyFuncRegex.exec(content)) !== null) {
        exports.push({ name: match[1], type: 'function' });
      }
    } else if (ext === '.go') {
      // Go: exported names start with uppercase
      const goFuncRegex = /^func\s+(?:\(\w+\s+\*?\w+\)\s+)?([A-Z]\w+)/gm;
      while ((match = goFuncRegex.exec(content)) !== null) {
        exports.push({ name: match[1], type: 'function' });
      }
    }

    return exports;
  } catch {
    return [];
  }
}

function collectSourceFiles(dirPath, basePath, files = []) {
  try {
    const entries = fs.readdirSync(dirPath);
    for (const entry of entries) {
      if (IGNORED_DIRS.has(entry)) continue;
      const fullPath = path.join(dirPath, entry);
      const stats = fs.statSync(fullPath);
      if (stats.isDirectory()) {
        collectSourceFiles(fullPath, basePath, files);
      } else {
        const ext = path.extname(entry);
        if (['.js', '.jsx', '.ts', '.tsx', '.mjs', '.vue', '.svelte',
             '.java', '.kt', '.py', '.go', '.rb', '.rs', '.php', '.cs'].includes(ext)) {
          files.push(fullPath);
        }
      }
    }
  } catch {
    // permission denied
  }
  return files;
}

function resolveImportPath(importSource, fromFile, basePath) {
  if (importSource.startsWith('.')) {
    const dir = path.dirname(fromFile);
    let resolved = path.resolve(dir, importSource);
    const extensions = ['', '.js', '.jsx', '.ts', '.tsx', '/index.js', '/index.tsx', '/index.ts'];
    for (const ext of extensions) {
      const candidate = resolved + ext;
      if (fs.existsSync(candidate)) {
        return path.relative(basePath, candidate);
      }
    }
    return path.relative(basePath, resolved);
  }
  return null; // external package
}

function buildDependencyGraph(dirPath) {
  const files = collectSourceFiles(dirPath, dirPath);
  const nodes = [];
  const edges = [];
  const nodeMap = new Map();

  for (const file of files) {
    const relPath = path.relative(dirPath, file);
    const name = path.basename(file);
    const imports = analyzeImports(file);
    const fileExports = extractExports(file);
    const stats = fs.statSync(file);
    const content = fs.readFileSync(file, 'utf-8');
    const lineCount = content.split('\n').length;

    const nodeId = relPath;
    const node = {
      id: nodeId,
      name,
      path: relPath,
      type: categorizeFile(relPath, content),
      imports: imports.length,
      exports: fileExports.length,
      lines: lineCount,
      size: stats.size,
      exportNames: fileExports.map(e => e.name)
    };
    nodes.push(node);
    nodeMap.set(relPath, node);
  }

  // Build class name -> relPath lookup for Java/Kotlin
  const classNameMap = new Map();
  for (const [relPath, node] of nodeMap) {
    const ext = path.extname(relPath);
    if (['.java', '.kt'].includes(ext)) {
      const className = path.basename(relPath, ext);
      if (!classNameMap.has(className)) classNameMap.set(className, []);
      classNameMap.get(className).push(relPath);
    }
  }

  const addedEdges = new Set();
  for (const file of files) {
    const relPath = path.relative(dirPath, file);
    const fileExt = path.extname(file);
    const imports = analyzeImports(file);

    for (const imp of imports) {
      let targetPath = null;

      if (['.java', '.kt'].includes(fileExt)) {
        // Java: match by class name from package import (e.g. com.example.MyClass -> MyClass.java)
        const className = imp.source.split('.').pop();
        if (className !== '*') {
          const candidates = classNameMap.get(className) || [];
          // Prefer candidate in same project subtree
          const fromDir = relPath.split('/')[0];
          targetPath = candidates.find(c => c.startsWith(fromDir)) || candidates[0] || null;
        }
      } else {
        // JS/TS: resolve relative path
        const resolved = resolveImportPath(imp.source, file, dirPath);
        if (resolved && nodeMap.has(resolved)) {
          targetPath = resolved;
        } else if (resolved) {
          const candidates = [...nodeMap.keys()].filter(k =>
            k.startsWith(resolved) || resolved.startsWith(k.replace(/\.[^.]+$/, ''))
          );
          targetPath = candidates[0] || null;
        }
      }

      if (targetPath && targetPath !== relPath) {
        const edgeId = `${relPath}->${targetPath}`;
        if (!addedEdges.has(edgeId)) {
          addedEdges.add(edgeId);
          edges.push({
            id: edgeId,
            source: relPath,
            target: targetPath,
            type: imp.type,
            label: imp.source
          });
        }
      }
    }
  }

  return { nodes, edges };
}

function categorizeFile(relPath, content) {
  const lower = relPath.toLowerCase();
  const ext = path.extname(relPath).toLowerCase();

  // Java/Spring patterns
  if (['.java', '.kt'].includes(ext)) {
    if (lower.includes('controller')) return 'router';
    if (lower.includes('service')) return 'service';
    if (lower.includes('repository') || lower.includes('dao')) return 'model';
    if (lower.includes('config') || lower.includes('configuration')) return 'config';
    if (lower.includes('entity') || lower.includes('model') || lower.includes('dto')) return 'model';
    if (lower.includes('util') || lower.includes('helper')) return 'utility';
    if (lower.includes('test') || lower.includes('spec')) return 'test';
    if (content.includes('@Component') || content.includes('@Service')) return 'service';
    if (content.includes('@Controller') || content.includes('@RestController')) return 'router';
    if (content.includes('@Repository')) return 'model';
    if (content.includes('@Configuration')) return 'config';
    if (content.includes('interface ')) return 'hook';
    return 'module';
  }

  // JS/TS patterns
  if (lower.includes('component') || lower.includes('.jsx') || lower.includes('.tsx')) {
    if (content.includes('useState') || content.includes('render') || content.includes('React')) {
      return 'component';
    }
  }
  if (lower.includes('route') || lower.includes('router')) return 'router';
  if (lower.includes('service') || lower.includes('api')) return 'service';
  if (lower.includes('util') || lower.includes('helper') || lower.includes('lib')) return 'utility';
  if (lower.includes('hook') || content.includes('use') && content.includes('export')) return 'hook';
  if (lower.includes('context') || lower.includes('store') || lower.includes('redux')) return 'state';
  if (lower.includes('model') || lower.includes('schema') || lower.includes('type')) return 'model';
  if (lower.includes('test') || lower.includes('spec')) return 'test';
  if (lower.includes('config') || lower.includes('.config')) return 'config';
  if (lower.includes('style') || lower.includes('.css') || lower.includes('.scss')) return 'style';
  return 'module';
}

function computeMetrics(dirPath) {
  const files = collectSourceFiles(dirPath, dirPath);
  let totalLines = 0;
  let totalSize = 0;
  let totalFiles = files.length;
  const extensionCount = {};

  for (const file of files) {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      const stats = fs.statSync(file);
      totalLines += content.split('\n').length;
      totalSize += stats.size;
      const ext = path.extname(file);
      extensionCount[ext] = (extensionCount[ext] || 0) + 1;
    } catch {
      // skip
    }
  }

  const { nodes, edges } = buildDependencyGraph(dirPath);
  const cyclomaticComplexity = estimateCyclomaticComplexity(dirPath, files);

  return {
    lineCount: totalLines,
    fileCount: totalFiles,
    totalSize,
    cyclomaticComplexity,
    avgFileSize: totalFiles > 0 ? Math.round(totalSize / totalFiles) : 0,
    dependencies: edges.length,
    dependencyMetrics: computeDependencyMetrics(nodes, edges),
    extensionBreakdown: extensionCount
  };
}

function estimateCyclomaticComplexity(dirPath, files) {
  let total = 0;
  for (const file of files.slice(0, 50)) {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      const ifCount = (content.match(/\bif\s*\(/g) || []).length;
      const elseCount = (content.match(/\belse\b/g) || []).length;
      const forCount = (content.match(/\bfor\s*\(/g) || []).length;
      const whileCount = (content.match(/\bwhile\s*\(/g) || []).length;
      const switchCount = (content.match(/\bcase\s+/g) || []).length;
      const ternaryCount = (content.match(/\?[^?]/g) || []).length;
      total += 1 + ifCount + elseCount + forCount + whileCount + switchCount + ternaryCount;
    } catch {
      // skip
    }
  }
  return total;
}

function computeDependencyMetrics(nodes, edges) {
  const inDegree = {};
  const outDegree = {};
  for (const node of nodes) {
    inDegree[node.id] = 0;
    outDegree[node.id] = 0;
  }
  for (const edge of edges) {
    outDegree[edge.source] = (outDegree[edge.source] || 0) + 1;
    inDegree[edge.target] = (inDegree[edge.target] || 0) + 1;
  }

  const instability = {};
  for (const node of nodes) {
    const ce = outDegree[node.id] || 0;
    const ca = inDegree[node.id] || 0;
    instability[node.id] = (ce + ca) > 0 ? (ce / (ce + ca)).toFixed(2) : '0.00';
  }

  return {
    totalCouplings: edges.length,
    avgFanIn: nodes.length > 0
      ? (Object.values(inDegree).reduce((a, b) => a + b, 0) / nodes.length).toFixed(1)
      : '0.0',
    avgFanOut: nodes.length > 0
      ? (Object.values(outDegree).reduce((a, b) => a + b, 0) / nodes.length).toFixed(1)
      : '0.0'
  };
}

module.exports = {
  buildFileTree,
  buildDependencyGraph,
  computeMetrics,
  collectSourceFiles,
  analyzeImports
};
