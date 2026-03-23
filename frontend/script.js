// JARVIS NEURAL CORE v16.0 - ADVANCED
// ====================================

// DOM REFERENCES
const stream = document.getElementById("stream");
const taskInput = document.getElementById("taskInput");
const startBtn = document.getElementById("startBtn");
const micBtn = document.getElementById("micBtn");
const orb = document.getElementById("orbCore");
const statusTxt = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");
const miniLog = document.getElementById("mini-log");
const systemClock = document.getElementById("systemClock");
const footerTime = document.getElementById("footerTime");

// Telemetry HUD Elements
const cpuVal = document.getElementById("cpuVal");
const cpuBar = document.getElementById("cpuBar");
const latVal = document.getElementById("latVal");
const latBar = document.getElementById("latBar");
const tempVal = document.getElementById("tempVal");
const tempBar = document.getElementById("tempBar");

// Controls
const notifHub = document.getElementById("notifHub");
const langBtn = document.getElementById("langBtn");
const handsFreeBtn = document.getElementById("voiceBtn");
const voiceBtn = document.getElementById("voiceBtn"); // Alias for safety

// STATE
var ws;
var isSpeaking = false;
var currentLanguage = "en-US";
var conversationalMode = false;
var isProcessing = false;
var audioInitialized = false;

// CONNECTION STATE
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 15;
const BASE_RECONNECT_DELAY = 1500;
let reconnectTimer = null;
let pingInterval = null;
let lastPongTime = Date.now();

// ==============================
// UI UTILITIES
// ==============================
setInterval(updateTime, 1000);
setInterval(simulateMetrics, 2500);

function updateTime() {
    const now = new Date();
    if (systemClock) systemClock.innerText = now.toLocaleTimeString();
    if (footerTime) footerTime.innerText = now.toLocaleDateString() + " | " + now.toLocaleTimeString();
}

function simulateMetrics() {
    const cpu = Math.floor(Math.random() * 25) + 8;
    const lat = Math.floor(Math.random() * 25) + 15;
    const temp = Math.floor(Math.random() * 8) + 62;

    if (cpuVal) cpuVal.innerText = cpu + "%";
    if (cpuBar) cpuBar.style.width = cpu + "%";
    if (latVal) latVal.innerText = lat + "ms";
    if (latBar) latBar.style.width = (lat * 2) + "%";
    if (tempVal) tempVal.innerText = temp + "°C";
    if (tempBar) tempBar.style.width = temp + "%";
}

function addLog(msg) {
    if (!miniLog) return;
    const ts = new Date().toLocaleTimeString([], {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    miniLog.innerHTML += `<div>> [${ts}] ${msg}</div>`;
    miniLog.scrollTop = miniLog.scrollHeight;
}

// ==============================
// STATE MANAGEMENT
// ==============================
function setUIState(state) {
    if (!orb) return;
    orb.classList.remove('listening', 'thinking', 'speaking');
    
    if (state === 'listening') {
        orb.classList.add('listening');
        statusTxt.innerText = "LISTENING";
    } else if (state === 'thinking') {
        orb.classList.add('thinking');
        statusTxt.innerText = "SYNTHESIZING";
    } else if (state === 'speaking') {
        orb.classList.add('speaking');
        statusTxt.innerText = "TRANSMITTING";
    } else if (state === 'online') {
        statusTxt.innerText = "LINKED";
    } else if (state === 'offline') {
        statusTxt.innerText = "OFFLINE";
    }
    
    console.log(`[Neural-Link] State change: ${state.toUpperCase()}`);
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// ==============================
// MESSAGE RENDERING
// ==============================
function addMessage(text, sender = "jarvis", isThought = false) {
    if (!stream) return;
    const div = document.createElement("div");
    div.className = `message message-${sender} ${isThought ? 'thought-node' : ''}`;

    if (sender === "user") {
        div.innerHTML = `<strong>You:</strong> ${escapeHtml(text)}`;
    } else {
        div.innerHTML = isThought ? `⚡ ${text}` : text;
    }

    stream.appendChild(div);
    stream.scrollTop = stream.scrollHeight;
    
    // Ensure visibility
    stream.style.display = "block";
    stream.style.opacity = "1";
}

function showNotification(msg) {
    if (!notifHub) {
        addLog(`📢 Notification: ${msg}`);
        return;
    }
    const notif = document.createElement('div');
    notif.className = 'notification-item'; // Assuming a CSS class for notifications
    notif.textContent = msg;
    notifHub.prepend(notif); // Add to top

    // Safety: limited history to prevent DOM bloat
    if (notifHub.children.length > 5) { // Keep max 5 notifications
        notifHub.removeChild(notifHub.lastChild);
    }

    // Auto-remove after 5 seconds
    setTimeout(() => {
        notif.remove();
    }, 5000);
}

function typeMessage(text, language = "en-US") {
    if (!stream) {
        isProcessing = false;
        return;
    }
    
    // Safety: Unlock input after 5s regardless of animation status
    const safetyTimeout = setTimeout(() => {
        isProcessing = false;
        if (taskInput) taskInput.placeholder = "Enter command or speak...";
    }, 5000);
    
    if (!text) {
        clearTimeout(safetyTimeout);
        isProcessing = false;
        return;
    }

    const node = document.createElement('div');
    node.className = 'message message-ai';
    stream.appendChild(node);
    
    if (stream.children.length > 100) stream.removeChild(stream.firstChild);

    let i = 0;
    const interval = setInterval(() => {
        if (i < text.length) {
            node.textContent += text.charAt(i);
            i++;
            stream.scrollTop = stream.scrollHeight;
        } else {
            clearInterval(interval);
            clearTimeout(safetyTimeout);
            isProcessing = false;
            // Restore input focus
            if (taskInput) taskInput.placeholder = "Enter command or speak...";
        }
    }, 10);
    
    // Final scroll force
    setTimeout(() => { stream.scrollTop = stream.scrollHeight; }, 100);
}

// ==============================
// WEBSOCKET NEURAL LINK
// ==============================
function initWebSocket() {
    // Clear any pending reconnect
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }

    // Stop health monitor during reconnect
    stopHealthMonitor();

    try {
        ws = new WebSocket('ws://127.0.0.1:8000/ws/orchestrator');
    } catch (err) {
        addLog(`❌ WebSocket creation failed: ${err.message}`);
        scheduleReconnect();
        return;
    }

    ws.onopen = () => {
        reconnectAttempts = 0;
        lastPongTime = Date.now();

        statusTxt.innerText = "ONLINE";
        addLog("✅ Connection Secured");
        startHealthMonitor();
    };

    ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        
        if (msg.type === 'WELCOME') {
            addLog(`🌟 ${msg.payload.message}`);
            addMessage(msg.payload.message, "ai");
            setUIState('online');
        }
        else if (msg.type === 'JARVIS_THOUGHT') {
            addLog(`⚡ ${msg.payload.content}`);
            addMessage(msg.payload.content, "jarvis", true);
            setUIState('thinking');
        }
        else if (msg.type === 'FINAL_RESULT') {
            const data = msg.payload;

            // Visual Reset
            setUIState('online');

            // 1. Emotional Feedback (v17.0)
            if (data.emotion) {
                applyEmotionStyle(data.emotion);
                addLog(`🎭 Emotion: ${data.emotion}`);
            }

            // Log service type
            if (data.service_type) {
                addLog(`📍 Service: ${data.service_type}`);
            }

            // 1. Text Response
            typeMessage(data.content, data.language);

            // 2. Action Handling
            if (data.action) handleAction(data.action);

            // 3. Ultra-Realistic Neural Voice Output
            if (data.audio_b64) {
                const audio = new Audio("data:audio/mp3;base64," + data.audio_b64);
                audio.onplay = () => { isSpeaking = true; setUIState('speaking'); };
                audio.onended = () => {
                    isSpeaking = false;
                    if (!isProcessing) setUIState('online');
                    
                    // Auto-listen loop
                    if (conversationalMode && !isProcessing) {
                        setTimeout(() => { if (!isSpeaking && !isProcessing) startVoice(); }, 800);
                    }
                };
                audio.volume = 1.0;
                audio.play().catch(e => {
                    console.error("Neural Audio Play Failed:", e);
                    setTimeout(() => speak(data.content, data.language), 300);
                });
            } else {
                // Fallback to local browser TTS
                setTimeout(() => {
                    speak(data.content, data.language);
                }, 300);
            }
        }
        else if (msg.type === 'PONG') {
            lastPongTime = Date.now();
            // Pulse the status dot
            if (statusDot) {
                statusDot.style.boxShadow = "0 0 15px var(--neon-cyan)";
                setTimeout(() => { statusDot.style.boxShadow = "none"; }, 500);
            }
            // Update metrics if provided
            if (msg.payload) {
                if (cpuVal) cpuVal.innerText = msg.payload.cpu + "%";
                if (cpuBar) cpuBar.style.width = msg.payload.cpu + "%";
                if (latVal) latVal.innerText = msg.payload.latency + "ms";
                if (latBar) latBar.style.width = Math.min(msg.payload.latency / 2, 100) + "%";
                
                // Simulate temp for aesthetics
                const temp = 35 + Math.floor(Math.random() * 10);
                if (tempVal) tempVal.innerText = temp + "°C";
                if (tempBar) tempBar.style.width = (temp * 100 / 90) + "%";
            }
        }
        else if (msg.type === 'ERROR') {
            addLog(`❌ Server Error: ${msg.payload?.content || 'Unknown error'}`);
            showNotification(`ERROR: ${msg.payload?.content || 'Unknown'}`);
            isProcessing = false;
        }
    };

    ws.onclose = (event) => {
        stopHealthMonitor();
        addLog(`❌ Connection Lost (code: ${event.code})`);
        setUIState('offline');
        if (statusDot) statusDot.classList.add('offline');
        showNotification("Connection Lost — Attempting reconnect...");
        scheduleReconnect();
    };

    ws.onerror = (err) => {
        console.error("WebSocket Error:", err);
        statusTxt.innerText = "ERROR";
        if (statusDot) statusDot.classList.add('offline');
        orb.textContent = "⚠️";
    };
}

function applyEmotionStyle(emotion) {
    const orb = document.getElementById("orbCore");
    if (!orb) return;
    
    // Reset state classes
    orb.classList.remove('listening', 'thinking', 'speaking');
    
    switch(emotion) {
        case 'happy':
            orb.style.boxShadow = "0 0 60px #00f2ff, 0 0 100px rgba(0, 242, 255, 0.4)";
            break;
        case 'sad':
            orb.style.boxShadow = "0 0 40px #4b86ff, 0 0 80px rgba(75, 134, 255, 0.3)";
            break;
        case 'angry':
            orb.style.boxShadow = "0 0 60px #ff4b4b, 0 0 100px rgba(255, 75, 75, 0.4)";
            break;
        default:
            orb.style.boxShadow = "0 0 30px #0066ff";
    }
}

function scheduleReconnect() {
    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
        addLog(`❌ Max reconnect attempts (${MAX_RECONNECT_ATTEMPTS}) reached.`);
        statusTxt.innerText = "DISCONNECTED";
        showNotification("CONNECTION FAILED: Please restart backend (python main.py)");
        return;
    }

    reconnectAttempts++;
    // Exponential backoff: 1.5s, 3s, 4.5s... capped at 15s
    const delay = Math.min(BASE_RECONNECT_DELAY * reconnectAttempts, 15000);

    addLog(`🔄 Reconnecting in ${(delay / 1000).toFixed(1)}s... (attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
    statusTxt.innerText = `RECONNECTING (${reconnectAttempts})`;

    reconnectTimer = setTimeout(() => {
        initWebSocket();
    }, delay);
}

// ==============================
// CONNECTION HEALTH MONITOR
// ==============================
function startHealthMonitor() {
    stopHealthMonitor();
    pingInterval = setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
            try {
                ws.send(JSON.stringify({ type: "PING" }));
            } catch (err) {
                addLog("⚠️ Health: Ping failed");
            }

            // Check if last pong is stale (>30s)
            const timeSincePong = Date.now() - lastPongTime;
            if (timeSincePong > 30000) {
                addLog("⚠️ Health: Connection stale, forcing reconnect");
                ws.close();
            }
        }
    }, 15000);
}

function stopHealthMonitor() {
    if (pingInterval) {
        clearInterval(pingInterval);
        pingInterval = null;
    }
}

function handleAction(action) {
    if (action.type === "OPEN_URL") {
        const url = action.url;
        let domain = "Service";
        try { domain = new URL(url).hostname.replace('www.', ''); } catch(e) {}

        // Create a premium launch button in the chat
        const launchNode = document.createElement('div');
        launchNode.className = 'message message-ai action-node';
        launchNode.innerHTML = `
            <div style="margin-bottom: 10px;">⚡ <strong>External Link Ready</strong>: ${domain}</div>
            <button class="btn-send" onclick="window.open('${url}', '_blank')" style="width: 100%; margin-top: 5px; background: rgba(0, 217, 255, 0.2); border-color: var(--color-accent); color: var(--color-accent);">
                🚀 LAUNCH CONSOLE
            </button>
        `;
        if (stream) {
            stream.appendChild(launchNode);
            stream.scrollTop = stream.scrollHeight;
        }

        showNotification(`🔗 ${domain} Link Generated`);
        
        // Attempt auto-launch (may be blocked, but the button above is the fallback)
        setTimeout(() => {
            try { 
                const win = window.open(url, "_blank");
                if (!win) addLog("⚠️ Popup blocked. Use the LAUNCH button in chat.");
            } catch(e) { 
                addLog("⚠️ Navigation failed. Use the manual LAUNCH button.");
            }
        }, 800);
    } else if (action.type === "INFO") {
        addLog(`ℹ️ ${action.data}`);
        addMessage(action.data, "ai");
    }
}

// ==============================
// COMMAND LOGIC
// ==============================
function sendCommand(command) {
    if (!command) return;
    if (isProcessing) {
        showNotification("JARVIS is already processing a tactical request.");
        return;
    }

    if (!ws || ws.readyState !== WebSocket.OPEN) {
        addLog("❌ Link Offline");
        showNotification("OFFLINE: Neural Core Unreachable.");
        return;
    }

    isProcessing = true;
    addMessage(command, "user");
    
    // Visual processing state
    if (taskInput) {
        taskInput.value = "";
        taskInput.placeholder = "Processing...";
    }

    if (orb) {
        orb.classList.remove('listening');
        orb.classList.add('thinking');
    }
    statusTxt.innerText = "PROCESSING";

    ws.send(JSON.stringify({
        type: 'START_TASK',
        payload: command,
        language: currentLanguage
    }));
}

function insertCommand(text) {
    taskInput.value = text;
    taskInput.focus();
    if (ws && ws.readyState === WebSocket.OPEN) {
        sendCommand(text);
        taskInput.value = "";
    } else {
        showNotification("OFFLINE: Neural Core Unreachable.");
    }
}

// ==============================
// SPEECH RECOGNITION
// ==============================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = SpeechRecognition ? new SpeechRecognition() : null;

function startVoice() {
    if (!recognition) {
        addLog("❌ Speech recognition not supported");
        showNotification("Speech Recognition Not Supported");
        return;
    }

    window.speechSynthesis.cancel();
    recognition.lang = currentLanguage;
    recognition.continuous = false;
    recognition.interimResults = true;

    try {
        recognition.start();
    } catch (e) {
        console.log("Recognition already started");
    }

    recognition.onstart = () => {
        if (orb) {
            orb.classList.remove('thinking', 'speaking');
            orb.classList.add('listening');
        }
        statusTxt.innerText = "LISTENING";
        addLog("🎤 Voice Input Active");
    };

    recognition.onresult = (event) => {
        let command = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            command += event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                addLog(`📝 Heard: "${command}"`);

                // Clean up wake word
                let cleanCmd = command.toLowerCase();
                if (cleanCmd.includes("jarvis")) {
                    cleanCmd = cleanCmd.replace(/jarvis\s*/gi, "").trim();
                }

                taskInput.value = cleanCmd;
                if (cleanCmd) {
                    sendCommand(cleanCmd);
                } else {
                    addLog("Empty command.");
                    statusTxt.innerText = "LINKED";
                }
            }
        }
    };

    recognition.onerror = (event) => {
        if (event.error !== 'aborted') {
            statusTxt.innerText = "ERROR";
            addLog("⚠️ Speech Recognition Error");
        }
        if (orb) orb.classList.remove('listening');
    };

    recognition.onend = () => {
        if (orb) orb.classList.remove('listening');
        
        // UNLIMITED TALK: Auto-restart if in conversational mode
        if (conversationalMode && ws && ws.readyState === WebSocket.OPEN) {
            setTimeout(() => {
                if (!isSpeaking && !isProcessing) {
                    try { recognition.start(); } catch(e) {}
                }
            }, 1000);
        } else {
            statusTxt.innerText = "ONLINE";
        }
    };
}

// ==============================
// VOICE SYNTHESIS (NEURAL VOICE)
// ==============================
let voices = [];

function loadVoices() {
    voices = window.speechSynthesis.getVoices();
}
window.speechSynthesis.onvoiceschanged = loadVoices;

function speak(text, language = "en-US") {
    if (!text) return;
    window.speechSynthesis.cancel();
    if (voices.length === 0) loadVoices();

    const utterance = new SpeechSynthesisUtterance(text);

    // Human-like parameters
    utterance.volume = 0.9;
    utterance.rate = language.startsWith("hi") ? 0.95 : 1.0;
    utterance.pitch = 0.9;

    // Premium Voice Selection Algorithm (v18.0)
    if (language.startsWith("hi")) {
        // Prioritize Hindi Neural/Google voices
        utterance.voice = voices.find(v => v.lang.includes('hi') && (v.name.includes('Google') || v.name.includes('Natural'))) ||
                         voices.find(v => v.lang.includes('hi')) ||
                         voices[0];
        utterance.rate = 0.9; // Hindi sounds better slightly slower
    } else {
        // Prioritize English Premium/Male voices for JARVIS persona
        utterance.voice = voices.find(v => v.lang.includes('en-GB') && v.name.includes('Google')) ||
                         voices.find(v => v.lang.includes('en-US') && v.name.includes('Natural')) ||
                         voices.find(v => v.lang.includes('en') && (v.name.includes('Male') || v.name.includes('Guy'))) ||
                         voices[0];
        utterance.rate = 1.0;
    }

    utterance.lang = language;

    utterance.onstart = () => {
        isSpeaking = true;
        setUIState('speaking');
        addLog(`🔊 Voice: ${utterance.voice ? utterance.voice.name : 'Standard'}`);
    };

    utterance.onend = () => {
        isSpeaking = false;
        if (!isProcessing) setUIState('online');
        
        // AUTO-LISTEN IN HANDS-FREE MODE
        if (conversationalMode && !isProcessing) {
            setTimeout(() => {
                if (!isSpeaking && !isProcessing) startVoice();
            }, 800);
        }
    };

    try {
        window.speechSynthesis.speak(utterance);
    } catch (e) {
        console.error("Speech synthesis error:", e);
    }
}

// Audio Awakening (unlocks browser audio)
function initAudioEngine() {
    if (audioInitialized) return;
    audioInitialized = true;

    try {
        const silent = new SpeechSynthesisUtterance("");
        window.speechSynthesis.speak(silent);

        addLog("🔊 Audio Systems Activated");
        showNotification("Audio Link Established");

        const greeting = currentLanguage.startsWith("hi")
            ? "सर, मैं आपकी सेवा के लिए तैयार हूं।"
            : "Sir, all acoustic systems are online. Ready for your command.";
        speak(greeting, currentLanguage);
    } catch (e) {
        console.error("Audio init error:", e);
    }
}

// ==============================
// KEYBOARD SHORTCUTS
// ==============================
document.addEventListener('keydown', (e) => {
    // Ctrl+M = Toggle microphone
    if (e.ctrlKey && e.key === 'm') {
        e.preventDefault();
        micBtn.click();
    }

    // Escape = Cancel speech + listening
    if (e.key === 'Escape') {
        window.speechSynthesis.cancel();
        isSpeaking = false;
        isProcessing = false;
        if (orb) {
            orb.classList.remove('speaking', 'listening', 'thinking');
        }
        if (recognition) {
            try { recognition.abort(); } catch (err) { /* ignore */ }
        }
        addLog("⏹️ Speech cancelled (Escape)");
    }
});

// ==============================
// EVENT LISTENERS
// ==============================
startBtn.onclick = () => {
    if (ws && ws.readyState === WebSocket.OPEN) {
        sendCommand(taskInput.value);
    } else {
        showNotification("OFFLINE: Start python main.py first.");
    }
};

taskInput.onkeypress = (e) => { if (e.key === "Enter") startBtn.click(); };

micBtn.onclick = () => {
    initAudioEngine();
    if (ws && ws.readyState === WebSocket.OPEN) {
        startVoice();
    } else {
        showNotification("OFFLINE: Connection Required");
    }
};

// LANG TOGGLE
langBtn.onclick = () => {
    currentLanguage = currentLanguage === "en-US" ? "hi-IN" : "en-US";
    langBtn.innerText = currentLanguage === "en-US" ? "EN 🌐" : "HI 🇮🇳";

    const msg = currentLanguage === "en-US"
        ? "Language changed to English."
        : "भाषा हिंदी में बदल गई।";
    addLog(`🌐 ${msg}`);
    speak(msg, currentLanguage);
};

// HANDS-FREE TOGGLE
handsFreeBtn.onclick = () => {
    conversationalMode = !conversationalMode;
    handsFreeBtn.innerText = conversationalMode ? "HANDS-FREE ON ✅" : "HANDS-FREE OFF";
    handsFreeBtn.style.background = conversationalMode
        ? "rgba(16, 185, 129, 0.2)"
        : "rgba(0, 102, 255, 0.1)";
    handsFreeBtn.style.borderColor = conversationalMode
        ? "#10b981"
        : "var(--stark-blue)";

    if (conversationalMode) {
        initAudioEngine();
        const msg = currentLanguage.startsWith("hi")
            ? "हैंड्स-फ्री मोड सक्रिय। मैं सुन रहा हूं।"
            : "Hands-free mode activated. I'm listening.";
        speak(msg, currentLanguage);
        addLog("🔄 Conversational Loop: ENABLED");
    } else {
        addLog("🔄 Conversational Loop: DISABLED");
    }
};

// ==============================
// BOOT SEQUENCE
// ==============================
window.onload = () => {
    addLog("⏳ JARVIS Neural Overdrive v18.0 Booting...");
    setTimeout(() => {
        initWebSocket();
        loadVoices();
        addLog("✅ System Ready");
        addLog("🎤 Click microphone or press Ctrl+M for voice");
        addLog("⌨️ Press Escape to cancel speech");
        showNotification("JARVIS Online — Ready for Commands");
    }, 500);
};

// Cleanup on page unload
window.addEventListener('beforeunload', (e) => {
    stopHealthMonitor();
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
        e.preventDefault();
        e.returnValue = '';
    }
});