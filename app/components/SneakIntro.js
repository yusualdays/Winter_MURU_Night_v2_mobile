"use client";

// 🔦 몰래 들어온 전시실 — 들어오자마자 내 캐릭터의 혼잣말 (게임식 대화창)
//  - 한 글자씩 타자 → 화면 누르기/[다음 ▶] = 다음 줄 (타자 중에 누르면 한 줄 바로 다 보이기) · [건너뛰기]
//  - 들어올 때마다 나와요 (짧으니까) · 대사는 아래 LINES에서 고쳐요
import { useEffect, useState } from "react";

const LINES = [
  "…끼이익. 문이 열렸다.",
  "지금은 전시 기간이 아니라서, 아무도 없는 전시실이야.",
  "찻집 분재 화분 속에 묻혀 있던 미술관 열쇠… 슬쩍 챙겨 왔는데 진짜로 맞을 줄이야.",
  "불은 다 꺼져 있네. 단체석 구석에서 주운 이 손전등이 있어서 다행이다.",
  "듣자 하니 오른쪽 진열장이 금고래. 비밀번호 쪽지가 어딘가 숨겨져 있다던데…",
  "어둠 속에 ✨ 반짝이는 걸 찾아보자. 동트기 전에! 쉿, 경비원한테 들키면 안 돼. 🤫",
];

export default function SneakIntro({ nickname, onDone }) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0); // 지금 줄에서 보이는 글자 수
  const line = LINES[i];
  const typing = n < line.length;

  useEffect(() => {
    if (!typing) return;
    const t = setTimeout(() => setN((v) => v + 1), 38);
    return () => clearTimeout(t);
  }, [n, typing]);

  const next = () => {
    if (typing) return setN(line.length);
    if (i + 1 >= LINES.length) return onDone();
    setI(i + 1);
    setN(0);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "e" || e.key === "E") {
        e.preventDefault();
        e.stopPropagation();
        next();
      }
      if (e.key === "Escape") onDone();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  return (
    <div className="fixed inset-x-0 bottom-28 z-[60] flex justify-center px-3 sm:bottom-10" onPointerDown={(e) => e.stopPropagation()}>
      <div onClick={next} className="relative w-full max-w-[620px] cursor-pointer border-4 border-[#2b1d1a] bg-[#14101c]/95 px-5 pb-4 pt-6 text-[#f1e4cf] shadow-[4px_4px_0_0_rgba(0,0,0,0.5)]">
        <span className="absolute -top-4 left-4 border-4 border-[#2b1d1a] bg-[#f5e6c8] px-3 py-0.5 text-sm font-black text-[#2b1d1a]">🔦 {nickname || "나"}</span>
        <p className="min-h-[3.2em] text-[15px] leading-relaxed sm:text-base">{line.slice(0, n)}</p>
        <div className="mt-2 flex items-center justify-between text-xs text-[#a7926f]">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDone();
            }}
            className="underline underline-offset-2 hover:text-white"
          >
            건너뛰기
          </button>
          <span className={typing ? "opacity-0" : "animate-pulse text-[#f5e6c8]"}>
            {i + 1}/{LINES.length} {i + 1 >= LINES.length ? "닫기 ✕" : "다음 ▶"}
          </span>
        </div>
      </div>
    </div>
  );
}
