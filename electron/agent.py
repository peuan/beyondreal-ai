import asyncio
import os
import sys

def main():
    if len(sys.argv) < 3:
        print("[error] Usage: agent.py <gem_url> <topic>", flush=True)
        sys.exit(1)

    gem_url = sys.argv[1]
    topic = sys.argv[2]
    api_key = os.environ.get("LLM_API_KEY", "")

    if not api_key:
        print("[error] LLM_API_KEY environment variable is not set", flush=True)
        sys.exit(1)

    print(f"[info] Starting browser-use agent", flush=True)
    print(f"[info] Target URL: {gem_url}", flush=True)
    print(f"[info] Topic: {topic}", flush=True)

    try:
        from langchain_anthropic import ChatAnthropic
        from browser_use import Agent, BrowserConfig
    except ImportError as e:
        print(f"[error] Missing dependency: {e}", flush=True)
        print("[error] Run: pip install browser-use langchain-anthropic playwright", flush=True)
        print("[error] Then: playwright install chromium", flush=True)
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
    print(f"[info] Browser profile: {user_data}", flush=True)

    llm = ChatAnthropic(
        model="claude-3-5-sonnet-20241022",
        api_key=api_key,
    )

    browser_config = BrowserConfig(
        headless=False,
        user_data_dir=user_data,
    )

    task = (
        f"Go to {gem_url}. "
        f"Find the message input area (it may be a contenteditable div or text area). "
        f"Clear any existing text, type the following topic: '{topic}'. "
        f"Submit the message by pressing Enter or clicking the send button. "
        f"Wait for a response to appear on the page."
    )

    async def run():
        print("[info] Launching browser...", flush=True)
        agent = Agent(
            task=task,
            llm=llm,
            browser_config=browser_config,
        )
        print("[running] Agent started", flush=True)
        result = await agent.run()
        print(f"[done] Agent completed: {result}", flush=True)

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
