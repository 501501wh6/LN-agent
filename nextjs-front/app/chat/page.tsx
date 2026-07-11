// app/chat/page.tsx
'use client';
import { fetchAgentChat, streamAgentChat } from '../lib/api';
import { useRef, useState } from 'react';

export default function ChatPage() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  


const musicList = [
  { name: '周杰伦-晴天', src: '/周杰伦-晴天.mp3' },
  { name: '周杰伦-不能说的秘密', src: '/周杰伦-不能说的秘密.mp3' },
  { name: '/Rie Fu - Life is Like a Boat.mp3', src: '/Rie Fu - Life is Like a Boat.mp3' },
];

const [musicOpen, setMusicOpen] = useState(false);
const [currentMusic, setCurrentMusic] = useState(musicList[0]);
const [musicPlaying, setMusicPlaying] = useState(false);
const audioRef = useRef<HTMLAudioElement | null>(null);

function handleSelectMusic(music: typeof musicList[number]) {
  setCurrentMusic(music);
  setMusicOpen(false);
  setMusicPlaying(true);

  setTimeout(() => {
    audioRef.current?.play().catch(() => {});
  }, 0);
}

function toggleMusic() {
  if (!audioRef.current) return;

  if (musicPlaying) {
    audioRef.current.pause();
    setMusicPlaying(false);
  } else {
    audioRef.current.play().catch(() => {});
    setMusicPlaying(true);
  }
}
  // 普通请求
  const handleSend = async () => {
    if (!question.trim() || loading) return;
    setLoading(true);
    setAnswer('');
    try {
      const data = await fetchAgentChat(question);
      setAnswer(data.answer);
    } catch (error) {
      setAnswer(error instanceof Error ? error.message : '请求失败');
    } finally {
      setLoading(false);
    }
  };

  // 流式请求（推荐智能体使用）
  const handleStreamSend = async () => {
    if (!question.trim() || loading) return;
    setLoading(true);
    setAnswer('');
    try {
      await streamAgentChat(
        question,
        (chunk) => setAnswer(prev => prev + chunk),
        () => setLoading(false)
      );
    } catch {
      setLoading(false);
    }
  };

  // ✨ 新增：处理键盘按下事件
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // 如果按下了 Enter 键，并且没有同时按下 Shift 键
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault(); // 阻止 textarea 默认的换行行为
      handleSend();       // 触发发送逻辑（如果要用流式输出，这里可以换成 handleStreamSend()）
    }
    // 如果按下了 Shift + Enter，则不拦截，让浏览器执行默认的换行操作
  };

  return (
    <main 
      className="min-h-screen bg-[#f7f3eb] px-4 py-10 text-[#1f2a2e]"
      style={{
        backgroundImage: 'url("/晴空.gif")',
        backgroundSize: 'cover',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center',
      }}
    >
     
<div style={{ position: 'relative', display: 'inline-block' }}>
  <button type="button" onClick={() => setMusicOpen(prev => !prev)}>
    选择音乐：{currentMusic.name}
  </button>

  {musicOpen && (
    <div
      style={{
        position: 'absolute',
        top: '100%',
        left: 0,
        marginTop: '0.5rem',
        width: '160px',
        background: '#fff',
        border: '1px solid #ddd',
        boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        zIndex: 10,
      }}
    >
      {musicList.map((music) => (
        <button
          key={music.src}
          type="button"
          onClick={() => handleSelectMusic(music)}
          style={{
            display: 'block',
            width: '100%',
            padding: '0.6rem 0.8rem',
            textAlign: 'left',
            background: music.src === currentMusic.src ? '#f2f2f2' : '#fff',
            border: 0,
            cursor: 'pointer',
          }}
        >
          {music.name}
        </button>
      ))}
    </div>
  )}

  <button type="button" onClick={toggleMusic} style={{ marginLeft: '0.5rem' }}>
    {musicPlaying ? '暂停' : '播放'}
  </button>

  <audio ref={audioRef} src={currentMusic.src} loop />
</div>

      <h1>あなたの補助役</h1>
      
      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        onKeyDown={handleKeyDown} // ✨ 绑定键盘事件
        placeholder="说点什么吧... (Enter 发送, Shift+Enter 换行)"
        rows={4}
        style={{ width: '100%', margin: '1rem 0' }}
      />
      
      <button onClick={handleStreamSend} disabled={loading}>
        {loading ? 'しばらくお待ちください' : 'Send to her'}
      </button>
      
      <div style={{ marginTop: '2rem', border: '1px solid #eee', padding: '1rem' }}>
        <h4>回答：</h4>
        <p>{answer || '暂无回答'}</p>
      </div>
    </main>
  );
}