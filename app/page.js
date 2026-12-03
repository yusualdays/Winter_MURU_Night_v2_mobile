'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import CharacterCustomizer from './components/CharacterCustomizer';
import { DEFAULT_LOOK, normalizeLook } from './lib/pixelCharacter';
import { getLook, saveLook } from './lib/session';
import { playEnterSound } from './lib/doorbell';
import EntranceScene from './components/EntranceScene';
import LoadingScreen from './components/LoadingScreen';
import PixelCharacter from './components/PixelCharacter';
import { acceptInviteFromUrl } from './lib/invite';
import { checkName, claimName, verifyName, verifyHost, PIN_LEN } from './lib/names';

export default function EntranceGate() {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nickname, setNickname] = useState('');
  const [look, setLook] = useState(DEFAULT_LOOK);
  const [error, setError] = useState('');
  const [entering, setEntering] = useState(false); // 찻집으로 들어가는 중 (로딩 화면)
  // 🙋 다시 온 손님: 예전에 쓴 이름·모습이 있으면 [이대로 입장하기] 카드부터 (이름·모습은 이 기기 브라우저에 기억돼요)
  const [savedName, setSavedName] = useState('');
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  // 🪪 이름 지키기: { mode: "new"(비밀번호 정하기) | "verify"(내 이름 확인) | "host"(사장님 비밀번호), name }
  const [pinStep, setPinStep] = useState(null);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [busy, setBusy] = useState(false);
  // 🔑 코드가 붙은 링크(?invite=코드)로 오면 거실 입장 코드를 미리 기억해요 (찻집은 누구나)
  useEffect(() => {
    acceptInviteFromUrl();
  }, []);

  // 거실 화면을 미리 준비해 두기 → 입장할 때 더 빨리 열려요
  useEffect(() => {
    router.prefetch('/cafe');
  }, [router]);
  const inputRef = useRef(null);

  // 예전에 꾸민 캐릭터·닉네임이 있으면 불러오기
  useEffect(() => {
    const saved = getLook();
    if (saved) setLook(normalizeLook(saved));
    try {
      const n = localStorage.getItem('partyNickname') || '';
      setNickname(n);
      setSavedName(n.trim());
    } catch {}
  }, []);

  useEffect(() => {
    // 휴대폰에서는 키보드가 캐릭터 꾸미기 창을 가리니까 자동으로 키보드를 올리지 않아요
    if (isModalOpen && window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
  }, [isModalOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setIsModalOpen(false);
      setWelcomeOpen(false);
      setPinStep(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // 찻집으로 들어가기 (이름 확인이 끝난 뒤)
  const go = (name) => {
    try {
      localStorage.setItem('partyNickname', name);
    } catch {}
    saveLook(look); // 거실에 들어가면 Firebase 접속자 정보에도 함께 저장돼요
    setPinStep(null);
    setWelcomeOpen(false);
    setIsModalOpen(false);
    setEntering(true); // 찻집이 열릴 때까지 로딩 화면
    router.push('/cafe');
  };

  // 🪪 이 이름을 써도 되는지 확인 → 바로 입장 / 비밀번호 창
  const tryEnter = async (name) => {
    if (busy) return;
    setBusy(true);
    const status = await checkName(name);
    setBusy(false);
    if (status === 'ok') return go(name);
    setPin('');
    setPinError('');
    setPinStep({ mode: status, name });
  };

  const submitPin = async (e) => {
    e.preventDefault();
    if (!pinStep || busy) return;
    const { mode, name } = pinStep;
    const p = pin.trim();
    if (mode !== 'host' && !new RegExp(`^\\d{${PIN_LEN}}$`).test(p)) return setPinError(`숫자 ${PIN_LEN}자리를 넣어 주세요.`);
    if (!p) return setPinError('비밀번호를 넣어 주세요.');
    setBusy(true);
    let ok = false;
    if (mode === 'new') {
      const r = await claimName(name, p);
      if (r === 'taken') {
        setBusy(false);
        setPin('');
        setPinStep({ mode: 'verify', name });
        return setPinError('방금 다른 분이 이 이름을 먼저 정했어요. 내 이름이면 비밀번호를 넣어 주세요.');
      }
      ok = true; // 저장에 실패해도(인터넷·규칙 문제) 입장은 막지 않아요
    } else if (mode === 'verify') ok = await verifyName(name, p);
    else ok = await verifyHost(name, p);
    setBusy(false);
    if (ok) return go(name);
    setPin('');
    setPinError('비밀번호가 맞지 않아요.');
  };

  // 다른 이름 쓰기 → 이름·모습 고르기 창으로
  const pickOtherName = () => {
    setPinStep(null);
    setWelcomeOpen(false);
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = nickname.trim();
    if (!name) return setError('닉네임을 입력해 주세요.');
    if (name.length > 12)
      return setError('닉네임은 12자 이내로 입력해 주세요.');
    tryEnter(name);
  };

  return (
    <main className="relative min-h-screen min-h-dvh overflow-hidden bg-[#0b1026]">
      {/* 🍵 찻집(無害林) 가게 앞 — 배경은 계절마다 바뀌어요 */}
      <EntranceScene
        onEnter={() => {
          playEnterSound(); // 드르륵 + 딸랑
          setError('');
          if (savedName) setWelcomeOpen(true); // 다시 온 손님 → 이대로 입장 / 바꾸기
          else setIsModalOpen(true); // 처음 온 손님 → 이름·모습 고르기
        }}
      />

      {/* 🙋 다시 온 손님: 이대로 입장하기 */}
      {welcomeOpen && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setWelcomeOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs border-4 border-[#2b1d1a] bg-[#f5e6c8] px-5 pb-5 pt-4 text-center text-[#2b1d1a] shadow-[6px_6px_0_0_rgba(0,0,0,0.45)]"
            style={{ fontFamily: 'Galmuri11, sans-serif' }}
          >
            <div className="mx-auto mb-2 flex h-[140px] items-end justify-center">
              <PixelCharacter look={look} dir="down" scale={5} />
            </div>
            <p className="text-lg font-bold">{savedName}님,</p>
            <p className="mb-4 break-keep text-sm leading-relaxed">
              다시 오셨네요!
              <br />
              따뜻한 차 한 잔 준비할게요 🍵
            </p>
            <button
              type="button"
              onClick={() => tryEnter(savedName)}
              disabled={busy}
              className="mb-2 w-full border-4 border-[#2b1d1a] bg-amber-400 py-2.5 text-base font-bold shadow-[3px_3px_0_0_rgba(0,0,0,0.35)] active:translate-y-0.5 active:shadow-none"
            >
              🍵 이대로 입장하기
            </button>
            <button
              type="button"
              onClick={() => {
                setWelcomeOpen(false);
                setIsModalOpen(true);
              }}
              className="w-full border-4 border-[#2b1d1a] bg-white py-2 text-sm font-bold active:translate-y-0.5"
            >
              ✏️ 이름·모습 바꾸기
            </button>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div
          className="fixed inset-0 z-20 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-3"
          onClick={() => setIsModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[94vh] max-h-[94dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-t-2xl bg-slate-800 px-4 pt-5 shadow-2xl ring-1 ring-white/10 sm:rounded-2xl sm:p-5"
          >
            <p className="mb-1 text-xl"> </p>
            <label htmlFor="nickname" className="mb-2 block text-slate-200">
              😊 찻집에서 쓸 이름을 입력해 주세요
            </label>
            <input
              id="nickname"
              ref={inputRef}
              type="text"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setError('');
              }}
              placeholder="예: 눈사람"
              maxLength={20}
              className="w-full rounded-lg bg-slate-900 px-4 py-3 text-white placeholder-slate-500 outline-none ring-1 ring-slate-600 focus:ring-2 focus:ring-amber-400"
            />
            {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}

            {/* 캐릭터 꾸미기 */}
            <h2 className="mb-3 mt-6 text-lg  text-white">
              🧑‍🎄 찻집에서 쓸 모습을 골라 주세요
            </h2>
            <CharacterCustomizer look={look} onChange={setLook} />

            <div className="sticky bottom-0 -mx-4 mt-6 flex gap-2 bg-slate-800 px-4 pt-2 pb-[calc(var(--sab,0px)+0.75rem)] sm:mx-0 sm:px-0 sm:pb-0">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 rounded-lg bg-slate-700 py-3.5 text-slate-200 transition hover:bg-slate-600"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-[2] rounded-lg bg-amber-400 disabled:opacity-60 py-3.5 font-bold text-slate-900 transition hover:bg-amber-300"
              >
                이 모습으로 입장하기
              </button>
            </div>
          </form>
        </div>
      )}
      {/* 🪪 이름 지키기: 비밀번호 정하기 · 내 이름 확인 · 호스트 확인 */}
      {pinStep && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm" onClick={() => setPinStep(null)}>
          <form
            onSubmit={submitPin}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs border-4 border-[#2b1d1a] bg-[#f5e6c8] px-5 pb-5 pt-4 text-[#2b1d1a] shadow-[6px_6px_0_0_rgba(0,0,0,0.45)]"
            style={{ fontFamily: 'Galmuri11, sans-serif' }}
          >
            {pinStep.mode === 'new' && (
              <>
                <p className="mb-1 text-lg font-bold">🪪 이름 지키기</p>
                <p className="mb-3 break-keep text-sm leading-relaxed">
                  <b>{pinStep.name}</b> 이름을 다른 사람이 쓰지 못하게 비밀번호 숫자 {PIN_LEN}자리를 정해 주세요.
                  <br />
                  <span className="text-xs text-[#5b3b2a]">다른 기기나 카톡·사파리에서 들어올 때 한 번 물어봐요. 잊지 않게 기억해 주세요!</span>
                </p>
              </>
            )}
            {pinStep.mode === 'verify' && (
              <>
                <p className="mb-1 text-lg font-bold">🔒 이미 쓰고 있는 이름이에요</p>
                <p className="mb-3 break-keep text-sm leading-relaxed">
                  <b>{pinStep.name}</b> 이름의 주인이면, 처음에 정한 비밀번호 {PIN_LEN}자리를 넣어 주세요.
                </p>
              </>
            )}
            {pinStep.mode === 'host' && (
              <>
                <p className="mb-1 text-lg font-bold">👑 호스트 이름이에요</p>
                <p className="mb-3 break-keep text-sm leading-relaxed">
                  <b>{pinStep.name}</b> 이름은 사장님만 쓸 수 있어요. 사장님 비밀번호를 넣어 주세요.
                </p>
              </>
            )}
            <input
              type="password"
              inputMode={pinStep.mode === 'host' ? 'text' : 'numeric'}
              autoComplete="off"
              autoFocus
              maxLength={pinStep.mode === 'host' ? 20 : PIN_LEN}
              value={pin}
              onChange={(e) => {
                setPin(pinStep.mode === 'host' ? e.target.value : e.target.value.replace(/\D/g, ''));
                setPinError('');
              }}
              placeholder={pinStep.mode === 'host' ? '사장님 비밀번호' : '숫자 4자리'}
              className="w-full border-4 border-[#2b1d1a] bg-white px-3 py-2.5 text-center text-xl tracking-[0.4em] outline-none focus:border-amber-500"
            />
            {pinError && <p className="mt-2 break-keep text-xs font-bold text-rose-700">{pinError}</p>}
            <button
              type="submit"
              disabled={busy}
              className="mt-3 w-full border-4 border-[#2b1d1a] bg-amber-400 py-2.5 text-base font-bold shadow-[3px_3px_0_0_rgba(0,0,0,0.35)] active:translate-y-0.5 active:shadow-none disabled:opacity-60"
            >
              {busy ? '확인하는 중…' : pinStep.mode === 'new' ? '🪪 이 이름으로 입장하기' : '🔑 확인'}
            </button>
            <button type="button" onClick={pickOtherName} className="mt-2 w-full border-4 border-[#2b1d1a] bg-white py-2 text-sm font-bold active:translate-y-0.5">
              ✏️ 다른 이름 쓰기
            </button>
          </form>
        </div>
      )}

      {/* 거실로 넘어가는 동안 로딩 화면 */}
      {entering && <LoadingScreen kind="cafe" />}
    </main>
  );
}
