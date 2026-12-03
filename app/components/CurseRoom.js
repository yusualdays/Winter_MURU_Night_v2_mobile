'use client';

// 🕯️ 저주의 방: 찻집 구석에 숨은 방 (다가가야만 작은 촛불 버튼이 떠요)
//  - 밖에서 화난 일을 종이에 적고 → 🔥 화로에 넣으면 활활 타서 사라져요
//  - ❗ 쓴 내용은 어디에도 저장하지 않아요 (Firebase·localStorage 둘 다 X). 나만 보고 태우기
//  - 태운 횟수만 이 기기에 숫자로 남아요 (localStorage "curseBurned")

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { setTempMute } from '../lib/sound';
import { hasItem } from '../lib/collect';
import ItemFound from './ItemFound';

const MAX = 200;
const AFTER = [
  '재가 되어 날아갔어요.',
  '저주는 연기가 되어 굴뚝으로 빠져나갔어요.',
  '화로가 맛있게 먹었어요. 꺼억.',
  '다 탔어요. 이제 조금 가벼워졌길.',
  '불꽃이 대신 화내 줬어요.',
];
const PLACEHOLDERS = [
  '예) 오늘 내 말 끊은 부장님, 퇴근길 엘리베이터 매 층마다 서라',
  '예) 새치기한 사람, 평생 양말 한 짝만 잃어버려라',
  '예) 답장 안 하는 너, 라면 물 항상 조금 많아라',
];

function readCount() {
  try {
    return Number(localStorage.getItem('curseBurned') || 0) || 0;
  } catch {
    return 0;
  }
}

function Candle({ x, delay = 0 }) {
  return (
    <div className="pointer-events-none absolute bottom-0" style={{ left: x }}>
      <motion.div
        className="mx-auto h-4 w-2.5 rounded-full"
        style={{ background: 'radial-gradient(circle at 50% 70%, #fff3b0, #ff9a2e 60%, transparent 70%)', boxShadow: '0 0 18px 6px rgba(255,150,40,.35)' }}
        animate={{ scaleY: [1, 1.25, 0.9, 1.15, 1], x: [0, 1, -1, 0] }}
        transition={{ duration: 1.6, repeat: Infinity, delay }}
      />
      <div className="mx-auto h-8 w-4 border-2 border-[#2b1d1a] bg-[#e9dcc0]" />
    </div>
  );
}

function Embers({ n = 26 }) {
  const list = useMemo(
    () => Array.from({ length: n }, (_, i) => ({ i, x: (Math.random() - 0.5) * 220, d: 0.8 + Math.random() * 1.2, s: 3 + Math.random() * 5, w: Math.random() * 0.4 })),
    [n]
  );
  return list.map((e) => (
    <motion.span
      key={e.i}
      className="absolute left-1/2 top-1/2 rounded-sm"
      style={{ width: e.s, height: e.s, background: e.i % 3 ? '#ff8a2a' : '#ffe08a' }}
      initial={{ x: 0, y: 0, opacity: 1 }}
      animate={{ x: e.x, y: -160 - Math.random() * 120, opacity: 0 }}
      transition={{ duration: e.d, delay: e.w, ease: 'easeOut' }}
    />
  ));
}

export default function CurseRoom({ open, onClose }) {
  const [mounted, setMounted] = useState(false);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState('write'); // write → burning → done
  const [count, setCount] = useState(0);
  const [after, setAfter] = useState(AFTER[0]);
  const [ember, setEmber] = useState(false); // 🔥 火: 세 장째 태우면 화로 속에 불씨가 남아요
  const [fireOpen, setFireOpen] = useState(false);
  const ph = useMemo(() => PLACEHOLDERS[Math.floor(Math.random() * PLACEHOLDERS.length)], [open]);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    setCount(readCount());
    setPhase('write');
    setText('');
    setTempMute(true); // 🔇 방에 있는 동안 찻집 BGM·효과음 전부 끔 (나가면 원래대로)
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      setTempMute(false);
    };
  }, [open, onClose]);

  const burn = () => {
    if (!text.trim() || phase !== 'write') return;
    setPhase('burning');
    setAfter(AFTER[Math.floor(Math.random() * AFTER.length)]);
    setTimeout(() => {
      setText(''); // 내용은 여기서 완전히 지워져요
      const c = readCount() + 1;
      try {
        localStorage.setItem('curseBurned', String(c));
      } catch {}
      setCount(c);
      setEmber(c >= 3 && !hasItem('fire'));
      setPhase('done');
    }, 1900);
  };

  if (!mounted) return null;

  return createPortal(
    <>
    <AnimatePresence>
      {open && (
        <motion.div
          key="curse"
          role="dialog"
          aria-label="저주의 방"
          className="fixed inset-0 z-50 flex items-center justify-center p-3"
          style={{ background: 'radial-gradient(ellipse at 50% 85%, rgba(120,30,20,.55), rgba(8,4,6,.96) 70%)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
          onClick={(e) => e.target === e.currentTarget && phase !== 'burning' && onClose()}
        >
          <div className="relative w-full max-w-[460px] text-[#f1e4cf]">
            <button onClick={onClose} disabled={phase === 'burning'} className="absolute -top-1 right-0 z-10 px-2 text-2xl text-[#c9a98a] hover:text-white disabled:opacity-30" aria-label="나가기">
              ×
            </button>
            <h2 className="mb-1 text-center text-2xl font-bold" style={{ textShadow: '0 0 12px rgba(255,90,40,.6)' }}>🕯️ 저주의 방 🕯️</h2>
            <p className="mb-4 text-center text-sm text-[#c9a98a]">
              밖에서 화났던 일, 여기다 실컷 퍼부으세요.
              <br />
              적은 건 아무에게도 보이지 않고, 태우면 영영 사라져요.
            </p>

            {/* 종이 */}
            <div className="relative h-[210px]">
              <AnimatePresence mode="wait">
                {phase === 'write' && (
                  <motion.div key="paper" className="h-full" exit={{ opacity: 0 }}>
                    <textarea
                      autoFocus
                      value={text}
                      maxLength={MAX}
                      onChange={(e) => setText(e.target.value)}
                      placeholder={ph}
                      className="h-full w-full resize-none border-4 border-[#2b1d1a] bg-[#efe2c4] p-4 text-[15px] leading-relaxed text-[#3a2418] outline-none placeholder:text-[#a8916f]"
                      style={{ fontFamily: 'inherit', boxShadow: 'inset 0 0 30px rgba(120,70,30,.25)' }}
                    />
                    <span className="absolute bottom-2 right-3 text-xs text-[#8a6d50]">{text.length}/{MAX}</span>
                  </motion.div>
                )}
                {phase === 'burning' && (
                  <motion.div key="burn" className="relative h-full">
                    <motion.div
                      className="h-full overflow-hidden whitespace-pre-wrap break-words border-4 border-[#2b1d1a] bg-[#efe2c4] p-4 text-[15px] leading-relaxed text-[#3a2418]"
                      initial={{ clipPath: 'inset(0 0 0 0)', filter: 'brightness(1)' }}
                      animate={{ clipPath: 'inset(0 0 100% 0)', filter: ['brightness(1)', 'brightness(.6) sepia(1) saturate(3)', 'brightness(.2)'], y: [0, 6, 40] }}
                      transition={{ duration: 1.7, ease: 'easeIn' }}
                    >
                      {text}
                    </motion.div>
                    <Embers />
                  </motion.div>
                )}
                {phase === 'done' && (
                  <motion.div key="done" className="flex h-full flex-col items-center justify-center gap-2 text-center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    <div className="text-4xl">💨</div>
                    <p className="text-lg">{after}</p>
                    <p className="text-xs text-[#a7826a]">이 기기에서 지금까지 태운 저주 {count}장</p>
                    {ember && (
                      <motion.button
                        onClick={() => (setEmber(false), setFireOpen(true))}
                        className="mt-2 border-4 border-[#2b1d1a] bg-[#3a1a12] px-3 py-1.5 text-sm text-amber-200"
                        animate={{ boxShadow: ['0 0 0 rgba(255,120,40,0)', '0 0 18px rgba(255,120,40,.8)', '0 0 0 rgba(255,120,40,0)'] }}
                        transition={{ duration: 1.6, repeat: Infinity }}
                      >
                        …화로 속에 아직 뭔가 빛나요 🔥
                      </motion.button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 화로 + 촛불 */}
            <div className="relative mt-4 h-20">
              <Candle x="6%" />
              <Candle x="16%" delay={0.5} />
              <Candle x="74%" delay={0.3} />
              <Candle x="84%" delay={0.8} />
              <div className="absolute bottom-0 left-1/2 w-40 -translate-x-1/2">
                <motion.div
                  className="mx-auto h-10 w-28 rounded-t-full"
                  style={{ background: 'radial-gradient(ellipse at 50% 100%, #ffe08a, #ff6a1a 45%, rgba(200,30,10,.0) 75%)' }}
                  animate={phase === 'burning' ? { scaleY: [1, 2.4, 2, 2.6, 1], scaleX: [1, 1.3, 1.2, 1.3, 1] } : { scaleY: [1, 1.15, 0.95, 1.1, 1] }}
                  transition={phase === 'burning' ? { duration: 1.9 } : { duration: 1.4, repeat: Infinity }}
                />
                <div className="h-6 border-4 border-[#2b1d1a] bg-[#4a2f22]" />
              </div>
            </div>

            <div className="mt-4 flex justify-center gap-2">
              {phase === 'done' ? (
                <>
                  <button onClick={() => setPhase('write')} className="border-4 border-[#2b1d1a] bg-[#7a2a1c] px-4 py-2 font-bold text-white hover:bg-[#93331f]">📝 한 장 더</button>
                  <button onClick={onClose} className="border-4 border-[#2b1d1a] bg-[#3a2a22] px-4 py-2 text-[#f1e4cf] hover:bg-[#4a372c]">찻집으로 돌아가기</button>
                </>
              ) : (
                <button
                  onClick={burn}
                  disabled={!text.trim() || phase !== 'write'}
                  className="border-4 border-[#2b1d1a] bg-[#b6411f] px-6 py-2 font-bold text-white hover:bg-[#cf4e26] disabled:opacity-40"
                >
                  🔥 화로에 넣기
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    <ItemFound id={fireOpen ? 'fire' : null} onClose={() => setFireOpen(false)} />
    </>,
    document.body
  );
}
