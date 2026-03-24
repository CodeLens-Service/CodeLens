import React from 'react';
import { useLocalPath } from './context/LocalPathContext';
import InitializeProject from './components/InitializeProject';
import MainDashboard from './components/MainDashboard';

function App() {
  const { isTracking } = useLocalPath();

  return (
    <div className="app">
      {isTracking ? <MainDashboard /> : <InitializeProject />}
    </div>
  );
}

export default App;
