import React, { useEffect } from 'react';
import { useLocalPath } from '../context/LocalPathContext';
import { useSocket } from '../hooks/useSocket';
import Header from './Header';
import ProjectTree from './ProjectTree';
import CodeFlowDiagram from './CodeFlowDiagram';
import MetricsPanel from './MetricsPanel';
import NotificationToast from './NotificationToast';
import './MainDashboard.css';

function MainDashboard() {
  const { localPath, projectData, stopTracking } = useLocalPath();
  const { startWatching, stopWatching } = useSocket();

  useEffect(() => {
    if (localPath) {
      startWatching(localPath);
    }
    return () => {
      stopWatching();
    };
  }, [localPath, startWatching, stopWatching]);

  const handleStop = () => {
    stopWatching();
    stopTracking();
  };

  return (
    <div className="dashboard">
      <Header onStop={handleStop} />
      <div className="dashboard-body">
        <div className="dashboard-left">
          <ProjectTree fileTree={projectData?.fileTree} />
        </div>
        <div className="dashboard-center">
          <CodeFlowDiagram
            dependencyGraph={projectData?.dependencyGraph}
            changedFile={projectData?.lastChange?.file}
            changeKey={projectData?.lastChange?.timestamp}
          />
        </div>
        <div className="dashboard-right">
          <MetricsPanel
            metrics={projectData?.metrics}
            dependencyGraph={projectData?.dependencyGraph}
          />
        </div>
      </div>
      <NotificationToast projectData={projectData} />
    </div>
  );
}

export default MainDashboard;
