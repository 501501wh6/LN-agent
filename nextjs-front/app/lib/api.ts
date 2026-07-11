// lib/api.ts
import { AGENT_CHAT_API, AGENT_CHAT_STREAM_API, LOGIN_API, REGISTER_API } from './router';

export const THREAD_ID = `chat_${Date.now()}`;

type AuthPayload = {
  username: string;
  password: string;
};

async function authRequest(url: string, payload: AuthPayload) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.detail || 'Request failed');
  }

  return data;
}

export function loginUser(payload: AuthPayload) {
  return authRequest(LOGIN_API, payload);
}

export function registerUser(payload: AuthPayload) {
  return authRequest(REGISTER_API, payload);
}

export async function fetchAgentChat(question: string) {
  try {
    const res = await fetch(AGENT_CHAT_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        thread_id: THREAD_ID,
        question,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `Request failed: ${res.status}`);
    }
    return data;
  } catch (err) {
    console.error('Request error:', err);
    throw err;
  }
}

export async function streamAgentChat(
  question: string,
  onMessage: (chunk: string) => void,
  onEnd: () => void
) {
  return new Promise(async (resolve, reject) => {
    try {
      const res = await fetch(AGENT_CHAT_STREAM_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          thread_id: THREAD_ID,
          question,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return reject(new Error(data.detail || `Request failed: ${res.status}`));
      }
      if (!res.body) return reject(new Error('No response body'));
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let result = '';

      async function read() {
        const { done, value } = await reader.read();
        if (done) {
          onEnd();
          resolve(result);
          return;
        }
        const text = decoder.decode(value, { stream: true });
        result += text;
        onMessage(text);
        read();
      }
      read();
    } catch (e) {
      reject(e);
      onEnd();
    }
  });
}

