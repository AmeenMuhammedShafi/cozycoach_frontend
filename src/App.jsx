import React, { useState, useEffect } from 'react';
import { 
  MapPin, ArrowRightLeft, Trophy, CheckCircle2 
} from 'lucide-react';

const API_BASE = "https://cozycoach-backend-xs4b.onrender.com";

export default function App() {
  // --- UI & NAVIGATION STATES ---
  const [showSplash, setShowSplash] = useState(true);
  const [currentPage, setCurrentPage] = useState('search');
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);

  // --- USER & SESSION STATES ---
  const [deviceId, setDeviceId] = useState(null);
  const [userStats, setUserStats] = useState({ xp: 0, streak: 0, tickets: 0 });
  const [searchHistory, setSearchHistory] = useState([]);
  const [timeLeft, setTimeLeft] = useState("");

  // --- SEARCH & TRAIN STATES ---
  const [fromSearch, setFromSearch] = useState('');
  const [toSearch, setToSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [activeInput, setActiveInput] = useState(null);
  const [fromStation, setFromStation] = useState(null);
  const [toStation, setToStation] = useState(null);
  const [trainResults, setTrainResults] = useState([]);
  const [selectedTrain, setSelectedTrain] = useState(null);
  const [crowdData, setCrowdData] = useState(null);

  // --- QUIZ STATES ---
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizStatus, setQuizStatus] = useState(null);

  // 1. INITIALIZATION
  useEffect(() => {
    let id = localStorage.getItem('cozy_id') || crypto.randomUUID();
    localStorage.setItem('cozy_id', id);
    setDeviceId(id);

    const savedHistory = JSON.parse(localStorage.getItem('cozy_history') || '[]');
    setSearchHistory(savedHistory);

    fetch(`${API_BASE}/auth/init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId: id })
    })
    .then(res => res.json())
    .then(data => { if (data.user) setUserStats(data.user); });

    const updateTimer = () => {
      const now = new Date();
      const nextSun = new Date();
      nextSun.setDate(now.getDate() + (7 - now.getDay()) % 7 || 7);
      nextSun.setHours(24, 0, 0, 0);
      const diff = nextSun - now;
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      setTimeLeft(`${d}d ${h}h`);
    };
    updateTimer();
    setTimeout(() => setShowSplash(false), 2000);
  }, []);

  // 2. SEARCH LOGIC
  const handleSuggest = async (text, type) => {
    setActiveInput(type);
    type === 'from' ? setFromSearch(text) : setToSearch(text);
    if (text.length < 2) return;
    try {
      const res = await fetch(`${API_BASE}/suggest?q=${text}`);
      const data = await res.json();
      setSuggestions(data);
    } catch (e) { console.error(e); }
  };

  const handleSearch = async () => {
    let f = fromStation || suggestions.find(s => s.name.toLowerCase() === fromSearch.toLowerCase());
    let t = toStation || suggestions.find(s => s.name.toLowerCase() === toSearch.toLowerCase());
    if (!f || !t) return alert("Select stations from the list");

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/search?from=${f.code}&to=${t.code}`);
      const data = await res.json();
      setTrainResults(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  // 3. COLOR RANKING LOGIC
  const getRankedColor = (pos) => {
    if (!crowdData) return '#86cefa'; // Default theme blue
    const levels = [
      { pos: 'Front', val: crowdData.crowdLevel?.f || 0 },
      { pos: 'Middle', val: crowdData.crowdLevel?.m || 0 },
      { pos: 'Rear', val: crowdData.crowdLevel?.r || 0 }
    ];
    const sorted = [...levels].sort((a, b) => b.val - a.val);
    if (pos === sorted[0].pos) return '#F44336'; // Red (Highest)
    if (pos === sorted[1].pos) return '#FFC107'; // Yellow (Mid)
    return '#4CAF50'; // Green (Lowest)
  };

  const loadCrowdData = async (trainNo) => {
    try {
      const res = await fetch(`${API_BASE}/crowd/${trainNo}`);
      const data = await res.json();
      setCrowdData(data);
    } catch (e) { console.error(e); }
  };

  // 4. REPORTING LOGIC
  const handleReport = async (pos, isVerified) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId,
          trainnumber: selectedTrain.trainNumber,
          position: pos.toLowerCase(),
          isVerified
        })
      });
      const data = await res.json();
      
      if (isVerified) {
        if (data.user) setUserStats(data.user);
        setIsModalVisible(true);
        loadQuiz(); 
      } else {
        await loadCrowdData(selectedTrain.trainNumber);
        setCurrentPage('results');
      }
    } catch (e) { alert("Train is not active."); }
    setLoading(false);
  };

  // 5. TRIVIA LOGIC
  const loadQuiz = async () => {
    try {
      const res = await fetch(`${API_BASE}/quiz/get?deviceId=${deviceId}`);
      const data = await res.json();
      setActiveQuiz(data);
      setQuizStatus(null);
    } catch (e) { console.log("Quiz offline"); }
  };

  const handleQuizAnswer = async (ans) => {
    const res = await fetch(`${API_BASE}/quiz/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId, selectedAnswer: ans })
    });
    const data = await res.json();
    setQuizStatus(data.correct ? 'correct' : 'wrong');
    if (data.correct) setUserStats(prev => ({ ...prev, xp: prev.xp + 5 }));
  };

  if (showSplash) return <div className="fixed inset-0 bg-[#86cefa] flex items-center justify-center text-white text-5xl font-black">CozyCoach</div>;

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#f8fafc] pb-10 shadow-2xl font-sans overflow-x-hidden">
      
      {/* HEADER */}
      <div className="p-6 bg-white/80 backdrop-blur-md flex justify-between items-center sticky top-0 z-50 border-b">
        <h1 className="text-2xl font-black tracking-tighter text-slate-800">CozyCoach</h1>
        <div className="flex gap-2 text-[10px] font-black uppercase">
          <div className="bg-slate-100 px-3 py-1 rounded-full border flex items-center gap-1">
             <span className="text-slate-400">Tickets</span>
             <span className="text-slate-800">{userStats.tickets}</span>
          </div>
          <div className="bg-orange-50 text-orange-600 px-3 py-1 rounded-full border border-orange-100">🔥 {userStats.streak || 0}</div>
        </div>
      </div>

      {/* SEARCH PAGE */}
      {currentPage === 'search' && !selectedTrain && (
        <div className="p-6 space-y-6">
          <div className="bg-white rounded-[32px] p-6 shadow-2xl border border-white">
            <div className="space-y-4">
               <div className="flex items-center gap-3 border-b pb-3">
                  <MapPin size={20} className="text-[#86cefa]" />
                  <input className="w-full font-bold outline-none" placeholder="From Station" value={fromStation?.name || fromSearch} onChange={e => handleSuggest(e.target.value, 'from')} />
               </div>
               <div className="flex items-center gap-3 pt-1">
                  <div className="w-5 h-5 rounded-full border-2 border-[#86cefa] flex items-center justify-center text-[8px] font-black text-[#86cefa]">TO</div>
                  <input className="w-full font-bold outline-none" placeholder="To Station" value={toStation?.name || toSearch} onChange={e => handleSuggest(e.target.value, 'to')} />
               </div>
            </div>
            {suggestions.length > 0 && (
              <div className="mt-4 bg-slate-50 rounded-xl overflow-hidden border border-slate-100">
                {suggestions.map(s => (
                  <div key={s.code} onClick={() => { activeInput === 'from' ? setFromStation(s) : setToStation(s); setSuggestions([]); }} className="p-3 border-b last:border-0 font-bold text-xs text-slate-600 cursor-pointer">{s.name}</div>
                ))}
              </div>
            )}
            <button onClick={handleSearch} className="w-full bg-[#86cefa] text-white p-5 rounded-2xl font-black mt-6 shadow-lg active:scale-95 transition">Find Trains</button>
          </div>

          <div className="space-y-3">
            {trainResults.map(t => (
              <div 
                key={t.trainNumber} 
                onClick={() => {
                  if (t.status !== 'scheduled' && t.status !== 'completed') {
                    setSelectedTrain(t);
                  } else {
                    alert("This train is not currently active.");
                  }
                }}
                className={`p-5 rounded-3xl border transition cursor-pointer ${
                  (t.status !== 'scheduled' && t.status !== 'completed') 
                    ? 'bg-white border-white shadow-sm' 
                    : 'bg-slate-100 opacity-60'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-black text-slate-800">{t.trainName}</h4>
                    <p className="text-[10px] font-bold text-slate-400 mt-1">#{t.trainNumber} • Departs {t.departureTime}</p>
                  </div>
                  <div className={`text-[8px] font-black px-2 py-1 rounded uppercase ${t.status === 'running' ? 'bg-green-100 text-green-600' : 'bg-slate-200 text-slate-500'}`}>
                    {t.status}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-slate-900 rounded-[35px] p-8 text-white shadow-2xl relative overflow-hidden">
             <div className="flex justify-between items-start mb-6">
                <h3 className="font-black text-xl flex items-center gap-2"><Trophy size={20} className="text-yellow-400" /> Weekly Draw</h3>
                <div className="bg-white/10 px-3 py-1 rounded-full text-[10px] font-black">Ends in {timeLeft}</div>
             </div>
             <div className="flex items-center gap-4 bg-white/5 p-5 rounded-[24px]">
                <div className="w-12 h-12 bg-yellow-400 rounded-2xl flex items-center justify-center text-black font-black text-xl">{userStats.tickets}</div>
                <p className="text-[10px] opacity-40 font-bold">Accumulated Tickets. <br/> 100 XP = 1 Ticket</p>
             </div>
          </div>
        </div>
      )}

      {/* COACH SELECTOR (Phase 1: Location) */}
      {selectedTrain && currentPage === 'search' && (
        <div className="p-8 text-center pt-20 animate-in zoom-in-95">
          <h2 className="text-3xl font-black text-slate-800 mb-10 leading-tight">Where are you on <br/> the station?</h2>
          <div className="space-y-4">
            {['Front', 'Middle', 'Rear'].map(p => (
              <button key={p} onClick={() => handleReport(p, false)} className="w-full bg-white p-7 rounded-[30px] shadow-xl font-black text-xl border-l-[12px] border-[#86cefa] active:scale-95 transition">
                {p}
              </button>
            ))}
          </div>
          <button onClick={() => setSelectedTrain(null)} className="mt-10 text-slate-400 font-bold uppercase text-[10px]">Back to list</button>
        </div>
      )}

      {/* RESULTS PAGE WITH UPDATED COLORING */}
      {currentPage === 'results' && (
        <div className="p-6 text-center pt-12 animate-in slide-in-from-right duration-500">
          <h2 className="text-3xl font-black text-slate-800 mb-8">Boarding Which Coach?</h2>
          <div className="flex gap-4 overflow-x-auto pb-10 no-scrollbar px-2">
            {['Front', 'Middle', 'Rear'].map(pos => {
              const coachColor = getRankedColor(pos);
              return (
                <div 
                  key={pos} 
                  onClick={() => handleReport(pos, true)} 
                  style={{ borderColor: coachColor }}
                  className="min-w-[160px] h-[220px] bg-white rounded-[40px] border-[6px] p-5 flex flex-col items-center shadow-2xl cursor-pointer active:scale-95 transition"
                >
                  <div style={{ backgroundColor: coachColor }} className="w-full h-3/4 rounded-[30px] flex items-center justify-center font-black text-4xl text-white shadow-inner">
                    {pos[0]}
                  </div>
                  <span className="mt-5 font-black text-[10px] text-slate-400 uppercase tracking-widest">{pos} Coach</span>
                </div>
              );
            })}
          </div>
          <button onClick={() => { setCurrentPage('search'); setSelectedTrain(null); setCrowdData(null); }} className="w-full bg-slate-900 p-5 rounded-2xl text-white font-black mt-4">Finish Trip</button>
        </div>
      )}

      {/* SUCCESS MODAL + TRIVIA */}
      {isModalVisible && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-6 backdrop-blur-sm">
          <div className="bg-white w-full rounded-[48px] p-8 text-center shadow-2xl animate-in zoom-in">
            <CheckCircle2 size={50} className="text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-black text-slate-800">+10 XP EARNED</h2>
            
            {activeQuiz && (
              <div className="mt-6 bg-slate-50 p-6 rounded-[32px] text-left border">
                <p className="text-[8px] font-black text-[#86cefa] uppercase mb-1">{activeQuiz.category}</p>
                <h4 className="font-bold text-sm text-slate-800 mb-4" dangerouslySetInnerHTML={{ __html: activeQuiz.question }} />
                {!quizStatus ? (
                  <div className="grid grid-cols-1 gap-2">
                    {activeQuiz.options.map((opt, i) => (
                      <button key={i} onClick={() => handleQuizAnswer(opt)} className="p-3 bg-white border rounded-xl text-[10px] font-bold text-slate-600 hover:border-[#86cefa] transition text-left" dangerouslySetInnerHTML={{ __html: opt }} />
                    ))}
                  </div>
                ) : (
                  <div className={`p-3 rounded-xl font-black text-xs text-center ${quizStatus === 'correct' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    {quizStatus === 'correct' ? "CORRECT! +5 XP" : "WRONG ANSWER!"}
                  </div>
                )}
              </div>
            )}
            <button onClick={() => { setIsModalVisible(false); setCurrentPage('search'); setSelectedTrain(null); }} className="w-full bg-[#86cefa] p-5 rounded-2xl text-white font-black text-lg mt-8">Done</button>
          </div>
        </div>
      )}

      {loading && <div className="fixed inset-0 bg-white/40 z-[300] flex items-center justify-center"><div className="w-10 h-10 border-4 border-[#86cefa] border-t-transparent rounded-full animate-spin"></div></div>}
    </div>
  );
}