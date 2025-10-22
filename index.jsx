import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Settings, Plus, Trash2, Zap, X, ChevronsLeft, ChevronsRight } from 'lucide-react';

// Firebase Imports - These would be configured in a real project
// For this example, we'll simulate the data persistence
// To make this fully persistent, you would uncomment and configure Firebase
/*
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, onSnapshot, collection, addDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { getAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
*/

// Mock Firebase config for demonstration purposes
const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};

// Main App Component
const App = () => {
    // --- STATE MANAGEMENT ---

    // Timer State
    const [mode, setMode] = useState('work'); // 'work', 'shortBreak', 'longBreak'
    const [pomodoros, setPomodoros] = useState(0);
    const [isActive, setIsActive] = useState(false);
    
    // Default durations in minutes
    const [durations, setDurations] = useState({
        work: 25,
        shortBreak: 5,
        longBreak: 15,
    });
    
    const [secondsLeft, setSecondsLeft] = useState(durations.work * 60);

    // To-Do List State
    const [tasks, setTasks] = useState([]);
    const [newTask, setNewTask] = useState('');

    // Statistics State
    const [stats, setStats] = useState([]);
    const [totalFocusTime, setTotalFocusTime] = useState(0);
    const [totalTasksCompleted, setTotalTasksCompleted] = useState(0);

    // UI State
    const [showSettings, setShowSettings] = useState(false);
    const [focusMode, setFocusMode] = useState(false);
    const [sidebarVisible, setSidebarVisible] = useState(true);

    // Refs
    const alarmSoundRef = useRef(null);

    // --- MOCK FIREBASE DATA ---
    // In a real app, this would be replaced by actual Firestore calls
    useEffect(() => {
        // Simulate fetching initial data
        const initialTasks = [
            { id: '1', text: 'Selesaikan laporan proyek', completed: false },
            { id: '2', text: 'Balas email penting', completed: true },
            { id: '3', text: 'Rencanakan meeting tim', completed: false },
        ];
        setTasks(initialTasks);
        
        const initialStats = [
            { name: 'Sen', pomodoros: 4 },
            { name: 'Sel', pomodoros: 6 },
            { name: 'Rab', pomodoros: 3 },
            { name: 'Kam', pomodoros: 8 },
            { name: 'Jum', pomodoros: 5 },
            { name: 'Sab', pomodoros: 2 },
            { name: 'Min', pomodoros: 0 },
        ];
        setStats(initialStats);

        // Calculate initial totals
        setTotalTasksCompleted(initialTasks.filter(t => t.completed).length);
        const totalPomos = initialStats.reduce((acc, day) => acc + day.pomodoros, 0);
        setTotalFocusTime(totalPomos * durations.work);

    }, [durations.work]);


    // --- TIMER LOGIC ---

    const switchMode = useCallback((newMode) => {
        setMode(newMode);
        setIsActive(false);
        setSecondsLeft(durations[newMode] * 60);
    }, [durations]);

    // Countdown effect
    useEffect(() => {
        let interval = null;
        if (isActive && secondsLeft > 0) {
            interval = setInterval(() => {
                setSecondsLeft(prev => prev - 1);
            }, 1000);
        } else if (isActive && secondsLeft === 0) {
            // Session finished
            alarmSoundRef.current.play();
            
            // Request notification permission and show notification
            if (Notification.permission === "granted") {
                new Notification("Sesi Selesai!", {
                    body: mode === 'work' ? "Waktunya istirahat sejenak." : "Waktunya kembali fokus!",
                    icon: './favicon.ico' // You can add an icon
                });
            }

            if (mode === 'work') {
                const newPomodoros = pomodoros + 1;
                setPomodoros(newPomodoros);
                
                // Update Stats
                const today = new Date().toLocaleString('en-us', { weekday: 'short' });
                setStats(prevStats => {
                    const todayStat = prevStats.find(s => s.name === today);
                    if (todayStat) {
                        return prevStats.map(s => s.name === today ? { ...s, pomodoros: s.pomodoros + 1 } : s);
                    }
                    return [...prevStats, { name: today, pomodoros: 1 }];
                });
                setTotalFocusTime(prev => prev + durations.work);

                if (newPomodoros % 4 === 0) {
                    switchMode('longBreak');
                } else {
                    switchMode('shortBreak');
                }
            } else {
                switchMode('work');
            }
        }
        return () => clearInterval(interval);
    }, [isActive, secondsLeft, pomodoros, mode, switchMode, durations.work]);
    
    // Request notification permission on load
    useEffect(() => {
        if (Notification.permission !== "granted" && Notification.permission !== "denied") {
            Notification.requestPermission();
        }
    }, []);


    // --- HANDLER FUNCTIONS ---

    const handleStartPause = () => {
        setIsActive(!isActive);
    };

    const handleReset = () => {
        setIsActive(false);
        setSecondsLeft(durations[mode] * 60);
    };

    const handleAddTask = (e) => {
        e.preventDefault();
        if (newTask.trim() === '') return;
        const newTaskObj = { id: Date.now().toString(), text: newTask, completed: false };
        setTasks([...tasks, newTaskObj]);
        setNewTask('');
    };

    const handleToggleTask = (id) => {
        const updatedTasks = tasks.map(task =>
            task.id === id ? { ...task, completed: !task.completed } : task
        );
        setTasks(updatedTasks);
        setTotalTasksCompleted(updatedTasks.filter(t => t.completed).length);
    };

    const handleDeleteTask = (id) => {
        const remainingTasks = tasks.filter(task => task.id !== id);
        setTasks(remainingTasks);
        setTotalTasksCompleted(remainingTasks.filter(t => t.completed).length);
    };
    
    const handleSettingsSave = (newDurations) => {
        setDurations(newDurations);
        setShowSettings(false);
        // Reset current timer to new duration if not active
        if (!isActive) {
            setSecondsLeft(newDurations[mode] * 60);
        }
    };


    // --- RENDER LOGIC ---

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const progress = ((durations[mode] * 60 - secondsLeft) / (durations[mode] * 60)) * 100;

    const modeText = {
        work: 'Fokus',
        shortBreak: 'Istirahat Singkat',
        longBreak: 'Istirahat Panjang'
    };

    // --- JSX ---
    return (
        <div className={`flex h-screen bg-gray-900 text-white font-sans transition-all duration-300 ${focusMode ? 'items-center justify-center' : ''}`}>
            {/* Audio element for alarm */}
            <audio ref={alarmSoundRef} src="https://www.soundjay.com/buttons/sounds/button-16.mp3" preload="auto"></audio>

            {/* Sidebar */}
            {!focusMode && (
                 <div className={`bg-gray-800 p-4 flex flex-col transition-all duration-300 ease-in-out ${sidebarVisible ? 'w-64' : 'w-16'}`}>
                    <div className="flex items-center justify-between mb-8">
                        {sidebarVisible && <h1 className="text-2xl font-bold text-sky-400">Pomofocus</h1>}
                        <button onClick={() => setSidebarVisible(!sidebarVisible)} className="p-2 rounded-full hover:bg-gray-700">
                           {sidebarVisible ? <ChevronsLeft size={20} /> : <ChevronsRight size={20} />}
                        </button>
                    </div>
                    
                    {sidebarVisible && (
                        <>
                            <div className="flex-grow">
                                <p className="text-gray-400 text-sm mb-4">Sesi Pomodoro Selesai: {pomodoros}</p>
                            </div>
                            <div className="space-y-2">
                                <button onClick={() => setShowSettings(true)} className="w-full flex items-center gap-2 p-2 rounded-md hover:bg-gray-700">
                                    <Settings size={20} />
                                    <span>Pengaturan</span>
                                </button>
                                <button onClick={() => setFocusMode(true)} className="w-full flex items-center gap-2 p-2 rounded-md hover:bg-gray-700">
                                    <Zap size={20} />
                                    <span>Mode Fokus</span>
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}
            
            {/* Main Content */}
            <main className={`flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto transition-all duration-300 ${focusMode ? 'max-w-2xl' : ''}`}>
                
                {focusMode && (
                    <button onClick={() => setFocusMode(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white p-2 bg-gray-800 rounded-full">
                        <X size={24} />
                    </button>
                )}

                {/* Timer Section */}
                <div className="max-w-md mx-auto bg-gray-800/50 rounded-2xl p-6 sm:p-8 shadow-2xl border border-gray-700/50">
                    <div className="flex justify-center gap-2 mb-4">
                        <button onClick={() => switchMode('work')} className={`px-4 py-1 text-sm rounded-full transition ${mode === 'work' ? 'bg-sky-500 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Fokus</button>
                        <button onClick={() => switchMode('shortBreak')} className={`px-4 py-1 text-sm rounded-full transition ${mode === 'shortBreak' ? 'bg-green-500 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Istirahat</button>
                        <button onClick={() => switchMode('longBreak')} className={`px-4 py-1 text-sm rounded-full transition ${mode === 'longBreak' ? 'bg-indigo-500 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Rehat</button>
                    </div>

                    <div className="text-center my-8">
                        <h2 className="text-8xl font-bold tracking-tighter">{formatTime(secondsLeft)}</h2>
                        <p className="text-gray-400 mt-2">{modeText[mode]}</p>
                    </div>

                    <div className="w-full bg-gray-700 rounded-full h-2.5 mb-8">
                        <div className={`h-2.5 rounded-full transition-all duration-500 ${mode === 'work' ? 'bg-sky-500' : mode === 'shortBreak' ? 'bg-green-500' : 'bg-indigo-500'}`} style={{ width: `${progress}%` }}></div>
                    </div>

                    <div className="flex justify-center gap-4">
                        <button onClick={handleStartPause} className="px-12 py-3 text-xl font-semibold bg-white text-gray-900 rounded-lg hover:bg-gray-200 transition shadow-lg">
                            {isActive ? 'PAUSE' : 'START'}
                        </button>
                        <button onClick={handleReset} className="p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition">
                             <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M21 21v-5h-5"/></svg>
                        </button>
                    </div>
                </div>

                {/* Hide other elements in focus mode */}
                {!focusMode && (
                    <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* To-Do List Section */}
                        <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50">
                            <h3 className="text-xl font-bold mb-4">Daftar Tugas</h3>
                            <form onSubmit={handleAddTask} className="flex gap-2 mb-4">
                                <input
                                    type="text"
                                    value={newTask}
                                    onChange={(e) => setNewTask(e.target.value)}
                                    placeholder="Tambah tugas baru..."
                                    className="flex-grow bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                                <button type="submit" className="bg-sky-500 p-3 rounded-lg hover:bg-sky-600 transition">
                                    <Plus size={20} />
                                </button>
                            </form>
                            <ul className="space-y-2 max-h-60 overflow-y-auto pr-2">
                                {tasks.map(task => (
                                    <li key={task.id} className="flex items-center bg-gray-700/50 p-3 rounded-lg">
                                        <input
                                            type="checkbox"
                                            checked={task.completed}
                                            onChange={() => handleToggleTask(task.id)}
                                            className="w-5 h-5 rounded text-sky-500 bg-gray-800 border-gray-600 focus:ring-sky-600"
                                        />
                                        <span className={`ml-3 flex-grow ${task.completed ? 'line-through text-gray-500' : ''}`}>{task.text}</span>
                                        <button onClick={() => handleDeleteTask(task.id)} className="text-gray-500 hover:text-red-500">
                                            <Trash2 size={18} />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Statistics Section */}
                        <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50">
                            <h3 className="text-xl font-bold mb-4">Statistik Produktivitas</h3>
                            <div className="grid grid-cols-2 gap-4 mb-6 text-center">
                                <div className="bg-gray-700/50 p-4 rounded-lg">
                                    <p className="text-2xl font-bold">{totalFocusTime} menit</p>
                                    <p className="text-sm text-gray-400">Total Waktu Fokus</p>
                                </div>
                                <div className="bg-gray-700/50 p-4 rounded-lg">
                                    <p className="text-2xl font-bold">{totalTasksCompleted}</p>
                                    <p className="text-sm text-gray-400">Tugas Selesai</p>
                                </div>
                            </div>
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={stats} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                                        <XAxis dataKey="name" stroke="#A0AEC0" fontSize={12} />
                                        <YAxis stroke="#A0AEC0" fontSize={12} />
                                        <Tooltip contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }} />
                                        <Legend wrapperStyle={{fontSize: "14px"}}/>
                                        <Bar dataKey="pomodoros" name="Sesi Pomodoro" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* Settings Modal */}
            {showSettings && (
                <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
                    <div className="bg-gray-800 rounded-lg p-8 w-full max-w-md relative">
                        <button onClick={() => setShowSettings(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
                            <X size={24} />
                        </button>
                        <h3 className="text-2xl font-bold mb-6">Pengaturan Timer</h3>
                        <SettingsForm currentDurations={durations} onSave={handleSettingsSave} />
                    </div>
                </div>
            )}
        </div>
    );
};

// Settings Form Component
const SettingsForm = ({ currentDurations, onSave }) => {
    const [formState, setFormState] = useState(currentDurations);

    const handleChange = (e) => {
        setFormState({
            ...formState,
            [e.target.name]: parseInt(e.target.value)
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formState);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label htmlFor="work" className="block text-sm font-medium text-gray-300 mb-1">Waktu Fokus (menit)</label>
                <input type="number" name="work" id="work" value={formState.work} onChange={handleChange} min="1" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
            <div>
                <label htmlFor="shortBreak" className="block text-sm font-medium text-gray-300 mb-1">Istirahat Singkat (menit)</label>
                <input type="number" name="shortBreak" id="shortBreak" value={formState.shortBreak} onChange={handleChange} min="1" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
            <div>
                <label htmlFor="longBreak" className="block text-sm font-medium text-gray-300 mb-1">Istirahat Panjang (menit)</label>
                <input type="number" name="longBreak" id="longBreak" value={formState.longBreak} onChange={handleChange} min="1" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
            <button type="submit" className="w-full mt-4 bg-sky-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-sky-600 transition">
                Simpan Perubahan
            </button>
        </form>
    );
};

export default App;
