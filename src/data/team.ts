export type TeamDepartment =
  | 'Nội dung - Phát triển'
  | 'Truyền thông Chiến lược'
  | 'Nhân sự - Vận hành';

export type TeamMemberTier = 'pl' | 'leader' | 'member';

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  tier: TeamMemberTier;
  role: string;
  departments: TeamDepartment[];
  /** Nhãn tên ban hiển thị đầy đủ (dùng cho Project Leader & Trưởng ban) */
  departmentDisplayLabel?: string;
  quote: string;
  facebookUrl: string;
  /** Đường dẫn ảnh chân dung; tự động fallback sang nền pastel chữ cái nếu chưa có file ảnh */
  avatarUrl?: string;
  /** Lớp Tailwind căn khung ảnh chân dung trong thẻ vuông (mặc định object-top) */
  avatarPosition?: string;
  accentTone: 'forest' | 'terracotta' | 'stone';
}

export const GTQT_LOGO_SRC = '/assets/aistudio/Avatar_43e0d175.png';

export const GTQT_COVER_SRC = '/assets/aistudio/cover-gtqt_85c1f3c4.gif';

export const FTU_LOGO_SRC = '/assets/aistudio/FTU_logo_2020.svg_da31367b.png';

export const TEAM_WHO_PHOTO_SRC =
  '/assets/aistudio/1795609449385_6329416613398058595_g4896312124801558342_6d307affad66bf5bdfb21abb15a34ca3_49b15997.jpg';

export const PROJECT_CONTACT_EMAIL = 'gocnhoquanhta.hcmc.ftu@gmail.com';

export const TEAM_DEPARTMENTS: readonly TeamDepartment[] = [
  'Nội dung - Phát triển',
  'Truyền thông Chiến lược',
  'Nhân sự - Vận hành',
] as const;

export const TEAM_WHO_MEMBERS: TeamMember[] = [
  // Tầng 1 — Project Leader
  {
    id: 'tran-diem-quynh',
    name: 'Trần Diễm Quỳnh',
    initials: 'DQ',
    tier: 'pl',
    role: 'Project Leader',
    departments: ['Truyền thông Chiến lược'],
    departmentDisplayLabel: 'Ban Truyền thông Chiến lược Dự án',
    quote:
      'Chưa chắc thay đổi được cả thành phố, nhưng có thể thay đổi một ngày của một người.',
    facebookUrl: 'https://www.facebook.com/diemquynhdomy',
    avatarUrl: '/assets/aistudio/Di_m_Qu_nh_5975bb83.jpg',
    avatarPosition: 'object-top',
    accentTone: 'forest',
  },
  // Tầng 2 — 3 Trưởng ban
  {
    id: 'bui-gia-minh',
    name: 'Bùi Gia Minh',
    initials: 'GM',
    tier: 'leader',
    role: 'Trưởng ban',
    departments: ['Nội dung - Phát triển'],
    departmentDisplayLabel: 'Ban Nội dung - Phát triển dự án',
    quote:
      'Đừng buồn, dù có buồn thì công việc cũng không bao giờ xong đâu.',
    facebookUrl: 'https://facebook.com/williamgiaminhh',
    avatarUrl: '/assets/aistudio/minh_2a239f32.jpg',
    avatarPosition: 'object-top',
    accentTone: 'forest',
  },
  {
    id: 'le-nguyen-tam-nhu',
    name: 'Lê Nguyễn Tâm Như',
    initials: 'TN',
    tier: 'leader',
    role: 'Trưởng ban',
    departments: ['Truyền thông Chiến lược'],
    departmentDisplayLabel: 'Ban Truyền thông Chiến lược Dự án',
    quote:
      'Ta sống bằng thứ ta gom góp được, nhưng ta tạo ra cuộc đời bằng thứ ta cho đi.',
    facebookUrl: 'https://www.facebook.com/le.ntnhu.5',
    avatarUrl: '/assets/aistudio/T_m_Nh__3f55f018.jpg',
    avatarPosition: 'object-[50%_22%]',
    accentTone: 'terracotta',
  },
  {
    id: 'le-dang-khang',
    name: 'Lê Đăng Khang',
    initials: 'ĐK',
    tier: 'leader',
    role: 'Trưởng ban',
    departments: ['Nhân sự - Vận hành'],
    departmentDisplayLabel: 'Ban Nhân sự - Vận hành Dự án',
    quote:
      'Một góc thân thuộc cho sinh viên, một góc bình yên cho người thợ.',
    facebookUrl: 'https://www.facebook.com/angkhangle.2024',
    avatarUrl: '/assets/aistudio/__ng_Khang_55b8ce0a.jpg',
    avatarPosition: 'object-top',
    accentTone: 'stone',
  },
  // Tầng 3 — 5 Thành viên
  {
    id: 'duong-duy-khanh',
    name: 'Dương Duy Khánh',
    initials: 'DK',
    tier: 'member',
    role: 'Thành viên',
    departments: ['Nội dung - Phát triển', 'Nhân sự - Vận hành'],
    quote:
      'Làm việc tận tình - sáng tạo hết mình - hỗ trợ nhiệt tình Yarssss',
    facebookUrl: 'https://www.facebook.com/share/199YNDG2My/',
    avatarUrl: '/assets/aistudio/Duy_Kh_nh_5094ee19.jpg',
    avatarPosition: 'object-top',
    accentTone: 'stone',
  },
  {
    id: 'chau-quoc-anh',
    name: 'Châu Quốc Anh',
    initials: 'QA',
    tier: 'member',
    role: 'Thành viên',
    departments: ['Nội dung - Phát triển', 'Truyền thông Chiến lược'],
    quote:
      'Mượn chút nắng hong cho mắt thêm trong, mượn chút tử tế hong cho đời thêm ấm.',
    facebookUrl: 'https://www.facebook.com/woukank/',
    avatarUrl: '/assets/aistudio/Qu_c_Anh_fd85c318.jpg',
    avatarPosition: 'object-[50%_38%]',
    accentTone: 'forest',
  },
  {
    id: 'tran-ngoc-ha',
    name: 'Trần Ngọc Hà',
    initials: 'NH',
    tier: 'member',
    role: 'Thành viên',
    departments: ['Nội dung - Phát triển', 'Nhân sự - Vận hành'],
    quote:
      'Mình tin rằng một cộng đồng bền vững được xây dựng từ những kết nối hữu ích, nơi mỗi người đều có thể tìm thấy sự hỗ trợ ngay trong khu phố của mình.',
    facebookUrl:
      'https://www.facebook.com/share/1SebJmGbPv/?mibextid=wwXIfr',
    avatarUrl: '/assets/aistudio/Ng_c_H__dcf8a82a.jpg',
    avatarPosition: 'object-top',
    accentTone: 'terracotta',
  },
  {
    id: 'tran-thanh-nhan',
    name: 'Trần Thành Nhân',
    initials: 'TN',
    tier: 'member',
    role: 'Thành viên',
    departments: ['Nhân sự - Vận hành'],
    quote: 'Con thuyền chỉ đánh cá khi có cá',
    facebookUrl: 'https://www.facebook.com/nath.nh135/',
    avatarUrl: '/assets/aistudio/Th_nh_Nh_n_4024febd.jpg',
    avatarPosition: 'object-[50%_28%]',
    accentTone: 'forest',
  },
  {
    id: 'trinh-dang-linh',
    name: 'Trịnh Đăng Linh',
    initials: 'ĐL',
    tier: 'member',
    role: 'Thành viên',
    departments: ['Truyền thông Chiến lược'],
    quote:
      'Mỗi người thợ đều có một câu chuyện đáng được lắng nghe, và mỗi nghề thủ công đều xứng đáng được biết đến.',
    facebookUrl:
      'https://www.facebook.com/share/1DX95GPpYY/?mibextid=wwXIfr',
    avatarUrl:
      '/assets/aistudio/1796625882996_1040827868218812612_1040827868218812612_999748dce36dd7bb33807f5fcf1d8a84_9d3165b0.jpg',
    avatarPosition: 'object-[50%_18%]',
    accentTone: 'terracotta',
  },
];
