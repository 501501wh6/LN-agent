# FastAPI Backend 接口文档

项目路径：`D:\LN-agent\fastapi-backend`

代码来源：
- HTTP 服务入口：`agent-core/main.py`
- 用户存储：`db/user_store.py`
- Agent 调用：`agent-core/agent_builder.py`
- MCP 工具服务：`agent-core/mcp_server.py`

## 1. 服务概览

FastAPI 服务默认在本地启动：

```bash
python agent-core/main.py
```

默认监听地址：

```text
http://127.0.0.1:8000
```

服务配置：
- CORS：允许所有来源、方法、请求头。
- 生命周期启动时会初始化 SQLite 用户表，并尝试初始化 LangGraph Agent。
- FastAPI 内置文档地址通常为：
  - Swagger UI：`http://127.0.0.1:8000/docs`
  - OpenAPI JSON：`http://127.0.0.1:8000/openapi.json`

## 2. 通用约定

### Content-Type

除流式响应外，请求与响应均使用 JSON：

```http
Content-Type: application/json
```

### 错误响应

FastAPI 抛出 `HTTPException` 时，响应结构为：

```json
{
  "detail": "错误详情"
}
```

常见状态码：
- `400`：注册参数不合法或用户名已存在。
- `401`：登录失败。
- `422`：请求体字段缺失或类型错误，由 FastAPI/Pydantic 自动返回。
- `500`：服务内部错误，例如 Agent 未初始化、模型调用失败等。

## 3. 数据模型

### AuthRequest

用于注册和登录。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `username` | string | 是 | 用户名。后端会 `strip()` 去除前后空白；注册时不能为空。 |
| `password` | string | 是 | 密码。注册时长度必须不少于 6 位。 |

示例：

```json
{
  "username": "alice",
  "password": "123456"
}
```

### ChatRequest

用于普通聊天和流式聊天。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `thread_id` | string | 是 | 会话线程 ID，用于 LangGraph checkpointer 维持上下文。 |
| `question` | string | 是 | 用户输入的问题。 |

示例：

```json
{
  "thread_id": "chat_1783740000000",
  "question": "你好"
}
```

### User

注册和登录成功时返回的用户对象。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | number | SQLite 自增用户 ID。 |
| `username` | string | 用户名。 |
| `created_at` | string | UTC ISO 8601 创建时间。 |

示例：

```json
{
  "id": 1,
  "username": "alice",
  "created_at": "2026-07-11T02:30:00.000000+00:00"
}
```

## 4. 接口列表

| 方法 | 路径 | 功能 | 响应类型 |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | 用户注册 | JSON |
| `POST` | `/auth/login` | 用户登录 | JSON |
| `POST` | `/agent/chat` | 普通 Agent 问答 | JSON |
| `POST` | `/agent/chat/stream` | 流式 Agent 问答 | `text/plain` 流 |

## 5. 认证接口

### 5.1 用户注册

```http
POST /auth/register
```

请求体：

```json
{
  "username": "alice",
  "password": "123456"
}
```

成功响应：

```json
{
  "message": "注册成功",
  "user": {
    "id": 1,
    "username": "alice",
    "created_at": "2026-07-11T02:30:00.000000+00:00"
  }
}
```

失败响应示例：

用户名为空：

```http
HTTP/1.1 400 Bad Request
```

```json
{
  "detail": "Username is required"
}
```

密码长度不足：

```http
HTTP/1.1 400 Bad Request
```

```json
{
  "detail": "Password must be at least 6 characters"
}
```

用户名已存在：

```http
HTTP/1.1 400 Bad Request
```

```json
{
  "detail": "Username already exists"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:8000/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"alice\",\"password\":\"123456\"}"
```

### 5.2 用户登录

```http
POST /auth/login
```

请求体：

```json
{
  "username": "alice",
  "password": "123456"
}
```

成功响应：

```json
{
  "message": "登录成功",
  "user": {
    "id": 1,
    "username": "alice",
    "created_at": "2026-07-11T02:30:00.000000+00:00"
  }
}
```

失败响应示例：

```http
HTTP/1.1 401 Unauthorized
```

```json
{
  "detail": "用户名或密码错误"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:8000/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"alice\",\"password\":\"123456\"}"
```

## 6. Agent 接口

### 6.1 普通问答

```http
POST /agent/chat
```

请求体：

```json
{
  "thread_id": "chat_1783740000000",
  "question": "请介绍一下你自己"
}
```

成功响应：

```json
{
  "answer": "Agent 返回的完整回答文本"
}
```

失败响应示例：

```http
HTTP/1.1 500 Internal Server Error
```

```json
{
  "detail": "智能体未初始化或模型调用错误"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:8000/agent/chat \
  -H "Content-Type: application/json" \
  -d "{\"thread_id\":\"chat_1783740000000\",\"question\":\"你好\"}"
```

### 6.2 流式问答

```http
POST /agent/chat/stream
```

请求体：

```json
{
  "thread_id": "chat_1783740000000",
  "question": "请写一段简短介绍"
}
```

成功响应：

```http
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8
```

响应体为连续文本流。每次 Agent 产生可用内容时，后端通过 `StreamingResponse` 发送一段文本。该接口不是 SSE 格式，没有 `data:` 前缀，也没有事件名。

前端读取方式应使用 `ReadableStream.getReader()` 和 `TextDecoder`。

curl 示例：

```bash
curl -N -X POST http://127.0.0.1:8000/agent/chat/stream \
  -H "Content-Type: application/json" \
  -d "{\"thread_id\":\"chat_1783740000000\",\"question\":\"你好\"}"
```

## 7. 用户数据存储

用户数据存储在：

```text
fastapi-backend/db/users.sqlite3
```

表结构：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | INTEGER | 主键，自增。 |
| `username` | TEXT | 唯一用户名。 |
| `password_hash` | TEXT | PBKDF2-HMAC-SHA256 密码哈希。 |
| `salt` | TEXT | 16 字节随机盐的 hex 字符串。 |
| `created_at` | TEXT | UTC ISO 8601 创建时间。 |

密码策略：
- 哈希算法：PBKDF2-HMAC-SHA256
- 迭代次数：`200000`
- 注册时密码长度至少 6 位

当前接口不会返回 token，也没有鉴权中间件。登录成功后前端只跳转页面，不携带会话凭证。

## 8. Agent 与 MCP 依赖

Agent 初始化位于 `agent-core/agent_builder.py`：
- 读取 `.env` 中的 `DEEPSEEK_API_KEY`。
- 使用 `langchain_deepseek.ChatDeepSeek(model="deepseek-chat")`。
- 使用 `InMemorySaver` 按 `thread_id` 保存会话上下文。
- 通过 `MultiServerMCPClient` 以 stdio 方式启动 `mcp_server.py`。

`mcp_server.py` 中注册的 MCP 工具：

| 工具名 | 参数 | 返回 | 说明 |
| --- | --- | --- | --- |
| `add` | `a: int`, `b: int` | `int` | 加法工具。 |
| `multiply` | `a: int`, `b: int` | `int` | 乘法工具。 |
| `get_github` | 无 | JSON | 调用 GitHub 仓库接口。当前 URL 为占位仓库。 |
| `get_weather_from_api` | `city: str` | JSON | 调用 wttr.in 获取天气。 |
| `show_custom_popup` | 无 | 无 | 使用 tkinter 显示本地弹窗。 |

这些 MCP 工具不是 HTTP API，供 Agent 内部调用。

## 9. 联调注意事项

- 后端启动路径会影响 MCP server 的相对路径。`agent_builder.py` 中 `args: ["mcp_server.py"]` 使用相对路径，建议从 `fastapi-backend/agent-core` 目录启动，或改为绝对路径。
- `.env` 必须配置 `DEEPSEEK_API_KEY`，否则 `agent_builder.py` 导入时会抛错。
- `/agent/chat/stream` 是纯文本流，不是 SSE；前端不要使用 `EventSource`。
- 当前 CORS 为全开放，适合本地开发，生产环境建议收紧。
