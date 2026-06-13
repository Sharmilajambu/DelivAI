import os
import asyncio
from dotenv import load_dotenv
from langchain_groq import ChatGroq

load_dotenv()

async def test_llm(model_name):
    api_key = os.getenv("GROQ_API_KEY")
    print(f"\n--- Testing Model: {model_name} ---")
    llm = ChatGroq(
        model=model_name,
        api_key=api_key,
        temperature=0.2,
    )
    try:
        print(f"Invoking {model_name}...")
        response = await llm.ainvoke("Hello, this is a test. Reply with 'OK' if you hear me.")
        print(f"Response: {response.content.strip()}")
        return True
    except Exception as e:
        print(f"Error invoking {model_name}: {e}")
        return False

async def main():
    for model in ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"]:
        await test_llm(model)

if __name__ == "__main__":
    asyncio.run(main())
