# Bảng kiểm bản 0.2

Link chạy: https://cntt1-aidd-session12-btvn.onrender.com/
Commit gắn tag v0.2: commit phát hành `v0.2` trên nhánh `main` (xem mục Tags trên GitHub)

## Đỏ rồi xanh

| Task | Test trượt lúc đỏ (tên, lý do) | Kết quả lúc xanh | `git diff` tệp test trống? |
|---|---|---|---|
| **Task 1:** Từ chối hủy lịch đã hủy & hiển thị lỗi trên `Lịch của tôi` | `10` test (`8 pass, 2 fail` — xem `docs/evidence/red-1.txt`):<br>1. `từ chối hủy lần thứ hai trên cùng lịch đơn`: trượt vì lần hủy thứ 2 trả `200` (`cancelledIds: []`) thay vì `409` `"Lịch đặt này đã được hủy trước đó"`.<br>2. `từ chối hủy chuỗi từ buổi đầu đã hủy và giữ nguyên hai buổi sau`: trượt vì API trả `200` và hủy luôn cả 2 buổi phía sau thay vì từ chối `409`. | `10/10 pass` (`docs/evidence/green-1.txt`), `npm run build` thành công | Có (`git diff -- tests/` trống hoàn toàn) |
| **Task 2:** Từ chối hủy lịch đơn đã bắt đầu hoặc đã qua | `13` test (`10 pass, 3 fail` — xem `docs/evidence/red-2.txt`):<br>1. `từ chối hủy lịch đơn lúc 23:00 hôm qua với scope single`: trượt vì trả `200` và đổi sang `cancelled` thay vì `409` `"Không thể hủy lịch đã bắt đầu"`.<br>2. `từ chối hủy từ đúng phút bắt đầu hôm nay nhưng vẫn cho hủy và đặt lại lịch chưa bắt đầu`: trượt ở 2 lịch đã bắt đầu trong ngày (`00:00` và phút hiện tại) vì server vẫn trả `200`.<br>3. `từ chối hủy lịch đã qua không thuộc chuỗi khi gửi scope following`: trượt vì server trả `200` và đổi sang `cancelled`. | `13/13 pass` (`docs/evidence/green-2.txt`) | Có (`git diff -- tests/` trống hoàn toàn) |
| **Task 3:** Hủy các buổi còn lại của chuỗi lặp (`scope: 'following'`) | `15` test (`13 pass, 2 fail` — xem `docs/evidence/red-3.txt`):<br>1. `hủy following chỉ hủy hai buổi chưa bắt đầu trong chuỗi bốn tuần`: trượt vì server trả `cancelledIds` gồm cả 4 buổi và hủy luôn 2 buổi đã bắt đầu.<br>2. `từ chối hủy following khi không còn buổi nào đang đặt và chưa bắt đầu`: trượt ở cả 2 kịch bản (chuỗi quá khứ toàn bộ & chuỗi có buổi tương lai đã hủy lẻ) vì server vẫn trả `200` và hủy buổi đã qua. | `15/15 pass` (`docs/evidence/green-3.txt`), `npm run build` thành công | Có (`git diff -- tests/` trống hoàn toàn) |

## Thử bỏ quy tắc

| Quy tắc tạm bỏ | Test nào trượt | Đã khôi phục? |
|---|---|---|
| Bỏ kiểm tra `existing.status === 'cancelled'` trong `server/index.js` (cho phép gọi hủy trên lịch đã hủy) | Trượt **2/15** test (`docs/evidence/mutation-1-allow-already-cancelled.txt`):<br>- `từ chối hủy lần thứ hai trên cùng lịch đơn`<br>- `từ chối hủy chuỗi từ buổi đầu đã hủy và giữ nguyên hai buổi sau` | Đã khôi phục bằng `git restore server/index.js`, chạy lại `npm test` đạt `15/15 pass` |
| Bỏ lọc `!hasBookingStarted(...)` trong `server/index.js` (cho phép hủy lịch đã bắt đầu) | Trượt **5/15** test (`docs/evidence/mutation-2-allow-started-booking.txt`):<br>- `từ chối hủy lịch đơn lúc 23:00 hôm qua với scope single`<br>- `từ chối hủy từ đúng phút bắt đầu hôm nay nhưng vẫn cho hủy và đặt lại lịch chưa bắt đầu`<br>- `từ chối hủy lịch đã qua không thuộc chuỗi khi gửi scope following`<br>- `hủy following chỉ hủy hai buổi chưa bắt đầu trong chuỗi bốn tuần`<br>- `từ chối hủy following khi không còn buổi nào đang đặt và chưa bắt đầu` | Đã khôi phục bằng `git restore server/index.js`, `git diff server/index.js` rỗng, chạy lại `npm test` đạt `15/15 pass` |

## Thử trên trình duyệt

| Tiêu chí | Ở máy (`http://localhost:5191`) | Trên mạng (`https://cntt1-aidd-session12-btvn.onrender.com/`) |
|---|---|---|
| **Tiêu chí 1:** Hủy lịch đơn chưa bắt đầu (`Họp kế hoạch quý 1`, `10/02/2027 · 09:00–10:00`) đổi sang `Đã hủy`, giữ thẻ sau khi tải lại và mở lại khung giờ trên `Phòng họp` | **Đạt** — Thẻ chuyển sang nhãn `Đã hủy`, mất nút `Hủy lịch`, `Phòng Sen` ngày `10/02/2027` hiển thị `Còn trống cả ngày` (`docs/evidence/screenshots/03-cancel-unstarted-success.png`) | **Đạt** — Bấm `Quay lại` giữ `Đã đặt`; bấm `Xác nhận hủy` đổi sang `Đã hủy` và `Phòng Sen` ngày `10/02/2027` mở trống trở lại |
| **Tiêu chí 2 (Từ chối):** Thử bấm hủy lịch đã bắt đầu (`Họp nhóm tuần`, `14/12/2026 · 09:00–10:00`) | **Đạt** — Hộp thoại đóng, hiện thông báo đỏ `"Không thể hủy lịch đã bắt đầu"`, thẻ giữ nguyên `Đã đặt` sau khi tải lại (`docs/evidence/screenshots/02-reject-already-started.png`) | **Đạt** — Hộp thoại đóng, hiện thông báo đỏ `"Không thể hủy lịch đã bắt đầu"`, thẻ giữ nguyên `Đã đặt` |
| **Tiêu chí 3 (Từ chối):** Mở 2 tab `Lịch của tôi`, hủy `"Họp rà soát thiết kế"` (`12/02/2027`) ở Tab 1 rồi bấm hủy tiếp ở Tab 2 chưa tải lại | **Đạt** — Tab 2 đóng hộp thoại, hiện thông báo đỏ `"Lịch đặt này đã được hủy trước đó"` và tự đồng bộ thẻ sang `Đã hủy`, ẩn nút `Hủy lịch` (`docs/evidence/screenshots/04-reject-already-cancelled-tab2.png`) | **Đạt** — Tab 2 trên Render hiện lỗi `"Lịch đặt này đã được hủy trước đó"` và tự tải lại sang `Đã hủy` |
| **Tiêu chí 4a & 4b:** Chuỗi lặp hằng tuần bấm `"Hủy các buổi còn lại"` (4a: chuỗi từ `24/12/2026` 3 tuần; 4b: chuỗi cũ `10/12` & `17/12/2026`) | **Đạt** — Ở 4a chỉ buổi `07/01/2027` đổi sang `Đã hủy`, 2 buổi `24/12` & `31/12/2026` giữ `Đã đặt` (`05-series-following-partial.png`); ở 4b bị từ chối với lỗi `"Không thể hủy lịch đã bắt đầu"` và giữ nguyên `Đã đặt` (`06-series-following-all-past-rejected.png`) | **Đạt** — Ở 4a chỉ hủy `07/01/2027` và giữ `24/12`, `31/12/2026` (`TZ=Asia/Ho_Chi_Minh`); ở 4b từ chối `"Không thể hủy lịch đã bắt đầu"` (`07-live-render-verification.png`) |
| **Tiêu chí 5:** Bảo toàn và thao tác đúng trên dữ liệu tạo từ bản `v0.1` (`server/data.db`) | **Đạt** — Hiển thị nguyên vẹn các phòng và lịch từ `v0.1` (`01-v0.1-data-preserved.png`); bấm `Quay lại` giữ `Đã đặt`, bấm xác nhận hủy `"Lịch đặt từ bản 0.1"` (`20/01/2027`) chuyển sang `Đã hủy` và mở trống `Phòng Trúc` | **Đạt** — Toàn bộ dữ liệu phòng & lịch khởi tạo theo schema `v0.1` hiển thị đúng `DD/MM/YYYY` và tuân thủ đầy đủ quy tắc `v0.2` |

## Dữ liệu từ bản 0.1

- Trước khi nâng cấp lên mã nguồn `v0.2`, bản `v0.1` (tag `v0.1`, commit `a839cd7`) đã khởi tạo `server/data.db` gồm 3 phòng (`Phòng Sen`, `Phòng Trúc`, `Phòng Mai`), 3 lịch mặc định (`Họp nhóm tuần` `14/12/2026`, `Demo cho khách` `15/12/2026`, `Phỏng vấn` `14/12/2026`) và 1 lịch tương lai do người dùng tạo trên `v0.1` (`"Lịch đặt từ bản 0.1"` tại `Phòng Trúc`, `20/01/2027 · 10:00–11:00`).
- Bản `v0.2` không xóa, không tạo lại bảng và không làm mất bất kỳ dòng dữ liệu nào trong `server/data.db`: toàn bộ lịch từ `v0.1` tiếp tục đọc, lọc theo phòng/ngày, cho phép hủy lịch tương lai và chặn hủy lịch quá khứ đúng quy tắc mới.

## Cách quay lại bản 0.1

1. Dừng tiến trình máy chủ bản `v0.2` đang chạy và sao lưu tệp cơ sở dữ liệu hiện tại (`cp server/data.db server/data-backup-before-rollback.db`).
2. Chuyển mã nguồn về đúng bản phát hành `v0.1` (dùng `git worktree add --detach ../booking-v0.1 v0.1` hoặc `git checkout v0.1`), chạy `npm ci && npm run build`.
3. Khởi động lại máy chủ với `npm start` trên cùng tệp `server/data.db` (hoặc trỏ biến môi trường `DB_PATH` tới tệp sao lưu `v0.1` nếu muốn khôi phục trạng thái trước thời điểm nâng cấp) và kiểm tra `GET /api/health` trả `{"ok":true}`.
