import React, { useState, useEffect } from 'react';
import { 
  MapPin, ArrowRightLeft, Trophy, CheckCircle2, Zap 
} from 'lucide-react';

const API_BASE = "https://cozycoach-backend-xs4b.onrender.com";

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [currentPage, setCurrentPage] = useState('search');
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const [deviceId, setDeviceId] = useState(null);
  const [userStats, setUserStats] = useState({ xp: 0, streak: 0, tickets: 0 });
  const [timeLeft, setTimeLeft] = useState("");

  const [fromSearch, setFromSearch] = useState('');
  const [toSearch, setToSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [activeInput, setActiveInput] = useState(null);
  const [fromStation, setFromStation] = useState(null);
  const [toStation, setToStation] = useState(null);
  const [trainResults, setTrainResults] = useState([]);
  const [selectedTrain, setSelectedTrain] = useState(null);
  const [crowdData, setCrowdData] = useState(null);

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizStatus, setQuizStatus] = useState(null);
  const [showQuizSection, setShowQuizSection] = useState(false);

  useEffect(() => {
    let id = localStorage.getItem('cozy_id') || crypto.randomUUID();
    localStorage.setItem('cozy_id', id);
    setDeviceId(id);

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

  const getRankedColor = (pos) => {
    if (!crowdData) return '#86cefa';
    const levels = [
      { pos: 'Front', val: crowdData.crowdLevel?.f || 0 },
      { pos: 'Middle', val: crowdData.crowdLevel?.m || 0 },
      { pos: 'Rear', val: crowdData.crowdLevel?.r || 0 }
    ];
    const sorted = [...levels].sort((a, b) => b.val - a.val);
    if (pos === sorted[0].pos) return '#F44336'; 
    if (pos === sorted[1].pos) return '#FFC107'; 
    return '#4CAF50'; 
  };

  const handleReport = async (pos) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId,
          trainnumber: selectedTrain.trainNumber,
          position: pos.toLowerCase(),
          isVerified: true
        })
      });
      const data = await res.json();
      
      const crowdRes = await fetch(`${API_BASE}/crowd/${selectedTrain.trainNumber}`);
      const cData = await crowdRes.json();
      setCrowdData(cData);
      
      if (data.user) setUserStats(data.user);
      setIsModalVisible(true);
      setCurrentPage('results');
    } catch (e) { alert("Reporting failed. Train might be inactive."); }
    setLoading(false);
  };

  const startQuizFlow = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/quiz/get?deviceId=${deviceId}`);
      const data = await res.json();
      setActiveQuiz(data);
      setShowQuizSection(true);
    } catch (e) { console.log("Quiz offline"); }
    setLoading(false);
  };

  const handleQuizAnswer = async (ans) => {
    const res = await fetch(`${API_BASE}/quiz/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId, selectedAnswer: ans })
    });
    const data = await res.json();
    setQuizStatus(data.correct ? 'correct' : 'wrong');
    if (data.correct) setUserStats(prev => ({ ...prev, xp: prev.xp + 10 }));
  };

  if (showSplash) return <div className="fixed inset-0 bg-[#86cefa] flex items-center justify-center text-white text-5xl font-black animate-pulse">CozyCoach</div>;

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#f8fafc] pb-10 shadow-2xl font-sans overflow-x-hidden">
      
      {/* HEADER */}
      <div className="p-6 bg-white/80 backdrop-blur-md flex justify-between items-center sticky top-0 z-50 border-b">
        <h1 className="text-2xl font-black tracking-tighter text-slate-800">CozyCoach</h1>
        <div className="flex gap-2 text-[10px] font-black uppercase">
          <div className="bg-slate-100 px-3 py-1 rounded-full border flex items-center gap-1">
             <span className="text-slate-400">XP</span>
             <span className="text-slate-800 font-black">{userStats.xp}</span>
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
              <div className="mt-4 bg-slate-50 rounded-xl overflow-hidden border">
                {suggestions.map(s => (
                  <div key={s.code} onClick={() => { activeInput === 'from' ? setFromStation(s) : setToStation(s); setSuggestions([]); }} className="p-3 border-b last:border-0 font-bold text-xs text-slate-600 cursor-pointer">{s.name}</div>
                ))}
              </div>
            )}
            <button onClick={handleSearch} className="w-full bg-[#86cefa] text-white p-5 rounded-2xl font-black mt-6 shadow-lg active:scale-95 transition">Find Trains</button>
          </div>

          <div className="space-y-3">
            {trainResults.map(t => (
              <div key={t.trainNumber} onClick={() => (t.status !== 'scheduled' && t.status !== 'completed') ? setSelectedTrain(t) : alert("Train not active")} 
                className={`p-5 rounded-3xl border transition cursor-pointer ${(t.status !== 'scheduled' && t.status !== 'completed') ? 'bg-white border-white shadow-sm' : 'bg-slate-100 opacity-60'}`}>
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-black text-slate-800">{t.trainName}</h4>
                    <p className="text-[10px] font-bold text-slate-400 mt-1">#{t.trainNumber} • Departs {t.departureTime}</p>
                  </div>
                  <div className={`text-[8px] font-black px-2 py-1 rounded uppercase ${t.status === 'running' ? 'bg-green-100 text-green-600' : 'bg-slate-200 text-slate-500'}`}>{t.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COACH SELECTOR (Directly triggers results + XP) */}
      {selectedTrain && currentPage === 'search' && (
        <div className="p-8 text-center pt-20 animate-in zoom-in-95">
          <p className="text-[#86cefa] font-black tracking-widest text-[10px] mb-2">EARN XP & WIN PRIZES</p>
          <h2 className="text-3xl font-black text-slate-800 mb-10 leading-tight">Choose your <br/> location</h2>
          <div className="space-y-4">
            {['Front', 'Middle', 'Rear'].map(p => (
              <button key={p} onClick={() => handleReport(p)} className="w-full bg-white p-7 rounded-[30px] shadow-xl font-black text-xl border-l-[12px] border-[#86cefa] active:scale-95 transition">
                {p}
              </button>
            ))}
          </div>
          <button onClick={() => setSelectedTrain(null)} className="mt-10 text-slate-400 font-bold uppercase text-[10px]">Back</button>
        </div>
      )}

      {/* LIVE RESULTS PAGE */}
      {currentPage === 'results' && (
        <div className="p-6 text-center pt-12 animate-in slide-in-from-right duration-500">
          <h2 className="text-3xl font-black text-slate-800 mb-8 tracking-tighter">Current Live Density</h2>
          <div className="flex gap-4 overflow-x-auto pb-10 no-scrollbar px-2">
            {['Front', 'Middle', 'Rear'].map(pos => {
              const color = getRankedColor(pos);
              return (
                <div key={pos} style={{ borderColor: color }} className="min-w-[140px] h-[200px] bg-white rounded-[40px] border-[6px] p-5 flex flex-col items-center shadow-xl">
                  <div style={{ backgroundColor: color }} className="w-full h-3/4 rounded-[30px] flex items-center justify-center font-black text-4xl text-white">
                    {pos[0]}
                  </div>
                  <span className="mt-4 font-black text-[10px] text-slate-400 uppercase">{pos}</span>
                </div>
              );
            })}
          </div>
          <button onClick={() => { setCurrentPage('search'); setSelectedTrain(null); setCrowdData(null); }} className="w-full bg-slate-900 p-5 rounded-2xl text-white font-black">Finish Trip</button>
        </div>
      )}

      {/* SUCCESS MODAL WITH QUIZ UPSELL */}
      {isModalVisible && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-6 backdrop-blur-md">
          <div className="bg-white w-full rounded-[48px] p-8 text-center shadow-2xl animate-in zoom-in">
            {!showQuizSection ? (
              <>
                <CheckCircle2 size={60} className="text-green-500 mx-auto mb-4" />
                <h2 className="text-3xl font-black text-slate-800 tracking-tighter">+10 XP EARNED</h2>
                <p className="text-slate-400 font-bold text-sm mt-2">Your report helps everyone!</p>
                
                <div className="mt-10 p-6 bg-orange-50 rounded-[32px] border-2 border-dashed border-orange-200">
                   <Zap className="text-orange-500 mx-auto mb-2" />
                   <h3 className="font-black text-orange-600">WANT TO DOUBLE IT?</h3>
                   <button onClick={startQuizFlow} className="text-[#86cefa] font-black text-sm underline decoration-2 underline-offset-4 mt-2 block w-full">Take a 30 sec quiz to win +10 XP extra</button>
                </div>

                <button onClick={() => setIsModalVisible(false)} className="w-full bg-[#f1f5f9] p-5 rounded-2xl text-slate-400 font-black mt-6">Maybe later</button>
              </>
            ) : (
              <div className="text-left">
                <p className="text-[10px] font-black text-[#86cefa] uppercase mb-1">{activeQuiz?.category}</p>
                <h4 className="font-bold text-lg text-slate-800 mb-6" dangerouslySetInnerHTML={{ __html: activeQuiz?.question }} />
                
                {!quizStatus ? (
                  <div className="space-y-3">
                    {activeQuiz?.options.map((opt, i) => (
                      <button key={i} onClick={() => handleQuizAnswer(opt)} className="w-full p-4 bg-white border-2 rounded-2xl font-bold text-slate-600 hover:border-[#86cefa] text-left transition" dangerouslySetInnerHTML={{ __html: opt }} />
                    ))}
                  </div>
                ) : (
                  <div className={`p-6 rounded-2xl font-black text-center ${quizStatus === 'correct' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    {quizStatus === 'correct' ? "🎉 CORRECT! +10 XP ADDED" : "Oops! Incorrect answer."}
                    <button onClick={() => setIsModalVisible(false)} className="w-full bg-slate-900 text-white p-4 rounded-xl mt-6">Close</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {loading && <div className="fixed inset-0 bg-white/40 z-[300] flex items-center justify-center"><div className="w-10 h-10 border-4 border-[#86cefa] border-t-transparent rounded-full animate-spin"></div></div>}
    </div>
  );
}