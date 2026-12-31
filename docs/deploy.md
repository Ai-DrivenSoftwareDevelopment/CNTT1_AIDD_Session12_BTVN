# Triển khai Đặt phòng họp từ v0.2

Dùng Node.js **>= 22.13.0** để chạy `node:sqlite` tích hợp. Sau khi build, `npm start` phục vụ cả giao diện trong `dist/` và API trên cùng một cổng.

| Biến | Mặc định | Ghi chú khi triển khai |
| --- | --- | --- |
| `NODE_VERSION` | `>= 22.13.0` | Đặt `22.14.0` (hoặc `22.13.0+`) để dùng `node:sqlite` tích hợp |
| `PORT` | `5191` | Để Render / Railway tự cấp |
| `TZ` | Múi giờ máy chủ | Đặt `Asia/Ho_Chi_Minh` để xét đúng giờ bắt đầu cuộc họp theo giờ Việt Nam |
| `DB_PATH` | `server/data.db` | Để mặc định nếu dùng gói Free; đặt `/var/data/data.db` nếu gắn Persistent Disk tại `/var/data` |

## Trước mỗi lần phát hành

1. Tại thư mục gốc, chạy `git status --short`. Chỉ phát hành khi kết quả trống.
2. Rà soát tệp bằng `git ls-files` và kiểm tra nội dung, lịch sử Git để phát hiện token, khóa riêng, mật khẩu hoặc tệp `.env`. Hiện `.gitignore` chưa loại trừ `.env`. Lưu bí mật trong cấu hình môi trường của dịch vụ. Nếu phát hiện bí mật đã lộ, dừng phát hành và thay khóa.
3. Chạy lần lượt `npm ci`, `npm test`, `npm run build`. Phải cài cả devDependencies để có Vite. Kiểm tra lại `git status --short` sau khi build.
4. Ghi lại SHA của bản đã kiểm tra bằng `git rev-parse HEAD` và tag ổn định trước đó. Sao lưu SQLite trước khi nâng cấp dịch vụ đang có dữ liệu.

## Đưa lên Render (hoặc Railway) từ GitHub

1. Đảm bảo mã nguồn đã được đẩy lên repo GitHub `Ai-DrivenSoftwareDevelopment/CNTT1_AIDD_Session12_BTVN`. Trong Render chọn **New → Web Service** (hoặc **New → Blueprint** để đọc sẵn `render.yaml`), kết nối repo, chọn nhánh `main`, runtime **Node**.
2. Đặt **Build Command** là `npm ci && npm run build`, **Start Command** là `npm start` và **Health Check Path** là `/api/health`.
3. Trong **Environment**, đặt:
   - `NODE_VERSION=22.14.0`
   - `TZ=Asia/Ho_Chi_Minh`
   - Nếu dùng gói **Free** (không gắn đĩa ngoài): giữ nguyên mặc định `DB_PATH` (`server/data.db`), máy chủ tự khởi tạo SQLite ngay trong thư mục ứng dụng.
   - Nếu dùng gói có **Persistent Disk**: gắn đĩa tại `/var/data` và đặt thêm `DB_PATH=/var/data/data.db` để dữ liệu SQLite giữ nguyên qua các lần redeploy.
4. Chọn **Deploy Web Service** và đợi trạng thái chuyển sang **Live**. (Nếu dùng **Railway**: chọn **New Project → Deploy from GitHub repo**, thêm biến `NODE_VERSION=22.14.0` và `TZ=Asia/Ho_Chi_Minh`, bật **Generate Domain** trong mục Networking).

Ứng dụng chưa có xác thực. Chỉ dùng dữ liệu thử trên URL công khai hoặc giới hạn quyền truy cập ở lớp dịch vụ trước khi dùng dữ liệu thật.

## Kiểm tra sau triển khai

- Mở `/api/health` trên tên miền dịch vụ, kiểm tra HTTP 200 và `{"ok":true}`. Mở `/api/rooms` để xác nhận đọc được danh sách phòng từ SQLite.
- Mở trang chủ, vào **Phòng họp**, chọn ngày tương lai và bấm **Đặt phòng này**. Đặt một lịch thử rồi kiểm tra trong **Lịch của tôi**.
- Xác nhận hủy lịch thử, tải lại trang và kiểm tra nhãn **Đã hủy** cùng khung giờ đã mở lại. Kiểm tra lịch vẫn còn sau lần khởi động lại hoặc triển khai tiếp theo.

## Quay lại v0.1 khi gặp sự cố

1. Tạm tắt tự động triển khai. Chạy `git fetch --tags` rồi `git rev-list -n 1 v0.1` để lấy SHA. Với các đợt sau, thay `v0.1` bằng tag ổn định tương ứng.
2. Trong Render, chọn [Manual Deploy → Deploy a specific commit](https://render.com/docs/deploys#deploying-a-specific-commit), nhập SHA trên và triển khai. Giữ nguyên đĩa và `DB_PATH`.
3. Chạy lại các kiểm tra sau triển khai và xem nhật ký. Quay lại mã nguồn không hoàn tác SQLite. Nếu cấu trúc dữ liệu không tương thích, sao lưu hiện trạng và đối chiếu các lịch mới trước khi khôi phục bản sao lưu cũ.
