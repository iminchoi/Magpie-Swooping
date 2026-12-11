const MIN_NICKNAME_LENGTH = 2;
const MAX_NICKNAME_LENGTH = 12;

// 허용 문자: 완성형 한글, 영문, 숫자, 공백, 밑줄(_), 하이픈(-)
const ALLOWED_CHARS_REGEX = /^[가-힣a-zA-Z0-9 _-]+$/;
const HAS_JAMO_REGEX = /[ㄱ-ㅎㅏ-ㅣ]/;

// 초성·자모 욕설/비속어 (공백/특수문자 제거 후 검사)
const BANNED_CHOSUNG = [
  "ㅅㅂ",
  "ㅆㅂ",
  "ㅅㅍ",
  "ㅂㅅ",
  "ㅄ",
  "ㄱㅅㄲ",
  "ㅅㅂㅅㄲ",
  "ㅆㅂㅅㄲ",
  "ㅈㄹ",
  "ㅁㅊ",
  "ㄲㅈ",
  "ㄴㄱㅁ",
  "ㄴㅇㅁ",
  "ㄷㅊ",
  "ㅈㄱ",
  "ㅈㄴ",
  "ㅈㄲ",
  "ㅇㅁ",
  "ㅎㅈ",
  "ㄱㅊ",
  "ㅂㅈ",
  "ㅈㅈ",
  "ㅆㄹㄱ",
  "ㄱㅈㅅ",
  "ㅇㅂ",
  "ㅁㄱ",
  "ㅅㅅ",
  "ㅈㅈ",
  "ㅈ",
  "ㅁㄱ"
];

// 한글 욕설·비속어·성적·부적절 표현
const BANNED_KOREAN = [
  "시발",
  "씨발",
  "시팔",
  "씨팔",
  "씨바",
  "시바",
  "씹",
  "병신",
  "븅신",
  "빙신",
  "개새끼",
  "개색기",
  "개세끼",
  "개새기",
  "새끼",
  "색기",
  "썅",
  "쌍년",
  "쌍놈",
  "지랄",
  "미친놈",
  "미친년",
  "미친새끼",
  "닥쳐",
  "꺼져",
  "존나",
  "졸라",
  "느금마",
  "느개비",
  "니미",
  "니애미",
  "애미",
  "애비",
  "염병",
  "호로",
  "후레자식",
  "창녀",
  "창년",
  "걸레",
  "보지",
  "자지",
  "부랄",
  "불알",
  "고추",
  "야동",
  "야사",
  "야짤",
  "은꼴",
  "대꼴",
  "개꼴",
  "섹스",
  "쎅스",
  "성교",
  "자위",
  "딸딸이",
  "오르가즘",
  "파이즈리",
  "거유",
  "젖꼭지",
  "강간",
  "성폭행",
  "성추행",
  "변태",
  "젖꼭지",
  "노브라",
  "노팬티",
  "음란",
  "포르노",
  "한남",
  "한녀",
  "김치녀",
  "맘충",
  "틀딱",
  "일베",
  "메갈",
  "워마드",
  "재기해",
  "자살",
  "나치",
  "히틀러",
  "좆",
  "존나",
  "좆망",
  "망겜",
  "망함",
  "망했네",
  "ㅈ망",
  "노잼",
];

// 영문 욕설·성적·혐오 표현
const BANNED_ENGLISH = [
  "fuck",
  "fuk",
  "fck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "dick",
  "cock",
  "pussy",
  "cunt",
  "whore",
  "slut",
  "porn",
  "sex",
  "nude",
  "naked",
  "hentai",
  "rape",
  "nigger",
  "nigga",
  "faggot",
  "retard",
  "nazi",
  "hitler",
  "suicide",
  "boob",
  "tits",
  "penis",
  "vagina",
  "cum",
  "milf",
];

export interface NicknameValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export function normalizeNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

function stripForProfanityCheck(value: string): string {
  return value.toLowerCase().replace(/[\s_-]+/g, "");
}

function normalizeEnglishLeetspeak(value: string): string {
  return value
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/@/g, "a")
    .replace(/\$/g, "s");
}

export function containsProfanityOrInappropriate(raw: string): boolean {
  const compact = stripForProfanityCheck(raw);
  if (!compact) return false;

  for (const term of BANNED_CHOSUNG) {
    if (compact.includes(term)) return true;
  }

  for (const term of BANNED_KOREAN) {
    if (compact.includes(term)) return true;
  }

  const leetNormalized = normalizeEnglishLeetspeak(compact);
  for (const term of BANNED_ENGLISH) {
    if (compact.includes(term) || leetNormalized.includes(term)) return true;
  }

  return false;
}

export function validateNickname(raw: string): NicknameValidationResult {
  const normalized = normalizeNickname(raw);

  if (normalized.length < MIN_NICKNAME_LENGTH || normalized.length > MAX_NICKNAME_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `닉네임은 ${MIN_NICKNAME_LENGTH}~${MAX_NICKNAME_LENGTH}자로 입력해주세요.`,
    };
  }

  if (containsProfanityOrInappropriate(normalized)) {
    return {
      valid: false,
      normalized,
      error: "욕설, 비속어, 초성 및 부적절한 표현은 사용할 수 없습니다.",
    };
  }

  if (HAS_JAMO_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "초성이나 모음 단독 입력은 사용할 수 없습니다.",
    };
  }

  if (!ALLOWED_CHARS_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "한글, 영문, 숫자, 공백, _, -만 사용할 수 있습니다.",
    };
  }

  return { valid: true, normalized };
}
