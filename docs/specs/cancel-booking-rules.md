# Đặc tả & Tiêu chí nghiệm thu: Quy tắc từ chối khi hủy lịch đặt phòng (`cancel-booking-rules`)

## 1. Bối cảnh & Vấn đề

Ở bản `v0.1`, ứng dụng `Đặt phòng họp` đã cho phép người dùng (`Nam`) hủy một lịch đơn hoặc hủy các buổi còn lại của chuỗi lặp hằng tuần trên màn hình `Lịch của tôi`. Tuy nhiên, API `PATCH /api/bookings/:id/cancel` và giao diện hiện tại chưa kiểm soát hai trường hợp phải từ chối:

1. **Lịch đã bắt đầu hoặc đã qua:** Người dùng vẫn có thể hủy một cuộc họp đã diễn ra trong quá khứ (ví dụ `14/12/2026 · 09:00–10:00`) hoặc đã đến giờ bắt đầu trong ngày hôm nay, làm sai lệch lịch sử sử dụng phòng họp.
2. **Lịch đã hủy trước đó:** Khi gửi yêu cầu hủy lặp lại cho một lịch đã ở trạng thái `cancelled` (`Đã hủy`) — ví dụ người dùng mở hai tab trình duyệt hoặc bấm lặp trước khi danh sách làm mới — máy chủ vẫn trả `200 OK` thay vì từ chối rõ ràng, và hộp thoại xác nhận trên giao diện che khuất thông báo lỗi nếu API trả lỗi.

Bản `v0.2` bổ sung quy tắc từ chối khi hủy lịch (**không hủy lịch đã bắt đầu**, **không hủy lịch đã hủy**) theo quy trình Plan + TDD, đồng thời giữ nguyên toàn bộ dữ liệu đã tạo từ bản `v0.1`.

---

## 2. Quy tắc nghiệp vụ

- **Mốc thời gian bắt đầu:** So sánh cặp `(date, startTime)` của lịch đặt với ngày (`YYYY-MM-DD`) và giờ-phút (`HH:MM`) theo giờ địa phương hiện tại của máy chủ:
  - Lịch được coi là **chưa bắt đầu** khi `date > currentDate`, hoặc (`date === currentDate` và `startTime > currentTime`).
  - Lịch được coi là **đã bắt đầu** khi `date < currentDate`, hoặc (`date === currentDate` và `startTime <= currentTime`).
- **Quy tắc từ chối 1 — Không hủy lịch đã hủy:**
  - Nếu bản ghi mục tiêu có `status === 'cancelled'`, mọi yêu cầu hủy (`scope: 'single'` hoặc `scope: 'following'`) đều bị từ chối với mã HTTP `409` và thông báo `{ "error": "Lịch đặt này đã được hủy trước đó" }`.
- **Quy tắc từ chối 2 — Không hủy lịch đã bắt đầu:**
  - Với hủy buổi đơn (`scope: 'single'` hoặc lịch không thuộc chuỗi): nếu lịch mục tiêu đã bắt đầu, từ chối với mã HTTP `409` và thông báo `{ "error": "Không thể hủy lịch đã bắt đầu" }`, giữ nguyên `status = 'booked'`.
  - Với hủy chuỗi từ buổi đang chọn (`scope: 'following'` trên lịch có `seriesId` và `status === 'booked'`):
    - Chỉ chuyển sang `cancelled` những buổi trong cùng chuỗi có `date >= existing.date`, đang `status = 'booked'` và **chưa bắt đầu**. Các buổi đã bắt đầu giữ nguyên `status = 'booked'`.
    - Nếu từ buổi đang chọn trở đi **không còn buổi nào chưa bắt đầu** (tất cả đều đã bắt đầu/đã qua), từ chối với mã HTTP `409` và thông báo `{ "error": "Không thể hủy lịch đã bắt đầu" }`, không thay đổi bản ghi nào.
- **Hiển thị lỗi trên giao diện `Lịch của tôi`:**
  - Khi API hủy trả lỗi (`409`/`404`), giao diện đóng hộp thoại xác nhận, hiển thị thông báo lỗi tiếng Việt rõ ràng ngay trên màn hình `Lịch của tôi`, và tải lại danh sách lịch để đồng bộ trạng thái thật từ máy chủ.
- **Bảo toàn dữ liệu bản `v0.1`:**
  - Không thay đổi cấu trúc bảng xóa dữ liệu cũ; tệp SQLite `server/data.db` từ bản `v0.1` tiếp tục dùng trực tiếp trên bản `v0.2`.

---

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)

### Tiêu chí 1 (Cho phép): Hủy thành công lịch đơn chưa bắt đầu (kể cả lịch cùng ngày nhưng chưa tới giờ bắt đầu)
- **Làm gì:** Đặt một lịch mới `"Họp kế hoạch quý 1"` tại `Phòng Sen` vào ngày trong tương lai `10/02/2027` khung giờ `09:00–10:00` (hoặc khung giờ `23:58–23:59` của ngày hôm nay khi giờ hiện tại trước `23:58`). Mở màn hình `Lịch của tôi`, bấm nút `Hủy lịch` trên thẻ `"Họp kế hoạch quý 1"`, sau đó bấm `Xác nhận hủy`.
- **Thấy gì:**
  - API `PATCH /api/bookings/:id/cancel` trả `200` với `status: 'cancelled'` và `cancelledIds: [<id>]`.
  - Trên `Lịch của tôi`, hộp thoại đóng lại, thẻ `"Họp kế hoạch quý 1"` vẫn còn trong danh sách (không bị xóa dòng), nhãn đổi từ `Đã đặt` sang `Đã hủy` và nút `Hủy lịch` biến mất. Tải lại trang vẫn thấy thẻ `Đã hủy`.
  - Chuyển sang màn `Phòng họp`, lọc ngày `10/02/2027`: khung `09:00–10:00` của `Phòng Sen` được mở trống trở lại để đặt lịch mới.

### Tiêu chí 2 (Từ chối): Không cho phép hủy lịch đã bắt đầu hoặc đã qua
- **Làm gì:** Trên màn hình `Lịch của tôi`, tìm lịch đã qua thời điểm bắt đầu — ví dụ lịch `"Họp nhóm tuần"` tại `Phòng Sen` ngày `14/12/2026 · 09:00–10:00` (hoặc một lịch đặt ở khung `00:00–00:30` của chính ngày hôm nay). Bấm `Hủy lịch` rồi bấm `Xác nhận hủy`.
- **Thấy gì:**
  - API `PATCH /api/bookings/:id/cancel` từ chối với mã `409` và JSON `{ "error": "Không thể hủy lịch đã bắt đầu" }`.
  - Trên giao diện, hộp thoại xác nhận đóng lại, xuất hiện dòng thông báo lỗi màu đỏ `"Không thể hủy lịch đã bắt đầu"`, và thẻ `"Họp nhóm tuần"` vẫn giữ nguyên nhãn `Đã đặt` (tải lại trang vẫn là `Đã đặt`).

### Tiêu chí 3 (Từ chối): Không cho phép hủy lại một lịch đã ở trạng thái `Đã hủy`
- **Làm gì:** Đặt lịch `"Họp rà soát thiết kế"` ngày `12/02/2027 · 14:00–15:00`, mở đồng thời hai tab trình duyệt ở màn `Lịch của tôi` (cả hai tab đang hiển thị thẻ `"Họp rà soát thiết kế"` với trạng thái `Đã đặt`). Ở Tab 1, bấm `Hủy lịch` → `Xác nhận hủy` để hủy lịch thành công. Sau đó sang Tab 2 (chưa tải lại trang), bấm `Hủy lịch` → `Xác nhận hủy` trên cùng lịch đó.
- **Thấy gì:**
  - API `PATCH /api/bookings/:id/cancel` ở lần gọi thứ hai từ chối với mã `409` và JSON `{ "error": "Lịch đặt này đã được hủy trước đó" }` (áp dụng cho cả `scope: 'single'` và `scope: 'following'`).
  - Trên Tab 2, hộp thoại xác nhận đóng lại, màn hình hiển thị rõ thông báo lỗi `"Lịch đặt này đã được hủy trước đó"` và danh sách được đồng bộ lại để thẻ hiển thị đúng nhãn `Đã hủy` (mất nút `Hủy lịch`).

### Tiêu chí 4 (Cho phép có điều kiện & Từ chối): Hủy các buổi còn lại của chuỗi lặp chỉ hủy buổi chưa bắt đầu
- **Làm gì:**
  - *Trường hợp 4a (Chuỗi có buổi đã qua và buổi chưa bắt đầu):* Có chuỗi lặp 3 tuần `"Giao ban thứ Năm"` gồm tuần 1 đã qua (`24/12/2026 · 09:00–10:00`) và các tuần chưa bắt đầu (`07/01/2027`, `14/01/2027`). Chọn `"Hủy các buổi còn lại"` (`scope: 'following'`).
  - *Trường hợp 4b (Toàn bộ các buổi từ điểm chọn trở đi đều đã bắt đầu):* Tạo chuỗi lặp 2 tuần ở quá khứ (`10/12/2026` và `17/12/2026 · 09:00–10:00`), bấm `Hủy lịch` ở buổi `10/12/2026` → chọn `"Hủy các buổi còn lại"`.
- **Thấy gì:**
  - Ở *4a*: API trả `200`, `cancelledIds` chỉ chứa ID của các buổi chưa bắt đầu (`07/01/2027`, `14/01/2027`) và các buổi này đổi sang `Đã hủy`; buổi đã qua (`24/12/2026`) vẫn giữ nguyên `Đã đặt`.
  - Ở *4b*: API từ chối với mã `409` và `{ "error": "Không thể hủy lịch đã bắt đầu" }`; giao diện hiển thị thông báo lỗi và cả hai buổi `10/12/2026`, `17/12/2026` đều giữ nguyên `Đã đặt`.

### Tiêu chí 5 (Bảo toàn dữ liệu): Dữ liệu tạo từ bản `v0.1` vẫn còn nguyên và hoạt động đúng trên bản `v0.2`
- **Làm gì:** Khởi chạy bản `v0.1`, tạo thêm một lịch tương lai `"Lịch đặt từ bản 0.1"` (`20/01/2027 · 10:00–11:00` tại `Phòng Trúc`) bên cạnh các lịch sẵn có (`14/12/2026`, `15/12/2026`). Sau đó nâng cấp lên mã nguồn `v0.2` trên cùng cơ sở dữ liệu `server/data.db` và mở trình duyệt kiểm tra.
- **Thấy gì:**
  - Toàn bộ phòng họp và các lịch từ bản `v0.1` vẫn hiển thị đầy đủ trên `Phòng họp` và `Lịch của tôi`.
  - Thử hủy lịch cũ ngày `14/12/2026` từ bản `v0.1` → bị từ chối với lỗi `"Không thể hủy lịch đã bắt đầu"`.
  - Thử hủy `"Lịch đặt từ bản 0.1"` ngày `20/01/2027` → hủy thành công, chuyển sang `Đã hủy`, khung giờ `10:00–11:00` ngày `20/01/2027` của `Phòng Trúc` trống trở lại.

