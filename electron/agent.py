import asyncio
import os
import sys
from pathlib import Path

# Load .env from project root (two levels up from electron/)
_env_path = Path(__file__).parent.parent / ".env"
try:
    from dotenv import load_dotenv
    load_dotenv(_env_path)
except ImportError:
    pass

def main():
    if len(sys.argv) < 3:
        print("[error] Usage: agent.py <gem_url> <topic>", flush=True)
        sys.exit(1)

    gem_url = sys.argv[1]
    topic = sys.argv[2]
    api_key = os.environ.get("LLM_API_KEY") or os.environ.get("ANTHROPIC_API_KEY", "")

    if not api_key:
        print("[error] LLM_API_KEY or ANTHROPIC_API_KEY environment variable is not set", flush=True)
        sys.exit(1)

    print(f"[step 1] Starting browser-use agent", flush=True)
    print(f"[step 1] Target URL: {gem_url}", flush=True)
    print(f"[step 1] Topic: {topic}", flush=True)

    try:
        from langchain_anthropic import ChatAnthropic
        from browser_use import Agent
        from browser_use.browser.profile import BrowserProfile
    except ImportError as e:
        print(f"[error] Missing dependency: {e}", flush=True)
        print("[error] Run: pnpm python:setup", flush=True)
        sys.exit(1)

    # Determine userData path for persistent browser profile
    import platform
    if platform.system() == "Darwin":
        user_data = os.path.expanduser("~/Library/Application Support/beyondreal-ai/browser-profile")
    elif platform.system() == "Windows":
        user_data = os.path.join(os.environ.get("APPDATA", ""), "beyondreal-ai", "browser-profile")
    else:
        user_data = os.path.expanduser("~/.config/beyondreal-ai/browser-profile")

    os.makedirs(user_data, exist_ok=True)
    print(f"[step 1] Browser profile: {user_data}", flush=True)

    llm = ChatAnthropic(
        model="claude-3-5-sonnet-20241022",
        api_key=api_key,
    )

    browser_config = BrowserConfig(
        headless=False,
        user_data_dir=user_data,
    )

    task = (
        f"You are automating a Gemini GEM at {gem_url}. "
        f"Step 1: Navigate to {gem_url} if not already there. "
        f"Step 2: Wait for the page to fully load. "
        f"Step 3: Find the message input area — it is typically a contenteditable div "
        f"or a textarea at the bottom of the page labeled 'Message' or similar. "
        f"Step 4: Click the input area to focus it. "
        f"Step 5: Type the following topic exactly: {topic!r}. "
        f"Step 6: Press Enter or click the send/submit button. "
        f"Step 7: Wait for the GEM to respond (a new message should appear). "
        f"Step 8: Print the full response text you received."
    )

    async def run():
        print("[step 2] Launching browser...", flush=True)
        agent = Agent(
            task=task,
            llm=llm,
            browser_config=browser_config,
        )
        print("[step 3] Agent started — navigating to GEM URL", flush=True)
        result = await agent.run()
        print(f"[step 8] Agent completed", flush=True)
        print(f"[done] Response: {result}", flush=True)

    try:
        asyncio.run(run())
        print("[exit:done]", flush=True)
    except KeyboardInterrupt:
        print("[exit:stopped]", flush=True)
    except Exception as e:
        print(f"[error] {e}", flush=True)
        print("[exit:error]", flush=True)

if __name__ == "__main__":
    main()
