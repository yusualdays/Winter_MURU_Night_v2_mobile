"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import SimpleRoom from "../components/SimpleRoom";
import { TeaNpc, TeaNpcLabel } from "../components/TeaNpc";
import SeasonWindow, { seasonByDate, useGunsanWeather, ambientOf } from "../components/SeasonWindow";
import { useCafeAmbient } from "../components/FocusMode";
import { partyData } from "../data";
import TeaHouseHud, { useTeaHouse } from "../components/TeaHouseHud";
import TeaMenuBoard from "../components/TeaMenuBoard";
import CurseRoom from "../components/CurseRoom";
import PixelModal from "../components/PixelModal";
import { useItems, takeHeistNews, allElements } from "../lib/collect";
import ItemFound from "../components/ItemFound";
import Sparkle from "../components/Sparkle";
import AtticRoom from "../components/AtticRoom";
import { isBirthday, isBirthdayPerson, useBirthday, BirthdayDecor, BirthdayHud, BirthdaySlice, CakeModal, MessageWall, CAKE_SPOT, CAKE_MENU, BDAY } from "../components/Birthday";
import TeaCraftModal from "../components/TeaCraft";
import { CounterModal, SpeakerModal, BookmarkModal, ShowroomModal } from "../components/TeaRoomModals";
import { TableItems, clearOrder } from "../components/TeaTable";
import { BoardModal } from "../components/TeaBoard";
import { cafeData } from "../spaceData";
import { recordCafeVisit, bonibamUnlocked, unlockSeen, markUnlockSeen } from "../lib/visits";
import { WreathSvg, WreathModal, WREATH_VB } from "../components/Wreath";
import { useWreaths, wreathOpen } from "../lib/wreath";
import { ref as dbRef, onValue } from "firebase/database";
import { db } from "../lib/firebase";

// ☕ 군산 온라인 찻집 (teaHouse) — 입장하면 가장 먼저 오는 곳
//  - 배경 그림: public/teahouse_bg.png (2400x1792, 통창 유리는 투명) — 아래 좌표는 모두 이 그림 기준 0~1 비율
//    (x: 왼쪽→오른쪽, y: 위→아래). 주소 끝에 ?debug=1 을 붙이면 장애물·자리·버튼 위치가 색칠돼 보여요 → 그림에 맞춰 숫자만 고치면 돼요
//  - 위쪽 가운데 통로 → 🛋️ 거실 / 카운터·다구 선반 사이 길 → 🖼️ 전시회 / 오른쪽 아래 통로 → 🌳 무해림 (data.js eventSchedule 기간에만, 기간 밖에는 "🚧 준비중")
const MAP_W = 1600;
const MAP_H = 1200;
const BG_IMAGE = "/teahouse_bg.png";
// 앞에 겹쳐 그리는 그림 (테이블·분재·선반만 남기고 나머지는 투명) — 캐릭터가 뒤로 지나가면 가려져요
const FG_IMAGE = "/teahouse_fg.png";

// 벽 아래 끝 (바닥이 시작되는 높이)
const WALL_BOTTOM = 0.28;
// 위쪽 가운데 통로 (거실로 가는 문)
const PASSAGE = { x: 0.455, w: 0.105, top: 0.12 };

// 🪟 통창 유리 부분 — 계절 풍경은 이 네모 안에서만 보여요 (overflow-hidden). MULLIONS = 창살 x 위치
const WINDOW_AREA = { x: 0.05, y: 0.04, w: 0.297, h: 0.175 };

// 🍵 카운터 + 주방 (오른쪽 위, ㄷ자) — 통째로 못 지나가요
const COUNTER_PARTS = [
  { x: 0.645, y: 0.2, w: 0.145, h: 0.3 }, // 왼쪽 카운터 (주전자)
  { x: 0.77, y: 0, w: 0.23, h: 0.34 }, // 뒤쪽 찻잔 진열장 + 수납장
  { x: 0.865, y: 0.34, w: 0.135, h: 0.16 }, // 오른쪽 카운터
  { x: 0.79, y: 0.3, w: 0.075, h: 0.17 }, // 카운터 안쪽 (다연 자리)
];
// 🍵 다연이 서 있는 자리 (발 가운데) — 포스기 옆 카운터 안쪽 (카운터 앞쪽 턱·앞판이 몸 아래를 가려요)
const COUNTER_NPC_POS = { x: 0.727, y: 0.3705 };
const NPC_DOT = 5.6; // 다연 크기 (도트 1칸 = 5.6px, 손님 캐릭터는 7px) — 카운터 안쪽이라 조금 작게
const NPC_W = 18 * NPC_DOT;
const NPC_H = 25 * NPC_DOT;
const NPC_IN_BG = false; // 배경 그림에 다연이 그려져 있으면 true (코드 캐릭터는 숨기고 이름표·말풍선만)
const NPC_X = COUNTER_NPC_POS.x * MAP_W - NPC_W / 2; // 그림 왼쪽 위 (맵 좌표)
const NPC_Y = COUNTER_NPC_POS.y * MAP_H - NPC_H;

// 다연의 말 (재방문 인사)
const NPC_LINES = {
  again: "다시 오셨네요! 오늘도 편안한 시간 보내세요 🍵",
};

// 🍵 다연의 찻집 이용 안내 — 게임처럼 말풍선으로 한 줄씩 (말풍선을 누르면 다음 대사)
const TALK_LINES = [
  "어서 오세요! 군산 온라인 찻집에 처음 오셨군요. 저는 이곳 알바생 다연이에요 🍵",
  "가고 싶은 곳의 바닥을 톡 누르면 그쪽으로 걸어가요. PC에서는 방향키도 돼요.",
  "빈 의자 옆에 서면 [앉기] 버튼이 떠요. 앉아서 차랑 다식을 주문해 드실 수 있어요.",
  "다른 손님 캐릭터를 누르면 1:1 찻자리 대화를 청할 수도 있어요. 수줍어하지 마세요!",
  "포스기 옆으로 오시면 차림표를 보거나, 다식·말차 만들기 미니게임을 할 수 있어요.",
  "오른쪽 위 📖 공부 집중 모드도 있고요, 창가 라디오에서 음악이랑 빗소리를 고를 수 있어요.",
  partyData.shopOpen ? "왼쪽 아래 책장엔 손님들이 남긴 책갈피가, 오른쪽 선반엔 다구 쇼룸이 있어요." : "왼쪽 아래 책장엔 손님들이 남긴 책갈피가 있어요. 마음에 드는 책을 골라 보세요!",
  "위쪽 문은 🛋️ 거실, 카운터와 다구 선반 사이 길은 🖼️ 전시실, 오른쪽 아래 통로는 🌳 무해림 숲길로 이어져요. 오픈 기간에만 열려요!",
  "그럼 편안한 시간 보내세요. 궁금한 게 생기면 포스기 옆에서 저를 불러 주세요 😊",
];

// 🌰 3번째 방문: 보늬밤조림 미니게임 해금 안내 (다연 머리 위 ❗ → 누르면 이 대사)
const UNLOCK_LINES = [
  "또 와 주셨네요! 벌써 세 번째 방문이에요. 이제 단골 손님이시네요 😊",
  "단골 손님께만 알려 드리는 비밀 메뉴가 있어요. 군산 밤으로 만드는 🌰 보늬밤조림이요!",
  "카운터에서 [🎮 미니게임 하기]를 누르면 새 게임 🌰 보늬밤조림을 해 볼 수 있어요. 맛있게 만들어 주세요!",
];

// ---------------- 🪑 좌석 (총 13석) ----------------
//  x,y = 앉았을 때 엉덩이 자리 / dir = 앉아서 보는 방향 / stand = 의자 옆 서는 자리 (가까이 오면 [🪑 앉기], 일어나면 여기로)
//  place = 테이블 위 차·다식이 놓이는 곳

// 왼쪽 2인 테이블 4개 (테이블마다 왼쪽·오른쪽 의자)
const DUO_TABLES = [
  { id: "t1", x: 0.11, top: 0.31, bottom: 0.44 },
  { id: "t2", x: 0.34, top: 0.31, bottom: 0.44 },
  { id: "t3", x: 0.11, top: 0.48, bottom: 0.61 },
  { id: "t4", x: 0.34, top: 0.48, bottom: 0.61 },
];
const CHAIR_DX = 0.065; // 테이블 가운데 → 의자 가운데
const TABLE_SEATS = DUO_TABLES.flatMap((t) => [
  { id: `${t.id}L`, group: t.id, x: t.x - CHAIR_DX, y: t.bottom - 0.035, dir: "right", stand: { x: t.x - CHAIR_DX, y: t.bottom + 0.015 }, place: { x: t.x - 0.018, y: t.top + 0.04 }, label: "2인석에 앉기" },
  { id: `${t.id}R`, group: t.id, x: t.x + CHAIR_DX, y: t.bottom - 0.035, dir: "left", stand: { x: t.x + CHAIR_DX, y: t.bottom + 0.015 }, place: { x: t.x + 0.018, y: t.top + 0.04 }, label: "2인석에 앉기" },
]);

// 📚 가운데 아래 단체석 (분재가 놓인 긴 쉐어 테이블) — 앉으면 독서모임 발제문·구글 미트 링크가 보여요
//   그림 속 의자 5개: 위 왼쪽·위 오른쪽 · 아래 왼쪽·아래 가운데·아래 오른쪽
const SHARE_TABLE = { x: 0.32, y: 0.755, w: 0.36, h: 0.125 };
const SHARE_SEATS = [
  { id: "share1", group: "share", x: 0.39, y: 0.75, dir: "down", stand: { x: 0.39, y: 0.655 }, place: { x: 0.39, y: 0.79 }, label: "단체석에 앉기" },
  { id: "share2", group: "share", x: 0.61, y: 0.75, dir: "down", stand: { x: 0.61, y: 0.655 }, place: { x: 0.61, y: 0.79 }, label: "단체석에 앉기" },
  { id: "share3", group: "share", x: 0.39, y: 0.95, dir: "up", stand: { x: 0.29, y: 0.94 }, place: { x: 0.39, y: 0.832 }, label: "단체석에 앉기" },
  { id: "share4", group: "share", x: 0.5, y: 0.95, dir: "up", stand: { x: 0.5, y: 0.993 }, place: { x: 0.5, y: 0.832 }, label: "단체석에 앉기" },
  { id: "share5", group: "share", x: 0.61, y: 0.95, dir: "up", stand: { x: 0.71, y: 0.94 }, place: { x: 0.61, y: 0.832 }, label: "단체석에 앉기" },
];
const ALL_SEATS = [...TABLE_SEATS, ...SHARE_SEATS];

// ---------------- 벽면 오브젝트 ----------------
const SPEAKER = { x: 0.365, y: 0.2, w: 0.072, h: 0.12 }; // 통창 옆 라디오
const BOARD = { x: 0.592, y: 0.057, w: 0.09, h: 0.096 }; // 📌 게시판 (위쪽 문과 茶 족자 사이 벽, public/craft/cafe_board.png)
const BOOKSHELF = { x: 0.005, y: 0.655, w: 0.165, h: 0.345 };
const TEAWARE_SHELF = { x: 0.812, y: 0.555, w: 0.183, h: 0.2 };

// ---------------- 🌳 앞에 겹쳐 그리는 물건 (teahouse_fg.png 조각) ----------------
//  rect = 그림 조각 자리 / base = 물건이 바닥에 닿는 높이 → 캐릭터 발이 base보다 위(뒤)에 있으면 물건이 캐릭터를 가려요
//  (teahouse_fg.png는 배경에서 이 물건들만 오려 낸 그림이에요. 배경을 바꾸면 이 그림도 다시 만들어야 해요)
const OCCLUDERS = [
  ...DUO_TABLES.map((t) => ({ x: t.x - 0.042, y: t.top - 0.005, w: 0.084, h: t.bottom - t.top + 0.01, base: t.bottom })), // 2인 테이블
  { x: 0.355, y: 0.66, w: 0.067, h: 0.09, base: 0.74 }, // 단체석 위쪽 왼쪽 의자 (앉은 사람보다 뒤)
  { x: 0.58, y: 0.66, w: 0.068, h: 0.09, base: 0.74 }, // 단체석 위쪽 오른쪽 의자
  { x: 0.423, y: 0.6, w: 0.155, h: 0.145, base: 0.9 }, // 🌳 분재 (뒤로 지나가면 가려져요)
  { x: 0.318, y: 0.745, w: 0.368, h: 0.17, base: 0.9 }, // 단체석 테이블
  ...[0.358, 0.471, 0.584].map((x) => ({ x, y: 0.83, w: 0.064, h: 0.148, base: 0.975 })), // 단체석 아래쪽 의자 3개 (앉은 사람 다리를 가려요)
  { x: 0.812, y: 0.5, w: 0.183, h: 0.255, base: 0.75 }, // 다구 선반 + 꽃병
  { x: 0.699, y: 0.351, w: 0.093, h: 0.154, base: 0.505 }, // 카운터 앞쪽 턱 + 앞판 (다연 몸 아래를 가려요)
  { x: 0.643, y: 0.372, w: 0.056, h: 0.133, base: 0.505 }, // 포스기 아래 카운터 (포스기는 다연을 가리지 않게 빼요)
];
const zOf = (base) => 100 + Math.round(base * MAP_H); // 캐릭터와 같은 기준 (발 높이 + 100)

// 🍡 카운터(포스기 아래)에 진열한 미니게임 메뉴 — 들어올 때마다 랜덤으로 2개
//  그림: public/craft/*.png (미니게임 완성 그림) · size = 접시 크기 비율
const COUNTER_MENU = [
  { img: "bonibam_done", size: 1 },
  { img: "gotgam_done", size: 1 },
  { img: "tteok_done", size: 1 },
  { img: "matcha_bowl_foam", size: 0.85 },
  { img: "table_cup_full", size: 0.75 },
];
// 진열 자리 2곳 (x = 가운데, y = 바닥, w = 폭 · 지도 0~1 비율)
const COUNTER_SLOTS = [
  { x: 0.669, y: 0.352, w: 0.03 },
  { x: 0.669, y: 0.396, w: 0.032 },
];
const COUNTER_TOP_Z = zOf(0.505) + 1; // 카운터 앞판보다 위, 카운터 앞을 지나가는 손님보다는 뒤

// ---------------- 🚧 장애물 (발이 못 들어가는 네모) ----------------
const BLOCKERS = [
  { x: 0, y: 0, w: PASSAGE.x, h: WALL_BOTTOM }, // 위쪽 벽 (통로 왼쪽)
  { x: PASSAGE.x + PASSAGE.w, y: 0, w: 1 - PASSAGE.x - PASSAGE.w, h: WALL_BOTTOM }, // 위쪽 벽 (통로 오른쪽)
  { x: 0, y: 0, w: 0.01, h: 1 }, // 왼쪽 끝
  { x: 0.995, y: 0, w: 0.005, h: 0.78 }, // 오른쪽 끝 (아래 숲길 통로 위까지)
  ...COUNTER_PARTS, // 카운터 + 주방
  ...DUO_TABLES.map((t) => ({ x: t.x - 0.09, y: t.top - 0.01, w: 0.18, h: t.bottom - t.top })), // 2인 테이블 + 양쪽 의자 (상판 위는 못 밟아요, 의자 아래 파란 점에서 앉아요)
  { x: 0.318, y: 0.745, w: 0.368, h: 0.14 }, // 단체석 테이블 (상판 끝부터)
  { x: 0.355, y: 0.69, w: 0.067, h: 0.06 }, // 단체석 위쪽 왼쪽 의자
  { x: 0.58, y: 0.69, w: 0.068, h: 0.06 }, // 단체석 위쪽 오른쪽 의자
  { x: SPEAKER.x, y: 0.26, w: SPEAKER.w, h: 0.05 }, // 라디오 장
  { x: 0, y: BOOKSHELF.y, w: BOOKSHELF.x + BOOKSHELF.w, h: 1 - BOOKSHELF.y }, // 책장 (윗면 포함)
  { ...TEAWARE_SHELF }, // 다구 판매존 선반 (윗면 포함)
];

// ---------------- 💬 상호작용 포인트 ----------------
//  rect = 버튼이 뜨는 곳(그림 위) / near = 이 근처에 서면 버튼이 떠요 / radius = 거리 (맵 px)
const ALL_SPOTS = [
  // 포스기 옆(카운터 왼쪽)에 서면 → [차림표 보기 · 미니게임 · 다연에게 말 걸기]
  { id: "counterSide", rect: { x: 0.652, y: 0.215, w: 0.046, h: 0.03 }, near: { x: 0.612, y: 0.4 }, radius: 85, icon: "💬", title: "말걸기" },
  { id: "counter", rect: { x: 0.646, y: 0.2, w: 0.16, h: 0.03 }, near: { x: 0.72, y: 0.56 }, radius: 120, icon: "💬", title: "말걸기" },
  { id: "board", rect: BOARD, near: { x: 0.62, y: 0.33 }, radius: 95, icon: "📌", title: "게시판" },
  { id: "speaker", rect: { x: SPEAKER.x - 0.02, y: SPEAKER.y - 0.04, w: SPEAKER.w + 0.04, h: 0.04 }, near: { x: 0.44, y: 0.325 }, radius: 75, icon: "🎵", title: "BGM & 백색소음 설정" },
  { id: "bookshelf", rect: { x: BOOKSHELF.x, y: BOOKSHELF.y - 0.04, w: BOOKSHELF.w, h: 0.04 }, near: { x: 0.2, y: 0.78 }, radius: 130, icon: "🔖", title: "교환 독서 책갈피" },
  // 🕯️ 숨은 방: 책장 위 왼쪽 구석에 바짝 붙어야만 작은 촛불이 떠요 (저주의 방, components/CurseRoom.js)
  { id: "curse", rect: { x: 0.01, y: 0.615, w: 0.05, h: 0.03 }, near: { x: 0.05, y: 0.625 }, radius: 55, icon: "🕯️", title: "…?" },
  { id: "showroom", rect: { x: TEAWARE_SHELF.x, y: TEAWARE_SHELF.y - 0.04, w: TEAWARE_SHELF.w, h: 0.04 }, near: { x: 0.76, y: 0.68 }, radius: 120, icon: "🫖", title: "다구 쇼룸 / 스마트스토어 구경하기" },
];

// 🦹 전시실 털이 다음에 찻집에 오면 다연이 한마디
const HEIST_LINES = {
  success: "어젯밤 전시실에 누가 몰래 들어왔다던데… 설마 손님은 아니죠? 🤨",
  caught: "손님, 어젯밤에 전시실 쪽에서 헐레벌떡 뛰어나오시던데… 혹시? 😏",
};

// 🎒 숨은 수집품 — 가까이 가야만 작게 반짝여요 · 한 번 주우면 사라져요 (lib/collect.js)
//  🗝️ 미술관 열쇠: 단체석 한가운데 분재 화분 속 (예전 그릇 자리는 무해림 통로와 겹쳐서 옮김) · 🔦 손전등: 단체석(다인용 책상) 오른쪽 구석
const ITEM_SPOTS = [
  { id: "item:galleryKey", item: "galleryKey", rect: { x: 0.485, y: 0.772, w: 0.036, h: 0.028 }, near: { x: 0.5, y: 0.685 }, radius: 60, icon: "✨", title: "화분 흙 속에 뭐가…?" },
  { id: "item:flashlight", item: "flashlight", rect: { x: 0.672, y: 0.835, w: 0.035, h: 0.025 }, near: { x: 0.715, y: 0.86 }, radius: 55, icon: "✨", title: "구석에 뭐가…?" },
];

const ATTIC_SPOT = { id: "attic", rect: { x: 0.556, y: 0.05, w: 0.046, h: 0.04 }, near: { x: 0.582, y: 0.315 }, radius: 70, icon: "🪜", title: "다락방으로 올라가기" };

// 다연이 말하는 동안에는 카운터 버튼을 숨겨요 (말풍선을 가리지 않게)
// 🛍️ 쇼핑(스마트스토어·공동구매)이 아직 준비 전이면 → 다구 쇼룸 선반 버튼을 숨겨요 (data.js shopOpen)
const SHOP_OPEN = !!partyData.shopOpen;
const SPOTS = SHOP_OPEN ? ALL_SPOTS : ALL_SPOTS.filter((sp) => sp.id !== "showroom");
const SPOTS_DURING_TALK = SPOTS.filter((sp) => sp.id !== "counter" && sp.id !== "counterSide");

// 🌸 개업 축하 화환 자리 — 단체석 오른쪽, 무해림 통로 앞 (최신 2개가 서 있어요 · 화환이 없으면 견본 하나)
//  x = 가운데, base = 바닥에 닿는 높이, w = 폭 (지도 0~1 비율) · data.js wreathSchedule 기간에만
const CAFE_WREATHS = [
  { x: 0.755, base: 0.965, w: 0.072 },
  { x: 0.845, base: 0.965, w: 0.072 },
];
const WREATH_SPOT = { id: "wreath", rect: { x: 0.735, y: 0.755, w: 0.14, h: 0.03 }, near: { x: 0.8, y: 0.86 }, radius: 115, icon: "🌸", title: "축하 화환 보내기" };

// ---------------- 🚪 통로 (zone = 발이 닿으면 이동하는 경계) ----------------
//  paintedSign: 배경 그림에 팻말이 있으면 true (열려 있을 땐 그림 팻말만, 준비중일 때만 코드 팻말)
const EXITS = [
  { id: "up", to: "livingRoom", zone: { x: PASSAGE.x + 0.015, y: PASSAGE.top, w: PASSAGE.w - 0.03, h: 0.05 }, label: "⬆ 🛋️ 거실" },
  // 🖼️ 전시실: 카운터(오른쪽)와 다구 선반 사이 길 → 오른쪽 끝에 닿으면 넘어가요
  { id: "exGap", to: "exhibitionRoom", zone: { x: 0.9, y: 0.46, w: 0.1, h: 0.13 }, label: "🖼️ 전시실 ➜" }, // 휴대폰에서도 조금만 다가가면 넘어가도록 넓게
  // 🌳 오른쪽 아래 통로 → 무해림 숲길 (휴대폰에서도 조금만 다가가면 넘어가도록 넓게)
  { id: "exForest", to: "forest", zone: { x: 0.885, y: 0.8, w: 0.115, h: 0.2 }, label: "🌳 무해림 ➜" },
];

// 시작 위치 (발 가운데) — 어디서 왔는지에 따라
const SPAWNS = {
  default: { x: 0.55, y: 0.6 }, // 처음 입장 (가운데)
  livingRoom: { x: 0.508, y: 0.34 }, // 거실에서 내려옴 → 위쪽 통로 앞
  "exhibitionRoom:exGap": { x: 0.92, y: 0.528 }, // 전시회에서 돌아옴 → 카운터와 다구 선반 사이 길
  exhibitionRoom: { x: 0.92, y: 0.528 },
  forest: { x: 0.83, y: 0.87 }, // 무해림에서 돌아옴 → 오른쪽 아래 통로 앞
};

const pct = (r) => ({ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` });

// 🔧 ?debug=1 — 장애물(빨강) · 앉는 자리(초록) · 서는 자리(파랑) · 버튼 자리(노랑) · 통로(보라)
function DebugOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0" style={{ zIndex: 2600 }}>
      {BLOCKERS.map((b, i) => <div key={i} className="absolute border-2 border-red-600 bg-red-500/25" style={pct(b)} />)}
      <div className="absolute border-2 border-sky-400" style={pct(WINDOW_AREA)} />
      {[...SPOTS, ...ITEM_SPOTS, ATTIC_SPOT].map((s) => (
        <div key={s.id}>
          <div className="absolute border-2 border-yellow-400 bg-yellow-300/30 text-[10px] font-black" style={pct(s.rect)}>{s.id}</div>
          <div className="absolute rounded-full border-2 border-yellow-400" style={{ left: s.near.x * MAP_W - (s.radius ?? 90), top: s.near.y * MAP_H - (s.radius ?? 90), width: (s.radius ?? 90) * 2, height: (s.radius ?? 90) * 2 }} />
        </div>
      ))}
      {EXITS.map((e) => <div key={e.id} className="absolute border-2 border-purple-500 bg-purple-500/30" style={pct(e.zone)} />)}
      {ALL_SEATS.map((st) => (
        <div key={st.id}>
          <span className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-green-500" style={{ left: st.x * MAP_W, top: st.y * MAP_H }} />
          <span className="absolute -translate-x-1/2 text-[10px] font-black text-green-900" style={{ left: st.x * MAP_W, top: st.y * MAP_H + 6 }}>{st.id}</span>
          <span className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 bg-blue-500" style={{ left: st.stand.x * MAP_W, top: st.stand.y * MAP_H }} />
        </div>
      ))}
      <span className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 bg-pink-500" style={{ left: COUNTER_NPC_POS.x * MAP_W, top: COUNTER_NPC_POS.y * MAP_H }} />
    </div>
  );
}

// 배경 그림 + 그 위에 올리는 것들 (npcBubble: 다연의 말풍선)
// 📌 게시판 새 공지 ❗ — 마지막으로 본 공지 시각(이 기기)보다 새 공지가 있으면 게시판 위에 ❗, 게시판을 열면 사라져요
const NOTICE_SEEN_KEY = "boardNoticeSeenAt";
function useNoticeAlert() {
  const [latest, setLatest] = useState(0);
  const [seenAt, setSeenAt] = useState(Infinity); // 불러오기 전엔 안 띄워요
  useEffect(() => {
    try {
      setSeenAt(Number(localStorage.getItem(NOTICE_SEEN_KEY)) || 0);
    } catch {
      setSeenAt(0);
    }
    if (!db) return;
    return onValue(dbRef(db, "teaHouse/board/notices"), (snap) => {
      let m = 0;
      snap.forEach((c) => {
        const at = Number(c.val()?.at) || 0;
        if (at > m) m = at;
      });
      setLatest(m);
    });
  }, []);
  const markSeen = useCallback(() => {
    if (!latest) return;
    setSeenAt(latest);
    try {
      localStorage.setItem(NOTICE_SEEN_KEY, String(latest));
    } catch {}
  }, [latest]);
  return { alert: latest > seenAt, markSeen };
}
// 게시판 창이 열려 있으면 → 공지를 본 걸로 (열려 있는 동안 새로 올라온 것도)
function NoticeSeen({ open, markSeen }) {
  useEffect(() => {
    if (open) markSeen();
  }, [open, markSeen]);
  return null;
}

// 🌸 찻집 안 화환 (최신 2개, 없으면 견본)
function CafeWreaths({ list }) {
  const shown = list.length ? list.slice(0, CAFE_WREATHS.length) : [{ id: "sample", color: "white", msg: "祝 開業", from: "無害林", sample: true }];
  return shown.map((w, i) => {
    const s = CAFE_WREATHS[i];
    const wpx = s.w * MAP_W;
    const hpx = (wpx * WREATH_VB.h) / WREATH_VB.w;
    return (
      <div key={w.id} className="pointer-events-none absolute" style={{ left: s.x * MAP_W - wpx / 2, top: s.base * MAP_H - hpx, width: wpx, height: hpx, zIndex: zOf(s.base), opacity: w.sample ? 0.75 : 1, filter: "drop-shadow(3px 4px 0 rgba(0,0,0,0.3))" }}>
        <WreathSvg color={w.color} msg={w.msg} from={w.from} width={wpx} />
      </div>
    );
  });
}

// 새 화환이 오면 알림 (찻집에 있는 동안)
function WreathToasts({ list, api }) {
  const [seen, setSeen] = useState(null);
  useEffect(() => {
    if (!list.length) {
      if (seen === null) setSeen(new Set());
      return;
    }
    if (seen === null) return setSeen(new Set(list.map((w) => w.id))); // 처음 불러온 건 알리지 않아요
    const fresh = list.filter((w) => !seen.has(w.id));
    if (!fresh.length) return;
    fresh.forEach((w) => seen.add(w.id));
    setSeen(new Set(seen));
    const w = fresh[0];
    if (w.by !== api?.nickname) api?.showToast?.(`${w.from}님의 축하 화환이 도착했어요`, "🌸");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);
  return null;
}

function CafeScene({ npcBubble, season, orders, debug, npcAlert, onNpcAlert, talk, onTalkNext, onTalkSkip, wreaths, boardAlert }) {
  // 🍡 카운터 진열: 들어올 때마다 메뉴 2개를 랜덤으로
  const [counterPicks, setCounterPicks] = useState([]);
  useEffect(() => {
    const pool = COUNTER_MENU.filter((m) => m.img !== "bonibam_done" || bonibamUnlocked()); // 🌰 해금 전엔 보늬밤조림 안 보여요
    const picks = [];
    while (picks.length < 2 && pool.length) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    setCounterPicks(picks);
  }, []);
  return (
    <div className="absolute inset-0">
      {/* 🪟 사계절 통창 — 배경 그림의 유리 부분이 투명해서, 그림 "뒤"에 깔면 창틀·창살은 그림 그대로 보여요 */}
      <SeasonWindow rect={{ x: WINDOW_AREA.x * MAP_W, y: WINDOW_AREA.y * MAP_H, w: WINDOW_AREA.w * MAP_W, h: WINDOW_AREA.h * MAP_H }} season={season} frame={false} mapW={MAP_W} mapH={MAP_H} />

      {/* 배경 그림 (그림을 못 불러오면 나무 바닥색) */}
      <div className="absolute inset-0" style={{ background: `url(${BG_IMAGE}) center / 100% 100% no-repeat`, imageRendering: "pixelated" }} />
      <div className="pointer-events-none absolute bg-gradient-to-br from-white/20 via-transparent to-transparent" style={pct(WINDOW_AREA)} />
      {/* 🍡 카운터에 진열한 미니게임 메뉴 */}
      {counterPicks.map((m, i) => {
        const slot = COUNTER_SLOTS[i];
        const w = slot.w * m.size;
        return (
          <img
            key={m.img}
            src={`/craft/${m.img}.png`}
            alt=""
            draggable={false}
            className="pointer-events-none absolute drop-shadow-[2px_3px_0_rgba(0,0,0,0.25)]"
            style={{ left: (slot.x - w / 2) * MAP_W, top: slot.y * MAP_H - w * MAP_W, width: w * MAP_W, height: w * MAP_W, zIndex: COUNTER_TOP_Z }}
          />
        );
      })}

      {/* 📌 게시판 (벽에 걸린 코르크 보드) */}
      <img src="/craft/cafe_board.png" alt="" draggable={false} className="pointer-events-none absolute object-contain drop-shadow-[3px_4px_0_rgba(0,0,0,0.25)]" style={pct(BOARD)} />
      {/* 📌 새 공지 ❗ (게시판을 열면 사라져요) */}
      {boardAlert && (
        <div className="pointer-events-none absolute flex justify-center" style={{ left: BOARD.x * MAP_W, top: BOARD.y * MAP_H - 52, width: BOARD.w * MAP_W, zIndex: 2400 }}>
          <span className="npc-alert flex h-[58px] w-[46px] items-center justify-center border-[4px] border-[#2b1d1a] bg-[#facc15] text-[40px] font-black leading-none text-[#2b1d1a] shadow-[4px_4px_0_0_rgba(0,0,0,0.35)]" style={{ scale: "var(--ui-boost, 1)", transformOrigin: "50% 100%" }}>
            !
          </span>
        </div>
      )}

      {/* 🌳 앞에 겹치는 물건들 (테이블·분재·선반) — 캐릭터가 뒤로 가면 가려져요 */}
      {OCCLUDERS.map((o, i) => (
        <div
          key={i}
          className="pointer-events-none absolute"
          style={{ ...pct(o), zIndex: zOf(o.base), backgroundImage: `url(${FG_IMAGE})`, backgroundSize: `${MAP_W}px ${MAP_H}px`, backgroundPosition: `${-o.x * MAP_W}px ${-o.y * MAP_H}px`, imageRendering: "pixelated" }}
        />
      ))}

      {/* 🍵 알바생 다연 (그림에 있으면 코드 캐릭터는 숨기고 이름표·말풍선만) */}
      {!NPC_IN_BG && <TeaNpc x={NPC_X} y={NPC_Y} z={zOf(COUNTER_NPC_POS.y)} scale={NPC_DOT} />}
      <TeaNpcLabel x={NPC_X} y={NPC_Y + (NPC_IN_BG ? 40 : 0)} bubble={npcBubble} width={NPC_W} alert={npcAlert} onAlert={onNpcAlert} talk={talk} onNext={onTalkNext} onSkip={onTalkSkip} />

      {/* 🌸 개업 축하 화환 */}
      {wreaths && <CafeWreaths list={wreaths} />}

      {/* 🍵 테이블 위 차·다식 (손님이 주문하면 모두에게 보여요) */}
      <TableItems orders={orders} seats={ALL_SEATS} mapW={MAP_W} mapH={MAP_H} />

      {debug && <DebugOverlay />}
    </div>
  );
}

export default function CafePage() {
  // 찻집 공용 상태 (계절 · 모임 · 라이브 · 메뉴 상태) — Firebase "teaHouse"
  const tea = useTeaHouse();
  const nicknameRef = useRef("");
  const [debug, setDebug] = useState(false);
  // 🪟 창밖 풍경 (자동)
  //   1) 지금 군산에 눈이 오면 → ❄️ 겨울(눈 쌓인 숲) 그림 (11월이어도)
  //   2) 비가 오면 → 🌧️ 비 오는 날 그림
  //   3) 아니면 → 접속한 날짜의 계절 그림
  //   확인용: 주소 끝에 ?season=rain 처럼 붙이면 그 풍경 (내 화면에만)
  const weather = useGunsanWeather();
  const [dateSeason, setDateSeason] = useState("winter");
  const [testSeason, setTestSeason] = useState(null);
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      setDebug(q.has("debug"));
      const test = q.get("season");
      if (["spring", "summer", "autumn", "winter", "rain"].includes(test)) setTestSeason(test);
      setDateSeason(seasonByDate(new Date()));
    } catch {}
  }, []);
  const season = testSeason || (weather?.kind === "snow" ? "winter" : weather?.kind === "rain" || weather?.storm ? "rain" : dateSeason);
  // 🎧 찻집 백색소음 (자동): 평소 찻물 끓는 소리 · 비 → 빗소리 · 최저 -20℃ 이하 → 장작불 · 태풍 → 바람·풍경
  //   확인용: 주소 끝에 ?ambient=rain | fire | wind | kettle
  const [testAmbient, setTestAmbient] = useState(null);
  useEffect(() => {
    try {
      const a = new URLSearchParams(window.location.search).get("ambient");
      if (["kettle", "rain", "fire", "wind"].includes(a)) setTestAmbient(a);
    } catch {}
  }, []);
  useCafeAmbient(testAmbient || ambientOf(weather));
  // 🌸 개업 축하 화환 (data.js wreathSchedule 기간에만)
  const [showWreaths, setShowWreaths] = useState(false);
  useEffect(() => setShowWreaths(wreathOpen()), []);
  const { list: wreaths } = useWreaths(showWreaths);
  // 카운터 창에서 고른 것 (menu | craft | guide) — 카운터 창 대신 그 창을 열어요
  const [counterPick, setCounterPick] = useState(null);

  // 다연의 말풍선 { text, key }
  const [npcBubble, setNpcBubble] = useState(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const say = useCallback((text, ms) => {
    const key = Date.now();
    setNpcBubble({ text, key });
    later(() => setNpcBubble((b) => (b?.key === key ? null : b)), ms);
  }, []);

  // ❗ 첫 방문 느낌표 / 💬 이용 안내 대화 { lines, index }
  const [npcAlert, setNpcAlert] = useState(false);
  const [talk, setTalk] = useState(null);
  // ❗가 무슨 안내인지: "guide"(첫 방문 이용 안내) | "unlock"(🌰 보늬밤조림 해금)
  const [alertKind, setAlertKind] = useState("guide");
  const startTalk = (kind = "guide") => {
    setNpcBubble(null);
    setNpcAlert(false);
    setTalk({ lines: kind === "unlock" ? UNLOCK_LINES : TALK_LINES, index: 0, kind });
  };
  const endTalk = () => {
    if (talk?.kind === "unlock") markUnlockSeen(); // 해금 안내를 들었어요
    else {
      try {
        localStorage.setItem("teaHouseVisited", "true"); // 이제 "와 본 손님"
      } catch {}
    }
    setTalk(null);
  };
  const nextTalk = () => {
    if (!talk) return;
    if (talk.index < talk.lines.length - 1) setTalk({ ...talk, index: talk.index + 1 });
    else endTalk();
  };

  // 찻집에 들어왔을 때: 첫 방문이면 다연 머리 위에 ❗ (누르면 이용 안내), 재방문이면 환영 인사만 4초
  const handleEnter = useCallback(
    () => {
      try {
        nicknameRef.current = localStorage.getItem("partyNickname") || "";
      } catch {}
      recordCafeVisit(); // 하루에 한 번 방문 횟수 +1
      let visited = false;
      try {
        visited = localStorage.getItem("teaHouseVisited") === "true";
      } catch {}
      // ❗는 "새 소식"이 있을 때 한 번만 — 띄우는 순간 "봤음"으로 기억해서, 다른 방에 갔다 와도 다시 안 떠요
      //   (안내를 다시 듣고 싶으면 카운터 [💬 말걸기])
      const heistNews = takeHeistNews(); // 🦹 어젯밤 전시실 털이 결과
      if (visited && isBirthday()) {
        // 🎂 생일파티 날: 다연 축하 인사
        const star = isBirthdayPerson(nicknameRef.current);
        later(() => say(star ? "사장님, 생신 축하드려요! 🎂 오늘은 제가 다 준비했어요. 케이크 앞에서 초 부는 거 잊지 마세요!" : `오늘 ${BDAY.name} 사장님 생일이래요! 🎂 케이크 앞에서 축하 노래도 불러 주시고, 💌 축하 한마디 남겨 주세요.`, 8000), 700);
      } else if (visited && heistNews) {
        later(() => say(HEIST_LINES[heistNews] ?? HEIST_LINES.success, 7000), 700);
      } else if (!visited) {
        setAlertKind("guide");
        setNpcAlert(true);
        try {
          localStorage.setItem("teaHouseVisited", "true");
        } catch {}
      } else if (bonibamUnlocked() && !unlockSeen()) {
        // 🌰 3번째 방문: 새 미니게임이 열렸다고 ❗로 알려요
        setAlertKind("unlock");
        setNpcAlert(true);
        markUnlockSeen();
      } else {
        later(() => say(NPC_LINES.again, 4000), 600);
      }
    },
    [say]
  );

  const items = useItems(); // 🎒 내가 찾은 수집품
  const [bdayOn, setBdayOn] = useState(false); // 🎂 생일파티 모드 (spaceData birthdayData 날짜)
  useEffect(() => setBdayOn(isBirthday()), []);
  const bday = useBirthday(bdayOn);
  const notice = useNoticeAlert(); // 📌 게시판 새 공지 ❗
  return (
    <SimpleRoom
      roomId="teaHouse"
      roomName="☕ 군산 온라인 찻집"
      welcome="위쪽 문 = 🛋️ 거실 · 카운터와 다구 선반 사이 길 = 🖼️ 전시실 · 오른쪽 아래 통로 = 🌳 무해림"
      mapW={MAP_W}
      mapH={MAP_H}
      outside="#3b2a20"
      blockers={BLOCKERS}
      spots={[...(talk ? SPOTS_DURING_TALK : SPOTS), ...(showWreaths ? [WREATH_SPOT] : []), ...ITEM_SPOTS.filter((sp) => !items.includes(sp.item)), ...(allElements(items) ? [ATTIC_SPOT] : []), ...(bdayOn ? [CAKE_SPOT] : [])]}
      exits={EXITS}
      spawns={SPAWNS}
      seats={ALL_SEATS}
      onSeatLeave={clearOrder}
      hud={(api) => (
        <>
          <TeaHouseHud tea={tea} api={api} />
          {showWreaths && <WreathToasts list={wreaths} api={api} />}
          {bdayOn && <BirthdayHud bday={bday} api={api} onOpenMsgs={() => api.openDetail("bdayMsgs")} />}
          {bdayOn && <BirthdaySlice api={api} />}
        </>
      )}
      onEnter={handleEnter}
      renderModals={(openId, close, api) => {
        const closeAll = () => {
          setCounterPick(null);
          close();
        };
        const isCounter = openId === "counter" || openId === "counterSide";
        const view = isCounter ? counterPick ?? "counter" : openId;
        return (
        <>
        {/* 🍵 세로형 차림표 + 메뉴 투표·피드백 */}
        {/* 🍵 카운터: [차림표 보기] [다식·말차 만들기] [다연에게 말 걸기] */}
        <CounterModal
          open={view === "counter"}
          onClose={closeAll}
          onPick={(pick) => {
            if (pick !== "guide") return setCounterPick(pick);
            closeAll(); // 💬 다연에게 말 걸기 → 창을 닫고 말풍선으로 이용 안내
            startTalk("guide");
          }}
        />
        <TeaCraftModal open={view === "craft"} onClose={closeAll} />
        {/* 🍵 세로형 차림표 + 메뉴 투표·피드백 */}
        <TeaMenuBoard open={view === "menu"} onClose={closeAll} items={bdayOn ? [CAKE_MENU, ...cafeData.menu] : cafeData.menu} menuStatus={tea.menuStatus} nickname={nicknameRef.current} />

        <SpeakerModal open={view === "speaker"} onClose={closeAll} />
        <BoardModal open={view === "board"} onClose={closeAll} api={api} />
        <NoticeSeen open={view === "board"} markSeen={notice.markSeen} />
        <WreathModal open={view === "wreath"} onClose={closeAll} canSend api={api} />
        <BookmarkModal open={view === "bookshelf"} onClose={closeAll} nickname={nicknameRef.current} />
        <ShowroomModal open={view === "showroom"} onClose={closeAll} />
        <CurseRoom open={view === "curse"} onClose={closeAll} />
        <ItemFound
          id={view?.startsWith?.("item:") ? view.slice(5) : null}
          onClose={closeAll}
          extra={view === "item:galleryKey" || view === "item:flashlight" ? <p className="text-sm text-amber-200">{items.includes("galleryKey") && items.includes("flashlight") ? "🗝️ + 🔦 … 전시가 없는 날 밤, 이 열쇠로 불 꺼진 전시실 문을 몰래 열 수 있을 것 같아요." : "어딘가에 짝이 되는 물건이 또 있을 것 같아요."}</p> : null}
        />
        {bdayOn && <CakeModal open={view === "bdayCake"} onClose={closeAll} bday={bday} api={api} />}
        {bdayOn && <MessageWall open={view === "bdayMsgs"} onClose={closeAll} bday={bday} api={api} />}
        <AtticRoom open={view === "attic"} onClose={closeAll} nickname={nicknameRef.current} />
        </>
        );
      }}
    >
      <CafeScene
        npcBubble={npcBubble}
        season={season}
        orders={tea.orders}
        debug={debug}
        npcAlert={npcAlert}
        onNpcAlert={() => startTalk(alertKind)}
        talk={talk}
        onTalkNext={nextTalk}
        onTalkSkip={endTalk}
        boardAlert={notice.alert}
        wreaths={showWreaths ? wreaths : null}
      />
      {allElements(items) && <AtticLadder />}
      {bdayOn && <BirthdayDecor lit={!bday.blownAt} mapH={MAP_H} />}
      {/* ✨ 아직 못 찾은 숨은 물건 반짝이: 🗝️ 미술관 열쇠 · 🔦 손전등 · 🔥 火(저주의 방 구석) */}
      {ITEM_SPOTS.filter((sp) => !items.includes(sp.item)).map((sp, i) => (
        <Sparkle key={sp.id} left={`${(sp.rect.x + sp.rect.w / 2) * 100}%`} top={`${(sp.rect.y + sp.rect.h / 2) * 100}%`} delay={i * 0.7} />
      ))}
      {!items.includes("fire") && <Sparkle left="3.5%" top="62.5%" delay={1.1} size={24} />}
    </SimpleRoom>
  );
}

// 🪜 다락방 사다리 — ☯️ 오행을 다 모은 사람에게만 보여요 (위쪽 문 오른쪽, 게시판 옆 천장 뚜껑에서 내려와요)
const LADDER = { x: 0.566, y: 0.035, w: 0.026, h: 0.27 };
function AtticLadder() {
  return (
    <div className="pointer-events-none absolute" style={{ left: `${LADDER.x * 100}%`, top: `${LADDER.y * 100}%`, width: `${LADDER.w * 100}%`, height: `${LADDER.h * 100}%`, zIndex: 100 + Math.round((LADDER.y + LADDER.h) * MAP_H) }}>
      <div className="absolute -top-3 left-1/2 h-5 w-[170%] -translate-x-1/2 border-4 border-[#2b1d1a] bg-[#120c08]" />
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(90deg, #8a5a36 0 16%, transparent 16% 84%, #8a5a36 84%), repeating-linear-gradient(180deg, transparent 0 22px, #a8754a 22px 32px)",
          outline: "3px solid #2b1d1a",
        }}
      />
      <span className="absolute -top-10 left-1/2 -translate-x-1/2 animate-pulse text-3xl">✨</span>
    </div>
  );
}
