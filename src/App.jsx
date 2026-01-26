import React, { useState, useEffect } from 'react';
import { ArrowRightLeft } from 'lucide-react';

const API_BASE = "https://cozycoach-backend-xs4b.onrender.com";

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [currentPage, setCurrentPage] = useState('search');
  const [fromSearch, setFromSearch] = useState('');
  const [toSearch, setToSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [activeInput, setActiveInput] = useState(null);
  const [fromStation, setFromStation] = useState(null);
  const [toStation, setToStation] = useState(null);
  const [trainResults, setTrainResults] = useState([]);
  const [selectedTrain, setSelectedTrain] = useState(null);
  const [crowdData, setCrowdData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [boardedPosition, setBoardedPosition] = useState('');
  
  // NEW: Quiz State
  const [showQuiz, setShowQuiz] = useState(false);
  const [currentQuiz, setCurrentQuiz] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  const getTimeAgo = (dateString) => {
    if (!dateString) return "Just now";
    const now = new Date();
    const updated = new Date(dateString);
    const diffInMins = Math.floor((now - updated) / 60000);
    if (diffInMins < 1) return "Just now";
    if (diffInMins >= 60) return `${Math.floor(diffInMins / 60)}h ago`;
    return `${diffInMins}m ago`;
  };

  const handleSuggest = async (text, type) => {
    setActiveInput(type);
    if (type === 'from') setFromSearch(text); else setToSearch(text);
    if (text.length < 2) { setSuggestions([]); return; }
    try {
      const res = await fetch(`${API_BASE}/suggest?q=${text}`);
      const data = await res.json();
      setSuggestions(data);
    } catch (e) { console.error(e); }
  };

  const handleSearchTrains = async () => {
    if (!fromStation || !toStation) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/search?from=${fromStation.code}&to=${toStation.code}`);
      const data = await res.json();
      setTrainResults(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const refreshCrowdData = async (trainNo) => {
    try {
      const cRes = await fetch(`${API_BASE}/crowd/${trainNo}`);
      const cData = await cRes.json();
      setCrowdData({
        currentStation: cData.lastStation || "Departed",
        updatedAt: cData.updatedAt,
        levels: [
          { pos: 'Front', val: cData.crowdLevel?.f || 0.33 },
          { pos: 'Middle', val: cData.crowdLevel?.m || 0.34 },
          { pos: 'Rear', val: cData.crowdLevel?.r || 0.33 }
        ]
      });
    } catch (e) { console.error(e); }
  };

  // --- REVISED REPORT LOGIC WITH QUIZ ---
  const handlePositionSelection = async (pos) => {
    setLoading(true);
    setBoardedPosition(pos);
    try {
      // 1. Fetch a verification quiz from backend
      const qRes = await fetch(`${API_BASE}/verify/quiz?train=${selectedTrain.trainNumber}`);
      const qData = await qRes.json();
      
      if (qData.question) {
        setCurrentQuiz({ ...qData, position: pos });
        setShowQuiz(true);
      } else {
        // Fallback if no quiz available
        completeReport(pos, false);
      }
    } catch (e) { 
      completeReport(pos, false); 
    }
    setLoading(false);
  };

  const handleQuizAnswer = async (answer) => {
    const isCorrect = answer === currentQuiz.correctAnswer;
    setShowQuiz(false);
    completeReport(currentQuiz.position, isCorrect);
  };

  const completeReport = async (pos, verified) => {
    setLoading(true);
    try {
      await fetch(`${API_BASE}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trainnumber: selectedTrain.trainNumber,
          from: fromStation.code,
          to: toStation.code,
          position: pos.toLowerCase(),
          isVerified: verified
        })
      });
      await refreshCrowdData(selectedTrain.trainNumber);
      setIsModalVisible(true);
      setCurrentPage('results');
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const getRankedColor = (val, allLevels) => {
    const sorted = [...allLevels].sort((a, b) => b.val - a.val);
    if (val === sorted[0].val) return '#F44336'; // Red (Busiest)
    if (val === sorted[1].val) return '#FFC107'; // Yellow
    return '#4CAF50'; // Green (Coldest)
  };

  if (showSplash) {
    return (
      <div className="fixed inset-0 bg-[#86cefa] flex flex-col items-center justify-center animate-pulse z-[100]">
        <h1 className="text-6xl font-[900] text-white tracking-tighter">CozyCoach</h1>
        <p className="text-white mt-4 font-bold uppercase tracking-widest text-sm opacity-80">Live Train Density</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#f0f4f8] font-sans relative pb-10 shadow-2xl">
      {loading && (
        <div className="fixed inset-0 bg-white/60 backdrop-blur-sm z-[99] flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-[#86cefa] border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}

      {/* PAGE 1: SEARCH */}
      {currentPage === 'search' && !selectedTrain && (
        <div className="p-6 space-y-6">
          <h1 className="text-4xl font-[900] text-[#1c1c1c] mt-4">CozyCoach</h1>
          <div className="bg-white rounded-[20px] p-5 shadow-xl relative">
            <div className="space-y-4">
              <div>
                <p className="text-[11px] text-[#86cefa] font-black tracking-widest mb-1">FROM</p>
                <div className="flex items-center border-b border-[#f0f4f8] pb-2">
                  <span className="mr-3">📍</span>
                  <input
                    className="flex-1 font-semibold outline-none"
                    placeholder="Source Station"
                    value={fromStation ? fromStation.name : fromSearch}
                    onChange={(e) => handleSuggest(e.target.value, 'from')}
                  />
                </div>
              </div>
              <button 
                onClick={() => {
                    const tempS = fromStation; setFromStation(toStation); setToStation(tempS);
                    const tempT = fromSearch; setFromSearch(toSearch); setToSearch(tempT);
                }}
                className="absolute right-5 top-[40%] bg-[#86cefa] w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg active:scale-90 transition"
              >
                <ArrowRightLeft size={18} />
              </button>
              <div>
                <p className="text-[11px] text-[#86cefa] font-black tracking-widest mb-1">TO</p>
                <div className="flex items-center pb-2">
                  <span className="mr-3">➡️</span>
                  <input
                    className="flex-1 font-semibold outline-none"
                    placeholder="Destination"
                    value={toStation ? toStation.name : toSearch}
                    onChange={(e) => handleSuggest(e.target.value, 'to')}
                  />
                </div>
              </div>
            </div>
          </div>

          {suggestions.length > 0 && (
            <div className="bg-white rounded-2xl shadow-lg border overflow-hidden">
              {suggestions.map(s => (
                <div 
                  key={s.code} 
                  onClick={() => {
                    if (activeInput === 'from') setFromStation(s); else setToStation(s);
                    setSuggestions([]);
                  }}
                  className="p-4 border-b last:border-0 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  {s.name} ({s.code})
                </div>
              ))}
            </div>
          )}

          <button 
            disabled={!fromStation || !toStation}
            onClick={handleSearchTrains}
            className="w-full bg-[#86cefa] p-5 rounded-2xl text-white font-black text-lg shadow-lg active:scale-[0.98] transition disabled:opacity-50"
          >
            Find Trains
          </button>

          <div className="space-y-3">
            {trainResults.map(t => (
              <div 
                key={t.trainNumber} 
                onClick={() => setSelectedTrain(t)}
                className="bg-white p-5 rounded-2xl flex justify-between items-center shadow-md border border-white hover:border-[#86cefa] transition cursor-pointer group"
              >
                <div>
                  <h3 className="font-bold text-lg">{t.trainName}</h3>
                  <p className="text-slate-400 text-sm font-semibold">#{t.trainNumber} • Departs {t.departureTime}</p>
                </div>
                <div className="text-2xl text-[#86cefa] group-hover:translate-x-1 transition-transform">›</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PAGE 2: POSITION SELECT */}
      {selectedTrain && currentPage === 'search' && (
        <div className="flex flex-col items-center justify-center p-8 space-y-6 pt-20 animate-in zoom-in duration-300">
          <p className="text-[#86cefa] font-black tracking-[3px] text-xs">SELECT POSITION</p>
          <h2 className="text-3xl font-[900] text-[#1c1c1c]">Where are you?</h2>
          <div className="w-full space-y-4">
            {[
              { id: 'Front', icon: '🚂', sub: 'Engine Side' },
              { id: 'Middle', icon: '🚃', sub: 'Center' },
              { id: 'Rear', icon: '🏁', sub: 'Tail Side' }
            ].map(p => (
              <button 
                key={p.id} 
                onClick={() => handlePositionSelection(p.id)}
                className="w-full bg-white p-6 rounded-[24px] shadow-md flex items-center gap-6 border-l-[6px] border-[#86cefa] active:scale-95 transition text-left"
              >
                <div className="w-14 h-14 bg-[#f0f8ff] rounded-full flex items-center justify-center text-2xl">{p.icon}</div>
                <div>
                  <p className="font-black text-xl text-[#1c1c1c]">{p.id}</p>
                  <p className="text-xs text-slate-400 font-bold uppercase">{p.sub}</p>
                </div>
              </button>
            ))}
          </div>
          <button onClick={() => setSelectedTrain(null)} className="text-slate-400 font-black text-sm uppercase mt-4">Back</button>
        </div>
      )}

      {/* PAGE 3: LIVE RESULTS */}
      {currentPage === 'results' && crowdData && (
        <div className="flex flex-col items-center p-6 pt-10 animate-in slide-in-from-right duration-500">
          <p className="text-[#86cefa] font-black tracking-[3px] text-xs">LIVE STATUS</p>
          <h2 className="text-3xl font-[900] text-[#1c1c1c] mb-6">Coach Density</h2>

          <div className="bg-[#eef2f7] py-3 px-6 rounded-full border border-[#d1dae3] flex items-center gap-3 mb-10">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <p className="text-sm font-medium text-slate-600">
              Last Spotted: <span className="font-black text-slate-900">{crowdData.currentStation}</span>
              <span className="text-[#86cefa] ml-2"> • {getTimeAgo(crowdData.updatedAt)}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full py-10 px-4 scrollbar-hide">
            {crowdData.levels.map((item, index) => {
              const color = getRankedColor(item.val, crowdData.levels);
              return (
                <React.Fragment key={item.pos}>
                  <div 
                    style={{ borderColor: color }}
                    className="min-w-[120px] h-[170px] bg-white rounded-2xl border-[4px] p-3 flex flex-col items-center shadow-lg"
                  >
                    <div 
                      style={{ backgroundColor: color }}
                      className="w-full h-[60%] rounded-lg flex items-center justify-center shadow-inner"
                    >
                      <span className="text-white font-[900] text-2xl">{Math.round(item.val * 100)}%</span>
                    </div>
                    <p className="mt-4 font-black text-[12px] text-slate-600 tracking-widest">{item.pos.toUpperCase()}</p>
                    <div className="flex justify-between w-full mt-4 px-2">
                        <div className="w-2 h-2 bg-slate-800 rounded-full" />
                        <div className="w-2 h-2 bg-slate-800 rounded-full" />
                    </div>
                  </div>
                  {index < 2 && <div className="min-w-[15px] h-[6px] bg-slate-300 rounded-full" />}
                </React.Fragment>
              );
            })}
          </div>

          <button 
            onClick={() => { setCurrentPage('search'); setSelectedTrain(null); setCrowdData(null); }}
            className="w-full bg-[#1c1c1c] p-5 rounded-[20px] text-white font-black mt-10 shadow-xl active:scale-95 transition"
          >
            FINISH TRIP
          </button>
        </div>
      )}

      {/* MODAL: VERIFICATION QUIZ */}
      {showQuiz && currentQuiz && (
        <div className="fixed inset-0 bg-black/60 z-[300] flex items-center justify-center p-6 backdrop-blur-sm">
          <div className="bg-white w-full rounded-[30px] p-8 shadow-2xl animate-in zoom-in duration-300">
            <div className="w-16 h-16 bg-[#86cefa]/20 rounded-full flex items-center justify-center mb-4 mx-auto">
              <span className="text-2xl">🛡️</span>
            </div>
            <h3 className="text-xl font-black text-center mb-2">Verification Quiz</h3>
            <p className="text-slate-500 text-center text-sm mb-6">{currentQuiz.question}</p>
            <div className="grid grid-cols-1 gap-3">
              {currentQuiz.options.map(opt => (
                <button
                  key={opt}
                  onClick={() => handleQuizAnswer(opt)}
                  className="w-full p-4 rounded-xl border-2 border-slate-100 hover:border-[#86cefa] hover:bg-[#86cefa]/5 font-bold transition text-left"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: XP SUCCESS */}
      {isModalVisible && (
        <div className="fixed inset-0 bg-black/50 z-[400] flex items-center justify-center p-6 animate-in fade-in">
          <div className="bg-white w-full rounded-[35px] p-10 flex flex-col items-center text-center animate-in zoom-in shadow-2xl">
            <h2 className="text-3xl font-black">SUCCESS!</h2>
            <p className="text-slate-500 font-medium mt-2">Shared status from {boardedPosition}</p>
            <p className="text-6xl font-[900] text-[#ffc107] my-6">10 XP ⭐</p>
            <button 
              onClick={() => setIsModalVisible(false)}
              className="w-full bg-[#86cefa] p-5 rounded-2xl text-white font-black shadow-lg active:scale-95 transition"
            >
              AWESOME
            </button>
          </div>
        </div>
      )}
    </div>
  );
}