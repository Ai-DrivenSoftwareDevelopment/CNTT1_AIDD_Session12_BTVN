# Đặt phòng họp — Bản phát hành v0.2

- **Địa chỉ bản chạy thật (v0.2):** https://cntt1-aidd-session12-btvn.onrender.com/
- **Repository GitHub:** https://github.com/Ai-DrivenSoftwareDevelopment/CNTT1_AIDD_Session12_BTVN
- **Phiên bản hiện tại:** `v0.2` (`CHANGELOG.md`) — phát triển theo quy trình **Spec → Plan → TDD (Đỏ → Xanh) → Mutation Check → Kiểm thử trình duyệt** từ nền tảng `v0.1` (`starter-booking-app`).

## Tính năng mới trong bản 0.2

Bổ sung quy tắc từ chối khi hủy lịch đặt phòng họp cho người dùng `Nam` trên màn hình `Lịch của tôi` và API `PATCH /api/bookings/:id/cancel`:

1. **Không hủy lịch đã bắt đầu hoặc đã qua:** So sánh ngày và giờ bắt đầu `(date, startTime)` theo giờ địa phương máy chủ; trả `409` (`"Không thể hủy lịch đã bắt đầu"`) và giữ nguyên trạng thái `Đã đặt`.
2. **Không hủy lịch đã hủy:** Trả `409` (`"Lịch đặt này đã được hủy trước đó"`) khi gửi yêu cầu hủy lặp lại cho cả lịch đơn (`single`) và chuỗi lặp (`following`); giao diện tự đóng hộp thoại xác nhận, hiển thị thông báo lỗi tiếng Việt và đồng bộ lại danh sách thẻ.
3. **Hủy chuỗi lặp hằng tuần an toàn (`Hủy các buổi còn lại`):** Chỉ chuyển sang `Đã hủy` các buổi chưa bắt đầu từ buổi đang chọn trở đi; giữ nguyên các buổi đã bắt đầu và từ chối `409` nếu không còn buổi nào chưa bắt đầu để hủy.
4. **Bảo toàn dữ liệu bản `v0.1`:** Giữ nguyên cấu trúc SQLite (`server/data.db`), tương thích 100% với dữ liệu đã tạo ở `v0.1`.

## Cấu trúc tài liệu & Bằng chứng bài nộp

- Đặc tả & 5 tiêu chí nghiệm thu: [`docs/specs/cancel-booking-rules.md`](docs/specs/cancel-booking-rules.md)
- Kế hoạch triển khai TDD (3 task): [`docs/plans/cancel-booking-rules.md`](docs/plans/cancel-booking-rules.md)
- Nhật ký giao việc cho AI Agent: [`docs/delegation-log.md`](docs/delegation-log.md)
- Bảng kiểm nghiệm thu & kết quả Đỏ/Xanh/Mutation/Trình duyệt: [`docs/evidence/verification.md`](docs/evidence/verification.md)
- Minh chứng log kiểm thử:
  - Bước Đỏ: [`red-1.txt`](docs/evidence/red-1.txt), [`red-2.txt`](docs/evidence/red-2.txt), [`red-3.txt`](docs/evidence/red-3.txt)
  - Bước Xanh: [`green-1.txt`](docs/evidence/green-1.txt), [`green-2.txt`](docs/evidence/green-2.txt), [`green-3.txt`](docs/evidence/green-3.txt)
  - Thử bỏ quy tắc: [`mutation-1-allow-already-cancelled.txt`](docs/evidence/mutation-1-allow-already-cancelled.txt), [`mutation-2-allow-started-booking.txt`](docs/evidence/mutation-2-allow-started-booking.txt)
  - Ảnh chụp kiểm thử trình duyệt: [`docs/evidence/screenshots/`](docs/evidence/screenshots/)
- Hướng dẫn triển khai lên mạng: [`docs/deploy.md`](docs/deploy.md)
- Ghi chú phát hành: [`CHANGELOG.md`](CHANGELOG.md)

## Chạy ở máy cục bộ

Yêu cầu **Node.js >= 22.13.0** (sử dụng mô-đun `node:sqlite` tích hợp sẵn).

```bash
npm install
npm test          # Chạy toàn bộ 15 bài kiểm thử tự động
npm run build     # Đóng gói giao diện React ra thư mục dist/
npm start         # Chạy máy chủ tích hợp API + giao diện tại http://localhost:5191
```

Chạy chế độ phát triển (2 cửa sổ terminal):

```bash
npm run server    # API tại http://localhost:5191
npm run dev       # Vite dev server tại http://localhost:5190
```
