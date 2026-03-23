
import asyncio
import os
from jarvis_engine_advanced import RealTaskRunner

async def test_smtp_logic():
    print("Testing SMTP_SSL Port 465 Logic...")
    runner = RealTaskRunner()
    
    # We won't actually send an email without a real password, 
    # but we can check if the object creation and imports are fine.
    try:
        from email.message import EmailMessage
        msg = EmailMessage()
        print("✅ EmailMessage import/init: OK")
        
        # Check runner config
        if runner.smtp_port == 465:
            print("✅ Runner Config (Port 465): OK")
        else:
            print(f"❌ Runner Config mismatch: {runner.smtp_port}")
            
    except Exception as e:
        print(f"❌ Test failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_smtp_logic())
