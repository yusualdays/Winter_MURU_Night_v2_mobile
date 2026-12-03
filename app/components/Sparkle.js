"use client";

// ✨ 숨은 물건 반짝이 — 아직 못 찾은 수집품·오행 조각 자리에 희미하게 반짝여요 (모든 방 공통)
//  left/top: 지도 안 위치 (px 숫자 또는 "12%" 같은 문자열) · 가운데 기준
export default function Sparkle({ left, top, delay = 0, size = 28, z = 2500 }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute"
      style={{ left, top, zIndex: z, transform: "translate(-50%,-50%)", fontSize: size, lineHeight: 1 }}
    >
      <style>{`@keyframes hidden-twinkle{0%,100%{opacity:.15;transform:scale(.7) rotate(0)}50%{opacity:.95;transform:scale(1.15) rotate(20deg)}}`}</style>
      <span style={{ display: "inline-block", animation: `hidden-twinkle 2.2s ease-in-out ${delay}s infinite`, filter: "drop-shadow(0 0 6px rgba(255,236,160,.9))" }}>✨</span>
    </span>
  );
}
