
import asyncio
import json
import os
from jarvis_engine_advanced import AdvancedJarvisEngine

async def test_upgrades():
    # Mock broadcast
    async def mock_broadcast(msg):
        if msg['type'] == 'FINAL_RESULT':
            print(f"JARVIS: {msg['payload']['content']}")
            if msg['payload']['action']:
                print(f"ACTION: {msg['payload']['action']}")

    engine = AdvancedJarvisEngine(mock_broadcast)
    
    print("\n--- TEST 1: OpenAI Response (Bilingual) ---")
    await engine.run_task("Who is Tony Stark?")
    await engine.run_task("तुम कौन हो?")
    
    print("\n--- TEST 2: Dialogue Fix (Raw Slot Filling) ---")
    print("User: Send an email.")
    await engine.run_task("Send an email.")
    
    print("User: test@example.com (Recipient)")
    await engine.run_task("test@example.com")
    
    print("User: Project Status (Subject)")
    await engine.run_task("Project Status")
    
    print("User: Everything is green. (Body)")
    await engine.run_task("Everything is green.")

if __name__ == "__main__":
    asyncio.run(test_upgrades())
