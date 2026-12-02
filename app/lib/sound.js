// 🔊 모든 방 공통 소리 설정 (찻집 · 거실 · 전시실 · 무해림)
//  - 🎵 배경음악(BGM): 방마다 흐르는 음악
//  - 🔔 효과음: 백색소음(찻물·빗소리·장작불·바람), 새소리, 건배·미니게임·문 여는 소리 등
//  - 한 방에서 바꾸면 이 기기의 다른 방에도 그대로 적용돼요 (localStorage "partySound")
import { useEffect, useState } from "react";

const KEY = "partySound";
const DEFAULT = { bgmOn: true, bgmVol: 20, sfxOn: true, sfxVol: 20 }; // 처음 소리 크기 20
let cur = null;
const subs = new Set();

function load() {
  if (cur) return cur;
  cur = { ...DEFAULT };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && typeof v === "object") cur = { ...DEFAULT, ...v };
  } catch {}
  return cur;
}
// 🔇 잠깐 음소거 (저주의 방처럼 들어가 있는 동안만) — 설정은 저장하지 않고, 나오면 원래대로
let tempMute = false;
const view = () => (tempMute ? { ...load(), bgmOn: false, sfxOn: false } : load());
export function setTempMute(on) {
  tempMute = !!on;
  const v = view();
  subs.forEach((f) => f(v));
}
export function getSound() {
  if (typeof window === "undefined") return { ...DEFAULT };
  return view();
}
export function setSound(patch) {
  cur = { ...load(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(cur));
  } catch {}
  const v = view();
  subs.forEach((f) => f(v));
}
// 0~1 (꺼져 있으면 0)
export const bgmLevel = () => {
  const s = getSound();
  return s.bgmOn ? s.bgmVol / 100 : 0;
};
export const sfxLevel = () => {
  const s = getSound();
  return s.sfxOn ? s.sfxVol / 100 : 0;
};
// 바뀔 때마다 알려 주기 → () => 구독 끊기
export function onSound(f) {
  subs.add(f);
  return () => subs.delete(f);
}
// 다른 탭(창)에서 바꿔도 따라가요
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    cur = null;
    const s = view();
    subs.forEach((f) => f(s));
  });
}

// 화면에서 쓰기: const [sound, setSound] = useSound();
export function useSound() {
  const [s, setS] = useState(DEFAULT);
  useEffect(() => {
    setS(view());
    return onSound((v) => setS({ ...v }));
  }, []);
  return [s, setSound];
}

// 🎚️ 음악 파일(<audio>) 볼륨 조절기
//  아이폰(사파리·카톡 브라우저)은 audio.volume 을 바꿔도 소리 크기가 안 바뀌어요
//  → 소리를 Web Audio "볼륨 조절기(GainNode)"에 통과시켜서 조절해요 (안 되는 브라우저는 audio.volume)
//  사용: const vc = volumeControl(audio); vc.set(0.2); 화면 터치 때 vc.resume();
export function volumeControl(audio) {
  let ctx = null;
  let gain = null;
  const AC = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;
  if (AC) {
    try {
      ctx = new AC();
      gain = ctx.createGain();
      ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
    } catch {
      ctx = null;
      gain = null;
    }
  }
  return {
    set(v) {
      if (gain && ctx) gain.gain.setTargetAtTime(v, ctx.currentTime, 0.03);
      else audio.volume = Math.max(0, Math.min(1, v));
    },
    resume() {
      if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
    },
    close() {
      ctx?.close().catch(() => {});
    },
  };
}
