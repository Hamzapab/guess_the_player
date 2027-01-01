import { Suspense, lazy, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useAuth } from "@clerk/react";
import { useSocketStore } from './store/socketStore';
import { useGuestStore } from './store/guestStore';

import ProtectedRoute from './components/ProtectedRoute';
import { InstallPrompt } from './components/InstallPrompt';
import Auth from './pages/Auth';
import './App.css';
import { useTranslation } from 'react-i18next';

// load only when the user opens the page.
const Home = lazy(() => import('./pages/Home'));
const HowToPlay = lazy(() => import('./pages/HowToPlay').then((m) => ({ default: m.HowToPlay })));
const GameRoom = lazy(() => import('./pages/GameRoom').then((m) => ({ default: m.GameRoom })));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));

function App() {
  const { isSignedIn, getToken, userId } = useAuth();
  const { connect, disconnect, isConnected } = useSocketStore();
  const guest = useGuestStore((state) => state.guest);
  const { t } = useTranslation();

  useEffect(() => {
    const setupSocket = async () => {
      if (isSignedIn) {
        const token = await getToken();
        if (token) connect(token);
      } else if (guest) {
        connect(guest.token);
      } else {
        disconnect();
      }
    };
    setupSocket();
  }, [isSignedIn, getToken, connect, disconnect, guest]);

  useEffect(() => {
    document.title = t("header.title");
  }, [t]);

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 relative">
      {/* Suspense wraps Routes because lazy pages load async */}
      <InstallPrompt />
      <Suspense fallback={null}>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/how-to-play" element={<HowToPlay />} />
          <Route path="/leaderboard" element={<Leaderboard currentUserId={userId ?? guest?.id} />} />

          {/* Protected Section */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Home />} />
            <Route path="/game/:roomId" element={<GameRoom />} />
          </Route>
        </Routes>
      </Suspense>

      {/* Connection Indicator */}
      {(isSignedIn || guest) && (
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