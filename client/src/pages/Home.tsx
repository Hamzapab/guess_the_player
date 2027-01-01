import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurrentUser, useApiToken } from '../hooks/useCurrentUser';
import {toast , Toaster} from 'react-hot-toast'; 
import { createGame , roomExists } from '../api/gameApi';
import { Header } from "../components/Header";
import { CirclePlus, DoorOpen } from "lucide-react";
import { useTranslation } from 'react-i18next';
import { Footer } from '../components/Footer';
import { useGameStore } from '../store/useGameStore';
import { QuickMatchCard } from '../components/QuickMatchCard';
import { useSocketStore } from '../store/socketStore';
import { SearchingModal } from '../components/SearchingModal';

// import ambieant_pitch from '../assets/ambieant_pitch.png'

const Home = () => {
  const navigate = useNavigate();

  const { t } = useTranslation();

  const currentUser = useCurrentUser();

  const [language, setLanguage] = useState<'en' | 'fr' | 'ar'>('en');
  const [roomCode, setRoomCode] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const getToken = useApiToken();
  const setRoomState = useGameStore((state) => state.setRoomState);
  const [isSearching, setIsSearching] = useState(false);
  const socket = useSocketStore((state) => state.socket);

  // Handle clicking "Cancel Search" for quick Match
  const handleCancelSearch = () => {
    if (!socket) return;
    setIsSearching(false);
    socket.emit('leave_matchmaking');
  };

  useEffect(() => {
    setRoomState({
      roomId: null,
      status: null,
      myTargetCard: null,
      winnerId: null,
      gameCancled: false,
    });
  }, []);

  const handleCreateGame = async () => {

    setIsCreating(true);
    setError('');
    try {
      const token = await getToken();
      const { roomId } = await createGame(language, token);
      navigate(`/game/${roomId}`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message === 'Failed to create game' ? t("game.createFailed") : err.message);
      } else if (typeof err === 'string') {
        setError(err);
      } else {
        setError(t("game.createFailed"));
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinGame = async () => {
    const code = roomCode.trim();
    if (!code) return;

    try{
      const roomFound = await roomExists(code, await getToken())
      // console.log(roomFound)

       if(roomFound === "Finished"){
        toast.error(t("ui.roomFinished"))
        return 
      }
    
      if(roomFound === "Game Found"){
        navigate(`/game/${code}`);
        return
      }

      toast.error(t("ui.roomNotFound"))

    }catch(err){
      console.log(err)
    }

  };


  const username = currentUser.username || t("ui.guest");

  return (
    <div id='home' className='min-h-screen  flex-col'>
      <div><Toaster/></div>
      <Header />
      <div className="min-h-screen flex-1 flex items-center justify-center p-4">
        {/*  */}
          {isSearching && (
            <SearchingModal onCancel={handleCancelSearch} />
          )}
        {/*  */}
        <div className="w-full container">
          {/* Header Section */}
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-extrabold text-white mb-4 tracking-tight drop-shadow-lg">
              {t("header.title")}
            </h1>
            <p className="text-slate-400 text-lg md:text-xl mb-2">
              {t("home.challenge")}
            </p>
            <p className="text-slate-500 font-medium">
              {t("home.welcome")}, <span className="text-blue-400">{username}</span>
            </p>
          </div>

          {error && (
            <div className="max-w-md mx-auto mb-8 p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-200 text-center backdrop-blur-sm">
              {error}
            </div>
          )}

          {/* Main Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mx-auto">

            {/* Create Match Card */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 hover:bg-white/10 transition-all duration-300 backdrop-blur-sm shadow-xl hover:shadow-2xl group">
              <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                <CirclePlus className="text-blue-500" size={24} />
                {t("home.createMatch")}
              </h2>

              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2"> {t("home.selectLeague")}</label>
                  <div className="relative">
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as 'en' | 'fr' | 'ar')}
                      className="w-full px-4 py-2 bg-slate-900/50 border border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-white appearance-none cursor-pointer hover:border-slate-600 transition-colors"
                    >
                      <option value="en">{t("ui.allWorldwide")}</option>
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                      ▼
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleCreateGame}
                  disabled={isCreating}
                  className="w-full cursor-pointer py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-bold text-sm shadow-lg 
                             hover:shadow-blue-500/25 transform active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCreating ? t("home.creatingArena") : t("home.createMatch")}
                </button>
              </div>
            </div>

            {/* Join Match Card */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 hover:bg-white/10 transition-all duration-300 backdrop-blur-sm shadow-xl hover:shadow-2xl group">
              <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                <DoorOpen className="text-green-500" size={24} />
                {t("home.joinMatch")}
              </h2>

              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">{t("home.enterRoomCode")}</label>
                  <input
                    type="text"
                    placeholder={t("ui.roomCodeExample")}
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && handleJoinGame()}
                    className="w-full px-4 py-2 bg-slate-900/50 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-white placeholder-slate-600 text-center tracking-widest font-mono uppercase"
                  />
                </div>

                <button
                  onClick={handleJoinGame}
                  disabled={!roomCode.trim()}
                  className="w-full py-2 cursor-pointer bg-transparent border-2 border-slate-600 hover:border-emerald-500 hover:text-emerald-400 text-slate-300 rounded-xl font-bold 
                             text-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:bg-emerald-500/10"
                >
                  {t("home.joinArena")}
                </button>
              </div>
            </div>

            {/* quick Match */}
            <QuickMatchCard isSearching={isSearching} setIsSearching={setIsSearching} />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Home;



