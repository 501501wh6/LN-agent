# Next.js Front 接口调用文档

项目路径：`D:\LN-agent\nextjs-front`

代码来源：
- API 地址常量与页面跳转：`app/lib/router.ts`
- API 调用封装：`app/lib/api.ts`
- 登录/注册页面：`app/login/page.tsx`
- 聊天页面：`app/chat/page.tsx`

## 1. 前端接口概览

该 Next.js 项目当前没有定义自己的 App Router API Route，也没有 `pages/api`。前端通过浏览器端 `fetch` 直接调用 FastAPI 后端。

后端基础地址由 `app/lib/router.ts` 决定：

```ts
export const API_BASE_URL = process.env.NODE_ENV === 'development'
  ? 'http://127.0.0.1:8000'
  : '/api/proxy';
```

环境差异：

| 环境 | `API_BASE_URL` | 实际请求目标 |
| --- | --- | --- |
| development | `http://127.0.0.1:8000` | 本地 FastAPI 服务 |
| production | `/api/proxy` | 期望由部署环境代理到后端 |

注意：当前仓库未看到 `/api/proxy` 对应的 Next.js API route 或 rewrite 配置。生产环境需要额外配置代理，否则接口会 404。

## 2. API 常量

定义位置：`app/lib/router.ts`

| 常量 | URL |
| --- | --- |
| `LOGIN_API` | `${API_BASE_URL}/auth/login` |
| `REGISTER_API` | `${API_BASE_URL}/auth/register` |
| `AGENT_CHAT_API` | `${API_BASE_URL}/agent/chat` |
| `AGENT_CHAT_STREAM_API` | `${API_BASE_URL}/agent/chat/stream` |

## 3. 通用请求约定

所有接口均使用 `POST`。

请求头：

```http
Content-Type: application/json
```

错误处理：
- 普通 JSON 接口会先尝试 `res.json()`。
- 当 `res.ok === false` 时，优先抛出后端返回的 `detail` 字段。
- 如果没有 `detail`，会抛出默认错误信息。

## 4. 类型定义

定义位置：`app/lib/api.ts`

### AuthPayload

```ts
type AuthPayload = {
  username: string;
  password: string;
};
```

### THREAD_ID

```ts
export const THREAD_ID = `chat_${Date.now()}`;
```

说明：
- 页面首次加载该模块时生成一个线程 ID。
- `fetchAgentChat` 和 `streamAgentChat` 共用该 ID。
- 刷新页面后会生成新的线程 ID，后端会话上下文随之变化。

## 5. 封装函数

### 5.1 loginUser

定义：

```ts
export function loginUser(payload: AuthPayload)
```

调用后端：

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

成功返回：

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

失败行为：
- 后端返回非 2xx 时抛出 `Error(data.detail || 'Request failed')`。

页面使用：
- `app/login/page.tsx`
- 登录成功后调用 `router.goChat()` 跳转到 `/chat`。

### 5.2 registerUser

定义：

```ts
export function registerUser(payload: AuthPayload)
```

调用后端：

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

成功返回：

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

失败行为：
- 后端返回非 2xx 时抛出 `Error(data.detail || 'Request failed')`。

页面使用：
- `app/login/page.tsx`
- 注册成功后页面切换回登录模式，并清空密码。

### 5.3 fetchAgentChat

定义：

```ts
export async function fetchAgentChat(question: string)
```

调用后端：

```http
POST /agent/chat
```

请求体由前端自动拼接：

```json
{
  "thread_id": "chat_1783740000000",
  "question": "你好"
}
```

成功返回：

```json
{
  "answer": "Agent 返回的完整回答文本"
}
```

失败行为：
- 后端返回非 2xx 时抛出 `Error(data.detail || \`Request failed: ${res.status}\`)`。
- 捕获到请求错误时会输出 `console.error('Request error:', err)` 并继续向上抛出。

页面使用：
- `app/chat/page.tsx`
- `handleSend()` 调用该函数，并将 `data.answer` 写入页面状态。
- 当前聊天页按 Enter 发送普通问答请求。

### 5.4 streamAgentChat

定义：

```ts
export async function streamAgentChat(
  question: string,
  onMessage: (chunk: string) => void,
  onEnd: () => void
)
```

调用后端：

```http
POST /agent/chat/stream
```

请求体由前端自动拼接：

```json
{
  "thread_id": "chat_1783740000000",
  "question": "你好"
}
```

成功响应：
- 后端返回 `text/plain` 流。
- 前端使用 `res.body.getReader()` 持续读取。
- 每个 chunk 会经过 `TextDecoder('utf-8')` 解码后传入 `onMessage(chunk)`。
- 流结束时调用 `onEnd()`，Promise resolve 为完整拼接后的字符串。

失败行为：
- 后端返回非 2xx 时，尝试读取 JSON 错误并 reject。
- 没有 `res.body` 时 reject `No response body`。
- catch 分支会调用 `onEnd()` 并 reject 原错误。

页面使用：
- `app/chat/page.tsx`
- 已定义 `handleStreamSend()`，但当前 UI 按钮和 Enter 发送逻辑默认调用 `handleSend()`，因此流式函数暂未作为默认发送方式。

## 6. 页面与接口关系

| 页面 | 路径 | 调用接口 |
| --- | --- | --- |
| 登录/注册页 | `/login` | `loginUser`, `registerUser` |
| 聊天页 | `/chat` | `fetchAgentChat`, `streamAgentChat` |

## 7. 前端路由封装

定义位置：`app/lib/router.ts`

```ts
export function useAppRouter() {
  const router = useRouter();
  return {
    goLogin: () => router.push('/login'),
    goChat: () => router.push('/chat'),
    back: () => router.back()
  };
}
```

该封装不是 HTTP 接口，只是页面导航工具。

## 8. 调用示例

### 登录

```ts
await loginUser({
  username: 'alice',
  password: '123456',
});
```

### 注册

```ts
await registerUser({
  username: 'alice',
  password: '123456',
});
```

### 普通聊天

```ts
const data = await fetchAgentChat('你好');
console.log(data.answer);
```

### 流式聊天

```ts
await streamAgentChat(
  '你好',
  (chunk) => {
    console.log('chunk:', chunk);
  },
  () => {
    console.log('stream ended');
  }
);
```

## 9. 联调注意事项

- 本地开发时需要先启动 FastAPI 后端，确保 `http://127.0.0.1:8000` 可访问。
- 后端 `/agent/chat/stream` 返回纯文本流，不是 SSE，因此前端实现正确使用了 `ReadableStream`，不应改成 `EventSource`，除非后端同步改成 SSE。
- 当前前端没有保存登录态，也没有携带 token/cookie 到聊天接口；后端也没有鉴权要求。
- 生产环境的 `/api/proxy` 需要补充部署层反向代理、Next.js rewrite，或新增 Next.js API route 进行转发。
- `THREAD_ID` 是模块级常量，同一页面生命周期内会复用；如果需要多会话列表，应改为由会话管理模块显式生成和保存。
