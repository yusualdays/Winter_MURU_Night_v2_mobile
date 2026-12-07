// 🍵 무해림 야차 벤치의 차 종류 (벤치에 앉으면 고르는 차)
//  - Firebase forest/yachaTeas = ["보리차", "녹차", ...] — ☕ 찻집 📋 사장님 관리 / 🌳 무해림 ⚙️ 사장님 모드에서 바꿔요
//  - 비어 있으면 아래 기본 목록
import { useEffect, useState } from "react";
import { ref, onValue, set } from "firebase/database";
import { db } from "./firebase";

export const YACHA_PATH = "forest/yachaTeas";
export const DEFAULT_TEAS = ["보리차", "녹차", "유자차", "오미자차"];
export const TEA_NAME_MAX = 12;

export function useYachaTeas() {
  const [teas, setTeas] = useState(DEFAULT_TEAS);
  useEffect(() => {
    if (!db) return;
    return onValue(ref(db, YACHA_PATH), (snap) => {
      const v = snap.val();
      const list = Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : null;
      setTeas(list && list.filter(Boolean).length ? list.filter(Boolean) : DEFAULT_TEAS);
    });
  }, []);
  return teas;
}

// 저장 (빈 목록이면 기본 목록으로 돌아가요)
export function saveYachaTeas(list) {
  if (!db) return Promise.reject(new Error("no db"));
  return set(ref(db, YACHA_PATH), list.length ? list : null);
}
