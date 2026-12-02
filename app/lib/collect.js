// 🎒 숨은 수집품 (이 기기에 저장 — localStorage "partyItems" = ["ticket", "flashlight", ...])
//  - 🎫 전시티켓: 찻집 다구 선반 아래 그릇 속
//  - 🔦 손전등: 찻집 단체석(다인용 책상) 오른쪽 구석
//  - 🎫 + 🔦 둘 다 있으면 → 전시 기간이 아니어도 전시실에 몰래 들어갈 수 있어요 (불 꺼진 전시실, 손전등 불빛만)
import { useEffect, useState } from "react";

const KEY = "partyItems";
const subs = new Set();

export const ITEMS = {
  ticket: { icon: "🎫", name: "전시티켓", desc: "다구 선반 아래 그릇 속에 숨어 있던 전시실 입장권. 날짜 칸이 비어 있어요." },
  flashlight: { icon: "🔦", name: "손전등", desc: "단체석 구석에 굴러다니던 작은 손전등. 아직 불이 잘 들어와요." },
};

export function getItems() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export const hasItem = (id) => getItems().includes(id);
export function giveItem(id) {
  const list = getItems();
  if (list.includes(id)) return false;
  list.push(id);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
  subs.forEach((f) => f(list));
  return true;
}
// 🔦 몰래 들어가기 준비 완료?
export const canSneak = () => hasItem("ticket") && hasItem("flashlight");

export function useItems() {
  const [list, setList] = useState([]);
  useEffect(() => {
    setList(getItems());
    const f = (l) => setList([...l]);
    subs.add(f);
    return () => subs.delete(f);
  }, []);
  return list;
}
