# JARVIS Neural Core v16.0 — Setup Guide

## ✨ Features

- ✅ Full Hindi & English bilingual support
- ✅ Voice-activated services (tickets, hotels, email, calls, reminders)
- ✅ Multi-model AI with Gemini failover system
- ✅ Real-time WebSocket with auto-reconnect & health monitor
- ✅ Cyberpunk 3-panel HUD with animations
- ✅ Hands-free conversational mode
- ✅ Advanced intent detection (9 types)
- ✅ System metrics & monitoring
- ✅ Keyboard shortcuts (Ctrl+M, Escape)

---

## 📋 Requirements

- **Python 3.8+**
- **Modern browser** (Chrome recommended, Firefox, Edge)
- **4GB RAM** minimum
- **Internet connection** (for Gemini API)
- **Microphone** (optional, for voice)

---

## 🔧 Installation

### Step 1: Verify Files

Ensure these files exist in your project folder:

```
AI Project/
├── main.py                  ← FastAPI server
├── engine/
│   └── jarvis_engine.py     ← AI engine
├── index.html               ← Frontend UI
├── script.js                ← Frontend logic
├── style.css                ← Styles
├── requirements.txt         ← Dependencies
├── run_jarvis.bat           ← Windows launcher
└── .env                     ← API keys (optional)
```

### Step 2: Install Dependencies

```bash
pip install -r requirements.txt
```

Or install individually:
```bash
pip install fastapi uvicorn python-dotenv requests duckduckgo-search wikipedia websockets python-multipart pydantic aiofiles
```

### Step 3: Configure (Optional)

Create/edit `.env` for your own API key:
```
GEMINI_API_KEY=your_api_key_here
```

---

## ▶️ Running the System

### Method 1: Command Line

```bash
python main.py
```

You should see:
```
============================================================
   JARVIS NEURAL CORE v16.0 - STARK INDUSTRIES
============================================================
[START] Launching JARVIS Neural Core Server...
[CONFIG] Frontend:  http://127.0.0.1:8000
[CONFIG] WebSocket: ws://127.0.0.1:8000/ws/orchestrator
```

Then open **http://127.0.0.1:8000** in your browser.

### Method 2: One-Click (Windows)

Double-click `run_jarvis.bat` — installs deps, starts server, opens browser automatically.

> ⚠️ **Keep the terminal window open** while using JARVIS.

---

## 🎙️ Usage Guide

### Voice Commands

1. Click 🎤 (or press **Ctrl+M**)
2. Allow browser microphone access
3. Speak your command
4. Press **Escape** to cancel anytime

### Text Input

1. Type command in the input field
2. Press **Enter** or click **Send**

### Language Toggle

Click **EN 🌐** ↔ **HI 🇮🇳** to switch between English and Hindi. Voice output switches automatically.

### Hands-Free Mode

1. Click **HANDS-FREE OFF** to enable
2. JARVIS automatically listens after each response
3. Click again to disable

### Service Quick-Actions (Right Panel)

| Button | Service | Opens |
|---|---|---|
| 🎫 Book Ticket | Train/Flight | IRCTC Portal |
| 🏨 Book Hotel | Accommodation | Booking.com |
| 📧 Send Email | Email compose | Gmail |
| ☎️ Make Call | Phone dialing | Call Protocol |
| ▶️ YouTube | Video search | YouTube |
| ⏰ Time | Current time | — |

### Keyboard Shortcuts

| Key | Action |
|---|---|
| `Enter` | Send command |
| `Ctrl+M` | Toggle microphone |
| `Escape` | Cancel speech/listening |

---

## 🎯 Command Examples

### English
```
Book a train ticket from Delhi to Mumbai
Find hotels in Bangalore for 3 nights
Send an email to john@example.com
What time is it?
Search YouTube for AI tutorials
Set a reminder for 3 PM
Tell me about artificial intelligence
```

### Hindi
```
दिल्ली से मुंबई की ट्रेन टिकट बुक करो
बेंगलुरु में होटल खोजो
ईमेल भेजो
समय बताओ
यूट्यूब पर खोजो
3 बजे रिमाइंडर सेट करो
कृत्रिम बुद्धिमत्ता क्या है?
```

---

## 🔌 API Endpoints

### REST API

```bash
# Health Check
GET http://127.0.0.1:8000/health

# Send Command
POST http://127.0.0.1:8000/command
Content-Type: application/json
{"command": "What is the weather?", "language": "en-US"}
```

### WebSocket

```
ws://127.0.0.1:8000/ws/orchestrator
```

**Send:**
```json
{"type": "START_TASK", "payload": "Book a ticket from Delhi to Mumbai", "language": "en-US"}
```

**Response flow:**
```json
{"type": "JARVIS_THOUGHT", "payload": {"content": "Accessing railway databases...", "status": "thinking"}}
{"type": "FINAL_RESULT", "payload": {"content": "...", "service_type": "TICKET", "action": {"type": "OPEN_URL", "url": "..."}}}
```

---

## 🔐 Security Notes

1. Store API keys in `.env`, never hardcode them
2. Use HTTPS in production deployments
3. The WebSocket accepts all origins — restrict in production
4. User inputs are XSS-escaped on the frontend

---

## 🚀 Advanced: Extending JARVIS

### Add a Custom Service

In `engine/jarvis_engine.py`:

```python
# 1. Add intent detection pattern in _detect_intent()
if any(x in p_low for x in ["news", "headlines"]):
    return "NEWS"

# 2. Add route in _route_command()
elif intent == "NEWS":
    return await self._handle_news_service(prompt, language)

# 3. Add handler method
async def _handle_news_service(self, prompt, language):
    return {
        "content": "Fetching latest headlines...",
        "action": {"type": "OPEN_URL", "url": "https://news.google.com"},
        "service_type": "NEWS"
    }
```

### Customize Theme

In `index.html` CSS variables:
```css
:root {
    --stark-blue: #0066ff;      /* Primary color */
    --neon-cyan: #00d9ff;       /* Accent color */
    --stark-dark: #0a0e27;      /* Background */
    --stark-gold: #ffd700;      /* Highlight */
}
```

### Change Port

In `main.py` (last line):
```python
uvicorn.run(app, host="127.0.0.1", port=9000)
```

---

## 🛠️ Troubleshooting

| Issue | Solution |
|---|---|
| **Port 8000 in use** | `netstat -ano \| findstr :8000` then kill process, or change port |
| **ModuleNotFoundError** | `pip install -r requirements.txt --force-reinstall` |
| **WebSocket won't connect** | Ensure `python main.py` is running, check firewall |
| **Voice not working** | Use Chrome, allow microphone in browser settings |
| **Hindi text shows squares** | Update browser, clear cache (`Ctrl+Shift+Delete`) |
| **API returning errors** | Check internet, verify API key in `.env` |
| **"DISCONNECTED" status** | Backend crashed — restart `python main.py` |
| **SSL certificate errors** | `pip install certifi` (dev only) |

---

## 📊 System Metrics (Left Panel)

| Metric | Normal Range |
|---|---|
| CPU Usage | 8–33% |
| Latency | 15–40ms |
| Temperature | 62–70°C |

---

## 🎉 Quick Start Checklist

1. ✅ Install dependencies: `pip install -r requirements.txt`
2. ✅ Start backend: `python main.py`
3. ✅ Open browser: `http://127.0.0.1:8000`
4. ✅ Click 🎤 microphone
5. ✅ Speak your command!

---

**Happy commanding, Sir. 🤖✨**
