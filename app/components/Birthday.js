"use client";

// 🎂 생일파티 모드 — spaceData birthdayData { date, name } 날짜가 되면 하루 동안 저절로 켜져요
//   (확인용: 찻집 주소 끝에 ?birthday=1 → 이 탭에서 바로 켜짐)
//  - 🎈 찻집 장식: 가랜드 · 풍선 · "HAPPY BIRTHDAY" 현수막 · 들어올 때 색종이
//  - 🎂 단체석 케이크: [🎵 생일 축하 노래] = 모두의 화면에서 노래 · [🌬️ 초 불기](주인공·사장님) = 모두의 화면에서 초 꺼짐 + 폭죽
//  - 💌 축하 메시지 벽 (Firebase teaHouse/birthday/msgs) — 파티가 끝나도 남아요
//  - 👑 주인공 닉네임 위 왕관 + "오늘의 주인공" (Avatar.js, 모든 방)
//  - ☕ 다연 축하 대사 · 차림표에 🍰 생일 케이크 세트 (cafe/page.js)
//  Firebase: teaHouse/birthday/{ singAt, singBy, blownAt, blownBy, msgs/{push} }
import { useEffect, useRef, useState } from "react";
import { ref, onValue, set, push, update, serverTimestamp } from "firebase/database";
import { db } from "../lib/firebase";
import { birthdayData } from "../spaceData";
import { sfxLevel } from "../lib/sound";
import PixelModal from "./PixelModal";

export const BDAY = birthdayData ?? {};
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// 오늘이 생일인가? (컴퓨터·폰 날짜 기준)
export function isBirthday() {
  if (typeof window === "undefined") return false;
  try {
    if (new URLSearchParams(window.location.search).get("birthday") === "1") sessionStorage.setItem("bdayTest", "1");
    if (sessionStorage.getItem("bdayTest") === "1") return true;
  } catch {}
  return !!BDAY.date && ymd(new Date()) === BDAY.date;
}
export const isBirthdayPerson = (nickname) => !!BDAY.name && nickname === BDAY.name && isBirthday();

// 🍰 오늘만 나오는 차림표 메뉴
export const CAKE_MENU = {
  id: "bdaycake",
  emoji: "🍰",
  category: "다식",
  name: "생일 케이크 세트",
  price: "오늘은 공짜",
  description: `${BDAY.name ?? "주인장"}님 생일 기념, 오늘만!`,
  story: "딸기 생크림 케이크 한 조각에 말차 한 잔. 주인공의 한 해가 달콤하기를 바라며 다연이 아침부터 구웠어요.",
};

// ---------------- 공용 상태 ----------------
export function useBirthday(on) {
  const [st, setSt] = useState({ msgs: {} });
  useEffect(() => {
    if (!on || !db) return;
    return onValue(ref(db, "teaHouse/birthday"), (snap) => setSt({ msgs: {}, ...(snap.val() || {}) }));
  }, [on]);
  const sing = (by) => db && set(ref(db, "teaHouse/birthday/singAt"), Date.now()).then(() => set(ref(db, "teaHouse/birthday/singBy"), by || "손님")).catch(() => {});
  const blow = (by) => db && set(ref(db, "teaHouse/birthday/blownAt"), Date.now()).then(() => set(ref(db, "teaHouse/birthday/blownBy"), by || "손님")).catch(() => {});
  const relight = () => db && set(ref(db, "teaHouse/birthday/blownAt"), null).catch(() => {});
  const addMsg = (nickname, text) => db && push(ref(db, "teaHouse/birthday/msgs"), { nickname: nickname || "손님", text, at: serverTimestamp() });
  const msgs = Object.entries(st.msgs || {})
    .map(([k, v]) => ({ k, ...v }))
    .sort((a, b) => (a.at || 0) - (b.at || 0));
  return { ...st, msgs, sing, blow, relight, addMsg };
}

// ---------------- 🎵 생일 축하 노래 (멜로디는 오래되어 누구나 쓸 수 있는 곡) ----------------
const N = { G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784 };
const SONG = [
  ["G4", 0.75], ["G4", 0.25], ["A4", 1], ["G4", 1], ["C5", 1], ["B4", 2],
  ["G4", 0.75], ["G4", 0.25], ["A4", 1], ["G4", 1], ["D5", 1], ["C5", 2],
  ["G4", 0.75], ["G4", 0.25], ["G5", 1], ["E5", 1], ["C5", 1], ["B4", 1], ["A4", 2],
  ["F5", 0.75], ["F5", 0.25], ["E5", 1], ["C5", 1], ["D5", 1], ["C5", 2.5],
];
let songCtx = null;
export function playSong() {
  const vol = sfxLevel();
  if (!vol) return false;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    songCtx = songCtx || new AC();
    if (songCtx.state === "suspended") songCtx.resume();
    const beat = 0.42;
    let t = songCtx.currentTime + 0.1;
    for (const [n, d] of SONG) {
      const o = songCtx.createOscillator();
      const g = songCtx.createGain();
      o.type = "triangle";
      o.frequency.value = N[n];
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.35 * Math.min(1, vol * 2.5), t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + d * beat * 0.95);
      o.connect(g).connect(songCtx.destination);
      o.start(t);
      o.stop(t + d * beat);
      t += d * beat;
    }
    return true;
  } catch {
    return false;
  }
}

// ---------------- 🎊 색종이 ----------------
const COLORS = ["#f87171", "#fbbf24", "#34d399", "#60a5fa", "#c084fc", "#f9a8d4", "#fde68a"];
export function Confetti({ n = 90, ms = 5500, fireworks = false }) {
  const [pieces] = useState(() =>
    Array.from({ length: n }, (_, i) => ({
      i,
      x: Math.random() * 100,
      d: 2.5 + Math.random() * 3,
      w: Math.random() * 1.8,
      s: 6 + Math.random() * 8,
      c: COLORS[i % COLORS.length],
      r: Math.random() * 360,
      sway: (Math.random() - 0.5) * 120,
    }))
  );
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  if (!show) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      <style>{`@keyframes bday-fall{0%{transform:translate(0,-10vh) rotate(0)}100%{transform:translate(var(--sw),110vh) rotate(720deg)}}@keyframes bday-pop{0%{transform:scale(.2);opacity:1}100%{transform:scale(1.6);opacity:0}}`}</style>
      {fireworks &&
        [18, 50, 82].map((x, i) => (
          <span key={x} className="absolute text-[90px]" style={{ left: `${x}%`, top: `${20 + (i % 2) * 15}%`, transform: "translate(-50%,-50%)", animation: `bday-pop 1.4s ease-out ${i * 0.35}s both` }}>
            🎆
          </span>
        ))}
      {pieces.map((p) => (
        <span
          key={p.i}
          className="absolute top-0"
          style={{ left: `${p.x}%`, width: p.s, height: p.s * 0.45, background: p.c, "--sw": `${p.sway}px`, animation: `bday-fall ${p.d}s linear ${p.w}s both`, rotate: `${p.r}deg` }}
        />
      ))}
    </div>
  );
}

// ---------------- 🎈 찻집 장식 (지도 안) ----------------
export const CAKE = { x: 0.6, y: 0.835 }; // 단체석 상판 위 케이크 자리 (분재 오른쪽) — 케이크 밑면 기준
export const CAKE_SPOT = { id: "bdayCake", rect: { x: 0.58, y: 0.74, w: 0.045, h: 0.04 }, near: { x: 0.62, y: 0.665 }, radius: 90, icon: "🎂", title: "생일 케이크" };
export function BirthdayDecor({ lit, mapH }) {
  const flags = Array.from({ length: 26 });
  return (
    <>
      <style>{`@keyframes bday-bob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-12px) rotate(3deg)}}@keyframes bday-flame{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.3) translateY(-1px)}}`}</style>
      {/* 가랜드 (삼각 깃발 줄) */}
      <div className="pointer-events-none absolute inset-x-0 top-[0.6%] flex justify-around" style={{ zIndex: 60 }}>
        {flags.map((_, i) => (
          <span key={i} className="h-9 w-8" style={{ background: COLORS[i % COLORS.length], clipPath: "polygon(0 0,100% 0,50% 100%)", marginTop: Math.sin((i / 25) * Math.PI * 4) * 6 + 6, filter: "drop-shadow(1px 2px 0 rgba(0,0,0,.35))" }} />
        ))}
      </div>
      {/* 현수막 */}
      <div className="pointer-events-none absolute left-[31%] top-[3.6%] -translate-x-1/2 whitespace-nowrap border-4 border-[#2b1d1a] bg-[#fff3d6] px-6 py-1.5 text-[34px] font-black tracking-wider text-[#c2410c] shadow-[4px_4px_0_0_rgba(0,0,0,0.35)]" style={{ zIndex: 61 }}>
        🎉 HAPPY BIRTHDAY 🎂
      </div>
      {/* 풍선 */}
      {[
        [2.5, 9, 0],
        [6.5, 6, 0.6],
        [92, 8, 0.3],
        [96.5, 11, 1],
        [37, 10, 0.8],
        [64, 9, 0.2],
      ].map(([x, y, d], i) => (
        <span key={i} className="pointer-events-none absolute text-[64px]" style={{ left: `${x}%`, top: `${y}%`, zIndex: 59, animation: `bday-bob ${3 + (i % 3)}s ease-in-out ${d}s infinite` }}>
          🎈
        </span>
      ))}
      {/* 🎂 케이크 */}
      <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full" style={{ left: `${CAKE.x * 100}%`, top: `${CAKE.y * 100}%`, zIndex: 100 + mapH }}>
        <div className="relative flex flex-col items-center">
          <div className="mb-[-6px] flex gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col items-center">
                {lit ? (
                  <span className="h-4 w-2.5 rounded-full" style={{ background: "radial-gradient(circle at 50% 70%, #fff7c2, #ff9a2e 65%)", boxShadow: "0 0 12px 4px rgba(255,170,60,.6)", animation: `bday-flame ${0.6 + i * 0.15}s ease-in-out infinite` }} />
                ) : (
                  <span className="h-4 w-2.5 text-center text-[10px] leading-none text-white/70">~</span>
                )}
                <span className="h-5 w-1.5 border border-[#2b1d1a]" style={{ background: COLORS[i * 2] }} />
              </div>
            ))}
          </div>
          <span className="text-[104px] leading-none" style={{ filter: "drop-shadow(3px 4px 0 rgba(0,0,0,.3))" }}>
            🎂
          </span>
        </div>
      </div>
    </>
  );
}

// ---------------- 화면 위: 색종이 · 노래 · 초 불기 알림 · 💌 버튼 ----------------
export function BirthdayHud({ bday, api, onOpenMsgs }) {
  const [burst, setBurst] = useState(1); // 들어올 때 한 번
  const [fw, setFw] = useState(false);
  const seen = useRef({ sing: null, blown: null, first: true });
  useEffect(() => {
    const s = seen.current;
    const fresh = (t) => t && Date.now() - t < 20000;
    if (s.first) {
      // 처음 들어왔을 땐 지난 일은 건너뛰고, 아주 최근(20초 안) 일만 따라가요
      s.first = false;
      s.sing = fresh(bday.singAt) ? null : bday.singAt;
      s.blown = fresh(bday.blownAt) ? null : bday.blownAt;
    }
    if (bday.singAt && bday.singAt !== s.sing) {
      s.sing = bday.singAt;
      if (fresh(bday.singAt)) {
        playSong();
        api.showToast(`🎵 ${bday.singBy ?? "누군가"}님이 생일 축하 노래를 시작했어요! 다 같이~`, "🎂");
      }
    }
    if (bday.blownAt && bday.blownAt !== s.blown) {
      s.blown = bday.blownAt;
      if (fresh(bday.blownAt)) {
        setFw(true);
        setBurst((b) => b + 1);
        api.showToast(`🌬️ ${bday.blownBy ?? BDAY.name}님이 촛불을 껐어요! 생일 축하해요! 🎉`, "🎂");
        setTimeout(() => setFw(false), 6000);
      }
    }
  }, [bday.singAt, bday.blownAt]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {burst > 0 && <Confetti key={burst} fireworks={fw} n={fw ? 140 : 90} />}
      <button
        onClick={onOpenMsgs}
        className="fixed bottom-28 left-3 z-40 border-4 border-[#2b1d1a] bg-pink-200 px-3 py-2 text-sm font-black text-[#7c2d12] shadow-[3px_3px_0_0_rgba(0,0,0,0.4)] sm:bottom-6"
        style={{ animation: "bday-bob 3s ease-in-out infinite" }}
      >
        💌 축하 메시지 {bday.msgs.length ? `(${bday.msgs.length})` : ""}
      </button>
    </>
  );
}

// ---------------- 🍰 자리에 앉으면 케이크 한 조각 (teaHouse/orders/{자리}.cake → 모두에게 보여요, 일어나면 치워져요) ----------------
export function BirthdaySlice({ api }) {
  const seat = api.mySeat;
  useEffect(() => {
    if (!db || !seat?.id || !seat.place) return;
    const t = setTimeout(() => {
      update(ref(db, `teaHouse/orders/${seat.id}`), { by: api.nickname || "손님", cake: { at: Date.now() } }).catch(() => {});
      api.showToast("다연이 생일 케이크 한 조각을 가져다줬어요 🍰", "🎂");
    }, 900);
    return () => clearTimeout(t);
  }, [seat?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// ---------------- 🎂 케이크 창 ----------------
export function CakeModal({ open, onClose, bday, api }) {
  const lit = !bday.blownAt;
  const star = isBirthdayPerson(api.nickname) || api.isOwner;
  return (
    <PixelModal open={open} onClose={onClose} label="🎂 생일 케이크" title={`${BDAY.name ?? ""}님의 생일 케이크`} width={400}>
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="relative text-[110px] leading-none">
          🎂
          {lit && <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-3xl">🕯️🕯️🕯️</span>}
        </div>
        <p className="text-amber-50/90">{lit ? "촛불이 반짝반짝 켜져 있어요." : "촛불이 꺼졌어요. 소원 빌었나요? ✨"}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              playSong();
              bday.sing(api.nickname);
              onClose();
            }}
            className="border-4 border-[#2b1d1a] bg-pink-200 px-4 py-2 font-bold text-[#7c2d12]"
          >
            🎵 생일 축하 노래
          </button>
          {star && lit && (
            <button onClick={() => (bday.blow(api.nickname), onClose())} className="border-4 border-[#2b1d1a] bg-amber-300 px-4 py-2 font-bold text-[#2b1d1a]">
              🌬️ 초 불기
            </button>
          )}
          {star && !lit && (
            <button onClick={() => bday.relight()} className="border-4 border-[#2b1d1a] bg-[#3a2a22] px-4 py-2 text-sm text-amber-50">
              🕯️ 초 다시 켜기
            </button>
          )}
        </div>
        <p className="text-xs text-amber-100/60">{star ? "초를 불면 모두의 화면에서 촛불이 꺼지고 폭죽이 터져요." : `노래는 지금 찻집에 있는 모두에게 들려요. 초는 ${BDAY.name ?? "주인공"}님이 불어요!`}</p>
      </div>
    </PixelModal>
  );
}

// ---------------- 💌 축하 메시지 벽 ----------------
export function MessageWall({ open, onClose, bday, api }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const listRef = useRef(null);
  useEffect(() => {
    if (open) setTimeout(() => listRef.current?.scrollTo(0, 99999), 50);
  }, [open, bday.msgs.length]);
  const send = () => {
    const t = text.trim().slice(0, 120);
    if (!t) return;
    const r = bday.addMsg(api.nickname, t);
    if (r?.catch) r.catch(() => setErr("지금은 남길 수 없어요. 잠시 뒤에 다시 해 주세요."));
    setText("");
  };
  return (
    <PixelModal open={open} onClose={onClose} label="💌 축하 메시지" title={`${BDAY.name ?? ""}님께 한마디`} width={460}>
      <div ref={listRef} className="flex max-h-[45vh] flex-wrap gap-2 overflow-y-auto pb-2">
        {bday.msgs.length === 0 && <p className="w-full text-center text-sm text-amber-100/70">첫 번째 축하를 남겨 주세요! 🎉</p>}
        {bday.msgs.map((m, i) => (
          <div key={m.k} className="w-[calc(50%-4px)] border-4 border-[#2b1d1a] p-2 text-[#2b1d1a] shadow-[2px_2px_0_0_rgba(0,0,0,0.3)]" style={{ background: ["#fde2e4", "#fff1c1", "#d9f2e6", "#dbeafe", "#ede4ff"][i % 5], rotate: `${((i * 37) % 5) - 2}deg` }}>
            <p className="whitespace-pre-wrap break-words text-sm leading-snug">{m.text}</p>
            <p className="mt-1 text-right text-xs font-bold">— {m.nickname}</p>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          value={text}
          maxLength={120}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter" && !e.nativeEvent.isComposing) send();
          }}
          placeholder="생일 축하해요! 🎂"
          className="min-w-0 flex-1 border-4 border-[#2b1d1a] bg-[#fbf7f2] px-2 py-1.5 text-[#2b1d1a] outline-none"
        />
        <button onClick={send} className="border-4 border-[#2b1d1a] bg-pink-200 px-3 font-bold text-[#7c2d12]">
          붙이기
        </button>
      </div>
      {err && <p className="mt-1 text-xs text-red-300">{err}</p>}
    </PixelModal>
  );
}
