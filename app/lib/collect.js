// 🎒 숨은 수집품 (이 기기에 저장 — localStorage "partyItems" = ["galleryKey", "flashlight", ...])
//  - 🗝️ 미술관 열쇠: 찻집 단체석 분재 화분 속
//  - 🎫 전시티켓(날짜 없음): 숨길 곳·쓰임새 정하는 중 (지금은 찾을 수 없어요)
//  - 🔦 손전등: 찻집 단체석(다인용 책상) 오른쪽 구석
//  - 🎫 + 🔦 둘 다 있으면 → 전시 기간이 아니어도 전시실에 몰래 들어갈 수 있어요 (불 꺼진 전시실, 손전등 불빛만)
import { useEffect, useState } from "react";

const KEY = "partyItems";
const subs = new Set();

export const ITEMS = {
  galleryKey: { icon: "🗝️", name: "미술관 열쇠", desc: "분재 화분 흙 속에 묻혀 있던 낡은 열쇠. 손잡이에 작게 '전시실'이라고 새겨져 있어요." },
  ticket: { icon: "🎫", name: "전시티켓", desc: "날짜 칸이 비어 있는 전시실 입장권. 어디에 쓰는 걸까요?" },
  flashlight: { icon: "🔦", name: "손전등", desc: "단체석 구석에 굴러다니던 작은 손전등. 아직 불이 잘 들어와요." },
  // ☯️ 오행 조각 (목·화·토·금·수) — 다섯 개를 다 모으면 …
  //  (화면에는 '오행'이라고 밝히지 않고 그냥 "다섯 개의 조각"이라고만 불러요)
  wood: { icon: "🌰", name: "도토리 씨앗", desc: "숲길이 끝나는 곳에 떨어져 있던 도토리 씨앗. 무해림 입구 길목에 심을 수 있어요." },
  fire: { icon: "🕯️", name: "꺼지지 않는 불씨", desc: "저주를 세 장 태운 화로 속에 꺼지지 않고 남은 작은 불씨." },
  earth: { icon: "🪨", name: "따뜻한 조약돌", desc: "다연이 몰래 건넨 조약돌. \"찻사발 굽는 가마 옆에 있던 건데, 아직 따뜻해요.\"" },
  metal: { icon: "🔔", name: "작은 금방울", desc: "불 꺼진 전시실 금고 속에 있던 작은 금방울. 흔들면 맑은 소리가 나요." },
  water: { icon: "❄️", name: "녹지 않는 눈송이", desc: "거실 창가 유리에 붙어 있던, 손에 올려도 녹지 않는 눈송이." },
  // 🦹 숨은 의상 (꾸미기에서 입을 수 있어요)
  thiefSuit: { icon: "🦹", name: "도둑 줄무늬 티", desc: "캐릭터 꾸미기에 '도둑 줄무늬'가 생겼어요." },
};

// ☯️ 오행 — 목·화·토·금·수 (hint: 못 찾은 조각에 보이는 힌트)
export const ELEMENTS = [
  { id: "wood", hanja: "木", hint: "숲길이 끝나는 곳" },
  { id: "fire", hanja: "火", hint: "타고 남은 것" },
  { id: "earth", hanja: "土", hint: "찻집 단골이 되면" },
  { id: "metal", hanja: "金", hint: "불 꺼진 밤의 금고" },
  { id: "water", hanja: "水", hint: "거실, 창가" },
];
export const elementCount = (list = getItems()) => ELEMENTS.filter((e) => list.includes(e.id)).length;
export const allElements = (list = getItems()) => elementCount(list) === ELEMENTS.length;

// 숫자 세기 (이 기기) — 저주 태운 수, 차 주문 수 등
export function bump(key) {
  try {
    const n = (Number(localStorage.getItem(key)) || 0) + 1;
    localStorage.setItem(key, String(n));
    return n;
  } catch {
    return 0;
  }
}

// 🚨 전시실 털이 결과 → 다음에 찻집에 가면 다연이 한마디 ("success" | "caught")
export function setHeistNews(v) {
  try {
    localStorage.setItem("heistNews", v);
  } catch {}
}
export function takeHeistNews() {
  try {
    const v = localStorage.getItem("heistNews");
    localStorage.removeItem("heistNews");
    return v;
  } catch {
    return null;
  }
}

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
// 🚨 금고까지 털고 나면(🪙 金) "도난 사건으로 폐쇄" → 다시는 몰래 못 들어가요 (전시 기간에는 평소처럼 들어갈 수 있어요)
export const heistClosed = () => hasItem("galleryKey") && hasItem("flashlight") && hasItem("metal");
export const canSneak = () => hasItem("galleryKey") && hasItem("flashlight") && !hasItem("metal");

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
