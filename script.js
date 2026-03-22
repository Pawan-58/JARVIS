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

// Neural Diagnostics HUD (v21.0)
const diagIntent = document.getElementById("diag-intent");
const diagConfidence = document.getElementById("diag-confidence");
const diagConfBar = document.getElementById("diag-confidence-bar");
const diagEntities = document.getElementById("diag-entities");

// Controls
const notifHub = document.getElementById("notifHub");
const langBtn = document.getElementById("langBtn");
const handsFreeBtn = document.getElementById("voiceBtn");
const voiceBtn = document.getElementById("voiceBtn"); // Alias for safety

// STATE
let ws;
let isSpeaking = false;
let isListening = false;
let pendingVoiceCommands = [];
let currentLanguage = "en-US";
let conversationalMode = false;
let isProcessing = false;
let audioInitialized = false;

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
        ws = new WebSocket('ws://127.0.0.1:8005/ws/orchestrator');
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

        // Flush pending voice commands when backend is ready
        if (pendingVoiceCommands.length > 0) {
            addLog(`🔁 Sending ${pendingVoiceCommands.length} pending voice command(s)`);
            while (pendingVoiceCommands.length > 0) {
                const command = pendingVoiceCommands.shift();
                sendCommand(command);
            }
        }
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

            // 1.1 Neural Diagnostics (v21.0)
            if (diagIntent) diagIntent.innerText = data.intent || "GENERAL_QUERY";
            if (diagConfidence) diagConfidence.innerText = (data.confidence || 0.85).toFixed(2);
            if (diagConfBar) diagConfBar.style.width = ((data.confidence || 0.85) * 100) + "%";
            
            if (diagEntities && data.entities) {
                let entHtml = "";
                for (const [k, v] of Object.entries(data.entities)) {
                    if (v && v.length > 0) entHtml += `<div><span style="color:var(--color-accent)">${k}:</span> ${JSON.stringify(v)}</div>`;
                }
                diagEntities.innerHTML = entHtml || "None detected.";
            }

            // 1.2 Text Response
            typeMessage(data.content, data.language);

            // 2. Action Handling
            if (data.action) handleAction(data.action);

            // 3. Ultra-Realistic Neural Voice Output
            if (data.audio_b64) {
                const jarvisAudio = document.getElementById('jarvisAudio');
                if (jarvisAudio) {
                    jarvisAudio.src = "data:audio/mp3;base64," + data.audio_b64;
                    jarvisAudio.onplay = () => { isSpeaking = true; setUIState('speaking'); };
                    jarvisAudio.onended = () => {
                        isSpeaking = false;
                        if (!isProcessing) setUIState('online');
                        
                        // Auto-listen loop
                        if (conversationalMode && !isProcessing) {
                            setTimeout(() => { if (!isSpeaking && !isProcessing) startVoice(); }, 800);
                        }
                    };
                    jarvisAudio.volume = 1.0;
                    jarvisAudio.play().catch(e => {
                        console.error("Neural Audio Play Failed:", e);
                        // Fallback to local browser TTS if base64 playback fails
                        setTimeout(() => speak(data.content, data.language), 300);
                    });
                } else {
                    // Fallback if audio element not found
                    setTimeout(() => speak(data.content, data.language), 300);
                }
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
        let url = action.url;

        // Ensure URLs have protocol for reliable open behavior
        if (!url.match(/^\w+:\/\//) && !url.startsWith('mailto:')) {
            url = `https://${url}`;
        }

        const isMailto = url.startsWith('mailto:');
        let domain = isMailto ? "Email Draft" : "Service";
        
        try {
            if (!isMailto) domain = new URL(url).hostname.replace('www.', ''); 
        } catch(e) {}

        // Create a premium launch button in the chat
        const launchNode = document.createElement('div');
        launchNode.className = 'message message-ai action-node premium-card';
        launchNode.innerHTML = `
            <div style="margin-bottom: 12px; display: flex; align-items: center; gap: 10px;">
                <div class="action-icon">${isMailto ? '📧' : '🌐'}</div>
                <div>
                    <div style="font-size: 0.9em; opacity: 0.8; text-transform: uppercase; letter-spacing: 1px;">Neural Link Ready</div>
                    <div style="font-weight: bold; font-size: 1.1em; color: var(--color-accent);">${domain}</div>
                </div>
            </div>
            <button class="btn-send launch-btn" onclick="window.location.href='${url}'" style="width: 100%; margin-top: 5px; background: rgba(0, 217, 255, 0.15); border: 1px solid var(--color-accent); color: var(--color-accent); padding: 10px; border-radius: 4px; cursor: pointer; transition: all 0.3s ease;">
                ${isMailto ? '✍️ COMPOSE NOW' : '🚀 LAUNCH CONSOLE'}
            </button>
        `;
        if (stream) {
            stream.appendChild(launchNode);
            stream.scrollTop = stream.scrollHeight;
        }

        showNotification(isMailto ? `📧 Email Draft Prepared` : `🔗 ${domain} Link Generated`);
        
        // Auto-launch handling
        if (!isMailto) {
            setTimeout(() => {
                try { 
                    const win = window.open(url, "_blank");
                    if (!win) addLog("⚠️ Popup blocked. Use the LAUNCH button in chat.");
                } catch(e) { 
                    addLog("⚠️ Navigation failed. Use the manual LAUNCH button.");
                }
            }, 800);
        }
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
// SPEECH RECOGNITION - PROFESSIONAL VOICE INPUT
// ==============================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = SpeechRecognition ? new SpeechRecognition() : null;

function startVoice() {
    if (!recognition) {
        addLog("❌ Speech recognition not supported in this browser");
        showNotification("Speech Recognition Not Supported");
        return;
    }

    if (isListening) {
        addLog("🎤 Already listening; waiting for command");
        return;
    }

    // Stop any ongoing speech synthesis to avoid conflicts
    window.speechSynthesis.cancel();

    recognition.lang = currentLanguage;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    try {
        recognition.start();
    } catch (e) {
        console.log("Recognition already started or error:", e.message);
    }

    recognition.onstart = () => {
        isListening = true;
        if (orb) {
            orb.classList.remove('thinking', 'speaking');
            orb.classList.add('listening');
        }
        statusTxt.innerText = "LISTENING";
        addLog("🎤 Voice Input Active - Speak Now");
        showNotification("🎤 Listening for your command...");
    };

    recognition.onresult = (event) => {
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            if (result.isFinal) {
                finalTranscript += result[0].transcript;
            }
        }

        if (finalTranscript.trim().length > 0) {
            const command = finalTranscript.trim();
            addLog(`📝 Final voice transcript: "${command}"`);

            let cleanCmd = command.toLowerCase();
            cleanCmd = cleanCmd.replace(/^\s*(jarvis|ok jarvis|hey jarvis)\s+/gi, "").trim();

            if (taskInput) taskInput.value = cleanCmd;
            if (cleanCmd.length > 1) {
                addLog(`✅ Captured voice command: "${cleanCmd}"`);
                isProcessing = true;
                if (ws && ws.readyState === WebSocket.OPEN) {
                    sendCommand(cleanCmd);
                } else {
                    pendingVoiceCommands.push(cleanCmd);
                    showNotification("No backend connection yet. Command queued and will send when online.");
                    addLog("⏳ Voice command queued; waiting for backend connection.");
                    isProcessing = false;
                }
                showNotification("Please speak a clearer command (longer than 1 character).");
                isProcessing = false;
            }
        }
    };

    recognition.onnomatch = () => {
        addLog("⚠️ Didn't recognize that speech. Please repeat.");
        showNotification("No matching speech found. Try again.");
    };

    recognition.onerror = (event) => {
        isProcessing = false;
        console.warn(`Speech Recognition Error: ${event.error}`);

        if (event.error === 'no-speech' || event.error === 'network') {
            addLog("⚠️ No speech or network issue. Reinitializing voice listener.");
            showNotification("No speech detected. Try again.");
        } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            addLog("⚠️ Microphone permission blocked. Please allow microphone access.");
            showNotification("Mic permission denied. Enable microphone in browser settings.");
        } else {
            showNotification(`Voice Error: ${event.error}.`);
        }

        if (orb) orb.classList.remove('listening');
    };

    recognition.onend = () => {
        isListening = false;
        if (orb) orb.classList.remove('listening');

        if (conversationalMode && ws && ws.readyState === WebSocket.OPEN && !isSpeaking && !isProcessing) {
            setTimeout(() => {
                startVoice();
            }, 600);
        } else {
            statusTxt.innerText = "ONLINE";
            // Restart Wake Word if it's supposed to be on
            if (document.getElementById("voiceBtn").classList.contains("active")) {
                startWakeWord();
            }
        }
    };
}

// ==============================
// WAKE WORD SYSTEM (v21.0)
// ==============================
let wakeWordRecognition = null;
function startWakeWord() {
    if (!SpeechRecognition || isListening || isSpeaking) return;
    
    if (wakeWordRecognition) {
        try { wakeWordRecognition.stop(); } catch(e) {}
    }

    wakeWordRecognition = new SpeechRecognition();
    wakeWordRecognition.continuous = true;
    wakeWordRecognition.interimResults = true;
    wakeWordRecognition.lang = currentLanguage;

    wakeWordRecognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript.toLowerCase();
            if (transcript.includes("jarvis") || transcript.includes("her jarvis") || transcript.includes("shakti")) {
                addLog("🔥 Wake Word Detected: JARVIS");
                wakeWordRecognition.stop();
                startVoice(); // Trigger real listening
                return;
            }
        }
    };

    wakeWordRecognition.onend = () => {
        // Continuous loop for wake word
        if (!isListening && !isSpeaking && document.getElementById("voiceBtn").classList.contains("active")) {
            setTimeout(() => {
                try { wakeWordRecognition.start(); } catch(e) {}
            }, 500);
        }
    };

    try {
        wakeWordRecognition.start();
        addLog("🛰️ Wake Word Monitor Persistent (Listening for 'Jarvis'...)");
    } catch(e) {}
}

// ==============================
// VOICE SYNTHESIS - PROFESSIONAL NEURAL AUDIO OUTPUT
// ==============================
let voices = [];

function loadVoices() {
    voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
        console.log(`✅ Loaded ${voices.length} voice options`);
    }
}
window.speechSynthesis.onvoiceschanged = loadVoices;

function splitTextIntoChunks(text, maxLength = 220) {
    const normalized = text.replace(/\s+/g, ' ').trim();
    const sentenceRegex = /[^.!?।]+[.!?।]?/g;
    const sentences = normalized.match(sentenceRegex) || [normalized];
    const chunks = [];
    let current = '';

    for (const sentence of sentences) {
        const trimmed = sentence.trim();
        if (!trimmed) continue;
        if ((current + ' ' + trimmed).trim().length <= maxLength) {
            current = (current + ' ' + trimmed).trim();
        } else {
            if (current) chunks.push(current);
            current = trimmed;
        }
    }

    if (current) chunks.push(current);
    return chunks.length > 0 ? chunks : [normalized];
}

function chooseVoice(language) {
    if (voices.length === 0) loadVoices();

    const isHindi = language.toLowerCase().startsWith('hi');

    if (isHindi) {
        return voices.find(v => /hi(-|_)?/.test(v.lang) && /google/i.test(v.name)) ||
            voices.find(v => /hi(-|_)?/.test(v.lang)) ||
            voices[0];
    }

    return voices.find(v => /en-GB/i.test(v.lang)) ||
        voices.find(v => /en-US/i.test(v.lang) && /google/i.test(v.name)) ||
        voices.find(v => /en/i.test(v.lang)) ||
        voices[0];
}

function _speakChunks(chunks, language, index = 0) {
    if (index >= chunks.length) {
        isSpeaking = false;
        if (!isProcessing) setUIState('online');

        if (conversationalMode && !isProcessing && recognition && !isListening) {
            setTimeout(() => startVoice(), 350);
        }
        return;
    }

    const chunk = chunks[index];
    const utterance = new SpeechSynthesisUtterance(chunk);

    const voice = chooseVoice(language);
    if (voice) utterance.voice = voice;

    utterance.lang = language;
    utterance.volume = 0.96;
    utterance.rate = language.startsWith('hi') ? 0.85 : 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
        isSpeaking = true;
        setUIState('speaking');
        addLog(`🔊 Speaking chunk ${index + 1}/${chunks.length}...`);
    };

    utterance.onend = () => {
        isSpeaking = false;
        _speakChunks(chunks, language, index + 1);
    };

    utterance.onerror = (event) => {
        addLog(`⚠️ Speech synthesis error: ${event.error}`);
        isSpeaking = false;
        if (index + 1 < chunks.length) {
            _speakChunks(chunks, language, index + 1);
        }
    };

    window.speechSynthesis.speak(utterance);
}

function speak(text, language = 'en-US') {
    if (!text) return;

    try {
        window.speechSynthesis.cancel();
    } catch (e) { /* ignore */ }

    if (voices.length === 0) loadVoices();

    // split into medium sized chunks, so long paragraphs do not get truncated by browser limitations
    const chunks = splitTextIntoChunks(text, language.startsWith('hi') ? 180 : 220);

    _speakChunks(chunks, language);
}


// Audio System Initialization - Professional Setup
function initAudioEngine() {
    if (audioInitialized) return;
    audioInitialized = true;

    try {
        // Wake up browser audio system
        const silent = new SpeechSynthesisUtterance("");
        window.speechSynthesis.speak(silent);

        // Prime the dedicated audio element to bypass autoplay restrictions
        const jarvisAudio = document.getElementById('jarvisAudio');
        if (jarvisAudio) {
            jarvisAudio.play().then(() => {
                jarvisAudio.pause();
                jarvisAudio.currentTime = 0;
            }).catch(e => console.log("Audio priming skipped:", e.message));
        }

        addLog("🔊 Audio Systems Activated");
        showNotification("✅ Audio Link Established - Ready for Voice Commands");

        // Professional greeting in user's language
        const greeting = currentLanguage.startsWith("hi")
            ? "सर, मैं आपकी सेवा के लिए तैयार हूं। आप कमांड दे सकते हैं।"
            : "Sir, all audio systems are online. I'm ready for your commands. You can speak or type.";
        
        setTimeout(() => {
            speak(greeting, currentLanguage);
        }, 500);
    } catch (e) {
        console.error("Audio init error:", e);
        addLog("⚠️ Audio initialization failed. Text input is still available.");
        showNotification("Audio setup issue - Use text input instead");
    }
}

// ==============================
// 3D HOLOGRAPHIC CORE (Three.js)
// ==============================
let threeScene, threeCamera, threeRenderer, threeCube, threePointLight;

function init3DCore() {
    const container = document.getElementById('heartCanvasContainer');
    if (!container || typeof THREE === 'undefined') return;

    // Clear existing canvas if any
    container.innerHTML = '';

    const width = container.clientWidth;
    const height = container.clientHeight;

    threeScene = new THREE.Scene();
    threeCamera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    threeCamera.position.set(0, 1.2, 3.5);

    threeRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    threeRenderer.setPixelRatio(window.devicePixelRatio);
    threeRenderer.setSize(width, height);
    threeRenderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(threeRenderer.domElement);

    // Base ambient + point lights
    const ambientLight = new THREE.AmbientLight(0x80d6ff, 0.8);
    threeScene.add(ambientLight);

    threePointLight = new THREE.PointLight(0x00d4ff, 1.2, 25);
    threePointLight.position.set(2, 2, 2);
    threeScene.add(threePointLight);

    const pointLight2 = new THREE.PointLight(0xcc00ff, 0.8, 20);
    pointLight2.position.set(-2, -1.5, 2);
    threeScene.add(pointLight2);

    // Core geometry + ring effect
    const coreGeom = new THREE.IcosahedronGeometry(0.45, 2);
    const coreMat = new THREE.MeshPhysicalMaterial({
        color: 0x1ed6ff,
        emissive: 0x00aee8,
        emissiveIntensity: 0.8,
        metalness: 0.1,
        roughness: 0.05,
        transparent: true,
        opacity: 0.95,
        clearcoat: 0.8,
        clearcoatRoughness: 0.1
    });

    threeCube = new THREE.Mesh(coreGeom, coreMat);
    threeCube.name = 'JarvisCore';
    threeScene.add(threeCube);

    const ringGeom = new THREE.TorusGeometry(0.75, 0.02, 16, 160);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00d9ff, opacity: 0.35, transparent: true });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.rotation.x = Math.PI * 0.35;
    threeScene.add(ring);

    const ring2 = ring.clone();
    ring2.rotation.y = Math.PI * 0.25;
    ring2.material = ringMat.clone();
    ring2.material.opacity = 0.2;
    threeScene.add(ring2);

    /* 3D Particle halo */
    const particles = new THREE.BufferGeometry();
    const particleCount = 200;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
        const radius = 1.1 + Math.random() * 0.25;
        const phi = Math.random() * Math.PI * 2;
        const theta = Math.random() * Math.PI;
        positions[i * 3] = radius * Math.sin(theta) * Math.cos(phi);
        positions[i * 3 + 1] = radius * Math.sin(theta) * Math.sin(phi);
        positions[i * 3 + 2] = radius * Math.cos(theta);
    }
    particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const particleMaterial = new THREE.PointsMaterial({
        color: 0x00d4ff,
        size: 0.03,
        transparent: true,
        opacity: 0.8,
        sizeAttenuation: true
    });
    const particleSystem = new THREE.Points(particles, particleMaterial);
    threeScene.add(particleSystem);

    // Auto rotate group
    const sceneGroup = new THREE.Group();
    sceneGroup.add(threeCube);
    sceneGroup.add(ring);
    sceneGroup.add(ring2);
    sceneGroup.add(particleSystem);
    threeScene.add(sceneGroup);

    function animate3D() {
        requestAnimationFrame(animate3D);
        const time = performance.now() * 0.001;

        threeCube.rotation.x = time * 0.23;
        threeCube.rotation.y = time * 0.17;

        ring.rotation.z -= 0.003;
        ring2.rotation.z += 0.0022;
        particleSystem.rotation.y -= 0.0018;

        threePointLight.position.x = Math.sin(time * 1.2) * 2;
        threePointLight.position.y = Math.cos(time * 0.9) * 1.5;

        threeRenderer.render(threeScene, threeCamera);
    }

    animate3D();

    window.addEventListener('resize', () => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        threeCamera.aspect = w / h;
        threeCamera.updateProjectionMatrix();
        threeRenderer.setSize(w, h);
    });
}

function randomizeHologramTransform(event) {
    const hologram = document.querySelector('.hologram');
    if (!hologram) return;
    const x = (event.clientX / window.innerWidth - 0.5) * 20;
    const y = (event.clientY / window.innerHeight - 0.5) * 20;
    hologram.style.transform = `rotateY(${x}deg) rotateX(${y}deg)`;
}

function resetHologramTransform() {
    const hologram = document.querySelector('.hologram');
    if (!hologram) return;
    hologram.style.transform = 'rotateY(0deg) rotateX(0deg)';
}

// Attach pointer motion for 3D steering effect
const holoContainer = document.querySelector('.hologram-container');
if (holoContainer) {
    holoContainer.addEventListener('mousemove', randomizeHologramTransform);
    holoContainer.addEventListener('mouseleave', resetHologramTransform);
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
    addLog("🎤 Activating voice input...");
    if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
        showNotification("Speech recognition is not supported by this browser.");
        return;
    }
    startVoice();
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
        // Start Wake Word Monitor
        startWakeWord();
    } else {
        addLog("🔄 Conversational Loop: DISABLED");
        if (wakeWordRecognition) {
            try { wakeWordRecognition.stop(); } catch(e) {}
        }
    }
};

// ==============================
// BOOT SEQUENCE
// ==============================
window.onload = () => {
    addLog("⏳ JARVIS Neural Overdrive v21.0 MARK-I Booting...");
    setTimeout(() => {
        initWebSocket();
        loadVoices();
        init3DCore();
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