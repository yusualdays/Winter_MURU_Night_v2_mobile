"use client";

// 🦹 불 꺼진 전시실 털이 — 🗝️ 미술관 열쇠 + 🔦 손전등으로 몰래 들어왔을 때만
//  1) 👮 경비원 피하기: 경비원이 손전등을 들고 정해진 길을 순찰해요. 불빛 안에 들어가면 "거기 누구야?!" → 찻집으로 쫓겨나요
//     벤치에 앉아 있으면 숨은 걸로 쳐요
//  2) 🧩 금고 열기: 전시실 곳곳 쪽지 3장(벤치 밑 · 안내문 뒤 · 음반 거치대 옆)에서 숫자를 모아 → 오른쪽 진열장 금고에 입력
//  3) ⏱️ 동트기 전에: 새벽 5:00부터 시계가 흘러요 (진짜 3분 = 1시간). 6:00이 되면 불이 켜지고 들켜요
//  성공 보상: 🪙 金(오행 조각) + 🖼️ 미공개 작품(spaceData galleryData.heist.artwork) + 🦹 도둑 줄무늬 의상
//           + Firebase galleryHeist/thieves/{닉네임} → 다음 날 진열장에 🚨 "도난 사건 · 용의자 명단"
//  금고 비밀번호: spaceData galleryData.heist.code (숫자 3개, 기본 "725")
import { useEffect, useRef, useState } from "react";
import { ref, set, onValue, serverTimestamp } from "firebase/database";
import { db } from "../lib/firebase";
import PixelCharacter from "./PixelCharacter";
import PixelModal from "./PixelModal";
import { giveItem, hasItem, setHeistNews, ITEMS } from "../lib/collect";
import { galleryData } from "../spaceData";

export const HEIST = galleryData?.heist ?? {};
export const CODE = String(HEIST.code ?? "725").replace(/\D/g, "").slice(0, 3).padEnd(3, "0");
export const STOLEN = HEIST.artwork ?? { title: "제목 없음 (미공개)", image: "", description: "주인장이 아무에게도 보여 주지 않고 금고에 넣어 둔 작품." };

const GAME_SEC = 180; // 05:00 → 06:00 (진짜 3분)
const GUARD_SPEED = 150; // 맵 px / 초 (나는 320)
const CATCH_R = 165; // 경비원 불빛 반지름 (맵 px)
const GRACE_MS = 4000; // 시작하고 몇 초는 안 잡혀요

// 👮 순찰길 (발 위치, 0~1 비율) — 끝까지 가면 거꾸로 돌아와요. 진열장·벤치·청음실을 피해 다녀요
const ROUTE = [
  [0.88, 0.46],
  [0.88, 0.685],
  [0.6, 0.685],
  [0.6, 0.465],
  [0.4, 0.465],
  [0.4, 0.685],
  [0.2, 0.685],
  [0.2, 0.465],
];

// 📝 쪽지 3장 + 🔒 금고 (sneak일 때만 생기는 버튼)
export const CLUES = [
  { id: "clue0", where: "벤치 밑에 붙어 있던 쪽지", rect: { x: 0.475, y: 0.6, w: 0.05, h: 0.03 }, near: { x: 0.5, y: 0.665 }, radius: 55 },
  { id: "clue1", where: "전시 안내문 뒤에 끼워져 있던 쪽지", rect: { x: 0.105, y: 0.44, w: 0.04, h: 0.03 }, near: { x: 0.115, y: 0.48 }, radius: 55 },
  { id: "clue2", where: "음반 거치대 옆에 떨어진 LP 속지", rect: { x: 0.655, y: 0.8, w: 0.04, h: 0.03 }, near: { x: 0.69, y: 0.86 }, radius: 60 },
];
const ORDER = ["첫 번째", "두 번째", "세 번째"];
// 쪽지 뒷면에 적힌 다음 쪽지 힌트
const NEXT_HINT = ["다음 쪽지는… 입구 옆 📜 안내문 뒤를 봐.", "다음 쪽지는… 🎧 음반 거치대 옆 바닥을 봐.", "세 장 다 모았다면, 오른쪽 🔒 진열장으로."];
export const VAULT_ID = "vault";
export const heistSpots = (found) => [
  ...CLUES.map((c, i) => ({ ...c, icon: found.includes(i) ? "📝" : "✨", title: found.includes(i) ? "쪽지 다시 보기" : "뭔가 붙어 있다…?" })),
  { id: VAULT_ID, rect: { x: 0.662, y: 0.49, w: 0.074, h: 0.07 }, near: { x: 0.7, y: 0.7 }, radius: 100, icon: "🔒", title: "진열장 금고" },
];

// ---------------- 진행 상태 ----------------
//  phase: "ready"(혼잣말 중) → "play" → "won" | "caught" | "dawn"
export function useHeist({ active, started, feetRef, hiddenRef }) {
  const done = typeof window !== "undefined" && hasItem("metal"); // 이미 털었으면 게임 없이 구경만
  const [phase, setPhase] = useState("ready");
  const [left, setLeft] = useState(GAME_SEC);
  const [found, setFound] = useState([]); // 찾은 쪽지 번호
  const [guard, setGuard] = useState({ x: ROUTE[0][0], y: ROUTE[0][1], dir: "left", moving: true });
  const st = useRef({ seg: 0, back: false, x: ROUTE[0][0] * 1600, y: ROUTE[0][1] * 1200, t0: 0 });

  useEffect(() => {
    if (active && started && !done && phase === "ready") {
      st.current.t0 = Date.now();
      setPhase("play");
    }
  }, [active, started, done, phase]);

  useEffect(() => {
    if (phase !== "play") return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.2, (now - last) / 1000);
      last = now;
      const s = st.current;
      // 👮 순찰
      let step = GUARD_SPEED * dt;
      let dir = "left";
      while (step > 0) {
        const nextI = s.back ? s.seg - 1 : s.seg + 1;
        if (nextI < 0 || nextI >= ROUTE.length) {
          s.back = !s.back;
          continue;
        }
        const tx = ROUTE[nextI][0] * 1600;
        const ty = ROUTE[nextI][1] * 1200;
        const dx = tx - s.x;
        const dy = ty - s.y;
        const d = Math.hypot(dx, dy);
        dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
        if (d <= step) {
          s.x = tx;
          s.y = ty;
          s.seg = nextI;
          step -= d;
        } else {
          s.x += (dx / d) * step;
          s.y += (dy / d) * step;
          step = 0;
        }
      }
      setGuard({ x: s.x / 1600, y: s.y / 1200, dir, moving: true });
      // 👀 들켰나?
      const f = feetRef.current;
      if (f && !hiddenRef.current && Date.now() - s.t0 > GRACE_MS && Math.hypot(f.x - s.x, f.y - s.y) < CATCH_R) {
        setHeistNews("caught");
        setPhase("caught");
        return;
      }
      // ⏱️ 시계
      const l = Math.max(0, GAME_SEC - (Date.now() - s.t0) / 1000);
      setLeft(l);
      if (l <= 0) {
        setHeistNews("caught");
        setPhase("dawn");
      }
    }, 80);
    return () => clearInterval(id);
  }, [phase, feetRef, hiddenRef]);

  const findClue = (i) => setFound((f) => (f.includes(i) ? f : [...f, i]));
  const win = (nickname, myId) => {
    giveItem("metal");
    giveItem("thiefSuit");
    setHeistNews("success");
    const sec = Math.round(GAME_SEC - left);
    if (db) {
      const key = (nickname || "손님").replace(/[.#$\[\]\/]/g, "_");
      set(ref(db, `galleryHeist/thieves/${key}`), { nickname: nickname || "손님", byId: myId || "", sec, at: serverTimestamp() }).catch(() => {});
    }
    setPhase("won");
  };
  return { done, phase, left, found, findClue, guard, win, playing: phase === "play" };
}

// 🕰️ 남은 시간 → "05:23"
const clockOf = (left) => {
  const m = Math.min(59, Math.floor(((GAME_SEC - left) / GAME_SEC) * 60));
  return `05:${String(m).padStart(2, "0")}`;
};

// ---------------- 지도 위 (어둠 · 손전등 · 경비원) ----------------
export function HeistOverlay({ feet, dir, heist, dawnGlow }) {
  const g = heist.playing || heist.phase === "caught" ? heist.guard : null;
  const ahead = { left: [-90, 0], right: [90, 0], up: [0, -110], down: [0, 60] }[dir] ?? [0, 0];
  const cx = feet ? feet.x + ahead[0] : -999;
  const cy = feet ? feet.y - 70 + ahead[1] : -999;
  const gx = g ? g.x * 1600 : -999;
  const gy = g ? g.y * 1200 - 60 : -999;
  // 동틀 무렵이면 어둠이 조금씩 옅어져요
  const dark = 0.97 - dawnGlow * 0.35;
  const hole = (x, y, r) => `radial-gradient(circle ${r}px at ${x}px ${y}px, transparent 0%, transparent 45%, black 100%)`;
  const mask = [hole(cx, cy, 230), g ? hole(gx, gy, CATCH_R + 40) : null].filter(Boolean).join(",");
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ zIndex: 2900, background: `rgba(5,4,10,${dark})`, maskImage: mask, WebkitMaskImage: mask, maskComposite: "intersect", WebkitMaskComposite: "source-in" }}
      />
      {/* ✨ 아직 못 찾은 쪽지 — 어둠 속에서 희미하게 반짝여요 */}
      {heist.playing &&
        CLUES.map((c, i) =>
          heist.found.includes(i) ? null : (
            <span key={c.id} className="pointer-events-none absolute animate-pulse text-2xl" style={{ zIndex: 2903, left: `${(c.rect.x + c.rect.w / 2) * 100}%`, top: `${c.rect.y * 100}%`, transform: "translate(-50%,-50%)", opacity: 0.75, animationDelay: `${i * 0.6}s` }}>
              ✨
            </span>
          )
        )}
      {g && (
        <>
          {/* 경비원 손전등 (노란 불빛) */}
          <div
            className="pointer-events-none absolute rounded-full"
            style={{ zIndex: 2901, left: gx - CATCH_R, top: gy - CATCH_R + 60, width: CATCH_R * 2, height: CATCH_R * 2, background: "radial-gradient(closest-side, rgba(255,220,120,0.32), rgba(255,200,90,0.12) 70%, transparent)" }}
          />
          <div className="pointer-events-none absolute" style={{ zIndex: 2902, left: gx - 63, top: gy + 60 - 168 }}>
            <PixelCharacter look={{ hair: "short", hairColor: "black", skin: "light", outfit: "padding-navy" }} dir={g.dir} moving={g.moving && heist.playing} scale={7} />
            <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap border-2 border-[#2b1d1a] bg-[#1e293b] px-2 text-lg font-black text-amber-200">
              {heist.phase === "caught" ? "❗ 거기 누구야!" : "👮 경비원"}
            </span>
          </div>
        </>
      )}
    </>
  );
}

// ---------------- 화면 위 (시계 · 쪽지 수) ----------------
export function HeistHud({ heist }) {
  if (heist.done) return <div className="safe-top pointer-events-none fixed left-1/2 top-3 z-40 -translate-x-1/2 border-4 border-[#2b1d1a] bg-[#14101c]/90 px-3 py-1 text-sm text-amber-100">🔦 텅 빈 금고… 조용히 구경만 하고 가요</div>;
  if (heist.phase !== "play") return null;
  const late = heist.left < 30;
  return (
    <div className={`safe-top pointer-events-none fixed left-1/2 top-3 z-40 -translate-x-1/2 border-4 border-[#2b1d1a] px-3 py-1 text-center font-bold shadow-[3px_3px_0_0_rgba(0,0,0,0.4)] ${late ? "animate-pulse bg-[#7c2d12] text-amber-50" : "bg-[#14101c]/90 text-amber-100"}`}>
      <div className="text-lg leading-tight">🌙 {clockOf(heist.left)} {late && "· 날이 밝아 와요!"}</div>
      <div className="text-xs font-normal text-amber-100/80">📝 ✨반짝이는 쪽지 {heist.found.length}/3 · 🔒 오른쪽 진열장 금고 · 👮 불빛 피하기 (벤치에 앉으면 숨어요)</div>
    </div>
  );
}

// ---------------- 상세 창들 ----------------
export function HeistModals({ openId, close, heist, api, onAnyOpen }) {
  useEffect(() => {
    if (openId) onAnyOpen?.(); // 창이 열리면 혼잣말은 닫아요
  }, [openId]); // eslint-disable-line react-hooks/exhaustive-deps
  const clueI = CLUES.findIndex((c) => c.id === openId);
  useEffect(() => {
    if (clueI >= 0) heist.findClue(clueI);
  }, [clueI]); // eslint-disable-line react-hooks/exhaustive-deps
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    setCode("");
    setMsg("");
  }, [openId]);
  const press = (d) => {
    if (code.length >= 3) return;
    const c = code + d;
    setCode(c);
    if (c.length === 3) {
      if (c === CODE) setTimeout(() => (close(), heist.win(api.nickname, api.myId)), 350);
      else setTimeout(() => (setCode(""), setMsg("삐빅— 틀렸어요. 쪽지를 더 찾아봐요.")), 400);
    }
  };
  const goCafe = () => {
    window.location.assign("/cafe");
  };
  const metal = ITEMS.metal;
  const [wonOpen, setWonOpen] = useState(true);
  return (
    <>
      {CLUES.map((c, i) => (
        <PixelModal key={c.id} open={openId === c.id} onClose={close} label="📝 쪽지" title={c.where} width={380}>
          <div className="mx-auto w-56 rotate-[-2deg] border-4 border-[#2b1d1a] bg-[#efe2c4] p-4 text-center text-[#3a2418] shadow-lg">
            <p className="text-sm">금고 비밀번호 {ORDER[i]} 숫자는</p>
            <p className="mt-1 text-5xl font-black">{CODE[i]}</p>
          </div>
          <p className="mt-3 text-center text-sm italic text-amber-200">뒷면: “{NEXT_HINT[i]}”</p>
          <p className="mt-1 text-center text-sm text-amber-100/80">찾은 쪽지 {Math.max(heist.found.length, 1)}/3</p>
        </PixelModal>
      ))}

      <PixelModal open={openId === VAULT_ID} onClose={close} label="🔒 진열장 금고" title={heist.done ? "텅 비어 있어요" : "비밀번호 세 자리"} width={340}>
        {heist.done ? (
          <p className="text-center text-amber-50/90">이미 누가 털어 갔어요. …아, 나였지. 🤫</p>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="flex gap-2">
              {[0, 1, 2].map((i) => (
                <span key={i} className="flex h-12 w-10 items-center justify-center border-4 border-[#2b1d1a] bg-[#0b0a10] text-2xl font-black text-lime-300">
                  {code[i] ?? "·"}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) =>
                k ? (
                  <button key={i} onClick={() => (k === "⌫" ? setCode(code.slice(0, -1)) : press(k))} className="h-11 w-14 border-4 border-[#2b1d1a] bg-[#f5e6c8] text-lg font-black text-[#2b1d1a] active:translate-y-0.5">
                    {k}
                  </button>
                ) : (
                  <span key={i} />
                )
              )}
            </div>
            <p className="min-h-[1.2em] text-sm text-red-300">{msg}</p>
          </div>
        )}
      </PixelModal>

      {/* 🎉 성공 */}
      <PixelModal open={heist.phase === "won" && wonOpen} onClose={() => (setWonOpen(false), api.showToast("이제 왼쪽 문으로 조용히 나가요 🤫", "🦹"))} label="🦹 금고가 열렸다!" title="찰칵. 동트기 전에 해냈어요!" width={460}>
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="aspect-[4/3] w-full max-w-[320px] border-[6px] border-[#1a110e] bg-[#1a110e]">
            {STOLEN.image ? <img src={STOLEN.image} alt={STOLEN.title} className="h-full w-full object-contain" /> : <div className="flex h-full items-center justify-center text-5xl">🖼️</div>}
          </div>
          <p className="font-bold text-amber-200">「{STOLEN.title}」</p>
          {STOLEN.description && <p className="whitespace-pre-line text-sm text-amber-50/85">{STOLEN.description}</p>}
          <div className="mt-1 w-full border-t-2 border-dashed border-amber-100/30 pt-3 text-sm text-amber-50">
            <p>{metal.icon} <b>{metal.name}</b>을(를) 손에 넣었어요. (다섯 개의 조각 중 하나)</p>
            <p className="mt-1">🦹 캐릭터 꾸미기에 <b>도둑 줄무늬</b> 옷이 생겼어요.</p>
            <p className="mt-1 text-amber-100/70">내일 이 진열장엔 … 무슨 일이 생길까요?</p>
          </div>
        </div>
      </PixelModal>

      {/* 🚨 들켰다 / 날이 밝았다 */}
      <PixelModal open={heist.phase === "caught" || heist.phase === "dawn"} onClose={goCafe} label="🚨 들켰다!" title={heist.phase === "dawn" ? "☀️ 6:00 — 탁, 불이 켜졌어요!" : "👮 “거기 누구야?!”"} width={400}>
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="text-6xl">{heist.phase === "dawn" ? "💡" : "🔦"}</div>
          <p className="text-amber-50/90">{heist.phase === "dawn" ? "출근한 직원과 눈이 딱 마주쳤어요…" : "경비원 손전등에 딱 걸렸어요!"} 일단 찻집으로 도망쳐요.</p>
          <p className="text-xs text-amber-100/70">🗝️ 열쇠와 🔦 손전등은 그대로 있어요. 다음에 다시 도전!</p>
          <button onClick={goCafe} className="border-4 border-[#2b1d1a] bg-[#b6411f] px-5 py-2 font-bold text-white">🏃 찻집으로 도망가기</button>
        </div>
      </PixelModal>
    </>
  );
}

// ---------------- 🚨 다음 날: 도난 사건 팻말 (평소 전시실) ----------------
export function useThieves() {
  const [list, setList] = useState([]);
  useEffect(() => {
    if (!db) return;
    return onValue(ref(db, "galleryHeist/thieves"), (snap) => {
      const v = snap.val() || {};
      setList(Object.values(v).sort((a, b) => (a.at || 0) - (b.at || 0)));
    });
  }, []);
  return list;
}
export const SIGN_ID = "heistSign";
export const signSpot = { id: SIGN_ID, rect: { x: 0.745, y: 0.5, w: 0.05, h: 0.05 }, near: { x: 0.79, y: 0.62 }, radius: 70, icon: "🚨", title: "도난 사건 안내" };
export function HeistSign() {
  return (
    <div className="pointer-events-none absolute flex flex-col items-center" style={{ left: "74.6%", top: "49%", zIndex: 400 }}>
      <span className="border-2 border-[#2b1d1a] bg-yellow-300 px-1.5 text-[22px] font-black leading-tight text-[#7c2d12]">🚨 도난</span>
      <span className="h-5 w-1.5 bg-[#6e4530]" />
    </div>
  );
}
export function HeistSignModal({ open, onClose, thieves }) {
  return (
    <PixelModal open={open} onClose={onClose} label="🚨 전시실 공지" title="도난 사건이 발생했습니다" width={440}>
      <p className="leading-relaxed text-amber-50/90">
        전시 기간이 아닌 밤, 오른쪽 진열장 금고에 보관 중이던 미공개 작품 「{STOLEN.title}」이(가) 사라졌습니다. 현장에서 지문이 발견되었습니다.
      </p>
      <p className="mt-3 text-sm font-bold text-amber-200">🔍 용의자 명단 ({thieves.length}명)</p>
      <ul className="mt-1 max-h-48 overflow-y-auto text-amber-50">
        {thieves.map((t, i) => (
          <li key={i} className="flex justify-between border-b border-amber-100/10 py-1">
            <span>🦹 {t.nickname}</span>
            {t.sec ? <span className="text-xs text-amber-100/60">{Math.floor(t.sec / 60)}분 {t.sec % 60}초 만에</span> : null}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-amber-100/60">제보는 찻집 다연에게. (보상 없음)</p>
    </PixelModal>
  );
}
