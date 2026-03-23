import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()
try:
    print("API KEY PREFIX:", os.getenv('OPENAI_API_KEY')[:15] + "..." if os.getenv('OPENAI_API_KEY') else "None")
    client = OpenAI()
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": "hello"}],
        max_tokens=10
    )
    print("SUCCESS! Response:", response.choices[0].message.content)
except Exception as e:
    import traceback
    traceback.print_exc()
