import React, { useState, useRef, useEffect } from 'react';
import { CheckCircle, XCircle, Mic, Send, ArrowUp, X, ThumbsUp , ThumbsDown , Target} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { submitQuestion, submitAnswer, submitVoiceQuestion } from '../store/gameActions';
import { VoiceNotePlayer } from './VoiceNotePlayer';
import { useTranslation } from 'react-i18next';




// ==========================================
// INTERROGATION CHAT COMPONENT 
// ==========================================
export const InterrogationChat: React.FC = () => {
  const [questionText, setQuestionText] = useState('');
  
  const { t } = useTranslation();

  // ---- Voice notes: PC click mic -> arrow to send; mobile hold to talk ----
  const MAX_VOICE_SECONDS = 30;
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [willCancel, setWillCancel] = useState(false);
  const [recordMode, setRecordMode] = useState<'hold' | 'toggle' | null>(null);
  const [voiceError, setVoiceError] = useState('');
  const [showMicPopup, setShowMicPopup] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const pressXRef = useRef(0);
  const cancelRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isVoiceSupported = typeof window !== 'undefined'
    && 'MediaRecorder' in window
    && !!navigator.mediaDevices?.getUserMedia;

  // Ask for mic permission up front (mobile browsers block recording
  // silently when permission was never granted from a clear tap).
  useEffect(() => {
    if (!isVoiceSupported) return;
    let cancelled = false;
    const check = async () => {
      try {
        const status = await navigator.permissions?.query({ name: 'microphone' as PermissionName });
        if (!cancelled && status && status.state !== 'granted'
          && !sessionStorage.getItem('mic-popup-dismissed')) {
          setShowMicPopup(true);
        }
      } catch {
        // Safari: permissions.query may not support 'microphone'.
        if (!cancelled && !sessionStorage.getItem('mic-popup-dismissed')) {
          setShowMicPopup(true);
        }
      }
    };
    void check();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAllowMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setShowMicPopup(false);
      setVoiceError('');
    } catch {
      setShowMicPopup(false);
      setVoiceError(t('chat.micBlocked'));
    }
  };

  const handleDismissMicPopup = () => {
    sessionStorage.setItem('mic-popup-dismissed', '1');
    setShowMicPopup(false);
  };

  const cleanupRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    setIsRecording(false);
    setRecordSeconds(0);
    setWillCancel(false);
    setRecordMode(null);
  };

  const startRecording = async (clientX: number, mode: 'hold' | 'toggle') => {
    if (!isVoiceSupported || isRecording) return;
    setVoiceError('');
    pressXRef.current = clientX;
    cancelRef.current = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
        .find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 32000 } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const duration = (Date.now() - startedAtRef.current) / 1000;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const cancelled = cancelRef.current;
        cleanupRecording();
        if (cancelled) return;
        if (duration < 0.5 || blob.size === 0) {
          setVoiceError(t('chat.voiceTooShort'));
          return;
        }
        void submitVoiceQuestion(blob, duration);
      };
      recorderRef.current = recorder;
      setRecordMode(mode);
      startedAtRef.current = Date.now();
      recorder.start();
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        const elapsed = (Date.now() - startedAtRef.current) / 1000;
        setRecordSeconds(elapsed);
        if (elapsed >= MAX_VOICE_SECONDS) stopRecording(false); // auto-send at cap
      }, 100);
    } catch (err) {
      console.error('Microphone error:', err);
      cleanupRecording();
      setVoiceError(t('chat.micBlocked'));
    }
  };

  const stopRecording = (cancel: boolean) => {
    cancelRef.current = cancel;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop(); // onstop sends or discards
    } else {
      cleanupRecording();
    }
  };

  const handleMicPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    // PC (mouse/pen): click mic to start, click the up-arrow to send.
    if (isRecording && recordMode === 'toggle') {
      stopRecording(false);
      return;
    }
    if (isRecording) return;
    const mode = e.pointerType === 'touch' ? 'hold' : 'toggle';
    if (mode === 'hold') e.currentTarget.setPointerCapture(e.pointerId);
    void startRecording(e.clientX, mode);
  };
  const handleMicPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isRecording || recordMode !== 'hold') return;
    setWillCancel(pressXRef.current - e.clientX > 80); // slide left to cancel
  };
  const handleMicPointerUp = () => {
    // Mobile only: releasing sends (or cancels if slid left). PC waits for arrow click.
    if (isRecording && recordMode === 'hold') stopRecording(willCancel);
  };

  const history = useGameStore((state) => state.history);
  const currentTurn = useGameStore((state) => state.currentTurn);
  const currentUser = useCurrentUser();
  const localUserId = currentUser.id;


  const isMyTurn = currentTurn === localUserId;
  const lastHistoryItem = history[history.length - 1];
  const isPending = lastHistoryItem?.details.answer === 'pending';

  const handleAskQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;

    submitQuestion(questionText);
    setQuestionText(''); // Clear input after sending
  };

  // Fetch Players Profile image
  const players = useGameStore((state) => state.players);


  // Cancel recording on unmount, and when the form disappears (turn changed, question pending)
  useEffect(() => () => { cancelRef.current = true; recorderRef.current?.stop(); }, []);
  useEffect(() => {
    if (!(isMyTurn && !isPending) && isRecording) stopRecording(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, isPending]);



  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl flex flex-col h-125 overflow-hidden relative">
      {showMicPopup && (
        <div className="absolute inset-0 z-20 bg-black/70 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('chat.micPopupTitle')}
            className="w-full max-w-xs bg-[#192233] border border-white/10 rounded-2xl p-5 text-white text-center shadow-2xl"
          >
            <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-emerald-600/20 flex items-center justify-center">
              <Mic size={22} className="text-emerald-400" />
            </div>
            <h3 className="font-bold mb-1">{t('chat.micPopupTitle')}</h3>
            <p className="text-sm text-slate-300 mb-4">{t('chat.micPopupBody')}</p>
            <button
              type="button"
              onClick={handleAllowMic}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-lg transition-colors mb-2"
            >
              {t('chat.micAllow')}
            </button>
            <button
              type="button"
              onClick={handleDismissMicPopup}
              className="w-full text-slate-300 hover:text-white py-1.5 text-sm"
            >
              {t('chat.micLater')}
            </button>
          </div>
        </div>
      )}

      {/* HISTORY FEED */}
      <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 scroll-y">
        {history.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-500 italic">
            {t("chat.emptyHistory")}
          </div>
        ) : (
          history.map((item) => {
            const isMe = item.playerId === localUserId;
            const playerInfo = isMe
              ? { imageUrl: currentUser.imageUrl, name: currentUser.username ?? t("ui.you") }
              : players[item.playerId];

            return (
              <div key={item.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} text-xs`}>

                <div className={`flex gap-1.5 items-end ${isMe ? 'flex-row-reverse' : ''}
                              ${!isMe && item.action === 'answer' ? 'hidden' : ''}
                              ${isMe && item.action === 'answer' ? 'hidden' : ''}
                              `}>
                  <span className="w-6 h-6 rounded-full overflow-hidden shrink-0">
                    <img
                      src={playerInfo?.imageUrl}
                      alt={playerInfo?.imageUrl}
                      className="w-full h-full object-cover"
                    />
                  </span>
                  <div
                    className={`max-w-[80%] px-3 py-2 text-xs rounded-2xl
                      ${item.action === 'question_timed'
                        ? isMe
                          ? 'bg-yellow-500/10 border border-yellow-500/3 text-yellow-300 rounded-br-sm'   // Player timed out
                          : 'bg-yellow-500/10 border border-yellow-500/3 text-yellow-300 rounded-br-sm'   // Opponent's turn
                        : isMe
                          ? 'bg-blue-600 text-white rounded-br-sm'
                          : 'bg-gray-700 text-gray-200 rounded-bl-sm'
                      }
                      ${!isMe && item.action === 'answer' ? 'hidden' : ''}
                      ${isMe && item.action === 'answer' ? 'hidden' : ''}
                      ${item.action === 'question_timed' ? 'whitespace-nowrap' : ''}
                      `}
                  >
                    {item.action === 'question' && (item.details.voiceId
                      ? <VoiceNotePlayer voiceId={item.details.voiceId} duration={item.details.duration} />
                      : item.details.text)}
                    {item.action === 'question_timed' && (
                      t("chat.turnTimedOut")
                    )}
                    {item.action === 'final_guess' && (
                      <div className='flex items-center gap-2'>
                        <span className="font-bold text-yellow-300 block text-xs uppercase ">
                          <Target className="w-3 h-3 text-yellow-400 drop-shadow-[0_0_4px_rgba(250,204,21,0.9)]"  /> 
                        </span>
                        <span className="whitespace-nowrap text-yellow-300">{item.details.guessedPlayer}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Badge row  */}
                {(item.details.answer !== 'pending' && item.action !== "question_timed") && (
                  <div className={`flex gap-1.5 items-end ${isMe ? 'flex-row-reverse' : ''}`}>
                    <span className="w-6 h-6 rounded-full overflow-hidden shrink-0">
                      <img
                        src={playerInfo?.imageUrl}
                        alt=""
                        className={`w-full h-full object-cover
                           ${(item.details.answer !== 'no' && item.details.answer !== 'yes') ? 'hidden' : ''}
                          `}
                      />
                    </span>
                  <span
                    className={`flex items-center gap-1 text-xs font-bold mt-1 px-2 py-1 rounded-full ${item.details.answer === 'yes'
                      ? 'text-green-400'
                      : item.details.answer === 'no'
                        ? 'text-red-400'
                        : 'text-gray-400'
                      }`}
                  >
                    {item.details.answer === 'yes' ? (
                      <CheckCircle className="w-3.5 h-3.5" />
                    ) : item.details.answer === 'no' ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : null}
                    {t("chat.answer", {
                      answer: item.details?.answer === 'yes' ? t("ui.yes") : t("ui.no"),
                    })}
                  </span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Interaction Zone */}
      <div className="px-4 py-2 bg-gray-800 border-t border-gray-700">

        {/* Scenario A: My turn & no response yet */}
        {isMyTurn && !isPending && (
          <form onSubmit={handleAskQuestion} className="flex gap-2">
            <input
              type="text"
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder={t("chat.questionPlaceholder")}
              className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 transition-colors"
            />
            {isVoiceSupported && (
              <button
                type="button"
                onPointerDown={handleMicPointerDown}
                onPointerMove={handleMicPointerMove}
                onPointerUp={handleMicPointerUp}
                onPointerCancel={() => isRecording && recordMode === 'hold' && stopRecording(true)}
                onContextMenu={(e) => e.preventDefault()}
                aria-label={isRecording && recordMode === 'toggle' ? t('chat.sendVoice') : t('chat.holdToRecord')}
                aria-pressed={isRecording}
                className={`flex items-center justify-center px-3 rounded-lg border transition-colors touch-none select-none ${isRecording
                  ? 'bg-red-600 border-red-500 text-white animate-pulse scale-110'
                  : 'bg-gray-900 border-gray-700 text-gray-300 hover:text-white hover:border-blue-500'
                  }`}
              >
                {isRecording && recordMode === 'toggle' ? <ArrowUp size={18} /> : <Mic size={18} />}
              </button>
            )}
            {isRecording && recordMode === 'toggle' && (
              <button
                type="button"
                onClick={() => stopRecording(true)}
                aria-label={t('chat.cancelRecording')}
                className="flex items-center justify-center px-3 rounded-lg border bg-gray-900 border-gray-700 text-red-400 hover:text-red-300 hover:border-red-500 transition-colors"
              >
                <X size={18} />
              </button>
            )}

            <button
              type="submit"
              disabled={!questionText.trim()}
              aria-label={t("chat.sendQuestion")}
              className="flex items-center justify-center bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-3 rounded-lg transition-colors"
            >
              <Send size={18} />
            </button>
          </form>
        )}
        {isMyTurn && !isPending && isRecording && (
          <div className={`flex items-center justify-center gap-2 pt-2 text-sm ${willCancel ? 'text-red-400' : 'text-gray-300'}`} aria-live="polite">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <span className="tabular-nums">{t('chat.recording')} {Math.floor(recordSeconds / 60)}:{String(Math.floor(recordSeconds % 60)).padStart(2, '0')}</span>
            <span>· {recordMode === 'toggle' ? t('chat.clickToSend') : willCancel ? t('chat.slideToCancel') : t('chat.releaseToSend')}</span>
          </div>
        )}
        {isMyTurn && !isPending && voiceError && !isRecording && (
          <p className="text-center text-red-400 text-sm pt-2" role="alert">{voiceError}</p>
        )}

        {/* Scenario B: I asked & waiting for response */}
        {isMyTurn && isPending && (
          <div className="text-center text-gray-400 py-2 animate-pulse">
            {t("chat.waitingForAnswer")}
          </div>
        )}

        {/* Scenario C: Opponent Ask & wait my response*/}
        {!isMyTurn && isPending && (
          <div className="flex flex-col items-center gap-3">
            {lastHistoryItem?.details.voiceId ? (
              <div className="text-yellow-400">
                <VoiceNotePlayer voiceId={lastHistoryItem.details.voiceId} duration={lastHistoryItem.details.duration} />
              </div>
            ) : (
              <p className="text-yellow-400 font-bold text-lg"> {lastHistoryItem?.details.text} ?</p>
            )}
            <div className="flex gap-4 w-full">
              <button
                onClick={() => submitAnswer('yes')}
                aria-label={t("ui.yes")}
                className="h-9 flex-1 flex items-center justify-center bg-green-900/20 border border-green-500 text-green-400 font-bold
                py-2 rounded-lg shadow-[0px_0_9px_rgba(34,197,94,0.6),0px_0_18px_rgba(34,197,94,0.3)]  transition-all duration-200 hover:bg-green-500/10 hover:text-green-300
                hover:shadow-[0_0_12px_rgba(34,197,94,0.8),0_0_24px_rgba(34,197,94,0.4)]
                active:scale-95 cursor-pointer"
              >
                <ThumbsUp size={20} />
              </button>
              <button
                onClick={() => submitAnswer('no')}
                aria-label={t("ui.no")}
                className="h-9 flex-1 flex items-center justify-center bg-green-900/20 border border-red-500 text-red-400 font-bold
                py-3 rounded-lg shadow-[0px_0_9px_rgba(239,68,68,0.6),0px_0_18px_rgba(239,68,68,0.3)]  transition-all duration-200 hover:bg-green-500/10 hover:text-red-300
                hover:shadow-[0_0_12px_rgba(239,68,68,0.8),0_0_24px_rgba(239,68,68,0.4)]
                active:scale-95 cursor-pointer"
              >
                <ThumbsDown size={20}/>
              </button>
            </div>
          </div>
        )}

        {/* Scenario D: Opponent's turn*/}
        {!isMyTurn && !isPending && (
          <div className="text-center text-gray-500 py-2">
            {t("chat.opponentThinking")}
          </div>
        )}

      </div>
    </div>
  );
};


