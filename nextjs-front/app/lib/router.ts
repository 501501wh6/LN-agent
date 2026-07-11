// lib/router.ts
'use client';
import { useRouter } from 'next/navigation';

export const API_BASE_URL = process.env.NODE_ENV === 'development'
  ? 'http://127.0.0.1:8000'
  : '/api/proxy';

// 两个接口地址
export const AGENT_CHAT_API = `${API_BASE_URL}/agent/chat`;
export const AGENT_CHAT_STREAM_API = `${API_BASE_URL}/agent/chat/stream`;
export const LOGIN_API = `${API_BASE_URL}/auth/login`;
export const REGISTER_API = `${API_BASE_URL}/auth/register`;

export function useAppRouter() {
  const router = useRouter();
  return {
    goLogin: () => router.push('/login'),
    goChat: () => router.push('/chat'),
    back: () => router.back()
  };
}
