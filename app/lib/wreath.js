// 🌸 개업 축하 화환 — 손님이 꽃 색 + 리본 글씨를 골라 보내면, 첫 화면 가게 앞과 찻집 안에 세워져요
//  - Firebase: teaHouse/wreaths/{id} = { color, msg, from, by, at }
//  - 보이는 기간: data.js wreathSchedule (기간 밖에는 화환이 안 보이고 보낼 수도 없어요)
import { useEffect, useState } from "react";
import { ref, onValue, query, limitToLast } from "firebase/database";
import { db } from "./firebase";
import { partyData } from "../data";

export const WREATH_PATH = "teaHouse/wreaths";
export const MSG_MAX = 10; // 오른쪽 리본 (축하 문구) 글자 수
export const FROM_MAX = 10; // 왼쪽 리본 (보내는 사람) 글자 수
export const SEND_COOLDOWN_MS = 60 * 1000; // 한 사람이 1분에 한 번
export const MSG_PRESETS = ["祝 開業", "축 개업", "번창하세요", "대박 나세요", "늘 무해하길", "축 무해림"];

// 꽃 색 (base = 꽃, light = 밝은 꽃잎, dark = 그늘진 꽃잎)
export const WREATH_COLORS = {
  pink: { name: "분홍", base: "#f9a8d4", light: "#fde4f1", dark: "#e85a9f" },
  yellow: { name: "노랑", base: "#fcd34d", light: "#fef3c7", dark: "#e39a12" },
  white: { name: "하양", base: "#f1f5f9", light: "#ffffff", dark: "#c3ccd8" },
  red: { name: "빨강", base: "#f87171", light: "#fecaca", dark: "#c62828" },
};
export const colorOf = (c) => WREATH_COLORS[c] ?? WREATH_COLORS.pink;

const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// 지금 화환이 보이는 기간인지 (wreathSchedule 이 없으면 늘)
export function wreathOpen(d = new Date()) {
  const s = partyData?.wreathSchedule;
  if (!s?.startDate && !s?.endDate) return true;
  const k = dayKey(d);
  if (s.startDate && k < s.startDate) return false;
  if (s.endDate && k > s.endDate) return false;
  return true;
}

// 화환 목록 (최신이 앞) — enabled 가 false 면 불러오지 않아요
export function useWreaths(enabled = true) {
  const [list, setList] = useState([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!enabled || !db) return;
    return onValue(
      query(ref(db, WREATH_PATH), limitToLast(120)),
      (snap) => {
        const l = [];
        snap.forEach((c) => {
          const v = c.val();
          if (v && (v.msg || v.from)) l.push({ id: c.key, ...v });
        });
        setList(l.reverse());
        setLoaded(true);
      },
      () => setLoaded(true)
    );
  }, [enabled]);
  return { list, loaded };
}

// 보낸 시각 기억 (도배 방지)
export function lastSentAt() {
  try {
    return Number(localStorage.getItem("wreathSentAt")) || 0;
  } catch {
    return 0;
  }
}
export function markSent() {
  try {
    localStorage.setItem("wreathSentAt", String(Date.now()));
  } catch {}
}
