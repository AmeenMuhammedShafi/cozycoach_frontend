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
  
  // Quiz State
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

  const handlePositionSelection = async (pos) => {
    setLoading(true);
    setBoardedPosition(pos);
    try {
      const qRes = await fetch(`${API_BASE}/verify/quiz?train=${selectedTrain.trainNumber}`);
      const qData = await qRes.json();
      if (qData.question) {
        setCurrentQuiz({ ...qData, position: pos });
        setShowQuiz(true);
      } else {
        submitFinalReport(pos, false);
      }
    } catch (e) { submitFinalReport(pos, false); }
    setLoading(false);
  };

  const submitFinalReport = async (pos, verified) => {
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
    if (val === sorted[0].val) return '#F44336'; // Red
    if (val === sorted[1].val) return '#FFC107'; // Yellow
    return '#4CAF50'; // Green
  };

  if (showSplash) {
    return (
      <div className="fixed inset-0 bg-[#86cefa] flex flex-col items-center justify-center z-[100]">
        <h1 className="text-6xl font-[900] text-white tracking-tighter animate-pulse">CozyCoach</h1>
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
                <input className="w-full font-semibold outline-none border-b border-slate-100 pb-2" placeholder="Source" value={fromStation ? fromStation.name : fromSearch} onChange={(e) => handleSuggest(e.target.value, 'from')} />
              </div>
              <button onClick={() => { const fs = fromStation; setFromStation(toStation); setToStation(fs); }} className="absolute right-5 top-[35%] bg-[#86cefa] w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg active:scale-90 transition"><ArrowRightLeft size={18} /></button>
              <div>
                <p className="text-[11px] text-[#86cefa] font-black tracking-widest mb-1">TO</p>
                <input className="w-full font-semibold outline-none pb-2" placeholder="Destination" value={toStation ? toStation.name : toSearch} onChange={(e) => handleSuggest(e.target.value, 'to')} />
              </div>
            </div>
          </div>

          {suggestions.length > 0 && (
            <div className="bg-white rounded-2xl shadow-lg border overflow-hidden">
              {suggestions.map(s => <div key={s.code} onClick={() => { if (activeInput === 'from') setFromStation(s); else setToStation(s); setSuggestions([]); }} className="p-4 border-b hover:bg-slate-50 cursor-pointer font-medium">{s.name} ({s.code})</div>)}
            </div>
          )}

          <button disabled={!fromStation || !toStation} onClick={handleSearchTrains} className="w-full bg-[#86cefa] p-5 rounded-2xl text-white font-black text-lg shadow-lg active:scale-[0.98] transition disabled:opacity-50">Find Trains</button>

          {/* TRAIN CARDS WITH YOUR SPECIFIC STATUS LOGIC */}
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
                    <h4 className="font-black text-slate-800 text-lg">{t.trainName}</h4>
                    <p className="text-slate-400 font-bold text-sm">#{t.trainNumber} • Departs {t.departureTime}</p>
                    <span className={`inline-block mt-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${t.status === 'running' || t.status === 'in_transit' ? 'bg-green-100 text-green-600' : 'bg-slate-200 text-slate-500'}`}>
                      {t.status || 'Scheduled'}
                    </span>
                  </div>
                  <div className="text-[#86cefa] text-2xl font-black">›</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PAGE 2: POSITION SELECT */}
      {selectedTrain && currentPage === 'search' && (
        <div className="flex flex-col items-center p-8 space-y-6 pt-20 animate-in zoom-in duration-300">
          <p className="text-[#86cefa] font-black tracking-[3px] text-xs uppercase">Select Position</p>
          <h2 className="text-3xl font-[900] text-[#1c1c1c]">Where are you?</h2>
          <div className="w-full space-y-4">
            {[{ id: 'Front', icon: '🚂' }, { id: 'Middle', icon: '🚃' }, { id: 'Rear', icon: '🏁' }].map(p => (
              <button key={p.id} onClick={() => handlePositionSelection(p.id)} className="w-full bg-white p-6 rounded-[24px] shadow-md flex items-center gap-6 border-l-[6px] border-[#86cefa] active:scale-95 transition">
                <div className="w-14 h-14 bg-[#f0f8ff] rounded-full flex items-center justify-center text-2xl">{p.icon}</div>
                <p className="font-black text-xl text-[#1c1c1c]">{p.id}</p>
              </button>
            ))}
          </div>
          <button onClick={() => setSelectedTrain(null)} className="text-slate-400 font-black text-sm uppercase mt-4">Back</button>
        </div>
      )}

      {/* PAGE 3: UPDATED LIVE RESULTS PAGE */}
      {currentPage === 'results' && crowdData && (
        <div className="flex flex-col items-center p-6 pt-10 animate-in slide-in-from-right duration-500">
          <p className="text-[#86cefa] font-black tracking-[3px] text-xs uppercase">Live Status</p>
          <h2 className="text-3xl font-[900] text-[#1c1c1c] mb-6">Coach Density</h2>
          
          <div className="bg-[#eef2f7] py-3 px-6 rounded-full border flex items-center gap-3 mb-10">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <p className="text-sm font-medium text-slate-600">Last Spotted: <span className="font-black">{crowdData.currentStation}</span> • {getTimeAgo(crowdData.updatedAt)}</p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full py-10 px-4 scrollbar-hide">
            {crowdData.levels.map((item, index) => {
              const color = getRankedColor(item.val, crowdData.levels);
              return (
                <React.Fragment key={item.pos}>
                  <div style={{ borderColor: color }} className="min-w-[120px] h-[170px] bg-white rounded-2xl border-[4px] p-3 flex flex-col items-center shadow-lg">
                    <div style={{ backgroundColor: color }} className="w-full h-[65%] rounded-lg flex items-center justify-center shadow-inner relative overflow-hidden">
                       <span className="text-white font-[900] text-2xl z-10">{Math.round(item.val * 100)}%</span>
                    </div>
                    <p className="mt-4 font-black text-[12px] text-slate-600 tracking-widest">{item.pos.toUpperCase()}</p>
                    <div className="flex justify-between w-full mt-auto px-2 pb-1">
                      <div className="w-2 h-2 bg-slate-800 rounded-full" />
                      <div className="w-2 h-2 bg-slate-800 rounded-full" />
                    </div>
                  </div>
                  {index < 2 && <div className="min-w-[15px] h-[8px] bg-slate-300 rounded-full" />}
                </React.Fragment>
              );
            })}
          </div>
          <button onClick={() => { setCurrentPage('search'); setSelectedTrain(null); setCrowdData(null); }} className="w-full bg-[#1c1c1c] p-5 rounded-[24px] text-white font-black mt-10 shadow-xl active:scale-95 transition">FINISH TRIP</button>
        </div>
      )}

      {/* QUIZ MODAL */}
      {showQuiz && currentQuiz && (
        <div className="fixed inset-0 bg-black/60 z-[300] flex items-center justify-center p-6 backdrop-blur-sm">
          <div className="bg-white w-full rounded-[30px] p-8 shadow-2xl animate-in zoom-in duration-300">
            <h3 className="text-xl font-black text-center mb-2">Verification Quiz</h3>
            <p className="text-slate-500 text-center text-sm mb-6">{currentQuiz.question}</p>
            <div className="grid grid-cols-1 gap-3">
              {currentQuiz.options.map(opt => (
                <button key={opt} onClick={() => { setShowQuiz(false); submitFinalReport(currentQuiz.position, opt === currentQuiz.correctAnswer); }} className="w-full p-4 rounded-xl border-2 hover:border-[#86cefa] font-bold transition text-left">{opt}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* XP MODAL */}
      {isModalVisible && (
        <div className="fixed inset-0 bg-black/50 z-[400] flex items-center justify-center p-6 animate-in fade-in">
          <div className="bg-white w-full rounded-[35px] p-10 flex flex-col items-center text-center shadow-2xl">
            <h2 className="text-3xl font-black">SUCCESS!</h2>
            <p className="text-slate-500 font-medium mt-2">Shared status from {boardedPosition}</p>
            <p className="text-6xl font-[900] text-[#ffc107] my-6">10 XP ⭐</p>
            <button onClick={() => setIsModalVisible(false)} className="w-full bg-[#86cefa] p-5 rounded-2xl text-white font-black shadow-lg">AWESOME</button>
          </div>
        </div>
      )}
    </div>
  );
}