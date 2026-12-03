// ☕ 군산 온라인 찻집 · 🖼️ 전시회에서 쓰는 데이터 (여기만 고치면 내용이 바뀌어요)

import { partyData } from "./data";

export const cafeData = {
  // 차림표 메뉴는 data.js의 teaMenu에 있어요 (사장님 메뉴 상태·투표·피드백이 메뉴 id로 저장돼요)
  menu: partyData?.teaMenu?.items ?? [],
  // 메뉴판 아래 한 줄 인사
  note: "천천히 쉬다 가세요. 위쪽 통로는 🛋️ 거실, 카운터와 다구 선반 사이 길은 🖼️ 전시회, 오른쪽 아래 통로는 🌳 무해림이에요.",
};

export const galleryData = {
  title: "겨울밤 작은 전시회",
  intro: "호스트가 고른 올해의 장면들이에요. 작품 가까이 가서 살펴보세요.",
  // 작품 (앞의 4개는 벽 액자에, 5·6번째는 유리 진열장에 — 최대 6개)
  //  image: public/gallery 폴더에 그림을 넣고 "/gallery/파일이름.png" 로 적어요 (비워 두면 배경 그림에 그려진 작품이 그대로 보여요)
  //  focus: 액자 안에서 사진의 어느 부분을 보여 줄지 ("가로% 세로%", 비우면 가운데) — 크게 볼 때는 사진 전체가 보여요
  artworks: [
    { id: "art1", title: "생애 첫 차회", artist: "무해림", year: "", image: "/gallery/tea.jpg", focus: "50% 62%",
      description: "항상 맛있는 커피를 만들어 준 바리스타님께 차를 대접했던 날.\n카페가 한산한 시간에 차도구를 챙겨 가서 차를 우려 드렸어요.\n제 생애 첫 차회이기도 해요." },
    { id: "art2", title: "순성 1 — 서울의 끝에서", artist: "무해림", year: "", image: "/gallery/inwang.jpg", focus: "",
      description: "10년 서울살이의 끝에서, 문환과 한양도성을 따라 걸었어요.\n사진 속 바위산은 아마 인왕산일 거예요." },
    { id: "art3", title: "증거 사진", artist: "무해림", year: "", image: "/gallery/flight.jpg", focus: "52% 50%",
      description: "호주로 가는 비행기에서.\n워킹홀리데이를 하러 갔다가 한 달 살고 돌아왔어요.\n이건 말하자면… 증거 사진이에요." },
    { id: "art4", title: "은둔 고수를 찾아서", artist: "무해림", year: "", image: "/gallery/road.jpg", focus: "50% 55%",
      description: "군산에 내려와서는 지역에 숨어 있는 은둔 고수들을 찾아 열심히 다녔어요.\n이곳은 그러다 알게 된 마을방송국 서점 앞 풍경이에요.\n한국에 이렇게 멋진 곳이 있다는 걸 여태 몰랐어요." },
    { id: "art5", title: "순성 2 — 성곽 위에서", artist: "무해림", year: "", image: "/gallery/wall.jpg", focus: "",
      description: "같은 날, 한양도성 성곽 위에서." },
    { id: "art6", title: "헤맨 만큼 내 땅", artist: "무해림", year: "", image: "/gallery/bird.jpg", focus: "58% 45%",
      description: "친구네 집에 놀러 갔다가 나무새를 만들었어요.\n우리의 슬로건은 \"헤맨 만큼 내 땅\".\n저는 여전히 열심히 헤매는 중이에요." },
  ],
  // 📜 전시 안내문 (입구 옆 안내판) — 처음 온 손님에게 "!"가 떠요
  guide: {
    title: "추후 작성 예정", // 전시 제목
    theme: "추후 작성 예정", // 전시의 주제 (여러 줄 가능)
    // 전시 관람 순서
    steps: [
      { icon: "🎧", title: "청음실에서 음악 틀기", desc: "아래 가운데 청음실 앞에 서서 [🎧 음악 듣기] → LP를 골라 주세요. 둘러보는 동안 계속 흘러나와요." },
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
      { id: "lp1", title: "겨울밤 재즈", desc: "눈 오는 밤의 피아노 트리오", color: "#1e3a5f", url: "" },
      { id: "lp2", title: "따뜻한 로파이", desc: "작품 보며 듣기 좋은 잔잔한 비트", color: "#7f1d1d", url: "" },
      { id: "lp3", title: "클래식 소품", desc: "전시회의 기본, 고요한 클래식", color: "#14532d", url: "" },
      { id: "lp4", title: "무해임의 올해 노래", desc: "호스트가 올해 가장 많이 들은 곡들", color: "#a16207", url: "" },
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
