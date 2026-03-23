"""
JARVIS System Diagnostic & Testing Suite v1.1
Comprehensive testing with full Unicode/UTF-8 support
"""

import sys
import io
import asyncio
import json
import os
from datetime import datetime
from dotenv import load_dotenv

# Load for initial diagnostics
load_dotenv()

if sys.platform == "win32":
    # Force UTF-8 for Windows console
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    from jarvis_engine_advanced import AdvancedJarvisEngine
    print("✅ [IMPORT] Successfully loaded AdvancedJarvisEngine")
except Exception as e:
    print(f"❌ [IMPORT] Failed to load engine: {e}")
    sys.exit(1)

class TestResults:
    def __init__(self):
        self.tests = []
        self.passed = 0
        self.failed = 0
    
    def add(self, name, status, details=""):
        self.tests.append({"name": name, "status": status, "details": details})
        if status == "[PASS]":
            self.passed += 1
        else:
            self.failed += 1
    
    def print_summary(self):
        print("\n" + "="*70)
        print("JARVIS DIAGNOSTIC REPORT")
        print("="*70)
        for test in self.tests:
            print(f"{test['status']} {test['name']}")
            if test['details']:
                print(f"   └─ {test['details']}")
        
        print("\n" + "="*70)
        print(f"TOTAL: {self.passed} PASSED | {self.failed} FAILED")
        print("="*70)
        
        if self.failed == 0:
            print("🎉 ALL TESTS PASSED - SYSTEM READY FOR PRODUCTION 🎉")
        else:
            print(f"⚠️  {self.failed} TESTS FAILED - REVIEW REQUIRED")

results = TestResults()

# Test 1: Environment Variables
def test_env_vars():
    try:
        api_key = os.getenv("GEMINI_API_KEY")
        if api_key and len(api_key) > 30:  # Real API keys are longer
            results.add("Environment: GEMINI_API_KEY", "[PASS]", f"API key valid (length: {len(api_key)})")
        elif api_key and len(api_key) > 10:
            results.add("Environment: GEMINI_API_KEY", "[PARTIAL]", f"Key present (length: {len(api_key)}, validation deferred to runtime)")
        else:
            results.add("Environment: GEMINI_API_KEY", "[FAIL]", "API key missing or invalid")
    except Exception as e:
        results.add("Environment: GEMINI_API_KEY", "[FAIL]", str(e))

# Test 2: NLP Processor
def test_nlp_processor():
    try:
        engine = AdvancedJarvisEngine()
        
        # Test language detection
        lang_en = engine.nlp.detect_language("Hello, how are you?")
        lang_hi_script = engine.nlp.detect_language("नमस्ते, आप कैसे हो?")
        lang_hi_roman = engine.nlp.detect_language("hindi me bolo")
        
        if lang_en == "en" and lang_hi_script == "hi" and lang_hi_roman == "hi":
            results.add("NLP: Language Detection", "[PASS]", f"EN={lang_en}, HI_Script={lang_hi_script}, HI_Roman={lang_hi_roman}")
        else:
            results.add("NLP: Language Detection", "[FAIL]", f"Expected (en, hi, hi), got ({lang_en}, {lang_hi_script}, {lang_hi_roman})")
        
        # Test emotion detection
        emotion_happy = engine.nlp.detect_emotion("I'm so happy and excited!")
        emotion_sad = engine.nlp.detect_emotion("I'm very sad today")
        
        if emotion_happy == "happy" and emotion_sad == "sad":
            results.add("NLP: Emotion Detection", "[PASS]", f"Happy detected, Sad detected")
        else:
            results.add("NLP: Emotion Detection", "[PARTIAL]", f"Emotions: {emotion_happy}, {emotion_sad}")
        
        # Test entity extraction
        entities = engine.nlp.extract_entities("I want to book a ticket to Delhi from Mumbai")
        if "TICKET_BOOKING" in entities.get("services", []) and entities["locations"]:
            results.add("NLP: Entity Extraction", "[PASS]", f"Found intent, locations: {entities['locations']}")
        else:
            results.add("NLP: Entity Extraction", "[PARTIAL]", f"Services: {entities.get('services', [])}")
            
    except Exception as e:
        results.add("NLP: Language Detection", "[FAIL]", str(e))

# Test 3: Intent Detection
def test_intent_detection():
    try:
        engine = AdvancedJarvisEngine()
        
        test_cases = [
            ("book a ticket to Delhi", "TICKET_BOOKING"),
            ("book a hotel", "HOTEL_BOOKING"),
            ("send an email", "EMAIL_SERVICE"),
            ("call me", "CALL_SERVICE"),
            ("search google", "WEB_SEARCH"),
            ("play youtube song tum hi ho", "PLAY_MUSIC"),
        ]
        
        passed = 0
        for prompt, expected in test_cases:
            intent, conf = engine.intent_detector.detect_intent(prompt)
            if intent == expected:
                passed += 1
        
        if passed >= 4:
            results.add("Intent Detection", "[PASS]", f"{passed}/{len(test_cases)} intents correctly detected")
        else:
            results.add("Intent Detection", "[PARTIAL]", f"{passed}/{len(test_cases)} correct")
            
    except Exception as e:
        results.add("Intent Detection", "[FAIL]", str(e))

# Test 4: Knowledge Base
def test_knowledge_base():
    try:
        engine = AdvancedJarvisEngine()
        
        # Test KB lookups
        kb_testcases = {
            "who are you": "en",
            "kaise ho": "en",
            "time": "en",
            "weather": "en"
        }
        
        found = 0
        for key, lang in kb_testcases.items():
            result = engine._check_kb(key, lang)
            if result:
                found += 1
        
        if found >= 3:
            results.add("Knowledge Base", "[PASS]", f"{found}/{len(kb_testcases)} KB entries working")
        else:
            results.add("Knowledge Base", "[PARTIAL]", f"{found}/{len(kb_testcases)} found")
            
    except Exception as e:
        results.add("Knowledge Base", "[FAIL]", str(e))

# Test 5: Response Generation
def test_response_generation():
    try:
        engine = AdvancedJarvisEngine()
        
        # Test response generation (without API if not available)
        response = engine.response_gen.generate(
            intent="GENERAL_QUERY",
            lang="en",
            emotion="neutral",
            prompt="What is the weather?",
            context={}
        )
        
        if response and len(response) > 0 and isinstance(response, str):
            results.add("Response Generation", "[PASS]", f"Generated response (length: {len(response)})")
        else:
            results.add("Response Generation", "[FAIL]", "Invalid response format")
            
    except Exception as e:
        results.add("Response Generation", "[FAIL]", str(e))

# Test 6: Async Engine
async def test_async_engine():
    try:
        results_buffer = []
        
        async def mock_broadcast(msg):
            results_buffer.append(msg)
        
        engine = AdvancedJarvisEngine(broadcast_callback=mock_broadcast)
        
        # Test English query
        await engine.run_task("Who are you?", "en-US")
        
        if len(results_buffer) > 0:
            results.add("Async Engine: English Query", "[PASS]", "Response generated successfully")
        else:
            results.add("Async Engine: English Query", "[FAIL]", "No response received")
        
        # Test Hindi query
        results_buffer.clear()
        await engine.run_task("नमस्ते", "hi-IN")
        
        if len(results_buffer) > 0:
            results.add("Async Engine: Hindi Query", "[PASS]", "Hindi response generated")
        else:
            results.add("Async Engine: Hindi Query", "[FAIL]", "No Hindi response")
            
    except Exception as e:
        results.add("Async Engine", "[FAIL]", str(e))

# Run All Tests
def run_all_tests():
    print("\n" + "="*70)
    print("JARVIS SYSTEM DIAGNOSTIC SUITE - STARTING TESTS")
    print("="*70 + "\n")
    
    print("[1/6] Testing Environment Variables...")
    test_env_vars()
    
    print("[2/6] Testing NLP Processor...")
    test_nlp_processor()
    
    print("[3/6] Testing Intent Detection...")
    test_intent_detection()
    
    print("[4/6] Testing Knowledge Base...")
    test_knowledge_base()
    
    print("[5/6] Testing Response Generation...")
    test_response_generation()
    
    print("[6/6] Testing Async Engine...")
    asyncio.run(test_async_engine())
    
    # Print final report
    results.print_summary()
    
    return results.failed == 0

if __name__ == "__main__":
    success = run_all_tests()
    sys.exit(0 if success else 1)
