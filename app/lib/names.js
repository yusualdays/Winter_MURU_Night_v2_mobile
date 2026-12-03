// 🪪 이름 예약 — 같은 이름을 다른 사람이 쓰지 못하게
//  - 처음 그 이름을 쓴 사람이 비밀번호 4자리를 정하면, 그 이름은 그 사람 것이 돼요
//  - 같은 기기(브라우저)는 다음부터 바로 들어가요. 다른 기기·카톡↔사파리에서는 비밀번호를 한 번 넣으면 돼요
//  - 👑 호스트 이름(data.js hostNickname)은 사장님 비밀번호(ownerPin)를 알아야만 쓸 수 있어요
//  - Firebase: teaHouse/names/{이름 키} = { name, pin(암호화), devices: { 기기ID: true }, at }
//  - 비밀번호를 잊으면: Firebase 콘솔 → teaHouse/names 에서 그 이름을 지우면 다시 정할 수 있어요
//  ※ 친구들끼리 쓰는 가벼운 보호예요 (은행 비밀번호처럼 단단한 보안은 아니에요)
import { ref, get, update, runTransaction } from "firebase/database";
import { db } from "./firebase";
import { partyData } from "../data";

const BASE = "teaHouse/names";
export const PIN_LEN = 4;

// 이 기기(브라우저)를 알아보는 ID — 탭을 닫아도 남아요
export function getDeviceId() {
  try {
    let id = localStorage.getItem("partyDeviceId");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("partyDeviceId", id);
    }
    return id;
  } catch {
    return "";
  }
}

// 이름 키: 띄어쓰기·대소문자 무시 ("나 나" = "나나", "Nana" = "nana")
export function nameKey(name = "") {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[.#$\[\]\/%]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}

export const isHostName = (name) => {
  const host = (partyData?.hostNickname ?? "").trim();
  return !!host && nameKey(name) === nameKey(host);
};

async function hashPin(key, pin) {
  const data = new TextEncoder().encode(`${key}:${pin}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

// 이 이름으로 들어갈 수 있는지 확인
//  → "ok"(바로 입장) | "new"(비밀번호 정하기) | "verify"(비밀번호 넣기) | "host"(사장님 비밀번호 넣기)
export async function checkName(name) {
  const key = nameKey(name);
  const device = getDeviceId();
  if (!db || !key) return isHostName(name) ? "host" : "ok";
  try {
    const snap = await get(ref(db, `${BASE}/${key}`));
    const rec = snap.val();
    if (rec?.devices?.[device]) return "ok";
    if (isHostName(name)) return "host";
    return rec ? "verify" : "new";
  } catch {
    // 불러오지 못하면 (규칙·인터넷 문제) 손님은 그냥 들어가게, 호스트 이름만 막아요
    return isHostName(name) ? "host" : "ok";
  }
}

// 새 이름 예약 (비밀번호 정하기) → true | "taken"(그 사이 누가 먼저 예약) | false
export async function claimName(name, pin) {
  const key = nameKey(name);
  const device = getDeviceId();
  const pinHash = await hashPin(key, pin);
  try {
    const r = await runTransaction(ref(db, `${BASE}/${key}`), (cur) => {
      if (cur) return undefined; // 이미 누가 예약
      return { name: name.trim(), pin: pinHash, devices: { [device]: true }, at: Date.now() };
    });
    return r.committed ? true : "taken";
  } catch {
    return false;
  }
}

// 비밀번호 확인 → 맞으면 이 기기도 등록 / true | false
export async function verifyName(name, pin) {
  const key = nameKey(name);
  const device = getDeviceId();
  try {
    const snap = await get(ref(db, `${BASE}/${key}`));
    const rec = snap.val();
    if (!rec?.pin || rec.pin !== (await hashPin(key, pin))) return false;
    await update(ref(db, `${BASE}/${key}/devices`), { [device]: true });
    return true;
  } catch {
    return false;
  }
}

// 👑 호스트 이름: 사장님 비밀번호가 맞으면 이 기기를 등록 / true | false
export async function verifyHost(name, pin) {
  const ownerPin = String(partyData?.ownerPin ?? "").trim();
  if (!ownerPin || pin.trim() !== ownerPin) return false;
  const key = nameKey(name);
  if (db) {
    try {
      await update(ref(db, `${BASE}/${key}`), { name: name.trim(), host: true, [`devices/${getDeviceId()}`]: true });
    } catch {}
  }
  return true;
}
