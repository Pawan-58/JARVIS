import asyncio
from jarvis_engine_advanced import AdvancedJarvisEngine

async def main():
    engine = AdvancedJarvisEngine()
    await engine.run_task('send mail for me', language='en-US')
    print('last history entry:', engine.history[-1])

if __name__ == '__main__':
    asyncio.run(main())
