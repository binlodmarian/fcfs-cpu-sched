'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Play, RotateCcw, BarChart3, Zap } from 'lucide-react';

// --- Constants ---
const PROCESS_COLORS = [
  '#2563eb', // Blue 600
  '#dc2626', // Red 600
  '#059669', // Emerald 600
  '#d97706', // Amber 600
  '#7c3aed', // Violet 600
  '#db2777', // Pink 600
  '#0891b2', // Cyan 600
  '#ea580c', // Orange 600
  '#4f46e5', // Indigo 600
  '#65a30d', // Lime 600
];

// --- Types ---
type Process = {
  id: number;
  at: number; // Arrival Time
  bt: number; // Burst Time
};

type ProcessResult = Process & {
  ct: number; // Completion Time
  tat: number; // Turnaround Time
  wt: number; // Waiting Time
  startTime: number;
  color: string; // Add color to result for the table
};

type TimelineBlock = {
  type: 'process' | 'idle';
  id?: number;
  start: number;
  end: number;
  duration: number;
  color?: string;
};

export default function FCFSPage() {
  // --- State ---
  const [processes, setProcesses] = useState<Process[]>([
    { id: 1, at: 0, bt: 4 },
    { id: 2, at: 1, bt: 3 },
    { id: 3, at: 2, bt: 1 },
    { id: 4, at: 5, bt: 2 },
  ]);

  const [newAt, setNewAt] = useState<number | ''>(0);
  const [newBt, setNewBt] = useState<number | ''>(1);
  const [generateCount, setGenerateCount] = useState<number | ''>(5);
  const [results, setResults] = useState<ProcessResult[]>([]);
  const [timeline, setTimeline] = useState<TimelineBlock[]>([]);
  const [averages, setAverages] = useState({ avgWt: 0, avgTat: 0, utilization: 0 });
  const [isCalculated, setIsCalculated] = useState(false);

  // --- Handlers ---
  const addProcess = () => {
    if (newAt === '' || newBt === '') return;
    
    const newId = processes.length > 0 ? Math.max(...processes.map(p => p.id)) + 1 : 1;
    setProcesses([...processes, { id: newId, at: Number(newAt), bt: Number(newBt) }]);
    
    // Reset inputs slightly for convenience
    setNewAt(Number(newAt) + 1); 
    setNewBt(1);
    setIsCalculated(false);
  };

  const generateRandomProcesses = () => {
    const count = Number(generateCount);
    if (!count || count <= 0) return;

    const newProcesses: Process[] = [];
    for (let i = 1; i <= count; i++) {
      newProcesses.push({
        id: i,
        at: Math.floor(Math.random() * 15), // Random AT between 0-14
        bt: Math.floor(Math.random() * 10) + 1, // Random BT between 1-10
      });
    }
    
    // Sort roughly by AT to be nice, though calc handles unsorted
    newProcesses.sort((a, b) => a.at - b.at);

    setProcesses(newProcesses);
    setResults([]);
    setTimeline([]);
    setIsCalculated(false);
  };

  const deleteProcess = (id: number) => {
    setProcesses(processes.filter(p => p.id !== id));
    setIsCalculated(false);
  };

  const reset = () => {
    setProcesses([]);
    setResults([]);
    setTimeline([]);
    setIsCalculated(false);
    setNewAt(0);
    setNewBt(1);
  };

  const calculateFCFS = () => {
    if (processes.length === 0) return;

    // 1. Sort processes by Arrival Time (AT)
    const sortedProcesses = [...processes].sort((a, b) => {
      if (a.at === b.at) return a.id - b.id;
      return a.at - b.at;
    });

    let currentTime = 0;
    let totalWt = 0;
    let totalTat = 0;
    let totalBurst = 0;
    
    const calculatedResults: ProcessResult[] = [];
    const timelineData: TimelineBlock[] = [];

    sortedProcesses.forEach((process) => {
      // Assign a consistent color based on ID
      const processColor = PROCESS_COLORS[(process.id - 1) % PROCESS_COLORS.length];

      // Check for Idle Time
      if (currentTime < process.at) {
        timelineData.push({
          type: 'idle',
          start: currentTime,
          end: process.at,
          duration: process.at - currentTime
        });
        currentTime = process.at;
      }

      // Execute Process
      const startTime = currentTime;
      const completionTime = startTime + process.bt;
      const turnAroundTime = completionTime - process.at;
      const waitingTime = turnAroundTime - process.bt;

      // Add to timeline
      timelineData.push({
        type: 'process',
        id: process.id,
        start: startTime,
        end: completionTime,
        duration: process.bt,
        color: processColor
      });

      // Update metrics
      currentTime = completionTime;
      totalWt += waitingTime;
      totalTat += turnAroundTime;
      totalBurst += process.bt;

      calculatedResults.push({
        ...process,
        ct: completionTime,
        tat: turnAroundTime,
        wt: waitingTime,
        startTime: startTime,
        color: processColor
      });
    });

    // Sort results back by ID for the table (optional, but often cleaner for users)
    calculatedResults.sort((a, b) => a.id - b.id);

    setResults(calculatedResults);
    setTimeline(timelineData);
    setAverages({
      avgWt: Number((totalWt / processes.length).toFixed(2)),
      avgTat: Number((totalTat / processes.length).toFixed(2)),
      utilization: Number(((totalBurst / currentTime) * 100).toFixed(2))
    });
    setIsCalculated(true);
  };

  // Auto-calculate on mount or when requested
  useEffect(() => {
    if(processes.length > 0 && !isCalculated) {
      // Optional: Auto-calculate when list changes logic could go here
    }
  }, [processes]);

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12 font-sans text-slate-900">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-extrabold text-slate-800 tracking-tight">
            FCFS Simulator
          </h1>
          <p className="text-slate-500">First-Come, First-Served CPU Scheduling Algorithm</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT COLUMN: Controls & Input */}
          <div className="space-y-6">
            
            {/* Quick Generate Card */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-purple-700">
                <Zap className="w-5 h-5" /> Quick Generate
              </h2>
              <div className="flex gap-4 items-end">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Count</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={generateCount}
                    onChange={(e) => setGenerateCount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none transition"
                    placeholder="5"
                  />
                </div>
                <button
                  onClick={generateRandomProcesses}
                  className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-all shadow-sm active:scale-95"
                >
                  Randomize
                </button>
              </div>
            </div>

            {/* Input Card */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-500" /> Manual Add
              </h2>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Arrival Time</label>
                  <input
                    type="number"
                    min="0"
                    value={newAt}
                    onChange={(e) => setNewAt(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Burst Time</label>
                  <input
                    type="number"
                    min="1"
                    value={newBt}
                    onChange={(e) => setNewBt(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                    placeholder="1"
                  />
                </div>
              </div>
              <button
                onClick={addProcess}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-all shadow-sm active:scale-95"
              >
                Add Process
              </button>
            </div>

            {/* Process List Card */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Queue ({processes.length})</h2>
                <div className="flex gap-2">
                   <button 
                    onClick={reset}
                    title="Reset"
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition"
                  >
                    <RotateCcw size={18} />
                  </button>
                  <button 
                    onClick={calculateFCFS}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-lg font-medium transition flex items-center gap-2 shadow-sm"
                  >
                    <Play size={16} fill="currentColor" /> Simulate
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200 max-h-64 overflow-y-auto">
                <table className="w-full text-sm text-left relative">
                  <thead className="bg-slate-50 text-slate-500 font-medium sticky top-0 shadow-sm z-10">
                    <tr>
                      <th className="px-4 py-2 bg-slate-50">ID</th>
                      <th className="px-4 py-2 bg-slate-50">AT</th>
                      <th className="px-4 py-2 bg-slate-50">BT</th>
                      <th className="px-4 py-2 bg-slate-50 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {processes.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-slate-400 italic">
                          No processes added.
                        </td>
                      </tr>
                    ) : (
                      processes.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50 group">
                          <td className="px-4 py-2 font-medium text-slate-700">P{p.id}</td>
                          <td className="px-4 py-2">{p.at}</td>
                          <td className="px-4 py-2">{p.bt}</td>
                          <td className="px-4 py-2 text-right">
                            <button 
                              onClick={() => deleteProcess(p.id)}
                              className="text-slate-300 hover:text-red-500 transition group-hover:visible"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Results & Charts */}
          <div className="lg:col-span-2 space-y-6">
            
            {isCalculated && results.length > 0 ? (
              <>
                {/* Gantt Chart Section */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                  <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-purple-500" /> Gantt Chart
                  </h2>
                  
                  {/* Timeline Container */}
                  <div className="relative mb-10 pt-2 px-2">
                    {/* The Bar */}
                    <div className="flex w-full h-16 rounded-xl overflow-hidden border-2 border-slate-100 shadow-inner bg-slate-50">
                      {timeline.map((block, i) => (
                        <div
                          key={i}
                          style={{ 
                            width: `${(block.duration / timeline[timeline.length - 1].end) * 100}%`,
                            backgroundColor: block.type === 'process' ? block.color : 'transparent'
                          }}
                          className={`h-full flex items-center justify-center text-sm font-bold transition-all relative group border-r-2 border-white last:border-0 ${
                            block.type === 'idle' 
                              ? 'bg-stripes-gray text-slate-400' 
                              : 'text-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.3)]'
                          }`}
                        >
                           <span className="truncate px-1 drop-shadow-md">
                             {block.type === 'process' ? `P${block.id}` : 'Idle'}
                           </span>
                           
                           {/* Tooltip */}
                           <div className="absolute bottom-full mb-2 hidden group-hover:block bg-slate-800 text-white text-xs p-2 rounded whitespace-nowrap z-20 shadow-xl pointer-events-none">
                             <div className="font-semibold mb-1">
                               {block.type === 'process' ? `Process ${block.id}` : 'CPU Idle'}
                             </div>
                             <div>Start: {block.start}</div>
                             <div>End: {block.end}</div>
                             <div>Duration: {block.duration}</div>
                           </div>
                        </div>
                      ))}
                    </div>

                    {/* Timeline Numbers - Absolute Positioned */}
                    <div className="absolute top-full w-full h-8 mt-2 text-xs text-slate-400 font-mono font-medium">
                      {/* 0 Marker */}
                      <span className="absolute left-0 -translate-x-1/2 flex flex-col items-center">
                        <span className="h-2 w-px bg-slate-300 mb-1"></span>
                        0
                      </span>
                      
                      {/* End Markers for each block */}
                      {timeline.map((block, i) => {
                        const cumDuration = timeline.slice(0, i + 1).reduce((acc, curr) => acc + curr.duration, 0);
                        const totalDuration = timeline[timeline.length - 1].end;
                        const leftPos = (cumDuration / totalDuration) * 100;
                        
                        return (
                          <span 
                            key={i} 
                            className="absolute -translate-x-1/2 flex flex-col items-center transition-all duration-500 z-10"
                            style={{ left: `${leftPos}%` }}
                          >
                            <span className="h-2 w-px bg-slate-300 mb-1"></span>
                            {block.end}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Metrics Table */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <h2 className="text-lg font-semibold mb-4">Detailed Results</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                          <th className="p-3">Process ID</th>
                          <th className="p-3">Arrival (AT)</th>
                          <th className="p-3">Burst (BT)</th>
                          <th className="p-3 font-semibold text-blue-600 bg-blue-50">Completion (CT)</th>
                          <th className="p-3 font-semibold text-purple-600 bg-purple-50">Turnaround (TAT)</th>
                          <th className="p-3 font-semibold text-amber-600 bg-amber-50">Waiting (WT)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {results.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="p-3 font-medium flex items-center gap-2">
                              <span 
                                className="w-3 h-3 rounded-full shadow-sm" 
                                style={{ backgroundColor: r.color }}
                              ></span>
                              P{r.id}
                            </td>
                            <td className="p-3 text-slate-500">{r.at}</td>
                            <td className="p-3 text-slate-500">{r.bt}</td>
                            <td className="p-3 font-medium text-blue-700 bg-blue-50/30">{r.ct}</td>
                            <td className="p-3 font-medium text-purple-700 bg-purple-50/30">{r.tat}</td>
                            <td className="p-3 font-medium text-amber-700 bg-amber-50/30">{r.wt}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Averages Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 text-center">
                    <div className="text-slate-500 text-xs uppercase font-bold tracking-wider mb-1">Avg Turnaround</div>
                    <div className="text-2xl font-bold text-slate-800">{averages.avgTat}</div>
                    <div className="text-xs text-slate-400 mt-1">Time Units</div>
                  </div>
                  <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 text-center">
                    <div className="text-slate-500 text-xs uppercase font-bold tracking-wider mb-1">Avg Waiting</div>
                    <div className="text-2xl font-bold text-slate-800">{averages.avgWt}</div>
                    <div className="text-xs text-slate-400 mt-1">Time Units</div>
                  </div>
                  <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 text-center">
                    <div className="text-slate-500 text-xs uppercase font-bold tracking-wider mb-1">CPU Utilization</div>
                    <div className="text-2xl font-bold text-slate-800">{averages.utilization}%</div>
                    <div className="text-xs text-slate-400 mt-1">Efficiency</div>
                  </div>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center text-slate-400">
                <BarChart3 className="w-12 h-12 mb-4 opacity-20" />
                <p className="text-lg font-medium">Ready to Simulate</p>
                <p className="text-sm">Add processes and click "Simulate" to see the Gantt chart and metrics.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <style>{`
        .bg-stripes-gray {
          background-image: linear-gradient(45deg, #f1f5f9 25%, #e2e8f0 25%, #e2e8f0 50%, #f1f5f9 50%, #f1f5f9 75%, #e2e8f0 75%, #e2e8f0 100%);
          background-size: 20px 20px;
        }
      `}</style>
    </div>
  );
}