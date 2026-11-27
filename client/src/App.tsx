import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useAuth } from "@clerk/clerk-react";   
import { useSocketStore } from './store/socketStore';

import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Auth from './pages/Auth';
import { HowToPlay } from './pages/HowToPlay';
import { GameRoom } from './pages/GameRoom';
import Leaderboard from './pages/Leaderboard';
import './App.css';
import { useTranslation } from 'react-i18next';

function App() {
  const { isSignedIn ,getToken , userId} = useAuth();            
  const { connect, disconnect, isConnected } = useSocketStore();
  const { t } = useTranslation();

 useEffect(() => {
    const setupSocket = async () => {
      if (isSignedIn) {
        const token = await getToken();
        if (token) connect(token);
      } else {
        disconnect();
      }
    };
    setupSocket();
  }, [isSignedIn, getToken, connect, disconnect]);

  useEffect(() => {
    document.title = t("header.title");
  }, [t]);

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 relative">
      <Routes>
        <Route path="/auth" element={<Auth />} />
        <Route path="/how-to-play" element={<HowToPlay />} />
        <Route path="/leaderboard" element={<Leaderboard currentUserId={userId}/>} />
        
        {/* Protected Section */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Home />} />
          <Route path="/game/:roomId" element={<GameRoom />} />
        </Route>
      </Routes>

      {/* Connection Indicator */}
      {isSignedIn && (
        <div
          className={`fixed bottom-4 right-4 w-4 h-4 rounded-full ${
            isConnected ? 'bg-green-500' : 'bg-red-500'
          } border-2 border-white shadow-md transition-colors duration-300`}
          title={isConnected ? t("ui.connected") : t("ui.disconnected")}
        />
      )}
    </div>
  );
}

export default App;
