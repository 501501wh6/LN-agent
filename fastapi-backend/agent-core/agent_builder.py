import os
import asyncio
from dotenv import load_dotenv,find_dotenv
from langchain_deepseek import ChatDeepSeek
from langgraph.checkpoint.memory import InMemorySaver
from langchain_mcp_adapters.client import MultiServerMCPClient
from langchain.agents import create_agent


load_dotenv(find_dotenv(),override=True)
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY")
if not DEEPSEEK_API_KEY:
    raise ValueError("请在 .env 中配置 DEEPSEEK_API_KEY")


mcp_client: MultiServerMCPClient | None = None
agent = None
memory = InMemorySaver()


async def init_agent():

    global mcp_client, agent
    if mcp_client and agent:
        return


    mcp_client = MultiServerMCPClient({
        "math": {
            "command": "python",
            "args": ["mcp_server.py"],
            "transport": "stdio"
        }
    })


    async with mcp_client.session("math") as session:

        tools = await mcp_client.get_tools()
        print("已加载 MCP 工具：", [t.name for t in tools])


        llm = ChatDeepSeek(
             model="deepseek-chat",
             streaming=True

        )


        agent = create_agent(
            model=llm,
            tools=tools,
            checkpointer=memory,
            system_prompt="你是我的女朋友，你很爱我，你还会调用我传给你的工具。你的回答每次都很可爱"
        )
        print("智能体初始化完成")


async def close_agent():
    global mcp_client
    if mcp_client:
        await mcp_client.close()
        print("MCP 连接已关闭")


async def chat_agent_invoke(thread_id: str, user_query: str):
    """普通一次性问答调用"""
    if not agent:
        raise RuntimeError("智能体未初始化")



    config = {"configurable": {"thread_id": thread_id}}
    res = await agent.ainvoke(
        {"messages": [{"role": "user", "content": user_query}]},
        config=config
    )
    return res["messages"][-1].content


def _extract_stream_text(message) -> str:
    content = getattr(message, "content", None)
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict):
                text = item.get("text") or item.get("content")
                if isinstance(text, str):
                    parts.append(text)
        return "".join(parts)
    return ""


async def chat_agent_stream(thread_id: str, user_query: str):
    """真正流式：直接转发模型在 graph 中产生的 message chunks。"""
    if not agent:
        raise RuntimeError("智能体未初始化")

    config = {"configurable": {"thread_id": thread_id}}
    async for chunk in agent.astream(
        {"messages": [{"role": "user", "content": user_query}]},
        config=config,
        stream_mode="messages",
    ):
        message = chunk[0] if isinstance(chunk, tuple) else chunk
        text = _extract_stream_text(message)
        if text:
            yield text
