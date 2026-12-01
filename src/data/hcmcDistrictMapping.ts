import type { Artisan } from '../types/artisan';
import { HCMC_ADMINISTRATIVE_UNITS } from './hcmcLocations';

export interface LegacyDistrictMeta {
  /** Tên Quận/Huyện quen thuộc hiển thị trên bộ lọc */
  name: string;
  /** Nhóm khu vực để sắp xếp gọn gàng */
  group: 'Nội thành' | 'TP. Thủ Đức' | 'Ngoại thành & Mở rộng';
  /** Các từ viết tắt / tên gõ tắt không dấu phổ biến */
  aliases: string[];
  /** Danh sách các Phường / Xã / Đặc khu chuẩn (trong bộ 168 đơn vị) thuộc khu vực này */
  units: string[];
  /** Các tuyến xe buýt sinh viên tham khảo chạy qua khu vực */
  defaultBusRoutes: string;
  /** Ghi chú ngắn gọn khu vực buýt */
  busAreaHint: string;
}

export const HCMC_LEGACY_DISTRICTS: LegacyDistrictMeta[] = [
  {
    name: 'Bình Thạnh',
    group: 'Nội thành',
    aliases: ['binh thanh', 'q binh thanh', 'quan binh thanh', 'bt', 'hang xanh', 'd2', 'nguyen gia tri', 'ftu2', 'hutech'],
    units: [
      'Phường Gia Định',
      'Phường Bình Thạnh',
      'Phường Bình Lợi Trung',
      'Phường Thạnh Mỹ Tây',
      'Phường Bình Quới',
    ],
    defaultBusRoutes: 'Tuyến 08, 14, 19, 24, 45, 55, 104',
    busAreaHint: 'Khu vực Hàng Xanh · Điện Biên Phủ · D2 (FTU2 / HUTECH)',
  },
  {
    name: 'Quận 1',
    group: 'Nội thành',
    aliases: ['quan 1', 'q1', 'q 1', 'ben thanh', 'sai gon', 'tan dinh', 'da kao', 'pasteur'],
    units: [
      'Phường Sài Gòn',
      'Phường Tân Định',
      'Phường Bến Thành',
      'Phường Cầu Ông Lãnh',
    ],
    defaultBusRoutes: 'Tuyến 01, 03, 04, 18, 19, 36, 45, 52',
    busAreaHint: 'Trung tâm Bến Thành · Nguyễn Thị Minh Khai · Pasteur',
  },
  {
    name: 'Quận 3',
    group: 'Nội thành',
    aliases: ['quan 3', 'q3', 'q 3', 'vo van tan', 'xuan hoa', 'ban co', 'nhieu loc', 'le van sy'],
    units: [
      'Phường Bàn Cờ',
      'Phường Xuân Hòa',
      'Phường Nhiêu Lộc',
    ],
    defaultBusRoutes: 'Tuyến 04, 05, 13, 14, 28, 30, 54, 150',
    busAreaHint: 'Trục Võ Văn Tần · Cách Mạng Tháng Tám · Lê Văn Sỹ',
  },
  {
    name: 'Quận 4',
    group: 'Nội thành',
    aliases: ['quan 4', 'q4', 'q 4', 'khanh hoi', 'xom chieu', 'vinh hoi'],
    units: [
      'Phường Xóm Chiếu',
      'Phường Khánh Hội',
      'Phường Vĩnh Hội',
    ],
    defaultBusRoutes: 'Tuyến 20, 31, 34, 46, 102',
    busAreaHint: 'Trục Hoàng Diệu · Nguyễn Tất Thành · Khánh Hội',
  },
  {
    name: 'Quận 5',
    group: 'Nội thành',
    aliases: ['quan 5', 'q5', 'q 5', 'cho lon', 'an dong', 'cho quan'],
    units: [
      'Phường Chợ Quán',
      'Phường An Đông',
      'Phường Chợ Lớn',
    ],
    defaultBusRoutes: 'Tuyến 01, 06, 08, 11, 45, 56, 139',
    busAreaHint: 'Khu vực An Đông · Nguyễn Văn Cừ · Trần Hưng Đạo',
  },
  {
    name: 'Quận 6',
    group: 'Nội thành',
    aliases: ['quan 6', 'q6', 'q 6', 'binh tay', 'phu lam', 'binh tien', 'binh phu'],
    units: [
      'Phường Bình Tây',
      'Phường Bình Tiên',
      'Phường Bình Phú',
      'Phường Phú Lâm',
    ],
    defaultBusRoutes: 'Tuyến 09, 10, 14, 25, 61, 81',
    busAreaHint: 'Khu vực Chợ Bình Tây · Hậu Giang · Kinh Dương Vương',
  },
  {
    name: 'Quận 7',
    group: 'Nội thành',
    aliases: ['quan 7', 'q7', 'q 7', 'phu my hung', 'tan thuan', 'tan hung', 'tan my', 'phu thuan'],
    units: [
      'Phường Tân Thuận',
      'Phường Phú Thuận',
      'Phường Tân Mỹ',
      'Phường Tân Hưng',
    ],
    defaultBusRoutes: 'Tuyến 20, 34, 68, 72, 102, 139',
    busAreaHint: 'Trục Nguyễn Thị Thập · Nguyễn Văn Linh · Huỳnh Tấn Phát',
  },
  {
    name: 'Quận 8',
    group: 'Nội thành',
    aliases: ['quan 8', 'q8', 'q 8', 'chanh hung', 'phu dinh', 'binh dong'],
    units: [
      'Phường Chánh Hưng',
      'Phường Phú Định',
      'Phường Bình Đông',
    ],
    defaultBusRoutes: 'Tuyến 22, 46, 47, 59, 62',
    busAreaHint: 'Khu vực Phạm Thế Hiển · Tạ Quang Bửu · Cầu Chữ Y',
  },
  {
    name: 'Quận 10',
    group: 'Nội thành',
    aliases: ['quan 10', 'q10', 'q 10', 'dien hong', 'vuon lai', 'hoa hung', 'su van hanh'],
    units: [
      'Phường Diên Hồng',
      'Phường Vườn Lài',
      'Phường Hòa Hưng',
    ],
    defaultBusRoutes: 'Tuyến 07, 08, 10, 14, 27, 69, 91',
    busAreaHint: 'Trục 3 Tháng 2 · Sư Vạn Hạnh · Lý Thường Kiệt',
  },
  {
    name: 'Quận 11',
    group: 'Nội thành',
    aliases: ['quan 11', 'q11', 'q 11', 'minh phung', 'binh thoi', 'hoa binh', 'phu tho', 'dam sen'],
    units: [
      'Phường Minh Phụng',
      'Phường Bình Thới',
      'Phường Hòa Bình',
      'Phường Phú Thọ',
    ],
    defaultBusRoutes: 'Tuyến 11, 23, 38, 64, 145',
    busAreaHint: 'Khu vực Lạc Long Quân · Hòa Bình · Đầm Sen',
  },
  {
    name: 'Quận 12',
    group: 'Nội thành',
    aliases: ['quan 12', 'q12', 'q 12', 'dong hung thuan', 'trung my tay', 'tan thoi hiep', 'thoi an', 'an phu dong'],
    units: [
      'Phường Đông Hưng Thuận',
      'Phường Trung Mỹ Tây',
      'Phường Tân Thới Hiệp',
      'Phường Thới An',
      'Phường An Phú Đông',
    ],
    defaultBusRoutes: 'Tuyến 03, 18, 24, 33, 60-1, 145',
    busAreaHint: 'Trục Quang Trung · Quốc lộ 1A · Tô Ký',
  },
  {
    name: 'Phú Nhuận',
    group: 'Nội thành',
    aliases: ['phu nhuan', 'q phu nhuan', 'quan phu nhuan', 'pn', 'phan xich long', 'cau kieu', 'duc nhuan'],
    units: [
      'Phường Đức Nhuận',
      'Phường Cầu Kiệu',
      'Phường Phú Nhuận',
    ],
    defaultBusRoutes: 'Tuyến 04, 08, 55, 104, 152',
    busAreaHint: 'Khu vực Phan Đăng Lưu · Phan Xích Long · Nguyễn Văn Trỗi',
  },
  {
    name: 'Gò Vấp',
    group: 'Nội thành',
    aliases: ['go vap', 'q go vap', 'quan go vap', 'gv', 'hanh thong', 'an nhon', 'thong tay hoi', 'an hoi'],
    units: [
      'Phường Hạnh Thông',
      'Phường An Nhơn',
      'Phường Gò Vấp',
      'Phường An Hội Đông',
      'Phường Thông Tây Hội',
      'Phường An Hội Tây',
    ],
    defaultBusRoutes: 'Tuyến 03, 07, 18, 24, 36, 55, 59, 148',
    busAreaHint: 'Trục Quang Trung · Nguyễn Oanh · Phan Văn Trị',
  },
  {
    name: 'Tân Bình',
    group: 'Nội thành',
    aliases: ['tan binh', 'q tan binh', 'quan tan binh', 'tb', 'tan son nhat', 'bay hien', 'tan son hoa'],
    units: [
      'Phường Tân Sơn Hòa',
      'Phường Tân Sơn Nhất',
      'Phường Tân Hòa',
      'Phường Bảy Hiền',
      'Phường Tân Bình',
      'Phường Tân Sơn',
    ],
    defaultBusRoutes: 'Tuyến 04, 08, 13, 30, 63-1, 65, 103, 152',
    busAreaHint: 'Trục Cộng Hòa · Hoàng Văn Thụ · Lạc Long Quân',
  },
  {
    name: 'Tân Phú',
    group: 'Nội thành',
    aliases: ['tan phu', 'q tan phu', 'quan tan phu', 'tp', 'tay thanh', 'tan son nhi', 'phu tho hoa', 'phu thanh'],
    units: [
      'Phường Tây Thạnh',
      'Phường Tân Sơn Nhì',
      'Phường Phú Thọ Hòa',
      'Phường Tân Phú',
      'Phường Phú Thạnh',
    ],
    defaultBusRoutes: 'Tuyến 16, 23, 27, 30, 41, 69',
    busAreaHint: 'Trục Tân Kỳ Tân Quý · Lũy Bán Bích · Trường Chinh',
  },
  {
    name: 'Bình Tân',
    group: 'Nội thành',
    aliases: ['binh tan', 'q binh tan', 'quan binh tan', 'an lac', 'tan tao', 'binh tri dong', 'binh hung hoa'],
    units: [
      'Phường An Lạc',
      'Phường Bình Tân',
      'Phường Tân Tạo',
      'Phường Bình Trị Đông',
      'Phường Bình Hưng Hòa',
    ],
    defaultBusRoutes: 'Tuyến 09, 10, 14, 39, 61, 81, 139',
    busAreaHint: 'Trục Kinh Dương Vương · Tên Lửa · Bến xe Miền Tây',
  },
  {
    name: 'TP. Thủ Đức',
    group: 'TP. Thủ Đức',
    aliases: [
      'thu duc',
      'tp thu duc',
      'thanh pho thu duc',
      'quan 2',
      'q2',
      'quan 9',
      'q9',
      'linh xuan',
      'lang dai hoc',
      'thao dien',
      'an khanh',
      'hiep binh',
      'tam binh',
      'tang nhon phu',
      'phuoc long',
      'cat lai',
    ],
    units: [
      'Phường Hiệp Bình',
      'Phường Thủ Đức',
      'Phường Tam Bình',
      'Phường Linh Xuân',
      'Phường Tăng Nhơn Phú',
      'Phường Long Bình',
      'Phường Long Phước',
      'Phường Long Trường',
      'Phường Cát Lái',
      'Phường Bình Trưng',
      'Phường Phước Long',
      'Phường An Khánh',
    ],
    defaultBusRoutes: 'Tuyến 06, 08, 10, 19, 30, 33, 52, 53, 56, 99, 104, 150',
    busAreaHint: 'Khu vực Võ Văn Ngân · Làng Đại học · Xa lộ Hà Nội',
  },
  {
    name: 'Bình Chánh',
    group: 'Ngoại thành & Mở rộng',
    aliases: ['binh chanh', 'huyen binh chanh', 'vinh loc', 'tan nhut', 'binh loi', 'hung long', 'binh hung'],
    units: [
      'Xã Vĩnh Lộc',
      'Xã Tân Vĩnh Lộc',
      'Xã Bình Lợi',
      'Xã Tân Nhựt',
      'Xã Bình Chánh',
      'Xã Hưng Long',
      'Xã Bình Hưng',
    ],
    defaultBusRoutes: 'Tuyến 09, 22, 47, 81, 102',
    busAreaHint: 'Trục Quốc lộ 1A · Nguyễn Văn Linh · Quốc lộ 50',
  },
  {
    name: 'Hóc Môn',
    group: 'Ngoại thành & Mở rộng',
    aliases: ['hoc mon', 'huyen hoc mon', 'ba diem', 'dong thanh', 'xuan thoi son'],
    units: [
      'Xã Đông Thạnh',
      'Xã Hóc Môn',
      'Xã Xuân Thới Sơn',
      'Xã Bà Điểm',
    ],
    defaultBusRoutes: 'Tuyến 04, 13, 24, 74, 122',
    busAreaHint: 'Trục Quốc lộ 22 · Phan Văn Hớn · Tô Ký',
  },
  {
    name: 'Củ Chi',
    group: 'Ngoại thành & Mở rộng',
    aliases: ['cu chi', 'huyen cu chi', 'tan an hoi', 'thai my', 'an nhon tay', 'nhuan duc', 'phu hoa dong', 'binh my'],
    units: [
      'Xã Củ Chi',
      'Xã Tân An Hội',
      'Xã Thái Mỹ',
      'Xã An Nhơn Tây',
      'Xã Nhuận Đức',
      'Xã Phú Hòa Đông',
      'Xã Bình Mỹ',
    ],
    defaultBusRoutes: 'Tuyến 13, 74, 79, 94, 126',
    busAreaHint: 'Trục Quốc lộ 22 · Tỉnh lộ 8 · Bến xe Củ Chi',
  },
  {
    name: 'Nhà Bè',
    group: 'Ngoại thành & Mở rộng',
    aliases: ['nha be', 'huyen nha be', 'hiep phuoc'],
    units: ['Xã Nhà Bè', 'Xã Hiệp Phước'],
    defaultBusRoutes: 'Tuyến 20, 34, 72, 110',
    busAreaHint: 'Trục Huỳnh Tấn Phát · Nguyễn Hữu Thọ · Lê Văn Lương',
  },
  {
    name: 'Cần Giờ',
    group: 'Ngoại thành & Mở rộng',
    aliases: ['can gio', 'huyen can gio', 'binh khanh', 'an thoi dong', 'thanh an'],
    units: ['Xã Bình Khánh', 'Xã An Thới Đông', 'Xã Cần Giờ', 'Xã Thạnh An'],
    defaultBusRoutes: 'Tuyến 75, 90, 127, 128',
    busAreaHint: 'Trục Rừng Sác · Phà Bình Khánh · Thị trấn Cần Thạnh',
  },
  {
    name: 'Bình Dương & Bà Rịa - Vũng Tàu (Mở rộng)',
    group: 'Ngoại thành & Mở rộng',
    aliases: ['di an', 'thuan an', 'thu dau mot', 'ben cat', 'tan uyen', 'vung tau', 'ba ria', 'con dao', 'phu my'],
    units: [
      'Phường Dĩ An',
      'Phường Đông Hòa',
      'Phường Tân Đông Hiệp',
      'Phường Thuận An',
      'Phường Thuận Giao',
      'Phường Bình Hòa',
      'Phường Lái Thiêu',
      'Phường An Phú',
      'Phường Thủ Dầu Một',
      'Phường Phú Lợi',
      'Phường Chánh Hiệp',
      'Phường Bình Dương',
      'Phường Hòa Lợi',
      'Phường Thới Hòa',
      'Phường Bến Cát',
      'Phường Chánh Phú Hòa',
      'Phường Tây Nam',
      'Phường Long Nguyên',
      'Phường Phú An',
      'Phường Tân Uyên',
      'Phường Tân Hiệp',
      'Phường Tân Khánh',
      'Phường Vĩnh Tân',
      'Phường Bình Cơ',
      'Phường Vũng Tàu',
      'Phường Tam Thắng',
      'Phường Rạch Dừa',
      'Phường Phước Thắng',
      'Phường Bà Rịa',
      'Phường Long Hương',
      'Phường Tam Long',
      'Phường Phú Mỹ',
      'Phường Tân Thành',
      'Phường Tân Phước',
      'Phường Tân Hải',
      'Đặc khu Côn Đảo',
    ],
    defaultBusRoutes: 'Tuyến 08, 33, 61-1, 61-3, 61-8, 72-1',
    busAreaHint: 'Kết nối Dĩ An · Thuận An · Thủ Dầu Một · Vũng Tàu',
  },
];

function normalizeKey(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const UNIT_TO_LEGACY_DISTRICT = new Map<string, LegacyDistrictMeta>();
const LEGACY_BY_NAME = new Map<string, LegacyDistrictMeta>();

for (const meta of HCMC_LEGACY_DISTRICTS) {
  LEGACY_BY_NAME.set(normalizeKey(meta.name), meta);
  for (const alias of meta.aliases) {
    if (!LEGACY_BY_NAME.has(alias)) {
      LEGACY_BY_NAME.set(alias, meta);
    }
  }
  for (const unit of meta.units) {
    UNIT_TO_LEGACY_DISTRICT.set(normalizeKey(unit), meta);
  }
}

export const LEGACY_DISTRICT_NAMES: string[] = HCMC_LEGACY_DISTRICTS.map((d) => d.name);

/**
 * Tra cứu tên Quận/Huyện quen thuộc tương ứng với 1 Phường/Xã/Đặc khu (hoặc chuỗi quận cũ).
 */
export function getLegacyDistrictForUnit(unitOrDistrict: string | undefined): string {
  if (!unitOrDistrict) return '';
  const norm = normalizeKey(unitOrDistrict);
  if (!norm) return '';

  const byUnit = UNIT_TO_LEGACY_DISTRICT.get(norm);
  if (byUnit) return byUnit.name;

  const byName = LEGACY_BY_NAME.get(norm);
  if (byName) return byName.name;

  // Khớp trường hợp chỉ gõ tên phường không có tiền tố (VD: "Thạnh Mỹ Tây")
  const withPhuong = UNIT_TO_LEGACY_DISTRICT.get(`phuong ${norm}`);
  if (withPhuong) return withPhuong.name;

  const withXa = UNIT_TO_LEGACY_DISTRICT.get(`xa ${norm}`);
  if (withXa) return withXa.name;

  return '';
}

/**
 * Lấy danh sách các Phường/Xã chuẩn thuộc 1 Quận/Huyện đã chọn.
 * Nếu chọn 'Tất cả' hoặc không khớp, trả về toàn bộ 168 đơn vị.
 */
export function getUnitsForLegacyDistrict(legacyDistrict: string): string[] {
  if (!legacyDistrict || legacyDistrict === 'Tất cả') {
    return HCMC_ADMINISTRATIVE_UNITS;
  }
  const meta = LEGACY_BY_NAME.get(normalizeKey(legacyDistrict));
  if (!meta) return HCMC_ADMINISTRATIVE_UNITS;
  return meta.units;
}

/**
 * Kiểm tra 1 góc thợ có thuộc Quận/Huyện quen thuộc đang lọc hay không
 * (hỗ trợ cả cột legacyDistrict, cột district 168 phường/xã mới, và dữ liệu cũ).
 */
export function artisanMatchesLegacyDistrict(
  artisan: Pick<Artisan, 'district' | 'legacyDistrict' | 'addressLandmark'>,
  legacyDistrict: string
): boolean {
  if (!legacyDistrict || legacyDistrict === 'Tất cả') return true;
  const meta = LEGACY_BY_NAME.get(normalizeKey(legacyDistrict));
  if (!meta) {
    return normalizeKey(artisan.district).includes(normalizeKey(legacyDistrict));
  }

  // 1. Khớp trực tiếp trường legacyDistrict (nếu đã gán)
  if (artisan.legacyDistrict && normalizeKey(artisan.legacyDistrict) === normalizeKey(meta.name)) {
    return true;
  }

  // 2. Khớp theo tên quận cũ lưu trực tiếp trong artisan.district
  const districtNorm = normalizeKey(artisan.district);
  if (districtNorm === normalizeKey(meta.name)) return true;

  // 3. Khớp theo danh sách Phường/Xã chuẩn thuộc quận này
  if (meta.units.some((u) => normalizeKey(u) === districtNorm)) {
    return true;
  }

  // 4. Fallback suy luận ngược từ unit
  const inferred = getLegacyDistrictForUnit(artisan.district);
  if (inferred && normalizeKey(inferred) === normalizeKey(meta.name)) {
    return true;
  }

  // 5. Fallback kiểm tra tên quận xuất hiện rõ trong địa chỉ mốc
  const addrNorm = normalizeKey(artisan.addressLandmark);
  if (addrNorm.includes(normalizeKey(meta.name))) {
    return true;
  }

  return false;
}

/**
 * Xác định 1 Quận/Huyện đại diện duy nhất của một góc thợ để thống kê số lượng chính xác (tránh đếm trùng).
 */
export function getPrimaryLegacyDistrictForArtisan(
  artisan: Pick<Artisan, 'district' | 'legacyDistrict' | 'addressLandmark'>
): string {
  if (artisan.legacyDistrict) {
    const byExplicit = LEGACY_BY_NAME.get(normalizeKey(artisan.legacyDistrict));
    if (byExplicit) return byExplicit.name;
  }

  const byDistrictField = getLegacyDistrictForUnit(artisan.district);
  if (byDistrictField) return byDistrictField;

  for (const meta of HCMC_LEGACY_DISTRICTS) {
    if (artisanMatchesLegacyDistrict(artisan, meta.name)) {
      return meta.name;
    }
  }

  return '';
}

export interface LegacyDistrictCountItem {
  name: string;
  count: number;
  meta: LegacyDistrictMeta;
}

/**
 * Quét danh sách góc thợ đang hoạt động để tính số lượng thợ theo từng Quận/Huyện.
 * Chỉ trả về các Quận/Huyện có ít nhất 1 góc thợ (count > 0), sắp xếp giảm dần theo số thợ.
 */
export function getActiveLegacyDistrictCounts(
  artisans: ReadonlyArray<Pick<Artisan, 'district' | 'legacyDistrict' | 'addressLandmark'>>
): LegacyDistrictCountItem[] {
  const counts = new Map<string, number>();

  for (const artisan of artisans) {
    const primaryName = getPrimaryLegacyDistrictForArtisan(artisan);
    if (!primaryName) continue;
    counts.set(primaryName, (counts.get(primaryName) ?? 0) + 1);
  }

  const activeItems: LegacyDistrictCountItem[] = [];
  for (const meta of HCMC_LEGACY_DISTRICTS) {
    const count = counts.get(meta.name) ?? 0;
    if (count > 0) {
      activeItems.push({ name: meta.name, count, meta });
    }
  }

  return activeItems.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name, 'vi');
  });
}

export interface DetectedLocationIntent {
  legacyDistrictName?: string;
  matchedUnit?: string;
  matchedPhrase: string;
}

/**
 * Nhận diện khu vực (Quận/Huyện quen thuộc hoặc 1 trong 168 Phường/Xã) nằm bên trong câu truy vấn tự nhiên.
 * Ví dụ: "sửa xe bình thạnh" -> { legacyDistrictName: "Bình Thạnh", matchedPhrase: "binh thanh" }
 */
export function detectLocationIntentInQuery(normalizedQuery: string): DetectedLocationIntent | null {
  const padded = ` ${normalizedQuery} `;

  // Ưu tiên khớp theo các alias dài nhất trước (tránh "q1" khớp nhầm "q10")
  const allDistrictMatches: Array<{ phrase: string; meta: LegacyDistrictMeta }> = [];
  for (const meta of HCMC_LEGACY_DISTRICTS) {
    const nameNorm = normalizeKey(meta.name);
    if (nameNorm && padded.includes(` ${nameNorm} `)) {
      allDistrictMatches.push({ phrase: nameNorm, meta });
    }
    for (const alias of meta.aliases) {
      if (alias.length >= 2 && padded.includes(` ${alias} `)) {
        allDistrictMatches.push({ phrase: alias, meta });
      }
    }
  }

  // Kiểm tra thêm tên 168 phường/xã (cả dạng có & không có tiền tố phường/xã)
  let bestUnitMatch: { phrase: string; unit: string } | null = null;
  for (const unit of HCMC_ADMINISTRATIVE_UNITS) {
    const fullNorm = normalizeKey(unit);
    const stripped = fullNorm.replace(/^(?:phuong|xa|dac khu)\s+/, '');
    if (fullNorm.length >= 5 && padded.includes(` ${fullNorm} `)) {
      if (!bestUnitMatch || fullNorm.length > bestUnitMatch.phrase.length) {
        bestUnitMatch = { phrase: fullNorm, unit };
      }
    } else if (stripped.length >= 5 && padded.includes(` ${stripped} `)) {
      if (!bestUnitMatch || stripped.length > bestUnitMatch.phrase.length) {
        bestUnitMatch = { phrase: stripped, unit };
      }
    }
  }

  allDistrictMatches.sort((a, b) => b.phrase.length - a.phrase.length);
  const topDistrict = allDistrictMatches[0];

  if (bestUnitMatch && (!topDistrict || bestUnitMatch.phrase.length >= topDistrict.phrase.length)) {
    return {
      matchedUnit: bestUnitMatch.unit,
      legacyDistrictName: getLegacyDistrictForUnit(bestUnitMatch.unit) || undefined,
      matchedPhrase: bestUnitMatch.phrase,
    };
  }

  if (topDistrict) {
    return {
      legacyDistrictName: topDistrict.meta.name,
      matchedPhrase: topDistrict.phrase,
    };
  }

  return null;
}

/**
 * Lấy gợi ý tuyến xe buýt cho 1 góc thợ:
 * - Ưu tiên dữ liệu `artisan.busRoutes` do Admin/CTV nhập trực tiếp.
 * - Fallback sang danh sách tuyến buýt tham khảo theo Quận/Huyện.
 */
export function getBusSuggestionForArtisan(
  artisan: Pick<Artisan, 'busRoutes' | 'district' | 'legacyDistrict'>
): {
  routes: string;
  isExactFromAdmin: boolean;
  areaLabel: string;
} {
  const custom = (artisan.busRoutes || '').trim();
  const legacyName =
    (artisan.legacyDistrict || '').trim() || getLegacyDistrictForUnit(artisan.district);
  const meta = legacyName ? LEGACY_BY_NAME.get(normalizeKey(legacyName)) : undefined;

  if (custom) {
    return {
      routes: custom,
      isExactFromAdmin: true,
      areaLabel: meta?.busAreaHint || legacyName || artisan.district,
    };
  }

  if (meta) {
    return {
      routes: meta.defaultBusRoutes,
      isExactFromAdmin: false,
      areaLabel: meta.busAreaHint,
    };
  }

  return {
    routes: 'Tuyến 01, 08, 14, 19, 45 (tra cứu chính xác trên Google Maps)',
    isExactFromAdmin: false,
    areaLabel: artisan.district || 'TP.HCM',
  };
}
