from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import uvicorn
from contextlib import asynccontextmanager
from pathlib import Path
import sys

sys.path.append(str(Path(__file__).resolve().parents[1] / "db"))

from agent_builder import init_agent, close_agent, chat_agent_invoke, chat_agent_stream
from user_store import authenticate_user, create_user, init_user_db

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_user_db()
    try:
        await init_agent()
        print("智能体初始化完成")
    except Exception as e:
        print(f"智能体初始化失败: {e}")
    yield
    await close_agent()

app = FastAPI(title="LangGraph+MCP+智谱 智能体问答服务", lifespan=lifespan)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    thread_id: str
    question: str


class AuthRequest(BaseModel):
    username: str
    password: str


@app.post("/auth/register")
async def register(req: AuthRequest):
    try:
        user = create_user(req.username, req.password)
        return {"message": "注册成功", "user": user}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/auth/login")
async def login(req: AuthRequest):
    user = authenticate_user(req.username, req.password)
    if user is None:
        raise HTTPException(status_code=401, detail="用户名或密码错误")
    return {"message": "登录成功！", "user": user}


@app.post("/agent/chat")
async def normal_chat(req: ChatRequest):
    try:
        answer = await chat_agent_invoke(req.thread_id, req.question)
        return {"answer": answer}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/agent/chat/stream")
async def stream_chat(req: ChatRequest):
    try:
        generator = chat_agent_stream(req.thread_id, req.question)
        return StreamingResponse(generator, media_type="text/plain")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
