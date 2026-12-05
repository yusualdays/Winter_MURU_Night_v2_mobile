// ☕ 군산 온라인 찻집 · 🖼️ 전시회에서 쓰는 데이터 (여기만 고치면 내용이 바뀌어요)

import { partyData } from "./data";

// 🎂 생일파티 모드 — date(YYYY-MM-DD) 하루 동안 찻집이 생일파티장이 돼요 (components/Birthday.js)
//  name: 주인공 닉네임 (이 닉네임에 👑 왕관 · 초 불기 버튼)
export const birthdayData = {
  date: "2026-12-06",
  name: "무해임",
};

export const cafeData = {
  // 차림표 메뉴는 data.js의 teaMenu에 있어요 (사장님 메뉴 상태·투표·피드백이 메뉴 id로 저장돼요)
  menu: partyData?.teaMenu?.items ?? [],
  // 메뉴판 아래 한 줄 인사
  note: "천천히 쉬다 가세요. 위쪽 통로는 🛋️ 거실, 카운터와 다구 선반 사이 길은 🖼️ 전시회, 오른쪽 아래 통로는 🌳 무해림이에요.",
};

// 🕯️ 다락방 — ☯️ 오행 조각(목·화·토·금·수)을 다 모은 사람만 찻집 사다리로 올라와요 (components/AtticRoom.js)
//  note: 주인장의 숨은 쪽지 (줄바꿈 \n)
export const atticData = {
  note: "여기까지 와 준 당신에게.\n\n숲 끝까지 걷고, 화를 태우고, 차를 세 번 마시고, 밤의 전시실을 털고, 창가의 물방울까지 찾아낸 사람.\n그 다정한 집요함 덕분에 이 집이 조금 더 따뜻해졌어요.\n\n올 겨울, 무해하게 잘 지내요.",
};

export const galleryData = {
  // 🦹 불 꺼진 전시실 털이 (전시 기간 밖 + 🗝️ 미술관 열쇠 + 🔦 손전등)
  //  code: 금고 비밀번호 (숫자 3개) — 쪽지 3장에 한 자리씩 적혀 있어요
  //  artwork: 금고 속 미공개 작품 (성공하면 보여 줘요 · image는 public/gallery 폴더에 넣고 "/gallery/파일이름.jpg")
  heist: {
    code: "725",
    artwork: { title: "제목 없음 (미공개)", image: "", description: "주인장이 아무에게도 보여 주지 않고 금고에 넣어 둔 작품." },
  },
  title: "《전시 준비중》",
  intro: "호스트가 고른 올해의 장면들이에요. 작품 가까이 가서 살펴보세요.",
  // 작품 (앞의 4개는 벽 액자에, 5·6번째는 유리 진열장에 — 최대 6개)
  //  image: public/gallery 폴더에 그림을 넣고 "/gallery/파일이름.png" 로 적어요 (비워 두면 배경 그림에 그려진 작품이 그대로 보여요)
  //  focus: 액자 안에서 사진의 어느 부분을 보여 줄지 ("가로% 세로%", 비우면 가운데) — 크게 볼 때는 사진 전체가 보여요
  artworks: [
    { id: "art1", title: "첫 차회", artist: "무해임", year: "", image: "/gallery/tea.jpg", focus: "50% 62%",
      description: "언제나 맛있는 커피를 만들어 주신 바리스타님께 차를 대접했던 날.\n카페가 한산한 시간에 차도구를 챙겨 가서 차를 우려 드렸다.\n 내 첫번째 차회였던 날. " },
    { id: "art2", title: "헤맨 만큼 내 땅", artist: "무해임", year: "", image: "/gallery/bird.jpg", focus: "55% 45%",
      description: "친구와 만들었던 나무새.\n우리의 슬로건은 \"헤맨 만큼 내 땅\".\n우리는 여전히 열심히 헤매는 중이다." },
    { id: "art3", title: "논논", artist: "무해임", year: "", image: "/gallery/road.jpg", focus: "50% 62%",
      description: "군산으로 내려와서는 지역의 은둔 고수들을 열심히 만나러 다녔다 .\n 그렇게 알게 된 마을방송국, 마을방송국의 서점 앞 풍경.\n한국에 이렇게 멋진 곳이 있다니." },
    { id: "art4", title: "일석이조", artist: "무해임", year: "", image: "/gallery/snowforest.jpg", focus: "50% 45%",
      description: "차모임 식구들과 단풍구경을 다녀왔다. \n 우리는 단풍을보러 갔는데 굉장한 첫눈이 쌓여있었다. " },
    { id: "art5", title: "서울 정복!", artist: "무해임", year: "", image: "/gallery/wall.jpg", focus: "",
      description: "10년 서울살이의 끝자락에서, 한양도성을 걸었다.\n " },
    { id: "art6", title: "밤 비행기", artist: "무해임", year: "", image: "/gallery/flight.jpg", focus: "52% 50%",
      description: "호주로 가는 비행기에서.\n워킹홀리데이로 갔다가 한 달 살이하고 돌아왔다.\n " },
  ],
  // 📜 전시 안내문 (입구 옆 안내판) — 처음 온 손님에게 "!"가 떠요
  guide: {
    title: "《전시 준비중》", // 전시 제목
    theme: "준비중인 전시. 언제쯤 완성될까?", // 전시의 주제 (여러 줄 가능)
    // 전시 관람 순서
    steps: [
      { icon: "🎧", title: "청음실에서 음악 듣기", desc: "청음실 앞에 서서 [🎧 음악 듣기] → LP를 골라 주세요." },
      { icon: "🖼️", title: "작품 자유롭게 둘러보기", desc: "작품 가까이 가면 이름 버튼이 떠요. 누르면 크게 보고 설명을 읽을 수 있어요. 가운데 벤치에 앉아 쉬어 가도 좋아요." },
      { icon: "📖", title: "방명록 적기", desc: "왼쪽 아래 책상에서 감상 한 마디와 가장 마음에 든 작품을 남겨 주세요." },
    ],
  },
  // 🎧 청음실 (아래 가운데 LP 플레이어) — url에 유튜브 "재생목록" 또는 "영상" 링크를 붙여 넣어요
  //  예) "https://www.youtube.com/playlist?list=PLxxxxxxxx"  /  "https://youtu.be/xxxxxxxxxxx"
  //  url이 비어 있으면 "링크 준비 중"으로 보여요. 손님이 직접 링크를 넣어 들을 수도 있어요
  //  color: 음반 표지 색
  listening: {
    playlists: [
      { id: "lp1", title: "겨울밤엔 선우정아", desc: "선우정아 미니콘서트", color: "#1e3a5f", url: "https://youtube.com/playlist?list=PL5eevznEUBHYzJx2GcUDforrvjdGn-CbB&si=szi5rVStuZykfS51" },
      { id: "lp2", title: "김솔아를 아십니까?", desc: "The Christmas Song - Cy Leo & Sora Kim", color: "#7f1d1d", url: "https://youtu.be/azrh_9yHApM?si=Bs4fLS3AXXV3OFmp" },
      { id: "lp3", title: "Ain’t Got No, I Got Life!", desc: "왠지 모르게 답답할 땐, 니나시몬", color: "#14532d", url: "https://youtu.be/OsPsLwCrOqk?si=nb8AQmpYj_YKVHCm" },
      { id: "lp4", title: "겨울 차회", desc: "송년회BGM으로 어떠신지?", color: "#a16207", url: "https://youtu.be/_eZbXZFYOWk?si=ufPHNBWJTEp-uVPJ" },
    ],
  },
};

// 🌳 무해림(無害林) — 찻집 오른쪽 아래 통로, 옆으로 걷는 숲길 기획전 (app/forest/page.js)
//  손님이 자유롭게 한 마디(고민·축하·하고 싶은 말·오늘의 기분)를 쓰고, 그 팻말이 달린 나무를 숲길에 심어요
//  Firebase: forest/trees/{id} = 손님 나무 · forest/host = 주인장 나무 팻말 · forestSecrets/{id} = 비밀 나무 내용 (관리자만 읽기)
export const forestData = {
  // 입구 나무 팻말
  entranceTitle: "無害林",
  entranceReading: "없을 무 · 해할 해 · 수풀 림",
  // 📜 입구 안내판 → 처음 온 손님에게 "!" → 누르면 이용안내 (빈 줄 = 문단 나누기)
  guide: {
    title: "無害林",
    text: `나무는 항상 같은 자리에서 쉼을 주죠.
무해림은 누구도 다치지 않고
언제든 쉬어 갈 수 있는 숲이에요.

이곳에 당신의 나무를 심어보세요.
당신의 나무에 이름을 붙이고,
나무에게 당신의 이야기를 해주세요.

여러분의 나무가 모여 무해림이 풍성해집니다.

참, 숲속에서 차 한잔 드시고 가세요.`,
  },
  // 주인장 대사
  greeting: "어서 오세요.",
  plantGuide: "편하게 한 그루 심고 가세요.",
  // 나무 심기 입력창 안내
  placeholder: "고민도, 축하할 일도, 아무 말이나 괜찮아요.",
  maxLength: 100,
  // 주인장 나무 팻말 (처음 문장) — ⚙️ 관리(사장님 모드)에서 바꿀 수 있어요
  hostSign: "임반장, 무해임",
  hostName: "무해림",
  // 🔐 관리자 계정 UID — data.js의 adminUid를 같이 써요 (비밀 나무를 읽을 수 있는 사람)
  adminUid: partyData?.adminUid ?? "",
  // 🎵 숲 배경 음악 — 음악 파일을 public/forest/ 에 넣고 파일 이름을 적어요 (없으면 음악 없이 새소리만)
  bgm: { src: "/forest/bgm.mp3", title: "For Madmen Only" },
};
