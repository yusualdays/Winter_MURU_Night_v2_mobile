"use client";

// 🎒 숨은 물건을 찾았을 때 뜨는 창 (모든 방 공통) + ☯️ 오행 진행 상황
//  open이 되는 순간 가방(lib/collect.js)에 넣어요
import { useEffect, useState } from "react";
import PixelModal from "./PixelModal";
import { ITEMS, ELEMENTS, giveItem, useItems, allElements } from "../lib/collect";

export function ElementRow({ items }) {
  return (
    <div className="flex justify-center gap-1.5">
      {ELEMENTS.map((e) => {
        const has = items.includes(e.id);
        return (
          <div key={e.id} className={`flex w-[58px] flex-col items-center border-4 border-[#2b1d1a] px-1 py-1 ${has ? "bg-[#f5e6c8] text-[#2b1d1a]" : "bg-[#1a1420] text-[#8a7a68]"}`}>
            <span className="text-xl">{has ? ITEMS[e.id].icon : "？"}</span>
            <span className="text-sm font-black">{e.hanja}</span>
            {!has && <span className="text-center text-[9px] leading-tight">{e.hint}</span>}
          </div>
        );
      })}
    </div>
  );
}

export default function ItemFound({ id, onClose, extra = null, already = null }) {
  const it = id && ITEMS[id];
  const items = useItems();
  const [got, setGot] = useState(null);
  const [wasNew, setWasNew] = useState(true);
  useEffect(() => {
    if (it) {
      setWasNew(giveItem(id));
      setGot(id);
    }
  }, [id, it]);
  const shown = ITEMS[got];
  const isElement = ELEMENTS.some((e) => e.id === got);
  const done = allElements(items);
  return (
    <PixelModal open={!!it} onClose={onClose} label="🎒 숨은 물건" title={shown ? (wasNew ? `${shown.icon} ${shown.name}을(를) 찾았어요!` : `${shown.icon} ${shown.name}`) : ""} width={440}>
      {shown && (
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="text-6xl">{shown.icon}</div>
          <p className="leading-relaxed text-amber-50/90">{!wasNew && already ? already : shown.desc}</p>
          {extra}
          {isElement && (
            <>
              <ElementRow items={items} />
              <p className="text-sm text-amber-200">{done ? "☯️ 다섯 조각이 모두 모였어요! 찻집 천장 쪽에서 무언가 삐걱거려요…" : "☯️ 오행 조각을 모두 모으면 무슨 일이 생길까요?"}</p>
            </>
          )}
          <button onClick={onClose} className="border-4 border-[#2b1d1a] bg-[#f5e6c8] px-5 py-1.5 font-bold text-[#2b1d1a]">챙기기</button>
        </div>
      )}
    </PixelModal>
  );
}
