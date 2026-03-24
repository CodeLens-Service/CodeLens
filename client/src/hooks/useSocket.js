import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useLocalPath } from '../context/LocalPathContext';

export function useSocket() {
  const socketRef = useRef(null);
  const { localPath, updateProjectData } = useLocalPath();

  useEffect(() => {
    socketRef.current = io('http://localhost:4000', {
      transports: ['websocket', 'polling']
    });

    socketRef.current.on('connect', () => {
      console.log('Socket connected:', socketRef.current.id);
    });

    socketRef.current.on('file-changed', (data) => {
      console.log('File changed:', data.event, data.file);
      if (!data.error) {
        updateProjectData({
          fileTree: data.fileTree,
          dependencyGraph: data.dependencyGraph,
          metrics: data.metrics,
          lastChange: { event: data.event, file: data.file, timestamp: data.timestamp }
        });
      }
    });

    socketRef.current.on('watching', (data) => {
      console.log('Now watching:', data.path);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [updateProjectData]);

  const startWatching = useCallback((folderPath) => {
    if (socketRef.current) {
      socketRef.current.emit('watch-folder', folderPath);
    }
  }, []);

  const stopWatching = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit('stop-watching');
    }
  }, []);

  return { startWatching, stopWatching, socket: socketRef };
}
