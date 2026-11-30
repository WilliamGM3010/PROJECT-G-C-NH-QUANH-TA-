import type { BgMusicSettings } from '../services/siteSettingsService';
import type { AppTab } from '../types/artisan';

export type FeatureCategoryId =
  | 'all'
  | 'map-search'
  | 'content-community'
  | 'interactive-media'
  | 'admin-infra';

export type FeatureGroupId = Exclude<FeatureCategoryId, 'all'>;

export type FeatureIconKey =
  | 'home'
  | 'search'
  | 'ward-grid'
  | 'map'
  | 'artisan-profile'
  | 'news'
  | 'community'
  | 'about'
  | 'avatar'
  | 'music'
  | 'admin'
  | 'feature-flags'
  | 'infrastructure';

export type FeatureAction =
  | { type: 'navigate-app'; tab: AppTab; label: string }
  | { type: 'navigate-artisan-sample'; label: string }
  | { type: 'admin-overview'; label: string }
  | { type: 'admin-feature-flags'; label: string }
  | { type: 'music-control'; label: string };

export interface SystemFeatureItem {
  id: string;
  order: number;
  category: FeatureGroupId;
  categoryTitle: string;
  title: string;
  routeTag: string;
  description: string;
  highlights: string[];
  techTags: string[];
  icon: FeatureIconKey;
  dynamicStatus?: 'avatar' | 'music';
  action: FeatureAction;
}

export interface FeatureCategoryOption {
  id: FeatureCategoryId;
  label: string;
  shortLabel: string;
}

export const FEATURE_CATEGORY_OPTIONS: readonly FeatureCategoryOption[] = [
  { id: 'all', label: 'Tất cả (13)', shortLabel: 'Tất cả (13)' },
  {
    id: 'map-search',
    label: 'Bản đồ & Tìm kiếm',
    shortLabel: 'Bản đồ & Tìm kiếm',
  },
  {
    id: 'content-community',
    label: 'Nội dung & Cộng đồng',
    shortLabel: 'Nội dung & Cộng đồng',
  },
  {
    id: 'interactive-media',
    label: 'Tương tác & Đa phương tiện',
    shortLabel: 'Tương tác & Đa phương tiện',
  },
  {
    id: 'admin-infra',
    label: 'Quản trị & Hạ tầng',
    shortLabel: 'Quản trị & Hạ tầng',
  },
] as const;

export const FEATURE_GROUP_META: Record<
  FeatureGroupId,
  { code: string; title: string; subtitle: string }
> = {
  'map-search': {
    code: 'NHÓM 01',
    title: 'Bản đồ & Tìm kiếm thông minh',
    subtitle:
      'Trải nghiệm khám phá, tra cứu song ngữ và định vị góc thợ quanh nhà tại TP.HCM.',
  },
  'content-community': {
    code: 'NHÓM 02',
    title: 'Nội dung, Cộng đồng & Dự án',
    subtitle:
      'Kể chuyện nghề thủ công, tiếp nhận đóng góp cộng đồng và nhận diện đội ngũ Team WHO.',
  },
  'interactive-media': {
    code: 'NHÓM 03',
    title: 'Tương tác & Đa phương tiện',
    subtitle:
      'Tăng độ gắn kết người dùng qua nhân vật Chibi 2D và không gian âm nhạc xuyên suốt.',
  },
  'admin-infra': {
    code: 'NHÓM 04',
    title: 'Quản trị, Điều khiển & Hạ tầng',
    subtitle:
      'Phân quyền vận hành, bật/tắt tính năng tức thời và kiến trúc đồng bộ Supabase ổn định.',
  },
};

export const SYSTEM_FEATURES: readonly SystemFeatureItem[] = [
  // Nhóm 1 — Bản đồ & Tìm kiếm thông minh
  {
    id: 'editorial-home',
    order: 1,
    category: 'map-search',
    categoryTitle: 'Bản đồ & Tìm kiếm thông minh',
    title: 'Trang chủ Editorial & Banner GIF tràn viền',
    routeTag: '/',
    description:
      'Giới thiệu dự án theo phong cách The Neighborhood Craft với ảnh bìa GIF full-bleed tan mượt vào nền giấy kem #F7F2E8, nhịp phân vùng màu Sáng – Kraft – Xanh Chàm, 6 thẻ danh mục ngành nghề và số liệu cộng đồng trực tiếp.',
    highlights: [
      'Ảnh bìa GIF tràn viền hòa tan mép dưới vào nền giấy kem ấm #F7F2E8',
      'Nhịp màu Color Zoning (Sáng · Giấy Kraft · Xanh Chàm · Rêu Trầm) đồng bộ toàn trang',
      '6 thẻ ngành nghề đặc trưng kèm cụm số liệu cộng đồng cập nhật theo thời gian thực',
    ],
    techTags: ['Editorial UI', 'Color Zoning', 'Live Metrics'],
    icon: 'home',
    action: { type: 'navigate-app', tab: 'home', label: 'Mở trang' },
  },
  {
    id: 'bilingual-smart-search',
    order: 2,
    category: 'map-search',
    categoryTitle: 'Bản đồ & Tìm kiếm thông minh',
    title: 'Tìm kiếm thông minh song ngữ Việt – Anh',
    routeTag: '/ & /ban-do',
    description:
      'Tự động bỏ dấu tiếng Việt, lọc từ đệm, tách từ tự do và ánh xạ từ điển đồng nghĩa nghề thủ công cho cả tiếng Việt đời thường ("may áo", "bóp eo", "hở keo") lẫn tiếng Anh ("tailor", "shoe repair", "watch battery").',
    highlights: [
      'Chuẩn hóa chuỗi không dấu, loại bỏ stop-words và chấm điểm độ khớp đa trường',
      'Từ điển đồng nghĩa 2 chiều Việt – Anh cho lỗi hỏng và chuyên môn thợ',
      'Gợi ý kết quả tức thời không cần gõ chính xác tên tiệm hay địa chỉ',
    ],
    techTags: ['Bilingual NLP', 'Synonym Map', 'Fuzzy Rank'],
    icon: 'search',
    action: { type: 'navigate-app', tab: 'explore', label: 'Mở trang' },
  },
  {
    id: 'hcmc-168-locations',
    order: 3,
    category: 'map-search',
    categoryTitle: 'Bản đồ & Tìm kiếm thông minh',
    title: 'Danh mục 168 Phường / Xã / Đặc khu TP.HCM mới',
    routeTag: 'Toàn web',
    description:
      'Tích hợp trọn bộ 113 Phường, 54 Xã và 1 Đặc khu (Côn Đảo) vào bộ lọc LocationSelector gõ tìm không dấu; tự động đưa khu vực đang có góc thợ lên đầu kèm số đếm.',
    highlights: [
      'Phủ trọn 168 đơn vị hành chính cấp cơ sở TP.HCM mới trong một bộ chọn thống nhất',
      'Tự động xếp ưu tiên khu vực có hồ sơ thợ lên đầu kèm số lượng điểm hiện hữu',
      'Đồng bộ xuyên suốt từ Trang chủ, Bản đồ, Biểu mẫu cộng đồng đến Quản trị',
    ],
    techTags: ['LocationSelector', '168 Đơn vị', 'Không dấu'],
    icon: 'ward-grid',
    action: { type: 'navigate-app', tab: 'explore', label: 'Mở trang' },
  },
  {
    id: 'floating-interactive-map',
    order: 4,
    category: 'map-search',
    categoryTitle: 'Bản đồ & Tìm kiếm thông minh',
    title: 'Bản đồ thợ tương tác Floating Map UI',
    routeTag: '/ban-do',
    description:
      'Nền OpenStreetMap dịu mắt tràn toàn màn hình, thanh tìm kiếm & chip lọc nổi, ghim giọt nước kèm icon phân màu theo nghề, bảng kết quả nổi thu gọn được, thẻ xem nhanh, định vị GPS tính khoảng cách Haversine và Mobile Bottom Sheet.',
    highlights: [
      'Ghim giọt nước SVG phân màu theo ngành nghề kèm thẻ xem nhanh & chỉ đường OSRM',
      'Định vị GPS tính khoảng cách Haversine chính xác đến từng góc thợ quanh bạn',
      'Giao diện Floating UI trên Desktop và Mobile Bottom Sheet kéo trượt gọn mượt',
    ],
    techTags: ['Leaflet', 'OpenStreetMap', 'Haversine GPS'],
    icon: 'map',
    action: { type: 'navigate-app', tab: 'explore', label: 'Mở trang' },
  },
  {
    id: 'artisan-profile-comparator',
    order: 5,
    category: 'map-search',
    categoryTitle: 'Bản đồ & Tìm kiếm thông minh',
    title: 'Hồ sơ cô chú thợ & Công cụ So sánh giá',
    routeTag: '/tho/:id',
    description:
      'Hiển thị bảng giá tham khảo, câu chuyện nghề trên nền sổ tay Kraft, chỉ đường Google Maps, gọi điện nhanh, lưu thợ yêu thích, gửi lời khen, xác nhận "Tôi đã sửa xong", báo cáo trạng thái làm việc và Modal so sánh chi phí sửa đồ cũ so với mua mới.',
    highlights: [
      'Bảng giá minh bạch, sổ tay câu chuyện nghề, mã QR chia sẻ & gọi/chỉ đường 1 chạm',
      'Tương tác cộng đồng: lưu yêu thích, gửi lời khen, xác nhận đã sửa & báo cáo trạng thái',
      'Modal so sánh chi phí sửa đồ cũ với mua mới giúp nhìn rõ giá trị tiết kiệm và sống xanh',
    ],
    techTags: ['Clean URL', 'Price Compare', 'Community Trust'],
    icon: 'artisan-profile',
    action: { type: 'navigate-artisan-sample', label: 'Mở trang' },
  },

  // Nhóm 2 — Nội dung, Cộng đồng & Dự án
  {
    id: 'saigon-journal-news',
    order: 6,
    category: 'content-community',
    categoryTitle: 'Nội dung, Cộng đồng & Dự án',
    title: 'Bản tin tạp chí Sài Gòn Journal',
    routeTag: '/ban-tin',
    description:
      'Đầu trang Masthead Xanh Chàm Đêm phong cách tạp chí thời trang, lọc theo 4 chuyên mục (Chuyện nghề vỉa hè, Sống xanh & Tái chế, Mẹo giữ đồ bền, Báo chí & Cộng đồng), ô tìm kiếm kính mờ, Tin tiêu điểm và giao diện đọc bài chi tiết.',
    highlights: [
      'Masthead tạp chí nền Xanh Chàm Đêm #162442 kèm ô tìm kiếm kính mờ tinh gọn',
      'Lọc nhanh 4 chuyên mục biên tập, Tin tiêu điểm nổi bật và trang đọc bài chuẩn typography',
      'Liên kết trực tiếp từ bài viết sang hồ sơ hoặc vị trí cô chú thợ trên bản đồ',
    ],
    techTags: ['Editorial Journal', 'Supabase Articles', 'SEO Slug'],
    icon: 'news',
    action: { type: 'navigate-app', tab: 'news', label: 'Mở trang' },
  },
  {
    id: 'community-hub',
    order: 7,
    category: 'content-community',
    categoryTitle: 'Nội dung, Cộng đồng & Dự án',
    title: 'Không gian Cộng đồng & Đề xuất góc thợ',
    routeTag: '/cong-dong',
    description:
      'Đầu trang Masthead Xanh Rêu Trầm, biểu mẫu Đề xuất góc thợ mới / Đăng ký góc nghề tích hợp bộ chọn 168 đơn vị hành chính TP.HCM, tự động gửi dữ liệu về hàng chờ duyệt trong trang Quản trị.',
    highlights: [
      'Hai luồng đóng góp rõ ràng: người dân đề xuất góc thợ & cô chú tự đăng ký góc nghề',
      'Tích hợp LocationSelector 168 Phường/Xã/Đặc khu và kiểm tra dữ liệu đầu vào chặt chẽ',
      'Tự động đẩy bản ghi chờ duyệt về hàng đợi Quản trị để biên tập viên xác minh thực địa',
    ],
    techTags: ['Community Form', 'Pending Queue', 'Supabase'],
    icon: 'community',
    action: { type: 'navigate-app', tab: 'community', label: 'Mở trang' },
  },
  {
    id: 'about-team-who',
    order: 8,
    category: 'content-community',
    categoryTitle: 'Nội dung, Cộng đồng & Dự án',
    title: 'Trang Về dự án & Đội ngũ Team WHO',
    routeTag: '/ve-du-an',
    description:
      'Trình chiếu GIF giới thiệu riêng, khối Tuyên ngôn sứ mệnh nền Đất Nung Trầm và khu vực giới thiệu đội ngũ Team WHO 3 tầng kèm nhận diện sinh viên FTU2 trên nền giấy Kraft ấm.',
    highlights: [
      'Trình chiếu ảnh động GIF riêng biệt kèm thanh điều hướng nhanh 4 chương sticky',
      'Khối Tuyên ngôn sứ mệnh nền Đất Nung Trầm và lộ trình triển khai dự án rõ nét',
      'Sơ đồ Team WHO 3 tầng (Project Leader · 3 Trưởng ban · 5 Thành viên) kèm nhận diện FTU2',
    ],
    techTags: ['Storytelling', 'Team 3-Tier', 'FTU2 Brand'],
    icon: 'about',
    action: { type: 'navigate-app', tab: 'about', label: 'Mở trang' },
  },

  // Nhóm 3 — Tương tác & Đa phương tiện
  {
    id: 'avatar-studio-2d',
    order: 9,
    category: 'interactive-media',
    categoryTitle: 'Tương tác & Đa phương tiện',
    title: 'Xưởng nhân vật Chibi 2D — Góc Thợ Avatar',
    routeTag: '/avatar',
    description:
      'Gồm 8 phân khu (Tổng quan, Tùy chỉnh, Tủ đồ, 5 Bộ sưu tập, Bảng nhiệm vụ tích điểm GP, Chi tiết phần thưởng, Thành tích/Danh hiệu, Xuất ảnh PNG 1:1 & 9:16). Mascot Chibi 2D xếp 9 lớp có hiệu ứng bay nhẹ kèm bóng co giãn và khe assetUrl sẵn sàng gắn đồ họa vẽ tay.',
    highlights: [
      '8 phân khu gamification hoàn chỉnh: Tùy chỉnh, Tủ đồ, Bộ sưu tập, Nhiệm vụ GP & Xuất PNG',
      'Nhân vật Chibi 2D Lineless Flat Vector 9 lớp bay lơ lửng mượt 60fps không cần WebGL',
      'Đồng bộ hồ sơ qua bảng user_avatar_profiles và tự bật/tắt theo Feature Flag',
    ],
    techTags: ['SVG 9 lớp', 'Chibi 2D', 'PNG Export', 'GP Quests'],
    icon: 'avatar',
    dynamicStatus: 'avatar',
    action: { type: 'navigate-app', tab: 'avatar', label: 'Mở trang' },
  },
  {
    id: 'youtube-bg-music',
    order: 10,
    category: 'interactive-media',
    categoryTitle: 'Tương tác & Đa phương tiện',
    title: 'Trình phát nhạc nền tự đồng bộ YouTube Playlist',
    routeTag: 'Toàn web',
    description:
      'Nút đĩa nhạc nổi góc dưới phải (tự né cụm nút bản đồ và thanh CTA trên Mobile), popup điều khiển kiểu mini-player khi hover/chạm gồm 7 nút chức năng + thanh chỉnh âm lượng 0–100%, phát xuyên suốt khi chuyển trang, tự bỏ qua video bị chặn nhúng và tự tách sạch tên bài hát/nghệ sĩ (parseYoutubeTrack).',
    highlights: [
      'Tích hợp trực tiếp YouTube IFrame API không cần API Key, tự phát xuyên suốt mọi trang',
      'Mini-player nổi 7 nút điều khiển + thanh âm lượng 0–100% + Smart Offset né nút bản đồ',
      'Tự bỏ qua video lỗi nhúng và lọc sạch tiêu đề/nghệ sĩ bằng bộ tách parseYoutubeTrack',
    ],
    techTags: ['YouTube IFrame API', 'Smart Offset', 'parseYoutubeTrack'],
    icon: 'music',
    dynamicStatus: 'music',
    action: { type: 'music-control', label: 'Mở trang' },
  },

  // Nhóm 4 — Quản trị, Điều khiển & Hạ tầng
  {
    id: 'admin-rbac-panel',
    order: 11,
    category: 'admin-infra',
    categoryTitle: 'Quản trị, Điều khiển & Hạ tầng',
    title: 'Hệ thống Quản trị & Phân quyền',
    routeTag: '/quan-tri',
    description:
      'Phân tách quyền Super Admin và Cộng tác viên, hỗ trợ thêm/sửa/xóa hồ sơ cô chú thợ (kèm chọn 168 khu vực), quản lý bài viết Bản tin, duyệt đề xuất góc thợ và kiểm tra báo cáo trạng thái hoạt động.',
    highlights: [
      'Phân quyền rõ ràng giữa Super Admin và Cộng tác viên kèm nhật ký hoạt động (Audit Log)',
      'CRUD đầy đủ hồ sơ cô chú thợ, bài viết Bản tin, lưu bút cảm ơn và thẻ in QR cho tiệm',
      'Hỗ trợ nhập/xuất CSV, sao lưu/khôi phục JSON và cảnh báo hồ sơ quá 30 ngày chưa xác minh',
    ],
    techTags: ['RBAC', 'CSV / JSON', 'Audit Log'],
    icon: 'admin',
    action: { type: 'admin-overview', label: 'Mở Tổng quan' },
  },
  {
    id: 'live-feature-flags',
    order: 12,
    category: 'admin-infra',
    categoryTitle: 'Quản trị, Điều khiển & Hạ tầng',
    title: 'Bảng điều khiển Tính năng tức thời — Feature Flags',
    routeTag: 'Supabase · site_settings',
    description:
      'Cho phép Super Admin bật/tắt công khai Góc Thợ Avatar (tự động chuyển sang màn hình Sắp ra mắt + ổ khóa Header + chế độ Admin Preview) và thay đổi link Playlist YouTube, âm lượng mặc định, tên bài tùy chỉnh ngay trên web mà không cần sửa code hay deploy lại.',
    highlights: [
      'Công tắc Góc Thợ Avatar tức thời kèm màn hình Sắp ra mắt, ổ khóa Header & Admin Preview',
      'Cấu hình nóng link Playlist YouTube và âm lượng khởi đầu cho toàn bộ phiên truy cập mới',
      'Lưu tập trung trong bảng site_settings của Supabase và áp dụng ngay không cần build lại',
    ],
    techTags: ['Feature Flags', 'site_settings', 'Zero-Downtime'],
    icon: 'feature-flags',
    action: { type: 'admin-feature-flags', label: 'Chỉnh Feature Flags' },
  },
  {
    id: 'data-security-architecture',
    order: 13,
    category: 'admin-infra',
    categoryTitle: 'Quản trị, Điều khiển & Hạ tầng',
    title: 'Kiến trúc Dữ liệu, Bảo mật & Tối ưu hiển thị',
    routeTag: 'Hạ tầng',
    description:
      'Kết nối đồng bộ cơ sở dữ liệu Supabase (artisans, articles, user_avatar_profiles, site_settings...) kèm cơ chế dự phòng localStorage chống sập, định tuyến Clean URL (vercel.json), Soft Auth Wall mượt mà, hệ phân vùng màu Color Zoning và tối ưu Responsive trên cả Desktop lẫn Mobile.',
    highlights: [
      'Đồng bộ đa bảng Supabase kèm fallback cục bộ an toàn giúp web không trắng trang khi mất mạng',
      'Định tuyến SPA Clean URL qua vercel.json kết hợp Soft Auth Wall không cản trải nghiệm xem',
      'Thiết kế Responsive đồng bộ từ màn hình điện thoại đến desktop 60fps siêu nhẹ',
    ],
    techTags: ['Supabase', 'Vercel SPA', 'Soft Auth', 'Responsive'],
    icon: 'infrastructure',
    action: { type: 'admin-overview', label: 'Kiểm tra hệ thống' },
  },
] as const;

export interface ArchitecturePillar {
  label: string;
  stack: string;
  detail: string;
}

export const ARCHITECTURE_PILLARS: readonly ArchitecturePillar[] = [
  {
    label: 'Frontend',
    stack: 'React + TypeScript + Tailwind CSS',
    detail: 'SPA module hóa, design system The Neighborhood Craft & responsive mượt.',
  },
  {
    label: 'Bản đồ',
    stack: 'Leaflet + OpenStreetMap',
    detail: 'Floating Map UI, ghim SVG phân ngành, GPS Haversine & chỉ đường OSRM.',
  },
  {
    label: 'Backend & Lưu trữ',
    stack: 'Supabase PostgreSQL + RLS + Feature Flags',
    detail: 'Đồng bộ artisans, articles, user_avatar_profiles & site_settings thời gian thực.',
  },
  {
    label: 'Triển khai & Media',
    stack: 'Vercel SPA + YouTube IFrame API',
    detail: 'Clean URL rewrite (vercel.json), SVG 9 lớp & nhạc nền Playlist không cần API Key.',
  },
] as const;

export function formatSystemFeaturesPlainText(params: {
  totalArtisans: number;
  publishedArticles: number;
  isAvatarEnabled: boolean;
  bgMusicSettings: BgMusicSettings;
}): string {
  const { totalArtisans, publishedArticles, isAvatarEnabled, bgMusicSettings } =
    params;

  const avatarStatus = isAvatarEnabled
    ? 'Đang mở công khai'
    : 'Đang khóa · Sắp ra mắt';
  const musicStatus = bgMusicSettings.enabled
    ? bgMusicSettings.playlistId
      ? `Đang bật (Playlist: ${bgMusicSettings.playlistId}, âm lượng mặc định ${bgMusicSettings.defaultVolume}%)`
      : 'Đang bật (Chưa gắn Playlist ID)'
    : 'Đang tắt';

  const lines: string[] = [
    'GÓC THỢ QUANH TA — TỔNG QUAN & DANH SÁCH 13 TÍNH NĂNG HỆ THỐNG',
    '================================================================',
    `• Góc thợ trên bản đồ: ${totalArtisans} hồ sơ (phủ danh mục 168 Phường/Xã/Đặc khu TP.HCM)`,
    `• Bản tin cộng đồng: ${publishedArticles} bài viết đã xuất bản`,
    `• Góc Thợ Avatar (/avatar): ${avatarStatus}`,
    `• Nhạc nền YouTube: ${musicStatus}`,
    '',
  ];

  const groupOrder: FeatureGroupId[] = [
    'map-search',
    'content-community',
    'interactive-media',
    'admin-infra',
  ];

  for (const groupId of groupOrder) {
    const meta = FEATURE_GROUP_META[groupId];
    lines.push(`${meta.code} — ${meta.title.toUpperCase()}`);
    const items = SYSTEM_FEATURES.filter((f) => f.category === groupId);
    for (const item of items) {
      let statusNote = 'Đang hoạt động';
      if (item.dynamicStatus === 'avatar') statusNote = avatarStatus;
      if (item.dynamicStatus === 'music') statusNote = musicStatus;
      lines.push(
        `${item.order}. ${item.title} [${item.routeTag}] — (${statusNote})`
      );
      lines.push(`   ${item.description}`);
      for (const bullet of item.highlights) {
        lines.push(`   - ${bullet}`);
      }
    }
    lines.push('');
  }

  lines.push('KIẾN TRÚC KỸ THUẬT:');
  for (const pillar of ARCHITECTURE_PILLARS) {
    lines.push(`• ${pillar.label}: ${pillar.stack}`);
  }

  return lines.join('\n');
}
