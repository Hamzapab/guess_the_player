import { Trophy, Frown, Home, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { useTranslation } from 'react-i18next';
import { calculatePointsEarned } from '../utils/calculeGamePoints';
import { getMyStats } from "../api/gameApi";
import { useEffect , useState } from 'react';
import { useNavigate } from 'react-router-dom';


type Stats = {
  seasonPoints : number,
  globalPoints : number
}

export const GameOverModal = () => {
  const { t } = useTranslation();
  const { id: userId } = useCurrentUser();
  const currentUserId = userId;

  const winnerId = useGameStore((state) => state.winnerId);
  const history = useGameStore((state) => state.history);
  const status = useGameStore((state) => state.status);
  const latestAction = useGameStore((state) =>
    state.history.length > 0 ? state.history[state.history.length - 1].action : null
  );

  const navigate = useNavigate();

  const isFinished = status === 'finished';

  const [seasonId] = useState<string>("Season_1");
  const [ stats , setStats] =  useState<Stats | null>(null)

  // console.log("this is user id :" + currentUserId )
  // console.log("this is season :" + seasonId )

  // fetch my Stats 
  useEffect(() => {
      const fetchMyStats = async () => {
     
        try {
       
          const response = await getMyStats(currentUserId ?? "", seasonId);
          const data = await response;
  
          if (data.success) {
             setStats({
              seasonPoints: data.season?.stats?.points ?? 0,
              globalPoints: data.global?.stats?.points ?? 0,
            });
          } else {
            // console.log(data.message || "Failed to load Stats data.");
          }
        } catch (err) {
          console.error("Stats fetch error:", err);
        } 
      };
  
      fetchMyStats();
    }, [seasonId, currentUserId]);

  useEffect(() => {
    if (!isFinished) return;

    window.history.pushState({ gameOverModal: true }, '', window.location.href);

    const handlePopState = () => {
      window.history.pushState({ gameOverModal: true }, '', window.location.href);
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isFinished]);



  // Only show  when the game status is 'finished'
  if (status !== 'finished') return null;

  const isWinner = winnerId === currentUserId;
  const gameQst = history.map((e) => e.action === "question").length;
  const pointsEarned = calculatePointsEarned(gameQst, isWinner)

  const handleGoHome = () => {
    // Navigate first, reset later (Home does it on mount). Resetting here
    // unmounts this modal and flashes the game room for a frame.
    navigate('/', { replace: true });
  };

  let winText;

  if (latestAction === 'surrender') {
    winText = t("gameOver.quitWin");
  } else {
    winText = t("gameOver.deductionWin");
    
  }


  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-300">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">

        {/* Dynamic Background Glow Effect */}
        <div
          className={`absolute -top-16 -left-16 w-36 h-36 rounded-full blur-3xl pointer-events-none ${isWinner ? 'bg-amber-500/20' : 'bg-red-500/15'
            }`}
        />
        <div
          className={`absolute -bottom-16 -right-16 w-36 h-36 rounded-full blur-3xl pointer-events-none ${isWinner ? 'bg-emerald-500/20' : 'bg-rose-500/15'
            }`}
        />

        {/*  VICTORY CASE */}
        {isWinner ? (
          <div className="space-y-6">
            <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 bg-amber-500/20 rounded-full animate-ping opacity-50" />
              <div className="w-20 h-20 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/30 border-2 border-amber-300">
                <Trophy size={42} strokeWidth={2.5} />
              </div>
              <Sparkles className="absolute -top-1 -right-1 text-amber-300 animate-pulse" size={24} />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-widest text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
                {t("gameOver.victory")}
              </span>
              <h2 className="text-3xl font-black text-white uppercase italic tracking-wide mt-3">
                {t("gameOver.congratulations")}
              </h2>
              <p className="text-sm text-slate-400 max-w-xs mx-auto">
                {winText}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 max-w-sm mx-auto">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-2 py-3">
                <p className="text-[10px] font-medium uppercase leading-tight tracking-widest rtl:tracking-normal text-emerald-300/80">
                  {t("gameOver.pointsEarned")}
                </p>
                <p className="mt-1 flex items-center justify-center gap-1 text-xl font-black tabular-nums text-emerald-400">
                  <TrendingUp size={16} />
                  <span dir="ltr">+{Math.abs(pointsEarned)}</span>
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 px-2 py-3">
                <p className="text-[10px] font-medium uppercase leading-tight tracking-widest rtl:tracking-normal text-slate-400">
                  {t("gameOver.seasonPoints")}
                </p>
                <p className="mt-1 text-xl font-black tabular-nums text-white">
                  {stats?.seasonPoints}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 px-2 py-3">
                <p className="text-[10px] font-medium uppercase leading-tight tracking-widest rtl:tracking-normal text-slate-400">
                  {t("gameOver.totalPoints")}
                </p>
                <p className="mt-1 text-xl font-black tabular-nums text-white">
                  {stats?.globalPoints}
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* DEFEAT CASE */
          <div className="space-y-6">
            <div className="w-20 h-20 mx-auto bg-gradient-to-br from-rose-900/50 to-slate-800 border-2 border-rose-500/30 rounded-2xl flex items-center justify-center text-rose-400 shadow-xl">
              <Frown size={40} strokeWidth={2} />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-widest text-rose-400 bg-rose-500/10 px-3 py-1 rounded-full border border-rose-500/20">
                {t("gameOver.defeat")}
              </span>
              <h2 className="text-3xl font-black text-white uppercase italic tracking-wide">
                {t("gameOver.gameOver")}
              </h2>
              <p className="text-sm text-slate-400 max-w-xs mx-auto">
                {t("gameOver.lossMessage")}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 max-w-sm mx-auto">
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-2 py-3">
                <p className="text-[10px] font-medium uppercase leading-tight tracking-widest rtl:tracking-normal text-rose-300/80">
                  {t("gameOver.pointsLost")}
                </p>
                <p className="mt-1 flex items-center justify-center gap-1 text-xl font-black tabular-nums text-rose-400">
                  <TrendingDown size={16} />
                  <span dir="ltr">-{Math.abs(pointsEarned)}</span>
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 px-2 py-3">
                <p className="text-[10px] font-medium uppercase leading-tight tracking-widest rtl:tracking-normal text-slate-400">
                  {t("gameOver.seasonPoints")}
                </p>
                <p className="mt-1 text-xl font-black tabular-nums text-white">
                  {stats?.seasonPoints}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 px-2 py-3">
                <p className="text-[10px] font-medium uppercase leading-tight tracking-widest rtl:tracking-normal text-slate-400">
                  {t("gameOver.totalPoints")}
                </p>
                <p className="mt-1 text-xl font-black tabular-nums text-white">
                  {stats?.globalPoints}
                </p>
              </div>
            </div>
          </div>
        )}


        <div className="my-6 h-px w-full bg-slate-800/80" />

        <button
          onClick={handleGoHome}
          className={`w-full py-3.5 px-6 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2.5 transition-all shadow-lg ${isWinner
            ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 shadow-emerald-500/20'
            : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 shadow-slate-950/50'
            }`}
        >
          <Home size={18} />
          <span>{t("gameOver.returnHome")}</span>
        </button>
      </div>
    </div>
  );
};