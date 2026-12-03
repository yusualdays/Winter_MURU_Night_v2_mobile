"use client";

// 🕯️ 다락방 — 다섯 개의 조각을 다 모은 사람만 찻집 사다리로 올라올 수 있어요
//  - 🏠 나만의 다락방: 벽지 · 창밖 풍경 · 소품(최대 4개)을 골라 꾸며요 → Firebase attic/rooms/{닉네임}
//  - 👀 다른 사람 다락방 구경: "찾아낸 사람들" 이름을 누르면 그 사람 다락방으로 (구경만)
//  - ✉️ 주인장의 숨은 쪽지 (spaceData atticData.note)
//  - 📸 기념 카드: 내 캐릭터 + 다섯 조각 + 닉네임 + 몇 번째로 찾았는지 → 이미지(PNG) 저장
//  - 🗝️ 찾아낸 사람들 명단 (Firebase attic/finders/{닉네임} = { nickname, at })
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ref, onValue, set, serverTimestamp } from "firebase/database";
import { db } from "../lib/firebase";
import { atticData } from "../spaceData";
import { ITEMS, ELEMENTS } from "../lib/collect";
import { getLook } from "../lib/session";
import { DEFAULT_LOOK, normalizeLook, buildSprite, GRID_W, GRID_H } from "../lib/pixelCharacter";
import PixelCharacter from "./PixelCharacter";

const keyOf = (n) => (n || "손님").replace(/[.#$\[\]\/]/g, "_").slice(0, 40);

// 🎨 꾸미기 재료
export const WALLS = [
  { id: "wood", name: "따뜻한 나무", c: "#6e4530", c2: "#5a3826" },
  { id: "cream", name: "크림", c: "#e8d7b5", c2: "#d6c19a" },
  { id: "night", name: "밤하늘", c: "#2a3150", c2: "#20263f" },
  { id: "forest", name: "숲", c: "#3f5a3a", c2: "#334a2f" },
  { id: "cherry", name: "체리", c: "#7a2f35", c2: "#64262b" },
  { id: "lavender", name: "라벤더", c: "#6c5a8c", c2: "#594a75" },
];
export const VIEWS = [
  { id: "snow", name: "눈 내리는 밤", bg: "linear-gradient(#1b2340, #3a4a75)", deco: "❄️" },
  { id: "stars", name: "별이 쏟아지는 밤", bg: "linear-gradient(#0b0d24, #23214a)", deco: "⭐" },
  { id: "sunset", name: "노을", bg: "linear-gradient(#f59e6b, #f6c08a 60%, #c66b7a)", deco: "🕊️" },
  { id: "pine", name: "겨울 숲", bg: "linear-gradient(#cfe0ea, #eef4f6)", deco: "🌲" },
  { id: "sea", name: "군산 바다", bg: "linear-gradient(#8ec5e8, #3d7fb0 70%)", deco: "⛵" },
];
export const PROPS = [
  { id: "bear", e: "🧸", name: "곰인형" },
  { id: "books", e: "📚", name: "책 더미" },
  { id: "plant", e: "🪴", name: "화분" },
  { id: "tree", e: "🎄", name: "작은 트리" },
  { id: "clock", e: "🕰️", name: "괘종시계" },
  { id: "guitar", e: "🎸", name: "기타" },
  { id: "cat", e: "🐈", name: "고양이" },
  { id: "yarn", e: "🧶", name: "뜨개 바구니" },
  { id: "sofa", e: "🛋️", name: "1인 소파" },
  { id: "candle", e: "🕯️", name: "촛불" },
  { id: "gift", e: "🎁", name: "선물상자" },
  { id: "teapot", e: "🫖", name: "찻주전자" },
  { id: "radio", e: "📻", name: "라디오" },
  { id: "bed", e: "🛏️", name: "이불 침대" },
];
const MAX_PROPS = 4;
const DEFAULT_ROOM = { wall: "wood", view: "snow", props: ["teapot", "candle"] };
// 소품 자리 (방 그림 안, %) — 고른 순서대로 놓여요
const SLOTS = [
  { left: 13, bottom: 9, size: 54 },
  { left: 83, bottom: 9, size: 54 },
  { left: 30, bottom: 6, size: 40 },
  { left: 68, bottom: 6, size: 40 },
];

// ---------------- 🏠 다락방 그림 ----------------
function AtticScene({ room, look, nickname }) {
  const wall = WALLS.find((w) => w.id === room.wall) ?? WALLS[0];
  const view = VIEWS.find((v) => v.id === room.view) ?? VIEWS[0];
  const props = (room.props ?? []).map((id) => PROPS.find((p) => p.id === id)).filter(Boolean).slice(0, MAX_PROPS);
  return (
    <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden border-4 border-[#2b1d1a]" style={{ background: `repeating-linear-gradient(90deg, ${wall.c} 0 26px, ${wall.c2} 26px 28px)` }}>
      {/* 경사 지붕 (양쪽 위 세모) */}
      <div className="absolute inset-x-0 top-0 h-[38%]" style={{ background: "linear-gradient(to bottom right, #3a2418 49.5%, transparent 50%) left/50% 100% no-repeat, linear-gradient(to bottom left, #3a2418 49.5%, transparent 50%) right/50% 100% no-repeat" }} />
      {/* 동그란 창 */}
      <div className="absolute left-1/2 top-[14%] h-[34%] w-[26%] -translate-x-1/2 overflow-hidden rounded-t-full border-[5px] border-[#2b1d1a]" style={{ background: view.bg }}>
        {[...Array(6)].map((_, i) => (
          <span key={i} className="absolute text-[13px]" style={{ left: `${10 + ((i * 37) % 80)}%`, top: `${15 + ((i * 53) % 65)}%`, animation: view.id === "snow" ? `attic-fall ${4 + i}s linear ${-i}s infinite` : undefined, opacity: 0.85 }}>
            {view.deco}
          </span>
        ))}
        <div className="absolute inset-y-0 left-1/2 w-[4px] -translate-x-1/2 bg-[#2b1d1a]" />
        <div className="absolute inset-x-0 top-1/2 h-[4px] bg-[#2b1d1a]" />
      </div>
      {/* 창틀 아래 선반 */}
      <div className="absolute left-1/2 top-[48%] h-[3%] w-[32%] -translate-x-1/2 border-2 border-[#2b1d1a] bg-[#8a5a36]" />
      {/* 바닥 */}
      <div className="absolute inset-x-0 bottom-0 h-[24%] border-t-4 border-[#2b1d1a]" style={{ background: "repeating-linear-gradient(180deg, #7a4e33 0 14px, #6a4229 14px 16px)" }} />
      {/* 러그 */}
      <div className="absolute bottom-[4%] left-1/2 h-[10%] w-[44%] -translate-x-1/2 rounded-[50%] border-2 border-[#2b1d1a] bg-[#b6411f]/80" />
      {/* 소품 */}
      {props.map((p, i) => (
        <span key={p.id} className="absolute -translate-x-1/2 leading-none" style={{ left: `${SLOTS[i].left}%`, bottom: `${SLOTS[i].bottom}%`, fontSize: SLOTS[i].size, filter: "drop-shadow(2px 3px 0 rgba(0,0,0,.3))" }}>
          {p.e}
        </span>
      ))}
      {/* 방 주인 캐릭터 */}
      <div className="absolute bottom-[7%] left-1/2 -translate-x-1/2">
        <PixelCharacter look={look} dir="down" scale={4} />
      </div>
      <span className="absolute bottom-1 right-2 text-[11px] text-amber-50/70">{nickname}의 다락방</span>
      <style>{`@keyframes attic-fall{0%{transform:translateY(-20px)}100%{transform:translateY(110px)}}`}</style>
    </div>
  );
}

// ---------------- 🎨 꾸미기 패널 ----------------
function Decorate({ room, onChange }) {
  const toggleProp = (id) => {
    const cur = room.props ?? [];
    if (cur.includes(id)) onChange({ ...room, props: cur.filter((p) => p !== id) });
    else if (cur.length < MAX_PROPS) onChange({ ...room, props: [...cur, id] });
  };
  const chip = (on) => `border-2 border-[#2b1d1a] px-2 py-1 text-xs ${on ? "bg-amber-300 font-bold text-[#2b1d1a]" : "bg-[#3a2a22] text-amber-50"}`;
  return (
    <div className="mt-3 space-y-2 text-left">
      <div>
        <p className="mb-1 text-xs font-bold text-amber-200">🧱 벽지</p>
        <div className="flex flex-wrap gap-1">
          {WALLS.map((w) => (
            <button key={w.id} onClick={() => onChange({ ...room, wall: w.id })} className={chip(room.wall === w.id)}>
              <span className="mr-1 inline-block h-3 w-3 border border-black/40 align-middle" style={{ background: w.c }} />
              {w.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1 text-xs font-bold text-amber-200">🪟 창밖 풍경</p>
        <div className="flex flex-wrap gap-1">
          {VIEWS.map((v) => (
            <button key={v.id} onClick={() => onChange({ ...room, view: v.id })} className={chip(room.view === v.id)}>
              {v.deco} {v.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1 text-xs font-bold text-amber-200">🧸 소품 (최대 {MAX_PROPS}개 · {(room.props ?? []).length}/{MAX_PROPS})</p>
        <div className="flex flex-wrap gap-1">
          {PROPS.map((p) => (
            <button key={p.id} onClick={() => toggleProp(p.id)} className={chip((room.props ?? []).includes(p.id))}>
              {p.e} {p.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------- 📸 기념 카드 (canvas → PNG) ----------------
async function makeCard({ nickname, look, rank, total, date }) {
  const W = 720;
  const H = 1000;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  try {
    await document.fonts?.ready;
  } catch {}
  const font = getComputedStyle(document.body).fontFamily || "sans-serif";
  // 배경
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#2a1b14");
  bg.addColorStop(1, "#4a2f22");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // 은은한 빛
  const glow = g.createRadialGradient(W / 2, 430, 20, W / 2, 430, 360);
  glow.addColorStop(0, "rgba(255,210,120,0.35)");
  glow.addColorStop(1, "rgba(255,210,120,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
  // 테두리 (픽셀 느낌 두 줄)
  g.fillStyle = "#f5e6c8";
  g.fillRect(24, 24, W - 48, 8);
  g.fillRect(24, H - 32, W - 48, 8);
  g.fillRect(24, 24, 8, H - 48);
  g.fillRect(W - 32, 24, 8, H - 48);
  g.fillStyle = "#2b1d1a";
  g.fillRect(40, 40, W - 80, 4);
  g.fillRect(40, H - 44, W - 80, 4);
  g.fillRect(40, 40, 4, H - 80);
  g.fillRect(W - 44, 40, 4, H - 80);
  // 제목
  g.textAlign = "center";
  g.fillStyle = "#f7d77a";
  g.font = `bold 30px ${font}`;
  g.fillText("겨무밤", W / 2, 110);
  g.fillStyle = "#f1e4cf";
  g.font = `bold 46px ${font}`;
  g.fillText("다섯 개의 조각", W / 2, 170);
  // 캐릭터 (픽셀 그대로 크게)
  const grid = buildSprite(look, "front", 1, "walk");
  const px = 13;
  const ox = Math.round(W / 2 - (GRID_W * px) / 2);
  const oy = 230;
  for (let y = 0; y < GRID_H; y++)
    for (let x = 0; x < GRID_W; x++) {
      const col = grid[y][x];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(ox + x * px, oy + y * px, px, px);
    }
  // 발밑 그림자
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath();
  g.ellipse(W / 2, oy + GRID_H * px + 6, 110, 16, 0, 0, Math.PI * 2);
  g.fill();
  // 다섯 조각
  const icons = ELEMENTS.map((e) => ITEMS[e.id].icon);
  g.fillStyle = "#ffffff"; // (반투명 색이면 이모지도 흐려져요)
  g.font = `56px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",${font}`;
  icons.forEach((ic, i) => g.fillText(ic, W / 2 + (i - 2) * 104, 650));
  // 닉네임
  g.fillStyle = "#f1e4cf";
  g.font = `bold 48px ${font}`;
  g.fillText(nickname || "손님", W / 2, 760);
  g.fillStyle = "#f7d77a";
  g.font = `bold 28px ${font}`;
  g.fillText(rank ? `${rank}번째로 다섯 조각을 모두 찾은 사람` : "다섯 조각을 모두 찾은 사람", W / 2, 815);
  g.fillStyle = "rgba(241,228,207,0.7)";
  g.font = `24px ${font}`;
  g.fillText(`${date}${total ? `  ·  지금까지 ${total}명` : ""}`, W / 2, 862);
  g.font = `20px ${font}`;
  g.fillText("군산 온라인 찻집 · 다락방에서", W / 2, 920);
  return c.toDataURL("image/png");
}

function CardPanel({ nickname, look, finders, onClose }) {
  const [url, setUrl] = useState(null);
  const mine = finders.find((f) => f.nickname === nickname);
  const rank = mine ? finders.indexOf(mine) + 1 : null;
  const d = new Date(typeof mine?.at === "number" ? mine.at : Date.now());
  const date = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
  useEffect(() => {
    let alive = true;
    makeCard({ nickname, look, rank, total: finders.length, date }).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [nickname, look, rank, finders.length, date]);
  return (
    <div className="mt-4 flex flex-col items-center gap-2 border-t-2 border-dashed border-amber-100/30 pt-4">
      {url ? <img src={url} alt="기념 카드" className="w-full max-w-[280px] border-4 border-[#2b1d1a] shadow-lg" /> : <p className="text-sm text-amber-100/70">카드를 그리는 중…</p>}
      {url && (
        <a href={url} download={`다섯개의조각_${nickname || "손님"}.png`} className="border-4 border-[#2b1d1a] bg-amber-300 px-4 py-2 font-bold text-[#2b1d1a]">
          💾 이미지로 저장하기
        </a>
      )}
      <p className="text-center text-[11px] text-amber-100/60">휴대폰에서 저장이 안 되면 카드 그림을 길게 눌러 "이미지 저장"을 골라 주세요.</p>
      <button onClick={onClose} className="text-xs text-amber-100/70 underline">카드 닫기</button>
    </div>
  );
}

// ---------------- 🕯️ 다락방 ----------------
export default function AtticRoom({ open, onClose, nickname }) {
  const [mounted, setMounted] = useState(false);
  const [finders, setFinders] = useState([]);
  const [rooms, setRooms] = useState({});
  const [visit, setVisit] = useState(null); // 구경 중인 사람 닉네임 (null = 내 방)
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(DEFAULT_ROOM);
  const [noteOpen, setNoteOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [saved, setSaved] = useState("");
  const myLook = useMemo(() => normalizeLook(getLook() ?? DEFAULT_LOOK), [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const myKey = keyOf(nickname);
  const scrollRef = useRef(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) {
      setVisit(null);
      setEditing(false);
      setNoteOpen(false);
      setCardOpen(false);
      return;
    }
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    if (!db) return () => window.removeEventListener("keydown", onKey);
    let wrote = false;
    const off1 = onValue(ref(db, "attic/finders"), (snap) => {
      const v = snap.val() || {};
      if (!v[myKey] && !wrote) {
        wrote = true; // 처음 올라왔으면 이름 새기기
        set(ref(db, `attic/finders/${myKey}`), { nickname: nickname || "손님", at: serverTimestamp() }).catch(() => {});
      }
      setFinders(Object.values(v).sort((a, b) => (a.at || 0) - (b.at || 0)));
    });
    const off2 = onValue(ref(db, "attic/rooms"), (snap) => setRooms(snap.val() || {}));
    return () => {
      off1();
      off2();
      window.removeEventListener("keydown", onKey);
    };
  }, [open, nickname, myKey, onClose]);

  const myRoom = { ...DEFAULT_ROOM, ...(rooms[myKey] ?? {}) };
  useEffect(() => {
    if (!editing) setDraft(myRoom);
  }, [editing, rooms[myKey]]); // eslint-disable-line react-hooks/exhaustive-deps

  const visiting = visit && visit !== (nickname || "손님");
  const shown = visiting ? { ...DEFAULT_ROOM, ...(rooms[keyOf(visit)] ?? {}) } : editing ? draft : myRoom;
  const shownLook = visiting ? normalizeLook(rooms[keyOf(visit)]?.look ?? DEFAULT_LOOK) : myLook;

  const save = () => {
    if (db)
      set(ref(db, `attic/rooms/${myKey}`), { nickname: nickname || "손님", wall: draft.wall, view: draft.view, props: draft.props ?? [], look: myLook, updatedAt: serverTimestamp() })
        .then(() => setSaved("저장했어요! 다른 사람도 구경할 수 있어요."))
        .catch(() => setSaved("지금은 저장할 수 없어요. 잠시 뒤에 다시 해 주세요."));
    setEditing(false);
  };

  if (!mounted) return null;
  const note = atticData?.note ?? "여기까지 와 준 당신에게.\n\n고마워요.";
  const btn = "border-4 border-[#2b1d1a] px-3 py-1.5 text-sm font-bold";
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="다락방"
          ref={scrollRef}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-3 sm:items-center"
          style={{ background: "radial-gradient(ellipse at 50% 30%, rgba(150,95,40,.55), rgba(15,9,6,.96) 70%)" }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="relative my-4 w-full max-w-[560px] text-[#f1e4cf]">
            <button onClick={onClose} className="absolute -top-1 right-0 z-10 px-2 text-2xl text-[#c9a98a] hover:text-white" aria-label="내려가기">
              ×
            </button>
            <div className="border-4 border-[#2b1d1a] bg-[#2a1b14] px-4 pb-5 pt-4 shadow-[6px_6px_0_0_rgba(0,0,0,0.5)] sm:px-5">
              <h2 className="text-center text-2xl font-bold" style={{ textShadow: "0 0 12px rgba(255,190,90,.5)" }}>
                🕯️ {visiting ? `${visit}의 다락방` : "나의 다락방"}
              </h2>
              <p className="mb-3 mt-1 text-center text-sm text-[#c9a98a]">{visiting ? "구경만 할 수 있어요." : "다섯 개의 조각을 모은 사람만 올라올 수 있는 곳"}</p>

              <AtticScene room={shown} look={shownLook} nickname={visiting ? visit : nickname || "손님"} />

              {/* 다섯 조각 선반 */}
              <div className="mt-3 flex justify-center gap-3">
                {ELEMENTS.map((e, i) => (
                  <motion.span key={e.id} className="text-2xl drop-shadow-[0_0_8px_rgba(255,210,120,.6)]" title={ITEMS[e.id].name} animate={{ y: [0, -4, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.3 }}>
                    {ITEMS[e.id].icon}
                  </motion.span>
                ))}
              </div>

              {/* 버튼들 */}
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {visiting ? (
                  <button onClick={() => setVisit(null)} className={`${btn} bg-[#f5e6c8] text-[#2b1d1a]`}>🏠 내 다락방으로</button>
                ) : editing ? (
                  <>
                    <button onClick={save} className={`${btn} bg-amber-300 text-[#2b1d1a]`}>💾 이대로 저장</button>
                    <button onClick={() => setEditing(false)} className={`${btn} bg-[#3a2a22]`}>취소</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => (setEditing(true), setSaved(""))} className={`${btn} bg-[#f5e6c8] text-[#2b1d1a]`}>🎨 꾸미기</button>
                    <button onClick={() => setCardOpen((v) => !v)} className={`${btn} bg-amber-300 text-[#2b1d1a]`}>📸 기념 카드</button>
                    <button onClick={() => setNoteOpen((v) => !v)} className={`${btn} bg-[#3a2a22]`}>✉️ 주인장 쪽지</button>
                  </>
                )}
              </div>
              {saved && !editing && !visiting && <p className="mt-2 text-center text-xs text-amber-200">{saved}</p>}

              {editing && !visiting && <Decorate room={draft} onChange={setDraft} />}

              {cardOpen && !visiting && !editing && <CardPanel nickname={nickname || "손님"} look={myLook} finders={finders} onClose={() => setCardOpen(false)} />}

              {noteOpen && !visiting && !editing && (
                <motion.div initial={{ scaleY: 0.2, opacity: 0 }} animate={{ scaleY: 1, opacity: 1 }} className="mt-4 whitespace-pre-wrap border-4 border-[#2b1d1a] bg-[#efe2c4] p-4 text-[15px] leading-relaxed text-[#3a2418]">
                  {note}
                  <p className="mt-3 text-right text-sm">— 주인장</p>
                </motion.div>
              )}

              {/* 찾아낸 사람들 → 눌러서 구경 */}
              <p className="mt-5 text-sm font-bold text-amber-200">🗝️ 여기까지 찾아낸 사람들 ({finders.length}명) · 이름을 누르면 그 사람 다락방 구경</p>
              <div className="mt-1 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                {finders.map((f, i) => {
                  const me = f.nickname === (nickname || "손님");
                  const cur = visiting ? f.nickname === visit : me;
                  return (
                    <button
                      key={i}
                      onClick={() => (setEditing(false), setCardOpen(false), setNoteOpen(false), setVisit(me ? null : f.nickname))}
                      className={`border-2 border-[#2b1d1a] px-2 py-0.5 text-sm ${cur ? "bg-amber-300 text-[#2b1d1a]" : "bg-[#3a2a22] hover:bg-[#4a372c]"}`}
                    >
                      {i === 0 ? "👑 " : ""}
                      {f.nickname}
                      {!rooms[keyOf(f.nickname)] && !me ? <span className="ml-1 text-[10px] opacity-60">(아직 안 꾸밈)</span> : null}
                    </button>
                  );
                })}
              </div>
              <button onClick={onClose} className="mx-auto mt-5 block border-4 border-[#2b1d1a] bg-[#3a2a22] px-4 py-2 hover:bg-[#4a372c]">
                🪜 찻집으로 내려가기
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
