import React, { useState, useEffect } from 'react';
import { Settings, Train, MapPin, Save, AlertCircle, Clock, Plus, Minus, RefreshCcw } from 'lucide-react';

const API_BASE = "https://cozycoach-backend-xs4b.onrender.com";

export default function AdminDashboard() {
  const [message, setMessage] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);
  
  // States for Station Management
  const [stationCode, setStationCode] = useState("");
  const [skeleton, setSkeleton] = useState({ f: 0.33, m: 0.34, r: 0.33 });

  // States for Train Management
  const [trainNum, setTrainNum] = useState("");
  const [status, setStatus] = useState("running");
  const [delay, setDelay] = useState(0);

  // Helper to show temporary alerts
  const showAlert = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 4000);
  };

  // API: Update Skeleton
  const updateSkeleton = async () => {
    if (!stationCode) return showAlert("Enter Station Code", "error");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/station/skeleton`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: stationCode, ...skeleton })
      });
      const data = await res.json();
      showAlert(data.msg || "Skeleton Saved!");
    } catch (e) { showAlert("Network Error", "error"); }
    setLoading(false);
  };

  // API: Update Train State & Delay
  const updateTrainStateAndDelay = async () => {
    if (!trainNum) return showAlert("Enter Train Number", "error");
    setLoading(true);
    try {
      // Update Status
      const resStatus = await fetch(`${API_BASE}/admin/train/state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trainNumber: trainNum, status })
      });

      // Update Delay
      const resDelay = await fetch(`${API_BASE}/admin/train/delay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trainNumber: trainNum, delayMinutes: delay })
      });

      if (resStatus.ok && resDelay.ok) {
        showAlert(`Train ${trainNum} updated: ${status.toUpperCase()} (+${delay}m)`);
      }
    } catch (e) { showAlert("Update failed", "error"); }
    setLoading(false);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 md:p-12 bg-[#f8fafc] min-h-screen font-sans text-slate-900">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div className="flex items-center gap-4">
          <div className="bg-slate-900 p-4 rounded-[24px] text-white shadow-xl shadow-slate-200">
            <Settings size={32} />
          </div>
          <div>
            <h1 className="text-4xl font-[900] tracking-tighter">Control Center</h1>
            <p className="text-slate-400 font-bold text-sm">Managing Kerala General Express</p>
          </div>
        </div>
        
        {message.text && (
          <div className={`px-6 py-4 rounded-2xl font-black text-sm flex items-center gap-3 animate-in fade-in slide-in-from-top-4 ${
            message.type === 'error' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'
          }`}>
            <AlertCircle size={18} /> {message.text}
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-10">
        
        {/* SECTION 1: STATION SKELETONS */}
        <div className="space-y-8">
          <div className="bg-white p-8 md:p-10 rounded-[48px] shadow-sm border border-slate-100">
            <h2 className="text-2xl font-[900] mb-8 flex items-center gap-3">
              <MapPin size={24} className="text-[#86cefa]" /> Station Skeletons
            </h2>
            
            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 ml-2">Station Code</label>
                <input 
                  className="w-full p-5 bg-slate-50 rounded-3xl font-black text-xl mt-2 outline-none border-2 border-transparent focus:border-[#86cefa] transition uppercase" 
                  placeholder="e.g. ERS"
                  value={stationCode}
                  onChange={(e) => setStationCode(e.target.value)}
                />
              </div>

              <div className="space-y-8 pt-4">
                {['f', 'm', 'r'].map(pos => (
                  <div key={pos}>
                    <div className="flex justify-between items-end mb-4 px-2">
                      <span className="font-black uppercase text-xs text-slate-500">
                        {pos === 'f' ? 'Front Coach' : pos === 'm' ? 'Middle Coach' : 'Rear Coach'}
                      </span>
                      <span className="text-2xl font-black text-[#86cefa]">{Math.round(skeleton[pos] * 100)}%</span>
                    </div>
                    <input 
                      type="range" min="0" max="1" step="0.05"
                      className="w-full h-3 bg-slate-100 rounded-full appearance-none cursor-pointer accent-[#86cefa]"
                      value={skeleton[pos]}
                      onChange={(e) => setSkeleton({...skeleton, [pos]: parseFloat(e.target.value)})}
                    />
                  </div>
                ))}
              </div>

              <button 
                onClick={updateSkeleton}
                disabled={loading}
                className="w-full bg-[#86cefa] text-white p-6 rounded-3xl font-[900] text-lg mt-6 shadow-lg shadow-blue-100 hover:scale-[1.02] active:scale-95 transition disabled:opacity-50"
              >
                {loading ? "SAVING..." : "UPDATE SKELETON"}
              </button>
            </div>
          </div>
        </div>

        {/* SECTION 2: TRAIN STATE & DELAY */}
        <div className="space-y-8">
          <div className="bg-slate-900 p-8 md:p-10 rounded-[48px] shadow-2xl text-white">
            <h2 className="text-2xl font-[900] mb-8 flex items-center gap-3">
              <RefreshCcw size={24} className="text-orange-400" /> Live Train Control
            </h2>

            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 ml-2">Train Number</label>
                <input 
                  className="w-full p-5 bg-white/5 rounded-3xl font-black text-2xl mt-2 outline-none border-2 border-transparent focus:border-orange-400 transition text-white" 
                  placeholder="e.g. 16302"
                  value={trainNum}
                  onChange={(e) => setTrainNum(e.target.value)}
                />
              </div>

              {/* DELAY CONTROLLER */}
              <div className="py-4">
                <label className="text-[10px] font-black uppercase text-slate-500 ml-2">Current Delay (Minutes)</label>
                <div className="flex items-center justify-between bg-white/5 p-4 rounded-[32px] mt-2 border border-white/5">
                  <button onClick={() => setDelay(d => Math.max(0, d - 5))} className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center hover:bg-white/20 transition">
                    <Minus size={24} />
                  </button>
                  <div className="text-center">
                    <span className="text-5xl font-[900] text-orange-400">{delay}</span>
                  </div>
                  <button onClick={() => setDelay(d => d + 5)} className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center hover:bg-white/20 transition">
                    <Plus size={24} />
                  </button>
                </div>
              </div>

              {/* STATE SELECTOR */}
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 ml-2">Operating State</label>
                <div className="grid grid-cols-3 gap-3 mt-2">
                  {['scheduled', 'running', 'completed'].map(s => (
                    <button 
                      key={s}
                      onClick={() => setStatus(s)}
                      className={`py-4 rounded-2xl text-[10px] font-black uppercase transition border-2 ${
                        status === s ? 'bg-orange-400 border-orange-400 text-slate-900' : 'bg-transparent border-white/10 text-slate-400'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                onClick={updateTrainStateAndDelay}
                disabled={loading}
                className="w-full bg-white text-slate-900 p-6 rounded-3xl font-[900] text-lg mt-6 shadow-xl hover:bg-orange-50 active:scale-95 transition disabled:opacity-50"
              >
                {loading ? "PROCESSING..." : "PUSH LIVE UPDATES"}
              </button>
              
              <p className="text-[10px] text-slate-500 font-bold text-center px-6 leading-relaxed">
                Pushing updates will instantly adjust user search results and the live crowd calculation logic for the selected train.
              </p>
            </div>
          </div>

          {/* QUICK REFERENCE CARD */}
          <div className="bg-orange-50 p-8 rounded-[40px] border border-orange-100">
            <h3 className="font-[900] text-orange-800 mb-2 flex items-center gap-2 italic">
              <Clock size={16} /> Pro-Tip
            </h3>
            <p className="text-xs font-bold text-orange-600/80 leading-relaxed">
              If a train is stuck at a station for cleaning or signaling, increase the <b>Delay</b> but keep the state as <b>Running</b>. This allows passengers to continue reporting crowd density while they wait.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}