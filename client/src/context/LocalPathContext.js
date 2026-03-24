import React, { createContext, useContext, useState, useCallback } from 'react';

const LocalPathContext = createContext(null);

export function LocalPathProvider({ children }) {
  const [localPath, setLocalPath] = useState('');
  const [projectName, setProjectName] = useState('');
  const [projectData, setProjectData] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [startTime, setStartTime] = useState(null);

  const startTracking = useCallback((path, name, data) => {
    setLocalPath(path);
    setProjectName(name);
    setProjectData(data);
    setIsTracking(true);
    setStartTime(Date.now());
  }, []);

  const stopTracking = useCallback(() => {
    setLocalPath('');
    setProjectName('');
    setProjectData(null);
    setIsTracking(false);
    setStartTime(null);
  }, []);

  const updateProjectData = useCallback((data) => {
    setProjectData(prev => ({ ...prev, ...data }));
  }, []);

  return (
    <LocalPathContext.Provider value={{
      localPath, projectName, projectData, isTracking, startTime,
      startTracking, stopTracking, updateProjectData
    }}>
      {children}
    </LocalPathContext.Provider>
  );
}

export function useLocalPath() {
  const ctx = useContext(LocalPathContext);
  if (!ctx) throw new Error('useLocalPath must be used within LocalPathProvider');
  return ctx;
}
