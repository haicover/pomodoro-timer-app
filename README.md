# ZenFocus 🍅 - Pomodoro Timer & Productivity Suite

ZenFocus là một ứng dụng đếm thời gian Pomodoro kết hợp quản lý công việc và trình tạo âm thanh tập trung thư giãn ngoại tuyến. Ứng dụng được thiết kế theo phong cách giao diện kính mờ (Glassmorphism) hiện đại, mang lại trải nghiệm thị giác cao cấp và giúp bạn tối đa hóa năng suất làm việc của mình.

![ZenFocus Logo](https://img.shields.io/badge/ZenFocus-🍅-ff4a68?style=for-the-badge&logoWidth=40)
![Platform](https://img.shields.io/badge/Platform-Web-blue?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

## 🌟 Tính năng nổi bật

### 1. Bộ đếm thời gian thông minh (Timer System)
- **Quy tắc 25/5**: Chạy tự động chu kỳ 25 phút làm việc / 5 phút nghỉ ngắn.
- **Tự động hóa Set**: Tự động chạy liên tiếp 4 chu kỳ focus, sau đó chuyển sang chu kỳ nghỉ dài (10-15 phút tùy cấu hình).
- **Chuyển màu trạng thái**: Toàn bộ màn hình chuyển màu mượt mà theo trạng thái hiện tại (Đỏ khi làm việc, Xanh ngọc khi nghỉ ngắn, Xanh dương khi nghỉ dài) để kích thích trí não.
- **Đồng bộ hóa tiêu đề tab**: Hiển thị thời gian đếm ngược trực tiếp trên tiêu đề tab (e.g. `🍅 24:59 | Làm việc`).

### 2. Quản lý công việc thông minh (Task Manager)
- **Danh sách To-Do**: Tạo, chỉnh sửa và quản lý các công việc trong ngày.
- **Phân loại & Ưu tiên**: Phân loại theo chủ đề (Học tập, Công việc, Sáng tạo...) và mức độ ưu tiên (Cao, Trung bình, Thấp) để sắp xếp công việc tự động.
- **Hạn chót (Deadlines)**: Đặt deadline cho từng task, tự động cảnh báo màu đỏ nếu quá hạn.
- **Gắn task với Timer**: Chọn một task hoạt động để đồng bộ đếm số Pomodoro đã hoàn thành hoặc bị gián đoạn của task đó.

### 3. Bộ tạo âm thanh tập trung ngoại tuyến (Offline Ambient Synthesizer)
*Tận dụng sức mạnh của Web Audio API để tổng hợp âm thanh thư giãn trực tiếp trên trình duyệt mà không cần tải file âm thanh nặng từ máy chủ:*
- **Tiếng ồn trắng (White Noise)**: Tiêu âm nhiễu xung quanh.
- **Tiếng ồn nâu (Brown Noise)**: Giúp tập trung sâu, cải thiện tư duy.
- **Mưa rơi (Rain Simulator)**: Kết hợp tiếng ồn hồng với dao động ngẫu nhiên tạo tiếng mưa rơi chân thực.
- **Gió thổi (Wind Simulator)**: Bộ lọc tần số quét chậm tạo cảm giác gió thổi rì rào qua tán cây.
- **Hẹn giờ tắt nhạc (Sleep Timer)**: Tự động giảm âm lượng từ từ (Fade-out) và tắt nhạc ambient sau khoảng thời gian cài đặt để tiết kiệm pin.

### 4. Báo cáo & Phân tích (Analytics Dashboard)
- **Biểu đồ Chart.js**: Vẽ trực quan 3 loại biểu đồ phân tích hiệu suất làm việc trong 7 ngày gần nhất:
  - Biểu đồ cột phân phối thời gian tập trung theo ngày.
  - Biểu đồ tròn phân tích cơ cấu thời gian theo chủ đề công việc.
  - Biểu đồ so sánh số phiên hoàn thành xuất sắc vs phiên bị gián đoạn.
- **Nhật ký gián đoạn**: Ghi nhận lý do bạn hủy chu kỳ Pomodoro giữa chừng (Tự phân tâm, có cuộc gọi, xong sớm...) để phân tích rò rỉ năng suất.
- **Quản lý dữ liệu**: Xuất/nhập toàn bộ lịch sử và danh sách công việc dưới dạng file JSON hoặc reset cơ sở dữ liệu.

### 5. Tinh chỉnh Cá nhân hóa
- **Đa chủ đề (Themes)**: Cung cấp 4 chủ đề màu cao cấp bao gồm: Đêm huyền bí (Midnight), Cyberpunk Neon, Cực quang (Aurora), và Rừng thông (Forest).
- **Chế độ Sáng/Tối (Light/Dark Mode)**: Chuyển đổi dễ dàng qua một nút nhấn, tự động cấu hình lại màu biểu đồ.
- **Kiểu đồng hồ**: Cho phép lựa chọn kiểu Vòng tròn tiến trình SVG hoặc kiểu chữ số tối giản.
- **Thông báo đa chế độ**: Phát âm thanh chuông Bell thanh tịnh, rung thiết bị di động, hoặc nhấp nháy toàn bộ màn hình (Silent mode - phù hợp cho thư viện).
- **Chống tắt tab**: Cảnh báo xác nhận trước khi bạn vô tình đóng trình duyệt lúc đang chạy chu kỳ Pomodoro.

---

## 🛠️ Công nghệ sử dụng
- **Ngôn ngữ**: HTML5, Vanilla CSS3 (với Custom Properties), Vanilla ES6 JavaScript.
- **Thư viện bên ngoài (CDN)**:
  - [Chart.js](https://www.chartjs.org/) (Trực quan hóa dữ liệu)
  - [Lucide Icons](https://lucide.dev/) (Bộ icon vector hiện đại)
  - [Google Fonts](https://fonts.google.com/) (Phông chữ Outfit & Inter)
- **API Trình duyệt**: Web Audio API (Tạo nhạc nền), Web Notifications API (Thông báo đẩy), Web Vibration API (Rung phản hồi).

---

## 🚀 Hướng dẫn chạy ứng dụng

### Cách 1: Chạy trực tiếp qua tệp tin cục bộ
Bạn chỉ cần tải toàn bộ thư mục và nhấp đúp vào tệp tin `index.html` để khởi chạy ứng dụng trực tiếp trên bất kỳ trình duyệt nào.

### Cách 2: Chạy qua Development Server cục bộ
Nếu bạn muốn chạy ứng dụng qua môi trường server HTTP cục bộ (khuyên dùng để các tính năng Notification hoạt động tốt nhất):

1. Yêu cầu đã cài đặt **Node.js** trên máy tính.
2. Mở Terminal/Command Prompt tại thư mục dự án và chạy lệnh cài đặt các gói hỗ trợ:
   ```bash
   npm install
   ```
3. Khởi chạy server development:
   ```bash
   npm run dev
   ```
4. Ứng dụng sẽ tự động mở tại địa chỉ: `http://localhost:3000`.

---

## 📄 Bản quyền
Dự án được phân phối dưới giấy phép MIT License. Bạn có thể tự do sao chép, chỉnh sửa và sử dụng cho mục đích cá nhân hoặc thương mại.
