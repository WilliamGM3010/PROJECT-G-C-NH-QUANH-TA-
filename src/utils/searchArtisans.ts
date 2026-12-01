import type { Artisan, Coordinates, CraftCategory } from '../types/artisan';
import {
  artisanMatchesLegacyDistrict,
  detectLocationIntentInQuery,
  getLegacyDistrictForUnit,
  type DetectedLocationIntent,
} from '../data/hcmcDistrictMapping';
import { calculateDistanceKm } from './geo';

export type CraftGroupId =
  | 'tailor'
  | 'shoes'
  | 'bag'
  | 'lock'
  | 'watch'
  | 'vehicle'
  | 'other';

/**
 * Bước 1: Chuẩn hóa chuỗi tiếng Việt không dấu, bỏ ký tự đặc biệt thừa và gom khoảng trắng.
 */
export function normalizeText(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Từ đệm phổ biến (tiếng Việt & tiếng Anh) bỏ qua khi tách từ nếu người dùng gõ nhiều từ.
 */
const STOP_WORDS = new Set([
  'can',
  'muon',
  'tim',
  'cho',
  'tiem',
  'goc',
  'tho',
  'sua',
  'bi',
  'hu',
  'hong',
  'gan',
  'day',
  'o',
  'tai',
  'quan',
  'phuong',
  'xa',
  'huyen',
  'tp',
  'tphcm',
  'hcm',
  'sg',
  'saigon',
  'sai',
  'gon',
  'gia',
  're',
  'uy',
  'tin',
  'tot',
  'nhanh',
  'lay',
  'lien',
  'fix',
  'repair',
  'near',
  'me',
  'in',
  'at',
  'shop',
  'need',
  'find',
  'a',
  'the',
  'my',
  'for',
]);

const STANDARD_CRAFT_CATEGORIES = new Set<string>([
  'sua giay dep',
  'may va',
  'sua khoa',
  'sua dong ho',
  'sua balo tui',
  'sua xe',
]);

interface CraftSynonymGroup {
  id: CraftGroupId;
  /** Các cụm từ đồng nghĩa đời thường (Việt không dấu + Anh) từ người dùng */
  querySynonyms: string[];
  /** Danh mục chuẩn của thợ */
  categories: CraftCategory[];
  /** Dấu hiệu nhận diện nhóm nghề trong tên/danh mục/lỗi nhận sửa/bảng giá của thợ */
  artisanIndicators: string[];
}

/**
 * Bước 4: Bộ Từ điển đồng nghĩa & Ý định sửa đồ song ngữ Việt–Anh.
 */
export const CRAFT_SYNONYM_GROUPS: CraftSynonymGroup[] = [
  {
    id: 'tailor',
    categories: ['May vá'],
    querySynonyms: [
      'may ao',
      'may quan',
      'may do',
      'may va',
      'sua ao',
      'sua quan',
      'sua do',
      'quan ao',
      'va do',
      'va ao',
      'va quan',
      'len lai',
      'cat lai',
      'cat ong',
      'bop eo',
      'bop ong',
      'noi rong',
      'dom cuc',
      'dom nut',
      'thay nut',
      'thay khoa quan',
      'day keo quan',
      'day keo ao',
      'rach ao',
      'rach quan',
      'ao dai',
      'so mi',
      'quan tay',
      'quan jean',
      'quan jeans',
      'vay',
      'dam',
      'ao khoac',
      'chi may',
      'thu ngan tay ao',
      'do len',
      'ao len',
      'mang va',
      'khuy ao',
      // English bilingual synonyms
      'tailor',
      'sewing',
      'alteration',
      'alterations',
      'clothes',
      'clothing',
      'shirt',
      'pants',
      'trousers',
      'jeans',
      'dress',
      'skirt',
      'hem',
      'hemming',
      'button',
      'mend',
      'mending',
      'stitch',
    ],
    artisanIndicators: [
      'may va',
      'quan ao',
      'sua do',
      'len lai',
      'bop eo',
      'may ao',
      'may quan',
      'may do',
      'sua ao',
      'sua quan',
      'va ao',
      'va quan',
      'va do',
      'dom nut',
      'dom cuc',
      'do len',
      'ao so mi',
      'ao dai',
      'chan vay',
      'lai vay',
      'tiem may',
      'tho may',
      'may may',
      'mang va',
    ],
  },
  {
    id: 'shoes',
    categories: ['Sửa giày dép'],
    querySynonyms: [
      'giay',
      'dep',
      'bung de',
      'ho keo',
      'dan keo',
      'dan giay',
      'may de',
      'khau giay',
      'khau de',
      'sua giay',
      'sua dep',
      'got giay',
      'danh giay',
      'danh xi',
      'sneaker',
      'sandal',
      'giay tay',
      'giay da',
      'bung keo',
      'lot giay',
      'mieng lot',
      // English bilingual synonyms
      'shoe',
      'shoes',
      'cobbler',
      'sole',
      'heel',
      'boots',
      'sandals',
      'polish',
      'shine',
    ],
    artisanIndicators: [
      'giay',
      'dep',
      'bung de',
      'ho keo',
      'dan keo',
      'dan giay',
      'khau de',
      'may de',
      'got giay',
      'danh xi',
      'sneaker',
      'sandal',
    ],
  },
  {
    id: 'bag',
    categories: ['Sửa balo/túi'],
    querySynonyms: [
      'balo',
      'ba lo',
      'tui',
      'tui xach',
      'cap',
      'vali',
      'banh xe vali',
      'tay keo',
      'dut quai',
      'quai deo',
      'khoa keo',
      'day keo',
      'sua vi',
      'sua bop',
      'dau keo',
      'con truot',
      // English bilingual synonyms
      'bag',
      'bags',
      'backpack',
      'luggage',
      'suitcase',
      'wallet',
      'purse',
      'strap',
      'handbag',
      'zipper',
    ],
    artisanIndicators: [
      'balo',
      'ba lo',
      'tui',
      'vali',
      'quai deo',
      'banh xe vali',
      'sua vi',
      'sua bop',
      'cap sach',
      'dau keo',
      'con truot',
    ],
  },
  {
    id: 'lock',
    categories: ['Sửa khóa'],
    querySynonyms: [
      'chia khoa',
      'cat chia',
      'danh chia',
      'lam chia',
      'sao chep chia',
      'mo khoa',
      'o khoa',
      'khoa cua',
      'khoa xe',
      'smartkey',
      'the tu',
      'sua khoa',
      'chia',
      // English bilingual synonyms
      'key',
      'keys',
      'lock',
      'locksmith',
      'padlock',
      'duplicate key',
      'copy key',
      'keycard',
    ],
    artisanIndicators: [
      'sua khoa',
      'chia khoa',
      'cat chia',
      'danh chia',
      'lam chia',
      'mo khoa',
      'o khoa',
      'smartkey',
      'the tu',
      'chia',
    ],
  },
  {
    id: 'watch',
    categories: ['Sửa đồng hồ'],
    querySynonyms: [
      'dong ho',
      'thay pin',
      'cat mat',
      'thay day dong ho',
      'vo kinh',
      'mat kinh dong ho',
      'dung kim',
      'lau dau',
      'pin dong ho',
      // English bilingual synonyms
      'watch',
      'watches',
      'watchmaker',
      'battery',
      'clock',
    ],
    artisanIndicators: [
      'dong ho',
      'thay pin',
      'cat mat',
      'lau dau',
      'pin dong ho',
    ],
  },
  {
    id: 'vehicle',
    categories: ['Sửa xe'],
    querySynonyms: [
      'sua xe',
      'tiem sua xe',
      'sua xe may',
      'sua xe dap',
      'va vo',
      'va xe',
      'va lop',
      'bom xe',
      'bom banh',
      'thay nhot',
      'thay ruot',
      'be banh',
      'lung lop',
      'can dinh',
      'chet may',
      'tat may',
      'tang sen',
      'sua phanh',
      'thay thang',
      'bo thang',
      'ac quy',
      'cuu ho xe',
      'xe may',
      'xe dap',
      'tay ga',
      // English bilingual synonyms
      'motorbike repair',
      'bike repair',
      'tire patch',
      'flat tire',
      'oil change',
      'mechanic',
      'motorbike',
      'bicycle',
      'bike',
      'scooter',
      'tire',
      'brake',
    ],
    artisanIndicators: [
      'sua xe',
      'sua xe may',
      'sua xe dap',
      'va vo',
      'va xe',
      'va lop',
      'bom xe',
      'bom banh',
      'thay nhot',
      'thay ruot',
      'be banh',
      'lung lop',
      'chet may',
      'tang sen',
      'bo thang',
      'ac quy',
      'phanh xe',
      'cuu ho',
    ],
  },
  {
    id: 'other',
    categories: [],
    querySynonyms: [
      'sua o',
      'sua du',
      'o du',
      'do dien',
      'dien gia dung',
      'quat',
      'noi com',
      'am sieu toc',
      'ban ui',
      'o cam',
      'mai dao',
      'mai keo',
      // English bilingual synonyms
      'umbrella',
      'electronics',
      'fan',
      'rice cooker',
      'kettle',
      'iron',
      'knife',
      'scissors',
      'sharpen',
    ],
    artisanIndicators: [
      'sua o',
      'sua du',
      'o du',
      'do dien',
      'dien gia dung',
      'dien tu',
      'quat',
      'noi com',
      'am sieu toc',
      'ban ui',
      'o cam',
      'mai dao',
      'mai keo',
    ],
  },
];

const CRAFT_GROUP_MAP: Record<CraftGroupId, CraftSynonymGroup> =
  CRAFT_SYNONYM_GROUPS.reduce(
    (acc, group) => {
      acc[group.id] = group;
      return acc;
    },
    {} as Record<CraftGroupId, CraftSynonymGroup>
  );

/**
 * Kiểm tra cụm từ nằm trọn theo ranh giới từ (tránh "ao" khớp nhầm "bảo", "va" khớp "vải"...).
 */
export function containsWordPhrase(
  normalizedHaystack: string,
  normalizedPhrase: string
): boolean {
  if (!normalizedHaystack || !normalizedPhrase) return false;
  return ` ${normalizedHaystack} `.includes(` ${normalizedPhrase} `);
}

function containsTokenOrPrefix(words: string[], token: string): boolean {
  if (!token) return false;
  if (token.length <= 2) {
    return words.includes(token);
  }
  return words.some((w) => w === token || w.startsWith(token));
}

export interface ArtisanSearchIndex {
  /** Trường nghề chính: tên, danh mục, tiêu đề ngắn, lỗi nhận sửa, tên dịch vụ bảng giá */
  primaryText: string;
  primaryWords: string[];
  /** Trường tên + danh mục (dùng nhận diện nghề trực tiếp, tránh nhầm tên đường/chuyện nghề) */
  nameAndCategoryText: string;
  /** Trường địa chỉ: quận, địa chỉ / mốc dễ nhớ */
  locationText: string;
  /** Câu chuyện nghề */
  storyText: string;
  /** Toàn bộ trường tìm kiếm gộp lại (Bước 2) */
  fullText: string;
  fullWords: string[];
  /** Danh mục chuẩn đã bỏ dấu */
  normalizedCategories: string[];
}

const LOCATION_PREFIX_REGEX =
  /\b(?:phuong|p|xa|dac\s+khu|special\s+zone|ward|commune)\b/g;

function stripLocationPrefixes(normalized: string): string {
  return normalized
    .replace(LOCATION_PREFIX_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Bước 2: Gom và chuẩn hóa không dấu toàn bộ các trường tìm kiếm của cô chú thợ.
 */
export function buildArtisanSearchIndex(artisan: Artisan): ArtisanSearchIndex {
  const legacyArtisan = artisan as Artisan & {
    category?: string;
    address?: string;
    short_title?: string;
    address_landmark?: string;
  };

  const categoryList = [
    ...(artisan.categories ?? []),
    ...(legacyArtisan.category ? [legacyArtisan.category] : []),
  ];

  const primaryText = normalizeText(
    [
      artisan.name,
      artisan.shortTitle,
      legacyArtisan.short_title ?? '',
      ...categoryList,
      ...(artisan.problems ?? []),
      ...(artisan.prices ?? []).map((p) => p.service),
    ].join(' ')
  );

  const nameAndCategoryText = normalizeText(
    [artisan.name, artisan.shortTitle, ...categoryList].join(' ')
  );

  const inferredLegacyDistrict =
    artisan.legacyDistrict || getLegacyDistrictForUnit(artisan.district);

  const rawLocationNorm = normalizeText(
    [
      artisan.district,
      inferredLegacyDistrict,
      artisan.addressLandmark,
      legacyArtisan.address ?? '',
      legacyArtisan.address_landmark ?? '',
    ].join(' ')
  );
  const strippedDistrict = stripLocationPrefixes(
    normalizeText(artisan.district ?? '')
  );
  const locationText = [rawLocationNorm, strippedDistrict]
    .filter(Boolean)
    .join(' ');

  const storyText = normalizeText(artisan.story ?? '');

  const fullText = [primaryText, locationText, storyText]
    .filter(Boolean)
    .join(' ');

  return {
    primaryText,
    primaryWords: primaryText ? primaryText.split(' ') : [],
    nameAndCategoryText,
    locationText,
    storyText,
    fullText,
    fullWords: fullText ? fullText.split(' ') : [],
    normalizedCategories: categoryList.map((c) => normalizeText(c)).filter(Boolean),
  };
}

/**
 * Kiểm tra một cô chú thợ có thuộc nhóm nghề tương ứng hay không (dùng chung cho cả Search & 6 Icon Card Trang chủ).
 */
export function artisanMatchesCraftGroup(
  artisan: Artisan,
  groupId: CraftGroupId,
  cachedIndex?: ArtisanSearchIndex
): boolean {
  const index = cachedIndex ?? buildArtisanSearchIndex(artisan);
  const group = CRAFT_GROUP_MAP[groupId];

  // 1. Khớp trực tiếp theo danh mục chuẩn của thợ
  if (
    group.categories.some((cat) =>
      index.normalizedCategories.includes(normalizeText(cat))
    )
  ) {
    return true;
  }

  // 2. Với nhóm May vá: cho phép nhận diện từ "may" trong tên/danh mục miễn không phải "xe may"
  if (
    groupId === 'tailor' &&
    containsWordPhrase(index.nameAndCategoryText, 'may') &&
    !containsWordPhrase(index.nameAndCategoryText, 'xe may')
  ) {
    return true;
  }

  // 3. Khớp các dấu hiệu nghề đặc trưng trong trường nghề chính (word-boundary an toàn)
  if (
    group.artisanIndicators.some((indicator) =>
      containsWordPhrase(index.primaryText, indicator)
    )
  ) {
    return true;
  }

  // 4. Nhóm Khác (Sửa xe / Đồ điện & Khác): nhận thêm các góc thợ có danh mục nằm ngoài 5 nhóm tiêu chuẩn
  if (groupId === 'other') {
    const hasCustomCategory = index.normalizedCategories.some(
      (cat) => cat.length > 0 && !STANDARD_CRAFT_CATEGORIES.has(cat)
    );
    if (hasCustomCategory) return true;
  }

  return false;
}

export interface ParsedSearchQuery {
  normalizedQuery: string;
  locationCoreQuery: string;
  rawTokens: string[];
  meaningfulTokens: string[];
  serviceTokens: string[];
  matchedGroups: CraftGroupId[];
  locationIntent: DetectedLocationIntent | null;
}

/**
 * Bước 3 & 4: Chuẩn hóa, tách Ý định Nghề (Service) và Ý định Khu vực (Quận/Phường), bỏ từ đệm.
 */
export function parseSearchQuery(rawQuery: string): ParsedSearchQuery {
  const normalizedQuery = normalizeText(rawQuery);
  if (!normalizedQuery) {
    return {
      normalizedQuery: '',
      locationCoreQuery: '',
      rawTokens: [],
      meaningfulTokens: [],
      serviceTokens: [],
      matchedGroups: [],
      locationIntent: null,
    };
  }

  const locationIntent = detectLocationIntentInQuery(normalizedQuery);
  const locationCoreQuery = stripLocationPrefixes(normalizedQuery);
  const rawTokens = normalizedQuery.split(' ').filter(Boolean);
  const strippedTokens = (locationCoreQuery || normalizedQuery)
    .split(' ')
    .filter(Boolean);
  const filteredTokens =
    strippedTokens.length > 1
      ? strippedTokens.filter((token) => !STOP_WORDS.has(token))
      : strippedTokens;
  const meaningfulTokens =
    filteredTokens.length > 0 ? filteredTokens : rawTokens;

  // Tách riêng các từ khóa thuộc phần dịch vụ (đã trừ cụm tên quận/phường vừa nhận diện)
  let queryWithoutLocation = normalizedQuery;
  if (locationIntent?.matchedPhrase) {
    queryWithoutLocation = ` ${normalizedQuery} `
      .replace(` ${locationIntent.matchedPhrase} `, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const serviceTokens = queryWithoutLocation
    .split(' ')
    .filter((tok) => tok.length > 0 && !STOP_WORDS.has(tok));

  // Nhận diện ý định khóa xe để "cắt chìa xe máy" không kéo nhầm nhóm sửa xe máy
  const hasLockIntent =
    containsWordPhrase(normalizedQuery, 'chia') ||
    containsWordPhrase(normalizedQuery, 'cat chia') ||
    containsWordPhrase(normalizedQuery, 'danh chia') ||
    containsWordPhrase(normalizedQuery, 'khoa xe') ||
    containsWordPhrase(normalizedQuery, 'mo khoa') ||
    containsWordPhrase(normalizedQuery, 'sua khoa');

  const matchedGroupSet = new Set<CraftGroupId>();
  for (const group of CRAFT_SYNONYM_GROUPS) {
    for (const synonym of group.querySynonyms) {
      if (group.id === 'vehicle' && synonym === 'xe may' && hasLockIntent) {
        continue;
      }
      if (containsWordPhrase(normalizedQuery, synonym)) {
        matchedGroupSet.add(group.id);
        break;
      }
    }
  }

  return {
    normalizedQuery,
    locationCoreQuery,
    rawTokens,
    meaningfulTokens,
    serviceTokens,
    matchedGroups: Array.from(matchedGroupSet),
    locationIntent,
  };
}

function artisanMatchesLocationIntent(
  artisan: Artisan,
  locationIntent: DetectedLocationIntent,
  index: ArtisanSearchIndex
): boolean {
  if (locationIntent.matchedUnit) {
    const unitNorm = normalizeText(locationIntent.matchedUnit);
    if (normalizeText(artisan.district) === unitNorm) return true;
  }
  if (locationIntent.legacyDistrictName) {
    if (artisanMatchesLegacyDistrict(artisan, locationIntent.legacyDistrictName)) {
      return true;
    }
  }
  if (
    locationIntent.matchedPhrase &&
    (containsWordPhrase(index.locationText, locationIntent.matchedPhrase) ||
      index.locationText.includes(locationIntent.matchedPhrase))
  ) {
    return true;
  }
  return false;
}

/**
 * Chấm điểm độ liên quan của 1 cô chú thợ với truy vấn tìm kiếm.
 * Trả về 0 nếu không khớp; điểm càng cao thì độ liên quan càng cao.
 */
export function scoreArtisanForQuery(
  artisan: Artisan,
  parsed: ParsedSearchQuery,
  cachedIndex?: ArtisanSearchIndex
): number {
  if (!parsed.normalizedQuery) return 1;

  const index = cachedIndex ?? buildArtisanSearchIndex(artisan);
  const {
    normalizedQuery,
    locationCoreQuery,
    meaningfulTokens,
    serviceTokens,
    matchedGroups,
    locationIntent,
  } = parsed;

  let score = 0;

  const belongsToMatchedGroup =
    matchedGroups.length > 0 &&
    matchedGroups.some((groupId) =>
      artisanMatchesCraftGroup(artisan, groupId, index)
    );

  const matchesLocation = locationIntent
    ? artisanMatchesLocationIntent(artisan, locationIntent, index)
    : false;

  // Trường hợp truy vấn kết hợp CẢ Nghề + Khu vực (VD: "sửa xe bình thạnh", "vá vỏ gần quận 1")
  if (locationIntent && (matchedGroups.length > 0 || serviceTokens.length > 0)) {
    const matchesServiceToken =
      serviceTokens.length > 0 &&
      serviceTokens.every((tok) =>
        containsTokenOrPrefix(index.primaryWords, tok)
      );
    const matchesService = belongsToMatchedGroup || matchesServiceToken;

    if (matchesService && matchesLocation) {
      // Khớp ĐÚNG CẢ Nghề LẪN Khu vực -> điểm cao nhất!
      score += 185;
      if (belongsToMatchedGroup) {
        const hasDirectCategory = matchedGroups.some((groupId) =>
          CRAFT_GROUP_MAP[groupId].categories.some((cat) =>
            index.normalizedCategories.includes(normalizeText(cat))
          )
        );
        if (hasDirectCategory) score += 20;
      }
      return score;
    }
    // Không trả điểm ngay nếu thiếu 1 vế; searchArtisansWithFallback sẽ nới lỏng mượt mà khi cần
    return 0;
  }

  // Trường hợp chỉ gõ tên Quận / Phường (VD: "Bình Thạnh", "Quận 1", "Thạnh Mỹ Tây")
  if (locationIntent && matchedGroups.length === 0 && serviceTokens.length === 0) {
    if (matchesLocation) {
      return 140;
    }
    return 0;
  }

  // Điều kiện 1: Khớp nguyên cụm từ đã bỏ dấu (ưu tiên điểm cao nhất)
  if (containsWordPhrase(index.primaryText, normalizedQuery)) {
    score += 120;
  } else if (index.primaryText.includes(normalizedQuery)) {
    score += 100;
  } else if (
    containsWordPhrase(index.locationText, normalizedQuery) ||
    index.locationText.includes(normalizedQuery) ||
    (locationCoreQuery.length >= 2 &&
      (containsWordPhrase(index.locationText, locationCoreQuery) ||
        index.locationText.includes(locationCoreQuery)))
  ) {
    score += 90;
  } else if (
    containsWordPhrase(index.storyText, normalizedQuery) ||
    index.storyText.includes(normalizedQuery)
  ) {
    score += 75;
  }

  // Điều kiện 2: Tất cả các từ khóa chính (sau khi bỏ từ đệm) đều xuất hiện
  const allTokensInPrimary =
    meaningfulTokens.length > 0 &&
    meaningfulTokens.every((tok) =>
      containsTokenOrPrefix(index.primaryWords, tok)
    );

  const primaryPlusLocationWords = index.locationText
    ? [...index.primaryWords, ...index.locationText.split(' ')]
    : index.primaryWords;

  const allTokensInPrimaryOrLocation =
    meaningfulTokens.length > 0 &&
    meaningfulTokens.every((tok) =>
      containsTokenOrPrefix(primaryPlusLocationWords, tok)
    );

  const allTokensInFull =
    meaningfulTokens.length > 0 &&
    meaningfulTokens.every((tok) =>
      containsTokenOrPrefix(index.fullWords, tok)
    );

  if (allTokensInPrimary) {
    score += 80;
  } else if (
    allTokensInPrimaryOrLocation &&
    (matchedGroups.length === 0 || belongsToMatchedGroup)
  ) {
    score += 65;
  } else if (
    allTokensInFull &&
    (matchedGroups.length === 0 || belongsToMatchedGroup)
  ) {
    score += 50;
  }

  // Điều kiện 3: Khớp theo Bộ từ điển đồng nghĩa & nhóm nghề
  if (belongsToMatchedGroup) {
    score += 60;

    const hasDirectCategory = matchedGroups.some((groupId) =>
      CRAFT_GROUP_MAP[groupId].categories.some((cat) =>
        index.normalizedCategories.includes(normalizeText(cat))
      )
    );
    if (hasDirectCategory) {
      score += 15;
    }
  }

  return score;
}

export interface RankedArtisanResult {
  artisan: Artisan;
  score: number;
  distanceKm: number | null;
}

export interface SearchArtisansOptions {
  userCoords?: Coordinates | null;
  sortByNearest?: boolean;
  preferWorkingWhenNoQuery?: boolean;
}

export interface SearchArtisansResponse {
  results: RankedArtisanResult[];
  /** Thông báo nhẹ khi hệ thống tự động nới lỏng điều kiện để không trả kết quả rỗng */
  fallbackNotice: string | null;
  detectedLocationLabel: string | null;
}

function sortRankedResults(
  results: RankedArtisanResult[],
  hasQuery: boolean,
  sortByNearest: boolean,
  preferWorkingWhenNoQuery: boolean
): RankedArtisanResult[] {
  return results.sort((a, b) => {
    if (hasQuery && a.score !== b.score) {
      return b.score - a.score;
    }
    if (!hasQuery && preferWorkingWhenNoQuery) {
      const aWorking = a.artisan.status === 'working' ? 0 : 1;
      const bWorking = b.artisan.status === 'working' ? 0 : 1;
      if (aWorking !== bWorking) return aWorking - bWorking;
    }
    if (sortByNearest && a.distanceKm !== null && b.distanceKm !== null) {
      return a.distanceKm - b.distanceKm;
    }
    return 0;
  });
}

/**
 * Tìm kiếm thông minh có Fallback linh hoạt:
 * - Bước 1: Chấm điểm khớp chặt (Cả Nghề + Khu vực hoặc toàn bộ từ khóa).
 * - Bước 2: Nếu 0 kết quả khi người dùng gõ kết hợp (VD: "sửa xe quận 7" chưa có tiệm ở Q7),
 *   tự động nới lỏng sang hiển thị tiệm đúng NGHỀ gần nhất (kèm thông báo giải thích thân thiện),
 *   hoặc đúng KHU VỰC nếu chưa nhận diện nghề, hoặc khớp ít nhất 1 từ khóa quan trọng.
 */
export function searchArtisansWithFallback(
  artisans: Artisan[],
  query: string,
  options: SearchArtisansOptions = {}
): SearchArtisansResponse {
  const {
    userCoords = null,
    sortByNearest = true,
    preferWorkingWhenNoQuery = false,
  } = options;

  const parsed = parseSearchQuery(query);
  const hasQuery = parsed.normalizedQuery.length > 0;
  const detectedLocationLabel =
    parsed.locationIntent?.matchedUnit ||
    parsed.locationIntent?.legacyDistrictName ||
    null;

  const indexCache = new Map<string, ArtisanSearchIndex>();
  const getIndex = (a: Artisan) => {
    let idx = indexCache.get(a.id);
    if (!idx) {
      idx = buildArtisanSearchIndex(a);
      indexCache.set(a.id, idx);
    }
    return idx;
  };

  const results: RankedArtisanResult[] = [];
  for (const artisan of artisans) {
    const score = hasQuery ? scoreArtisanForQuery(artisan, parsed, getIndex(artisan)) : 0;
    if (hasQuery && score <= 0) continue;

    const distanceKm = userCoords
      ? calculateDistanceKm(userCoords, artisan.coordinates)
      : null;
    results.push({ artisan, score, distanceKm });
  }

  if (!hasQuery || results.length > 0) {
    return {
      results: sortRankedResults(results, hasQuery, sortByNearest, preferWorkingWhenNoQuery),
      fallbackNotice: null,
      detectedLocationLabel,
    };
  }

  // Fallback 1: Có cả Ý định Nghề + Khu vực nhưng khu vực đó chưa có tiệm nghề này -> gợi ý đúng NGHỀ gần nhất
  if (parsed.locationIntent && (parsed.matchedGroups.length > 0 || parsed.serviceTokens.length > 0)) {
    const serviceOnlyResults: RankedArtisanResult[] = [];
    for (const artisan of artisans) {
      const idx = getIndex(artisan);
      const matchesGroup = parsed.matchedGroups.some((g) =>
        artisanMatchesCraftGroup(artisan, g, idx)
      );
      const matchesServiceTok =
        parsed.serviceTokens.length > 0 &&
        parsed.serviceTokens.some((tok) =>
          containsTokenOrPrefix(idx.primaryWords, tok)
        );
      if (matchesGroup || matchesServiceTok) {
        const distanceKm = userCoords
          ? calculateDistanceKm(userCoords, artisan.coordinates)
          : null;
        serviceOnlyResults.push({
          artisan,
          score: matchesGroup ? 70 : 45,
          distanceKm,
        });
      }
    }

    if (serviceOnlyResults.length > 0) {
      const locName = detectedLocationLabel || parsed.locationIntent.matchedPhrase;
      return {
        results: sortRankedResults(serviceOnlyResults, true, true, false),
        fallbackNotice: `Khu vực ${locName} đang được cập nhật dữ liệu — đang gợi ý các góc thợ phù hợp ở những khu vực hiện có.`,
        detectedLocationLabel,
      };
    }

    // Nếu cả TP.HCM chưa có nghề đó, thử trả về các góc thợ thuộc đúng khu vực người dùng hỏi
    const locationOnlyResults: RankedArtisanResult[] = [];
    for (const artisan of artisans) {
      const idx = getIndex(artisan);
      if (artisanMatchesLocationIntent(artisan, parsed.locationIntent, idx)) {
        const distanceKm = userCoords
          ? calculateDistanceKm(userCoords, artisan.coordinates)
          : null;
        locationOnlyResults.push({ artisan, score: 50, distanceKm });
      }
    }
    if (locationOnlyResults.length > 0) {
      const locName = detectedLocationLabel || parsed.locationIntent.matchedPhrase;
      return {
        results: sortRankedResults(locationOnlyResults, true, true, false),
        fallbackNotice: `Chưa tìm thấy đúng dịch vụ bạn gõ — đang hiển thị các góc thợ tại khu vực ${locName}.`,
        detectedLocationLabel,
      };
    }
  }

  // Fallback 1B: Người dùng gõ tên 1 Quận/Phường hiện chưa có góc thợ nào (VD: "quận 7", "gò vấp")
  if (parsed.locationIntent && artisans.length > 0) {
    const locName = detectedLocationLabel || parsed.locationIntent.matchedPhrase;
    const nearbyExisting: RankedArtisanResult[] = artisans.map((artisan) => ({
      artisan,
      score: 40,
      distanceKm: userCoords
        ? calculateDistanceKm(userCoords, artisan.coordinates)
        : null,
    }));
    return {
      results: sortRankedResults(nearbyExisting, false, true, true),
      fallbackNotice: `Khu vực ${locName} đang được cập nhật — mời bạn tham khảo các góc thợ hiện có gần nhất.`,
      detectedLocationLabel,
    };
  }

  // Fallback 2: Nới lỏng theo bất kỳ từ khóa có nghĩa nào dài >= 2 ký tự (tránh 0 kết quả vì thừa 1–2 từ)
  const looseTokens = parsed.meaningfulTokens.filter((t) => t.length >= 2);
  if (looseTokens.length > 1) {
    const partialResults: RankedArtisanResult[] = [];
    for (const artisan of artisans) {
      const idx = getIndex(artisan);
      let matchedCount = 0;
      for (const tok of looseTokens) {
        if (containsTokenOrPrefix(idx.fullWords, tok)) {
          matchedCount += 1;
        }
      }
      if (matchedCount > 0) {
        const distanceKm = userCoords
          ? calculateDistanceKm(userCoords, artisan.coordinates)
          : null;
        partialResults.push({
          artisan,
          score: matchedCount * 25,
          distanceKm,
        });
      }
    }

    if (partialResults.length > 0) {
      return {
        results: sortRankedResults(partialResults, true, true, false),
        fallbackNotice: `Không có kết quả khớp toàn bộ “${query.trim()}” — đang hiển thị các góc thợ gần khớp nhất.`,
        detectedLocationLabel,
      };
    }
  }

  return {
    results: [],
    fallbackNotice: null,
    detectedLocationLabel,
  };
}

/**
 * Hàm tìm kiếm & xếp hạng dùng chung cho CẢ Trang chủ (/) và Bản đồ thợ (/ban-do).
 * Giữ tương thích ngược 100% với các nơi đang gọi hàm này.
 */
export function searchAndRankArtisans(
  artisans: Artisan[],
  query: string,
  options: SearchArtisansOptions = {}
): RankedArtisanResult[] {
  return searchArtisansWithFallback(artisans, query, options).results;
}
