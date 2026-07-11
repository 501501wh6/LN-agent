'use client';

import {  useState } from 'react';
import { loginUser, registerUser } from '../lib/api';
import { useAppRouter } from '../lib/router';

type Mode = 'login' | 'register';

export default function LoginPage() {
  const router = useAppRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const isLogin = mode === 'login';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.trim() || !password) {
      setMessage('请输入用户名和密码');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      if (isLogin) {
        await loginUser({ username, password });
        router.goChat();
        return;
      }

      await registerUser({ username, password });
      setMessage('注册成功，请登录');
      setMode('login');
      setPassword('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '请求失败');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f3eb] px-4 py-10 text-[#1f2a2e]"
      style={{
      backgroundImage: 'url("/晴空.gif")',
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center',
    }}>
      <section className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md flex-col justify-center">
        <div className="border border-[#d8d0c2] bg-white p-8 shadow-sm">
          <div className="mb-8">
            <p className="text-sm font-medium text-[#5b6d74]">Assistant Linlin</p>
            <h1 className="mt-2 text-3xl font-semibold">
              {isLogin ? '登录' : '注册'}
            </h1>
          </div>


          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-medium">用户名</span>
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="h-11 w-full border border-[#c9c0b2] px-3 outline-none transition focus:border-[#375e68]"
                autoComplete="username"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium">密码</span>
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-11 w-full border border-[#c9c0b2] px-3 outline-none transition focus:border-[#375e68]"
                type="password"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
              />
            </label>

            {message && (
              <p className="text-sm text-[#9a4b3e]">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full bg-[#375e68] px-4 font-medium text-white transition hover:bg-[#294850] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? '处理中...' : isLogin ? '登录' : '注册'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setMode(isLogin ? 'register' : 'login');
              setMessage('');
            }}
            className="mt-6 w-full text-sm font-medium text-[#375e68] hover:text-[#294850]"
          >
            {isLogin ? '没有账号？去注册' : '已有账号？去登录'}
          </button>
        </div>
      </section>
    </main>
  );
}
