import { AppStateData, Subject } from '../types';

export const PHET_PRESETS: Array<{
  title: string;
  subject: Subject;
  url: string;
  description: string;
}> = [
  {
    title: 'Bộ lắp ráp mạch điện: DC',
    subject: 'energy',
    url: 'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_vi.html',
    description: 'Lắp mạch kín, đo cường độ dòng điện và hiệu điện thế.',
  },
  {
    title: 'Định luật Ohm',
    subject: 'energy',
    url: 'https://phet.colorado.edu/sims/html/ohms-law/latest/ohms-law_vi.html',
    description: 'Khảo sát mối liên hệ giữa U, I và R.',
  },
  {
    title: 'Cân bằng phương trình hóa học',
    subject: 'matter',
    url: 'https://phet.colorado.edu/sims/html/balancing-chemical-equations/latest/balancing-chemical-equations_vi.html',
    description: 'Cân bằng phương trình với cân đĩa và mô hình phân tử.',
  },
  {
    title: 'Thang đo pH cơ bản',
    subject: 'matter',
    url: 'https://phet.colorado.edu/sims/html/ph-scale-basics/latest/ph-scale-basics_vi.html',
    description: 'Đo độ pH các dung dịch quen thuộc.',
  },
  {
    title: 'Chọn lọc tự nhiên',
    subject: 'living',
    url: 'https://phet.colorado.edu/sims/html/natural-selection/latest/natural-selection_vi.html',
    description: 'Mô phỏng sự thích nghi của quần thể sinh vật.',
  },
  {
    title: 'Trọng lực và Quỹ đạo',
    subject: 'earth',
    url: 'https://phet.colorado.edu/sims/html/gravity-and-orbits/latest/gravity-and-orbits_vi.html',
    description: 'Quan sát chuyển động của Trái Đất, Mặt Trăng quanh Mặt Trời.',
  },
];

export function createInitialData(): AppStateData {
  return {
    users: [
      {
        id: 'u_teacher_longchau',
        fullName: 'Long Châu',
        username: 'longchau',
        password: 'Chau842706',
        role: 'teacher',
        className: 'Giáo viên',
        status: 'active',
        createdAt: new Date().toISOString(),
      },
    ],
    lessons: [],
    assignments: [],
    submissions: [],
    flashcardProgress: {},
  };
}
