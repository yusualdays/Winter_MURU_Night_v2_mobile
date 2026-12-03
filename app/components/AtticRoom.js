"use client";

// 🕯️ 다락방 — ☯️ 오행 조각(목·화·토·금·수)을 다 모은 사람만 찻집 사다리로 올라올 수 있어요
//  - 주인장의 숨은 쪽지 (spaceData atticData.note)
//  - 🗝️ 찾아낸 사람들 명단 (Firebase attic/finders/{닉네임} = { nickname, at }) — 처음 올라오면 이름이 새겨져요
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ref, onValue, set, serverTimestamp } from "firebase/database";
import { db } from "../lib/firebase";
import { atticData } from "../spaceData";
import { ITEMS, ELEMENTS } from "../lib/collect";

const keyOf = (n) => (n || "손님").replace(/[.#$\[\]\/]/g, "_").slice(0, 40);

export default function AtticRoom({ open, onClose, nickname }) {
  const [mounted, setMounted] = useState(false);
  const [finders, setFinders] = useState([]);
  const [noteOpen, setNoteOpen] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open || !db) return;
    const r = ref(db, `attic/finders/${keyOf(nickname)}`);
    // 처음 올라왔으면 이름 새기기 (이미 있으면 그대로)
    const off = onValue(ref(db, "attic/finders"), (snap) => {
      const v = snap.val() || {};
      if (!v[keyOf(nickname)]) set(r, { nickname: nickname || "손님", at: serverTimestamp() }).catch(() => {});
      setFinders(Object.values(v).sort((a, b) => (a.at || 0) - (b.at || 0)));
    });
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      off();
      window.removeEventListener("keydown", onKey);
    };
  }, [open, nickname, onClose]);
  useEffect(() => {
    if (!open) setNoteOpen(false);
  }, [open]);

  if (!mounted) return null;
  const note = atticData?.note ?? "여기까지 와 준 당신에게.\n\n고마워요.";
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="다락방"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3"
          style={{ background: "radial-gradient(ellipse at 50% 30%, rgba(150,95,40,.55), rgba(15,9,6,.96) 70%)" }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="relative w-full max-w-[520px] text-[#f1e4cf]">
            <button onClick={onClose} className="absolute -top-1 right-0 z-10 px-2 text-2xl text-[#c9a98a] hover:text-white" aria-label="내려가기">
              ×
            </button>
            {/* 경사진 지붕 */}
            <div className="mx-auto h-10 w-full" style={{ background: "linear-gradient(to bottom right, transparent 49%, #4a2f22 50%) left/50% 100% no-repeat, linear-gradient(to bottom left, transparent 49%, #4a2f22 50%) right/50% 100% no-repeat" }} />
            <div className="border-4 border-[#2b1d1a] bg-[#2a1b14] px-5 pb-5 pt-4 shadow-[6px_6px_0_0_rgba(0,0,0,0.5)]">
              <h2 className="text-center text-2xl font-bold" style={{ textShadow: "0 0 12px rgba(255,190,90,.5)" }}>🕯️ 다락방</h2>
              <p className="mt-1 text-center text-sm text-[#c9a98a]">오행이 다 모인 사람만 올라올 수 있는 곳</p>

              {/* 오행 조각이 놓인 선반 */}
              <div className="mt-4 flex justify-center gap-2">
                {ELEMENTS.map((e, i) => (
                  <motion.div key={e.id} className="flex flex-col items-center" animate={{ y: [0, -4, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.3 }}>
                    <span className="text-3xl drop-shadow-[0_0_8px_rgba(255,210,120,.6)]">{ITEMS[e.id].icon}</span>
                    <span className="text-xs font-black text-amber-200">{e.hanja}</span>
                  </motion.div>
                ))}
              </div>
              <div className="mx-auto mt-1 h-2 w-4/5 border-2 border-[#2b1d1a] bg-[#6e4530]" />

              {/* 주인장 쪽지 */}
              <div className="mt-5 flex justify-center">
                {!noteOpen ? (
                  <button onClick={() => setNoteOpen(true)} className="rotate-[-3deg] border-4 border-[#2b1d1a] bg-[#efe2c4] px-5 py-3 font-bold text-[#3a2418] shadow-lg hover:rotate-0">
                    ✉️ 주인장의 숨은 쪽지 펼쳐 보기
                  </button>
                ) : (
                  <motion.div initial={{ scaleY: 0.2, opacity: 0 }} animate={{ scaleY: 1, opacity: 1 }} className="w-full whitespace-pre-wrap border-4 border-[#2b1d1a] bg-[#efe2c4] p-4 text-[15px] leading-relaxed text-[#3a2418]">
                    {note}
                    <p className="mt-3 text-right text-sm">— 주인장</p>
                  </motion.div>
                )}
              </div>

              {/* 찾아낸 사람들 */}
              <p className="mt-5 text-sm font-bold text-amber-200">🗝️ 여기까지 찾아낸 사람들 ({finders.length}명)</p>
              <div className="mt-1 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                {finders.map((f, i) => (
                  <span key={i} className={`border-2 border-[#2b1d1a] px-2 py-0.5 text-sm ${f.nickname === nickname ? "bg-amber-300 text-[#2b1d1a]" : "bg-[#3a2a22]"}`}>
                    {i === 0 ? "👑 " : ""}
                    {f.nickname}
                  </span>
                ))}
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
