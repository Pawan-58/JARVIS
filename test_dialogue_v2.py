
import asyncio
import json
from jarvis_engine_advanced import AdvancedJarvisEngine

async def test_dialogue():
    # Mock broadcast to capture output
    outputs = []
    async def mock_broadcast(msg):
        if msg['type'] == 'FINAL_RESULT':
            outputs.append(msg['payload']['content'])
            print(f"JARVIS: {msg['payload']['content']}")
        elif msg['type'] == 'JARVIS_THOUGHT':
            pass

    engine = AdvancedJarvisEngine(mock_broadcast)
    
    print("\n--- TEST: Hotel Booking Slot Filling ---")
    print("User: Book a hotel.")
    await engine.run_task("Book a hotel.")
    
    print("\nUser: In Mumbai.")
    await engine.run_task("In Mumbai.")
    
    print("\n--- TEST: Email Service Slot Filling ---")
    print("User: Send an email to test@example.com")
    await engine.run_task("Send an email to test@example.com")
    
    print("\nUser: Subject is Project Update.")
    await engine.run_task("Subject is Project Update.")
    
    print("\nUser: Message is Everything is on track.")
    await engine.run_task("Message is Everything is on track.")

if __name__ == "__main__":
    asyncio.run(test_dialogue())
