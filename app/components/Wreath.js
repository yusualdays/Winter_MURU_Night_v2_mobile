"use client";

import { useEffect, useMemo, useState } from "react";
import { ref, push, remove, serverTimestamp } from "firebase/database";
import { db } from "../lib/firebase";
import PixelModal from "./PixelModal";
import { WREATH_PATH, WREATH_COLORS, MSG_MAX, FROM_MAX, MSG_PRESETS, SEND_COOLDOWN_MS, lastSentAt, markSent, useWreaths } from "../lib/wreath";

// 🌸 개업 축하 화환 (3단 화환 픽셀 그림 + 보내기·모아 보기 창)
//  - WreathSvg   : 화환 그림 한 개 (오른쪽 리본 = 축하 문구, 왼쪽 리본 = 보내는 사람 · 진짜 화환처럼)
//  - WreathModal : [🌸 화환 보내기] [모두 보기] — 첫 화면에서는 보기만 (canSend=false)

export const WREATH_VB = { w: 60, h: 120 }; // 그림 비율 (가로 60 : 세로 120)

// 테마 색 (꽃 색을 고르면 → 위쪽 꽃 장식(로제트) · 리본 · 많이 들어가는 꽃 색이 바뀌어요)
const THEME = {
  pink: { rose: "#f9a8d4", roseDark: "#ec4899", roseLight: "#fde4f1", ribbon: "#f9b4d3", ribbonShade: "#f08cbc", text: "#6b1239", main: "#f472b6" },
  yellow: { rose: "#fde68a", roseDark: "#f59e0b", roseLight: "#fef9c3", ribbon: "#fde68a", ribbonShade: "#f6cf55", text: "#6b3a07", main: "#facc15" },
  white: { rose: "#f8fafc", roseDark: "#cbd5e1", roseLight: "#ffffff", ribbon: "#ffffff", ribbonShade: "#e2e8f0", text: "#1f2937", main: "#ffffff" },
  red: { rose: "#fca5a5", roseDark: "#dc2626", roseLight: "#fee2e2", ribbon: "#fecaca", ribbonShade: "#f7a1a1", text: "#7f1d1d", main: "#dc2626" },
};
const MIX = ["#dc2626", "#facc15", "#f472b6", "#ffffff", "#f97316", "#a855f7", "#e11d48", "#fde047"];

// 작은 결정적 난수 (늘 같은 무늬)
const rnd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
// 뾰족뾰족한 야자잎 테두리 (별 모양 다각형)
const spiky = (cx, cy, rx, ry, n = 40) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2;
    const k = i % 2 ? 0.86 : 1;
    return `${(cx + Math.cos(a) * rx * k).toFixed(1)},${(cy + Math.sin(a) * ry * k).toFixed(1)}`;
  }).join(" ");

// 잎 단 (위 → 아래로 넓어지는 3단 + 아랫단)
const LEAF_TIERS = [
  { cy: 31, rx: 18, ry: 11 },
  { cy: 49, rx: 21, ry: 12 },
  { cy: 67, rx: 23, ry: 12 },
  { cy: 81, rx: 19, ry: 8 },
];
// 꽃이 채워지는 몸통 (잎 단보다 조금 안쪽)
const BODY = [
  { cy: 31, rx: 11, ry: 11 },
  { cy: 49, rx: 14, ry: 11 },
  { cy: 66, rx: 16, ry: 11 },
  { cy: 79, rx: 15, ry: 7 },
];
const inBody = (x, y) => BODY.some((b) => ((x - 30) / b.rx) ** 2 + ((y - b.cy) / b.ry) ** 2 <= 1);

// 꽃송이들 (여러 색 섞어서, 고른 색이 더 많이)
function Flowers({ main }) {
  const out = [];
  let n = 0;
  for (let y = 21; y <= 86; y += 2.6) {
    for (let x = 13; x <= 47; x += 2.6) {
      n++;
      const jx = x + (rnd(n) - 0.5) * 1.2;
      const jy = y + (rnd(n + 99) - 0.5) * 1.2;
      if (!inBody(jx, jy)) continue;
      const r = rnd(n + 7);
      const c = r < 0.38 ? main : MIX[Math.floor(rnd(n + 3) * MIX.length)];
      out.push(<circle key={n} cx={jx} cy={jy} r={1.65} fill={c} stroke="rgba(0,0,0,0.18)" strokeWidth={0.3} />);
      out.push(<circle key={`c${n}`} cx={jx} cy={jy} r={0.55} fill={c === "#ffffff" || c === "#fde047" ? "#f59e0b" : "#fff7d6"} opacity={0.85} />);
    }
  }
  return <g>{out}</g>;
}

// 리본 (로제트 아래에서 바깥쪽 아래로 길게) — 글자는 리본을 따라 위→아래
function Ribbon({ x, y, angle, len, t, text }) {
  const chars = Array.from((text || "").trim()).slice(0, 12);
  const fs = Math.min(5, 62 / Math.max(chars.length, 1));
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <polygon points={`-4,0 4,0 4,${len} 0,${len - 5} -4,${len}`} fill={t.ribbon} />
      <rect x={1.6} y={0} width={2.4} height={len - 3} fill={t.ribbonShade} opacity={0.45} />
      {/* 가장자리 무늬 (빨강·주황 줄) */}
      <rect x={-4} y={0} width={0.8} height={len} fill="#e11d48" />
      <rect x={3.2} y={0} width={0.8} height={len} fill="#e11d48" />
      <rect x={-3.2} y={0} width={0.4} height={len - 1} fill="#f59e0b" />
      <rect x={2.8} y={0} width={0.4} height={len - 1} fill="#f59e0b" />
      {chars.map((ch, i) => (
        <text key={i} x={0} y={14 + i * fs * 1.08 + fs * 0.85} fontSize={fs} textAnchor="middle" fill={t.text} fontWeight="700" style={{ fontFamily: "Galmuri11, 'Apple SD Gothic Neo', sans-serif" }}>
          {ch}
        </text>
      ))}
    </g>
  );
}

// 맨 위 주름 꽃 장식 (로제트) + 매듭 리본
function Rosette({ t }) {
  const rays = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return <line key={i} x1={30} y1={12} x2={(30 + Math.cos(a) * 11).toFixed(2)} y2={(12 + Math.sin(a) * 11).toFixed(2)} stroke={i % 2 ? t.roseDark : t.roseLight} strokeWidth={0.9} opacity={0.8} />;
  });
  return (
    <g>
      <circle cx={30} cy={12} r={11.5} fill={t.roseDark} />
      <circle cx={30} cy={12} r={10.8} fill={t.rose} />
      {rays}
      <circle cx={30} cy={12} r={5} fill={t.rose} opacity={0.6} />
      {/* 매듭 리본 (주황·노랑) */}
      <polygon points="30,12 22,8 22,16" fill="#f97316" />
      <polygon points="30,12 38,8 38,16" fill="#f97316" />
      <polygon points="30,12 24,9.5 24,14.5" fill="#fde047" />
      <polygon points="30,12 36,9.5 36,14.5" fill="#fde047" />
      <rect x={28} y={10} width={4} height={4} fill="#ea580c" />
      <polygon points="29,14 27,20 29.5,18" fill="#f97316" />
      <polygon points="31,14 33,20 30.5,18" fill="#f97316" />
    </g>
  );
}

export function WreathSvg({ color = "pink", msg = "", from = "", width = 88, className = "", style }) {
  const t = THEME[color] ?? THEME.pink;
  return (
    <svg viewBox={`0 0 ${WREATH_VB.w} ${WREATH_VB.h}`} width={width} height={(width * WREATH_VB.h) / WREATH_VB.w} className={className} style={style} aria-hidden="true">
      {/* 나무 받침대 (다리 3개) */}
      <g stroke="#b7793c" strokeWidth="1.6" strokeLinecap="square">
        <line x1="30" y1="82" x2="17" y2="119" />
        <line x1="30" y1="82" x2="43" y2="119" />
        <line x1="30" y1="82" x2="30" y2="119" />
      </g>
      {/* 초록 야자잎 테두리 (3단) */}
      {LEAF_TIERS.map((l, i) => (
        <polygon key={i} points={spiky(30, l.cy, l.rx, l.ry)} fill="#2f5d2a" />
      ))}
      {LEAF_TIERS.map((l, i) => (
        <polygon key={`in${i}`} points={spiky(30, l.cy, l.rx - 2.5, l.ry - 2, 32)} fill="#3f7a35" />
      ))}
      {/* 알록달록 꽃 */}
      <Flowers main={t.main} />
      {/* 가운데 초록 잎 장식 */}
      {[41, 62].map((cy) => (
        <polygon key={cy} points={spiky(30, cy, 4.5, 3.5, 6)} fill="#65a30d" />
      ))}
      {/* 아래쪽 안개꽃 */}
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={17 + i * 1.65} y={84.5 + rnd(i + 40) * 2} width={1.3} height={1.3} fill="#ffffff" />
      ))}
      {/* 리본: 왼쪽 = 보내는 사람, 오른쪽 = 축하 문구 */}
      <Ribbon x={21} y={17} angle={8} len={101} t={t} text={from} />
      <Ribbon x={39} y={17} angle={-8} len={101} t={t} text={msg} />
      <Rosette t={t} />
    </svg>
  );
}

const BOX = "border-4 border-[#1a110e] shadow-[3px_3px_0_0_rgba(0,0,0,0.4)]";
const BTN = `${BOX} px-3 py-1.5 text-sm font-black active:translate-y-0.5 active:shadow-none disabled:opacity-50`;
const INPUT = "w-full border-4 border-[#1a110e] bg-[#fdf6e3] px-3 py-2 text-sm text-[#2b1d1a] outline-none placeholder:text-[#2b1d1a]/40 focus:border-amber-400";

// 🌸 화환 창
//  - canSend: 찻집 안(보내기 가능) / 첫 화면(보기만)
//  - api: 찻집 api (nickname · isOwner · showToast)
//  - focusId: 처음부터 크게 볼 화환 id (첫 화면에서 화환을 눌렀을 때)
export function WreathModal({ open, onClose, canSend = false, api, focusId = null }) {
  const { list } = useWreaths(open);
  const [tab, setTab] = useState(canSend ? "send" : "all");
  const [viewId, setViewId] = useState(null);
  const [color, setColor] = useState("pink");
  const [msg, setMsg] = useState(MSG_PRESETS[0]);
  const [from, setFrom] = useState("");
  const [notice, setNotice] = useState("");
  const isOwner = !!api?.isOwner;

  useEffect(() => {
    if (!open) return;
    setTab(focusId || !canSend ? "all" : "send");
    setViewId(focusId);
    setNotice("");
    setFrom((f) => f || (api?.nickname ? `${api.nickname}`.slice(0, FROM_MAX) : ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, focusId, canSend]);

  const viewing = useMemo(() => list.find((w) => w.id === viewId) ?? null, [list, viewId]);

  const send = () => {
    const m = msg.trim().slice(0, MSG_MAX);
    const f = from.trim().slice(0, FROM_MAX);
    if (!m || !f) return setNotice("리본 두 줄을 모두 적어 주세요");
    const wait = SEND_COOLDOWN_MS - (Date.now() - lastSentAt());
    if (wait > 0) return setNotice(`조금 뒤에 다시 보낼 수 있어요 (${Math.ceil(wait / 1000)}초)`);
    if (!db) return setNotice("지금은 보낼 수 없어요");
    push(ref(db, WREATH_PATH), { color, msg: m, from: f, by: api?.nickname || "손님", at: serverTimestamp() })
      .then((r) => {
        markSent();
        api?.showToast?.("화환을 세워 두었어요! 가게 앞에도 보여요", "🌸");
        setTab("all");
        setViewId(r.key);
      })
      .catch(() => setNotice("보내지 못했어요. Firebase 규칙을 확인해 주세요."));
  };

  const removeOne = (id) => {
    if (!db || !window.confirm("이 화환을 치울까요?")) return;
    remove(ref(db, `${WREATH_PATH}/${id}`)).catch(() => setNotice("치우지 못했어요 (Firebase 규칙 확인)"));
    setViewId(null);
  };

  return (
    <PixelModal open={open} onClose={onClose} label="🌸 개업 축하 화환" title={tab === "send" ? "화환 보내기" : `화환 ${list.length}개`} width={460}>
      {canSend && (
        <div className="mb-3 grid grid-cols-2 gap-1.5">
          {[["send", "🌸 화환 보내기"], ["all", `모두 보기 (${list.length})`]].map(([k, l]) => (
            <button key={k} type="button" onClick={() => { setTab(k); setViewId(null); }} className={`${BTN} ${tab === k ? "bg-amber-400 text-[#2b1d1a]" : "bg-[#f5e6c8] text-[#2b1d1a]"}`}>
              {l}
            </button>
          ))}
        </div>
      )}

      {/* ---------- 보내기 ---------- */}
      {tab === "send" && (
        <div className="flex gap-3">
          <div className="flex w-[34%] shrink-0 items-end justify-center bg-[#f5e6c8] p-2">
            <WreathSvg color={color} msg={msg} from={from} width={120} className="h-auto w-full" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <div>
              <p className="mb-1 text-xs font-black text-white/85">💐 꽃 색</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(WREATH_COLORS).map(([k, c]) => (
                  <button key={k} type="button" onClick={() => setColor(k)} className={`${BOX} flex items-center gap-1 px-2 py-1 text-xs font-black text-[#2b1d1a] ${color === k ? "bg-amber-400" : "bg-[#f5e6c8]"}`}>
                    <span className="inline-block h-3.5 w-3.5 border-2 border-[#1a110e]" style={{ background: c.base }} />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs font-black text-white/85">🎀 오른쪽 리본 · 축하 문구</p>
              <input value={msg} maxLength={MSG_MAX} onChange={(e) => setMsg(e.target.value)} className={INPUT} placeholder="祝 開業" />
              <div className="mt-1 flex flex-wrap gap-1">
                {MSG_PRESETS.map((p) => (
                  <button key={p} type="button" onClick={() => setMsg(p)} className="border-2 border-[#1a110e] bg-[#fdf6e3] px-1.5 py-0.5 text-[11px] font-bold text-[#2b1d1a]">
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs font-black text-white/85">🎀 왼쪽 리본 · 보내는 사람</p>
              <input value={from} maxLength={FROM_MAX} onChange={(e) => setFrom(e.target.value)} className={INPUT} placeholder="예: 나나 드림" />
            </div>
            {notice && <p className="text-xs font-bold text-amber-300">{notice}</p>}
            <button type="button" onClick={send} className={`${BTN} bg-[#f9a8d4] text-[#831843]`}>
              🌸 가게 앞에 세우기
            </button>
          </div>
        </div>
      )}

      {/* ---------- 크게 보기 ---------- */}
      {tab === "all" && viewing && (
        <div className="flex flex-col items-center gap-2">
          <div className="flex w-full justify-center bg-[#f5e6c8] py-3">
            <WreathSvg color={viewing.color} msg={viewing.msg} from={viewing.from} width={150} />
          </div>
          <p className="text-center text-sm font-bold text-white/90">
            🎀 {viewing.msg} · {viewing.from}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setViewId(null)} className={`${BTN} bg-[#f5e6c8] text-[#2b1d1a]`}>
              ← 모두 보기
            </button>
            {isOwner && (
              <button type="button" onClick={() => removeOne(viewing.id)} className={`${BTN} bg-[#6e4530] text-white`}>
                🧹 치우기
              </button>
            )}
          </div>
        </div>
      )}

      {/* ---------- 모두 보기 ---------- */}
      {tab === "all" && !viewing && (
        <>
          {list.length === 0 ? (
            <p className="py-8 text-center text-sm text-white/70">아직 화환이 없어요. {canSend ? "첫 화환을 세워 주세요!" : "찻집 안에서 첫 화환을 보내 주세요!"}</p>
          ) : (
            <div className="grid max-h-[55vh] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
              {list.map((w) => (
                <button key={w.id} type="button" onClick={() => setViewId(w.id)} className="flex flex-col items-center bg-[#f5e6c8] px-1 pb-1 pt-2 text-[#2b1d1a] hover:bg-[#fde7b0]">
                  <WreathSvg color={w.color} msg={w.msg} from={w.from} width={64} />
                  <span className="mt-1 w-full truncate text-center text-[11px] font-bold">{w.from}</span>
                </button>
              ))}
            </div>
          )}
          {!canSend && <p className="mt-3 text-center text-xs text-white/70">🌸 화환은 찻집 안 화환 자리에서 보낼 수 있어요</p>}
        </>
      )}
    </PixelModal>
  );
}
