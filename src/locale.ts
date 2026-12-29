import { experience, project, toolkit } from './profile';

export type Language = 'en' | 'vi';
export type Theme = 'light' | 'dark';

export function readPreference(key: string) {
  try { return localStorage.getItem(`portfolio-${key}`); } catch { return null; }
}

export function savePreference(key: string, value: string) {
  try { localStorage.setItem(`portfolio-${key}`, value); } catch { /* Preferences still work for this visit. */ }
}

export const strings = {
  en: {
    skip: 'Skip to content', nav: 'Main navigation', language: 'Language',
    theme: ['Switch to light theme', 'Switch to dark theme'],
    work: 'Projects', experience: 'Experience', about: 'About', skills: 'Skills', contact: 'Contact',
    dragHint: 'Drag to rotate', skipFlight: 'Skip flight to',
    name: ['Tran', 'Cuong'], role: 'Software Engineer',
    summary: 'Frontend-focused engineer building responsive interfaces and the systems behind them.',
    explore: 'Explore experience', scroll: 'Scroll to explore', location: 'Ho Chi Minh City, Vietnam',
    careerLabel: '01 / CAREER', careerIntro: 'Production work across enterprise, banking, and learning platforms.',
    workLabel: '02 / PORTFOLIO', workTitle: 'Selected work', workIntro: 'A personal project, from storefront to admin dashboard.',
    projectType: 'FULL-STACK PROJECT', demo: 'Live demo', source: 'Source code', tech: 'Technologies',
    profileLabel: '03 / PROFILE', aboutTitle: 'About me',
    bio: 'I’m a software engineer based in Ho Chi Minh City. I focus on reusable UI, clear data flows, and responsive experiences that work across devices.',
    education: 'EDUCATION / 2021–2026', school: 'Sai Gon University', degree: 'Bachelor of Information Technology · Information Systems', grade: 'GPA: 8/10',
    skillsLabel: '04 / TOOLKIT', skillsTitle: 'What I work with', skillsIntro: 'The tools I use to design, build and ship.',
    contactLabel: '05 / CONTACT', contactTitle: 'Let’s talk', back: 'Back to top',
    storefrontAlt: 'Fashion E-Commerce storefront with product categories and a featured clothing collection',
    storefrontCaption: 'Screenshot from the live storefront',
    contribution: 'What I built',
    projectHighlights: ['Product filtering, cart and checkout using reusable Next.js and TypeScript components.', 'Authentication, image uploads and an admin workspace for managing products, categories, users, orders and content.'],
    pageTitle: 'Tran Cuong — Software Engineer',
    pageDescription: 'Tran Cuong is a frontend-focused software engineer in Ho Chi Minh City, Vietnam. Explore his experience and projects.',
    jobs: experience, project, toolkit,
  },
  vi: {
    skip: 'Đến nội dung chính', nav: 'Điều hướng chính', language: 'Ngôn ngữ',
    theme: ['Chuyển sang giao diện sáng', 'Chuyển sang giao diện tối'],
    work: 'Dự án', experience: 'Kinh nghiệm', about: 'Giới thiệu', skills: 'Kỹ năng', contact: 'Liên hệ',
    dragHint: 'Kéo để xoay', skipFlight: 'Bay nhanh tới',
    name: ['Trần', 'Cường'], role: 'Kỹ sư phần mềm',
    summary: 'Kỹ sư phần mềm chuyên về frontend, xây dựng giao diện thích ứng và các hệ thống vận hành phía sau.',
    explore: 'Xem kinh nghiệm', scroll: 'Cuộn để khám phá', location: 'TP. Hồ Chí Minh, Việt Nam',
    careerLabel: '01 / SỰ NGHIỆP', careerIntro: 'Kinh nghiệm phát triển sản phẩm thực tế cho doanh nghiệp, ngân hàng và giáo dục.',
    workLabel: '02 / DỰ ÁN', workTitle: 'Dự án nổi bật', workIntro: 'Dự án cá nhân, từ cửa hàng trực tuyến đến trang quản trị.',
    projectType: 'DỰ ÁN FULL-STACK', demo: 'Xem bản demo', source: 'Mã nguồn', tech: 'Công nghệ',
    profileLabel: '03 / HỒ SƠ', aboutTitle: 'Về mình',
    bio: 'Mình là kỹ sư phần mềm tại TP. Hồ Chí Minh. Mình tập trung xây dựng giao diện có thể tái sử dụng, luồng dữ liệu rõ ràng và trải nghiệm phù hợp với nhiều thiết bị.',
    education: 'HỌC VẤN / 2021–2026', school: 'Đại học Sài Gòn', degree: 'Cử nhân Công nghệ thông tin · Hệ thống thông tin', grade: 'Điểm trung bình: 8/10',
    skillsLabel: '04 / CÔNG CỤ', skillsTitle: 'Bộ kỹ năng', skillsIntro: 'Những công cụ mình dùng để thiết kế, xây dựng và triển khai.',
    contactLabel: '05 / LIÊN HỆ', contactTitle: 'Kết nối nhé', back: 'Về đầu trang',
    storefrontAlt: 'Giao diện cửa hàng Fashion E-Commerce với danh mục sản phẩm và bộ sưu tập thời trang nổi bật',
    storefrontCaption: 'Ảnh chụp từ bản demo cửa hàng',
    contribution: 'Phần mình thực hiện',
    projectHighlights: ['Bộ lọc sản phẩm, giỏ hàng và luồng đặt hàng với các thành phần Next.js và TypeScript có thể tái sử dụng.', 'Xác thực, tải ảnh và trang quản trị sản phẩm, danh mục, người dùng, đơn hàng và nội dung.'],
    pageTitle: 'Trần Cường — Kỹ sư phần mềm',
    pageDescription: 'Trần Cường là kỹ sư phần mềm chuyên về frontend tại TP. Hồ Chí Minh. Xem kinh nghiệm và các dự án nổi bật.',
    jobs: [
      { ...experience[0], period: '12/2025 — Hiện tại', role: 'Lập trình viên Frontend · Phó nhóm', highlights: [
        'Phát triển giao diện cho hệ thống ERP/CRM, Mini App và WebView ngân hàng, cùng các trang tuyển dụng và hệ quản trị nội dung.',
        'Tích hợp REST API và xác thực, quản lý trạng thái bằng Zustand và tối ưu truy xuất dữ liệu với React Query.',
        'Làm việc với micro frontend, monorepo và hệ thống thiết kế dùng chung; hỗ trợ review mã, điều phối công việc và hướng dẫn kỹ thuật.',
      ] },
      { ...experience[1], period: '08/2024 — 03/2025', role: 'Cộng tác viên phát triển Frontend', highlights: [
        'Tham gia phát triển hệ thống quản lý học tập, gồm đăng ký khóa học, tài liệu, bài kiểm tra, bài tập, theo dõi tiến độ và báo cáo.',
        'Xây dựng giao diện thích ứng bằng Django Templates, HTML, CSS và JavaScript; tích hợp quy trình trên giao diện với các dịch vụ Django.',
      ] },
    ],
    project: { ...project, period: '09–11/2025', description: 'Nền tảng thương mại điện tử thời trang full-stack có trang quản trị riêng. Khách hàng có thể lọc sản phẩm, quản lý giỏ hàng và đặt hàng; quản trị viên có thể quản lý danh mục, đơn hàng, người dùng và nội dung.' },
    toolkit: toolkit.map(([, ...items], index) => [['Giao diện', 'Trạng thái & dữ liệu', 'Backend & công cụ'][index], ...items]),
  },
};
