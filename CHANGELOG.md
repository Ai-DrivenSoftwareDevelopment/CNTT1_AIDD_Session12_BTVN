# Changelog

Mọi thay đổi đáng chú ý của dự án `Đặt phòng họp` được ghi nhận tại tệp này.

## [0.2.0] - 2026-12-31

### Added
- Quy tắc từ chối khi hủy lại một lịch đã ở trạng thái `cancelled` (`Đã hủy`): API `PATCH /api/bookings/:id/cancel` trả `409` với thông báo `"Lịch đặt này đã được hủy trước đó"` cho cả hủy đơn (`single`) và hủy chuỗi (`following`).
- Quy tắc từ chối khi hủy lịch đã bắt đầu hoặc đã qua theo ngày giờ địa phương của máy chủ: API trả `409` với thông báo `"Không thể hủy lịch đã bắt đầu"` khi `date < currentDate` hoặc (`date === currentDate` và `startTime <= currentTime`).
- Lọc theo thời điểm bắt đầu khi hủy chuỗi lặp hằng tuần (`scope: 'following'`): chỉ hủy các buổi còn `booked` và chưa bắt đầu, giữ nguyên các buổi đã bắt đầu; trả `409` nếu từ buổi đang chọn trở đi không còn buổi nào hợp lệ để hủy.
- Bộ kiểm thử tự động `tests/cancel-booking-rules.test.js` (7 test mới, nâng tổng số lên `15/15` test) được phát triển theo quy trình Plan + TDD Đỏ–Xanh cùng minh chứng trong `docs/evidence/`.
- Tài liệu đặc tả nghiệm thu (`docs/specs/cancel-booking-rules.md`), kế hoạch TDD (`docs/plans/cancel-booking-rules.md`), hướng dẫn triển khai (`docs/deploy.md`) và nhật ký giao việc (`docs/delegation-log.md`).

### Changed
- Màn hình `Lịch của tôi` (`src/MyBookingsView.jsx`): khi API hủy trả lỗi (`409`/`404`), tự động đóng hộp thoại xác nhận để không che thông báo lỗi, hiển thị thông báo lỗi tiếng Việt rõ ràng và tải lại danh sách lịch của `Nam` để đồng bộ trạng thái thật từ máy chủ.

### Data Compatibility
- Giữ nguyên cấu trúc bảng `rooms` và `bookings` của SQLite (`server/data.db` / `DB_PATH`). Toàn bộ dữ liệu phòng họp và lịch đặt tạo từ bản `v0.1` được bảo toàn và sử dụng trực tiếp trên bản `v0.2`.

## [0.1.0] - 2026-12-31

### Added
- Bản khởi đầu `v0.1` của ứng dụng `Đặt phòng họp` (`starter-booking-app`): 3 màn hình `Đặt phòng`, `Phòng họp`, `Lịch của tôi`, hỗ trợ đặt lịch đơn, đặt lịch lặp hằng tuần (`2–12` tuần) và hủy lịch cơ bản (`8/8` test).
