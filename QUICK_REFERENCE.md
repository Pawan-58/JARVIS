# JARVIS v16.0 — Quick Reference Guide

## 🚀 Quick Start (3 Steps)

```bash
pip install -r requirements.txt        # Step 1: Install
python main.py                         # Step 2: Start backend
# Step 3: Open http://127.0.0.1:8000   # Or double-click run_jarvis.bat
```

---

## 🎤 Voice Commands Cheat Sheet

### 🎫 Ticket Booking (Railway/Flight)

**English:** "Book a train ticket from Delhi to Mumbai" · "Flight from Bangalore to Chennai" · "Railway ticket Mumbai to Delhi"

**Hindi:** "दिल्ली से मुंबई की ट्रेन टिकट बुक करो" · "बेंगलुरु से चेन्नई की फ्लाइट" · "मुंबई से दिल्ली की रेलवे टिकट"

→ Extracts cities, opens IRCTC booking portal

---

### 🏨 Hotel Booking

**English:** "Book a hotel in Delhi" · "Find hotels in Mumbai for 3 nights" · "Accommodation in Bangalore"

**Hindi:** "दिल्ली में होटल खोजो" · "मुंबई में रहने की जगह" · "बेंगलुरु में होटल बुक करो"

→ Extracts location, opens Booking.com

---

### 📧 Email Service

**English:** "Send an email" · "Gmail compose" · "Email to john@example.com"

**Hindi:** "ईमेल भेजो" · "gmail खोलो" · "email भेजना है"

→ Detects recipient, opens Gmail compose

---

### ☎️ Make a Call

**English:** "Call 9876543210" · "Dial mom" · "Phone call to contact"

**Hindi:** "कॉल करो" · "फोन करो" · "संपर्क स्थापित करो"

→ Detects phone number, initiates call protocol

---

### ⏰ Reminders & Alarms

**English:** "Set a reminder for 3 PM" · "Alarm for 2:30" · "Remind me at 5 o'clock"

**Hindi:** "3 बजे रिमाइंडर सेट करो" · "2:30 को अलर्ट" · "5 बजे याद दिलाना"

→ Parses time, sets desktop alert

---

### ▶️ YouTube Search

**English:** "Search YouTube for AI tutorials" · "YouTube machine learning" · "Play programming videos"

**Hindi:** "यूट्यूब पर खोजो" · "AI के बारे में वीडियो" · "प्रोग्रामिंग वीडियो दिखाओ"

→ Opens YouTube search results

---

### 🕐 Current Time

**English:** "What time is it?" · "Current time" · "Tell me the time"

**Hindi:** "समय बताओ" · "अभी कितना बजा है" · "वर्तमान समय"

→ Displays time in 12-hour format with voice

---

### 🌤️ Weather

**English:** "What is the weather?" · "Weather today" · "Is it raining?"

**Hindi:** "मौसम कैसा है" · "आज का मौसम" · "बारिश हो रही है"

→ Retrieves location-based weather data

---

### 🤖 General Queries

**English:** "Who is Elon Musk?" · "What is artificial intelligence?" · "How does AI work?"

**Hindi:** "एलन मस्क कौन हैं?" · "कृत्रिम बुद्धिमत्ता क्या है?" · "AI कैसे काम करता है?"

→ Searches web + Wikipedia, synthesizes answer with voice

---

## 🖱️ Button Reference

### Service Buttons (Right Panel)

| Button | Action | Opens |
|---|---|---|
| 🎫 Book Ticket | Railway/Flight booking | IRCTC Portal |
| 🏨 Book Hotel | Hotel search | Booking.com |
| 📧 Send Email | Email composition | Gmail |
| ☎️ Make Call | Phone initiation | Call Protocol |
| ▶️ YouTube | Video search | YouTube |
| ⏰ Time | Current time | — |

### Control Buttons

| Button | Function |
|---|---|
| 🎤 Microphone | Activate voice input |
| Send | Submit text command |
| EN 🌐 / HI 🇮🇳 | Toggle language |
| HANDS-FREE ON/OFF | Continuous listening |

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|---|---|
| `Enter` | Send command |
| `Ctrl+M` | Toggle microphone |
| `Escape` | Cancel speech / stop listening |

---

## 🎯 Tips & Tricks

### Voice Recognition
- Speak clearly in a quiet environment
- Keep mic 6–12 inches away
- Normal pace — not too fast or slow

### Quick Commands
- Just say the service name: "Ticket", "Hotel", "Email"
- Full sentences work: "Book a ticket from Delhi to Mumbai"
- Wake word: "Jarvis, what time is it?"

### Hands-Free Mode
```
Click HANDS-FREE ON
→ You speak → JARVIS responds → Auto-listens again
→ Continuous until you click OFF
```

### Context Awareness
```
"My name is John" → JARVIS remembers
Next command → Refers to you as John
```

---

## 📊 System Indicators

### Left Panel Metrics

| Metric | Normal Range |
|---|---|
| CPU | 8–33% |
| Latency | 15–40ms |
| Temperature | 62–70°C |

### Connection Status

| Status | Meaning |
|---|---|
| **LINKED** | Connected and ready |
| **LISTENING** | Voice input active |
| **PROCESSING** | Command executing |
| **RECONNECTING (n)** | Auto-reconnecting (attempt n/15) |
| **OFFLINE** | Backend not running |
| **ERROR** | Connection issue |

---

## 🌍 Language Support

| Feature | English (en-US) | Hindi (hi-IN) |
|---|---|---|
| Voice recognition | ✅ | ✅ |
| Voice synthesis | ✅ | ✅ |
| Text display | ✅ | ✅ (Unicode) |
| All services | ✅ | ✅ |

---

## 🔌 API Quick Test

```bash
# Health check
curl http://127.0.0.1:8000/health

# Send command
curl -X POST http://127.0.0.1:8000/command \
  -H "Content-Type: application/json" \
  -d '{"command": "What time is it?", "language": "en-US"}'
```

---

## 🔐 Privacy

**Stores (session only):** Command history, user name, language preference
**Never stores:** Conversations, passwords, browsing history, email credentials

---

## 📱 Compatibility

| Browser | Supported |
|---|---|
| Chrome v90+ | ✅ (recommended) |
| Firefox v88+ | ✅ |
| Edge v90+ | ✅ |
| Safari v14+ | ✅ |
| Internet Explorer | ❌ |

---

## 🐛 Quick Fixes

| Problem | Fix |
|---|---|
| Voice not working | Allow mic in browser settings, use Chrome |
| "OFFLINE" status | Run `python main.py` |
| Hindi not showing | Update browser, clear cache (`Ctrl+Shift+Delete`) |
| No response | Check internet connection |
| Port in use | Change port in `main.py` last line |
| Backend crashed | Restart `python main.py` |

---

## 🎉 First-Time Quick Wins

1. **Voice test:** Click 🎤 → say "What time is it?" → hear response
2. **Service test:** Click 🎫 Book Ticket → say "Delhi to Mumbai" → portal opens
3. **Language test:** Click EN 🌐 → say "नमस्ते" → get Hindi response
4. **AI test:** Say "Tell me about Python" → get synthesized answer

---

## 💡 Power User Tips

1. Include all details in one command for best results
2. Check system logs (right panel) to see what JARVIS detected
3. Complete one service before starting another
4. Use the SETUP_GUIDE.md for extending with custom services

---

**Ready for command, Sir. 🤖✨**
