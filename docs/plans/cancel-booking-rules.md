# Kế hoạch v0.2 · Quy tắc từ chối khi hủy lịch đặt phòng

Theo [đặc tả nghiệm thu](../specs/cancel-booking-rules.md) và [AGENTS.md](../../AGENTS.md). Đây là kế hoạch triển khai. Các kết quả Đỏ và Xanh dưới đây là dự kiến.

| Tiêu chí | Nơi kiểm chứng |
| --- | --- |
| 1. Hủy được lịch chưa bắt đầu và mở lại khung giờ | Task 2 |
| 2. Giữ nguyên lịch đã đến giờ hoặc đã qua | Task 2 |
| 3. Từ chối hủy lại và đồng bộ hai tab | Task 1 |
| 4a, 4b. Hủy đúng các buổi còn lại hoặc từ chối khi không có buổi hợp lệ | Task 3 |
| 5. Đọc và xử lý được dữ liệu v0.1 | Chuẩn bị trước Task 1 và kiểm tra sau Task 3 ở cuối kế hoạch |

## Cách làm chung

- **Trước khi sửa mã**, chuẩn bị dữ liệu v0.1 và bản sao lưu `server/data.db` theo mục cuối. Chạy `npm test` để xác nhận 8/8 test sẵn có của `tests/booking-basics.test.js` đều xanh trên `v0.1`.
- Với từng task (`1`, `2`, `3`), tuân thủ nghiêm ngặt quy trình Đỏ → Xanh:
  1. **Bước Đỏ:** Chỉ viết test mới trong `tests/cancel-booking-rules.test.js` (không sửa `server/`, `src/` hay `tests/booking-basics.test.js`). Chạy toàn bộ `npm test`, kiểm tra test mới trượt đúng vì chưa có hành vi từ chối (không trượt vì lỗi cú pháp/đường dẫn; nếu có test đối chứng dương tính xanh ngay thì rà soát và ghi rõ lý do vào `docs/delegation-log.md`). Lưu kết quả vào `docs/evidence/red-<số>.txt` và commit `test: ...`.
  2. **Bước Xanh:** Chỉ viết code sản phẩm trong `server/` hoặc `src/` (tuyệt đối không sửa thư mục `tests/`). Kiểm tra `git diff tests/` phải trống, chạy toàn bộ `npm test` đều qua, lưu kết quả vào `docs/evidence/green-<số>.txt` và commit `feat: ...`.
- Mỗi test dùng `startTestServer` từ `tests/support/app-server.js` với SQLite tạm riêng để không đụng `server/data.db`. Dùng `app.book`, `app.listBookings()` và `app.api` để kiểm tra `PATCH /api/bookings/:id/cancel` rồi đọc lại trạng thái từ API để đối chiếu dữ liệu đã lưu.
- Khi kiểm tra bằng trình duyệt, chạy máy chủ ứng dụng đã build (`npm run build` + `npm start` tại `http://localhost:5191`, hoặc `npm run server` + `npm run dev` tại `http://localhost:5190`). Chỉ bấm nút trực tiếp trên giao diện với lịch của `Nam`, không gọi API tay. Ngày hiển thị trên giao diện dùng `DD/MM/YYYY`, dữ liệu API dùng `YYYY-MM-DD`.

## Task 1 — Từ chối hủy lại và hiển thị lỗi trên Lịch của tôi

**Tệp và tên.** Tạo `tests/cancel-booking-rules.test.js`, sửa `server/index.js` và `src/MyBookingsView.jsx`. Dùng tên tiếng Anh dạng camelCase, động từ cho hàm như `cancelBooking`, `loadBookings`, danh từ cho biến như `targetBooking`, `cancelError`, `loadError`.

### Đỏ

1. **Hủy lịch đơn hai lần.** Tạo lịch tương lai, hủy `single` lần đầu thành công rồi hủy lại cùng ID. Mong đợi `409` với đúng `{"error":"Lịch đặt này đã được hủy trước đó"}`. Vẫn chỉ có một bản ghi cùng ID, trạng thái `cancelled`. Hiện lần hai trả `200` và `cancelledIds` rỗng.
2. **Hủy chuỗi từ một buổi đã hủy.** Tạo ba buổi tương lai, hủy riêng buổi đầu rồi gửi `following` từ chính buổi đó. Mong đợi cùng lỗi `409`, hai buổi sau vẫn `booked`. Hiện trả `200` và hủy luôn hai buổi sau.
3. **Giao diện khi nhận lỗi.** Sau khi phần API đã trả `409`, làm thử kịch bản hai tab bên dưới trước khi sửa React. Hiện hộp thoại vẫn che lỗi và thẻ ở tab thứ hai chưa đồng bộ.

### Xanh và dọn mã

- Trong nhánh hủy dùng chung cho `PATCH` và `POST`, giữ kiểm tra không tìm thấy trước tiên với `404` và `Không tìm thấy lịch đặt`. Ngay sau đó, nếu `status === 'cancelled'` thì trả lỗi `409` ở trên trước khi xét thời gian hoặc phạm vi. Cả hai test phải qua và không có lần ghi thứ hai.
- Trong `handleConfirmCancel`, khi nhận lỗi `409` hoặc `404`, đặt `confirmTarget` về `null`, hiện nội dung `error` từ API bằng kiểu đỏ `.feedback.error` và gọi lại `loadBookings` cho Nam. Tách lỗi hủy khỏi lỗi tải vì `loadBookings` hiện xóa `error` khi bắt đầu. Giữ lỗi hủy sau khi tải xong, xóa khi thử thao tác mới và luôn giải phóng `cancelling`. Khi thành công, tiếp tục cập nhật theo `cancelledIds`.

### Tự bấm trên trình duyệt · Tiêu chí 3

1. Vào **Đặt phòng**, tạo “Họp rà soát thiết kế” ngày mai, 14:00–15:00. Mở **Lịch của tôi** trong hai tab, kiểm tra cả hai đều ghi **Đã đặt**. Thử **Hủy lịch → Quay lại** và kiểm tra thẻ vẫn **Đã đặt**.
2. Tab 1 chọn **Hủy lịch → Xác nhận hủy**. Giữ nguyên tab 2, không tải lại, thực hiện cùng thao tác. Hộp thoại phải đóng, dòng đỏ “Lịch đặt này đã được hủy trước đó” vẫn rõ sau khi danh sách tự tải lại. Thẻ chuyển thành **Đã hủy** và mất nút **Hủy lịch**.
3. Lặp lại với một lịch **Lặp hằng tuần** ba tuần trong tương lai. Trên cùng buổi đầu, tab 1 chọn **Chỉ hủy buổi này**, tab 2 chọn **Hủy các buổi còn lại**. Tab 2 phải báo cùng lỗi, chỉ buổi đầu **Đã hủy**, hai buổi sau vẫn **Đã đặt**.

## Task 2 — Chặn hủy đơn từ đúng phút bắt đầu

**Tệp và tên.** Sửa `tests/cancel-booking-rules.test.js` (ở bước Đỏ 2) và `server/index.js` (ở bước Xanh 2). Không tạo tệp giả lập đồng hồ (`fixed-clock.js`) hay dùng `NODE_OPTIONS` can thiệp tiến trình con trên Windows; thay vào đó tính mốc ngày hôm qua, hôm nay, ngày mai và giờ địa phương hiện tại (`getLocalDateTime`) trực tiếp trong test để vừa sát giờ máy chủ thật vừa chạy ổn định trên mọi môi trường. Dùng tên tiếng Anh có nghĩa dạng camelCase như `getCurrentLocalDateTime`, `hasBookingStarted`, `currentDate`, `currentTime`, `startTime`.

### Đỏ

| Ca kiểm thử độc lập | Kỳ vọng | Trước khi sửa |
| --- | --- | --- |
| Hủy `single` lịch ở ngày hôm qua (`23:00–23:30`) | Trả `409` với `{"error":"Không thể hủy lịch đã bắt đầu"}`, bản ghi giữ `status: 'booked'` | Trả `200` và đổi sang `cancelled` (Trượt) |
| Hủy `single` lịch ngay trong ngày hôm nay nhưng đã tới/qua giờ bắt đầu (`00:00–00:30` hôm nay và mốc đúng bằng phút hiện tại `currentTime`) | Cả hai trả `409` với `{"error":"Không thể hủy lịch đã bắt đầu"}`, vẫn giữ `booked` (đồng thời đối chứng trong cùng bài/bộ test rằng lịch chưa tới giờ bắt đầu trong cùng ngày `23:58–23:59` hoặc ngày mai vẫn hủy được `200` để chống lỗi chặn nhầm cả ngày hôm nay) | Lịch đã bắt đầu trong ngày vẫn trả `200` và đổi sang `cancelled` (Trượt) |
| Hủy một buổi đã qua bằng `scope: 'following'` khi bản ghi không thuộc chuỗi lặp (`seriesId == null`) | Xử lý như lịch đơn, trả `409` với `{"error":"Không thể hủy lịch đã bắt đầu"}`, giữ nguyên `booked` | Trả `200` và đổi sang `cancelled` (Trượt) |

### Xanh và dọn mã

- Bổ sung `start_time AS startTime` vào truy vấn lấy lịch mục tiêu. Đọc đồng hồ máy chủ một lần mỗi yêu cầu. Dùng các thành phần ngày, giờ địa phương, thêm số 0 để đủ `YYYY-MM-DD` và `HH:MM`. Tránh lấy ngày UTC từ `toISOString()`.
- Trong nhánh hủy đơn, sau kiểm tra trạng thái, từ chối nếu ngày đã qua hoặc cùng ngày và `startTime <= currentTime`. Bỏ qua giây và giờ kết thúc. Ngày sau hoặc cùng ngày nhưng bắt đầu muộn hơn vẫn hủy được. Giữ `single` làm mặc định. Để Task 3 xét từng buổi khi chọn `following` có `seriesId`.
- Kiểm tra lại các ca bị từ chối đều trả đúng lỗi, giữ nguyên trạng thái và khung giờ. Hai ca cho phép vẫn trả đúng ID và đặt lại thành công. Tách phép so sánh thành `hasStarted` để dùng chung.

### Tự bấm trên trình duyệt · Tiêu chí 1 và 2

1. Ở **Đặt phòng**, tạo “Họp kế hoạch quý 1” tại Phòng Sen ngày mai 09:00–10:00. Vào **Lịch của tôi → Hủy lịch → Xác nhận hủy**. Hộp thoại đóng, thẻ còn đó với nhãn **Đã hủy**, mất nút hủy kể cả sau khi tải lại. Trong **Phòng họp**, lọc đúng ngày và kiểm tra khung 09:00–10:00 đã trống. Lặp lại với lịch hôm nay 23:58–23:59 nếu còn đủ thời gian xác nhận trước 23:58.
2. Tìm “Họp nhóm tuần” ngày 14/12/2026 nếu vẫn **Đã đặt** và đã qua, hoặc tạo lịch vào hôm qua. Thử hủy và xác nhận. Hộp thoại đóng, hiện dòng đỏ “Không thể hủy lịch đã bắt đầu”. Tải lại, thẻ vẫn **Đã đặt**, khung giờ vẫn có trong **Phòng họp**. Thử thêm với lịch hôm nay 00:00–00:30 sau khi đã đến giờ bắt đầu.

## Task 3 — Chỉ hủy các buổi chưa bắt đầu từ buổi được chọn

**Tệp và tên.** Sửa `tests/cancel-booking-rules.test.js` và `server/index.js`. Dùng tên tiếng Anh camelCase như `getEligibleBookings`, `seriesId`, `selectedDate`, `eligibleBookings`, `cancelledIds`. Giữ cách cập nhật thẻ theo ID của `src/MyBookingsView.jsx`.

### Đỏ

1. **4a, chuỗi có cả buổi đã bắt đầu và buổi chưa bắt đầu.** Tạo chuỗi lặp 4 tuần bắt đầu cách hôm nay 14 ngày (2 buổi đầu ở quá khứ/đã bắt đầu, 2 buổi sau ở tương lai chưa bắt đầu). Gửi `PATCH` với `scope: 'following'` từ buổi đầu chuỗi. Mong đợi `200`, `cancelledIds` chỉ chứa đúng 2 ID của hai buổi chưa bắt đầu theo thứ tự ngày tăng dần; 2 buổi đầu vẫn giữ `status: 'booked'`, 2 buổi sau chuyển sang `cancelled`. Trước khi có code Task 3: nếu buổi đầu đã qua bị chặn nhầm ở nhánh đơn thì trả `409`, hoặc nếu nhánh `following` cũ chạy thẳng thì trả cả 4 ID và hủy luôn 2 buổi đã qua (Trượt).
2. **4b, chuỗi không còn buổi nào chưa bắt đầu từ điểm chọn trở đi.** Tạo chuỗi 2 tuần đều đã qua (ví dụ cách hôm nay 14 ngày và 7 ngày), gửi `scope: 'following'` từ buổi đầu; đồng thời kiểm tra chuỗi có buổi đầu đã qua và buổi tương lai duy nhất phía sau đã bị hủy lẻ từ trước. Mong đợi cả hai trả `409` với `{"error":"Không thể hủy lịch đã bắt đầu"}` và không đổi trạng thái bất kỳ buổi nào. Trước khi có code: trả `200` và hủy cả buổi đã qua (Trượt).

### Xanh và dọn mã

- Với `following` trên buổi `booked` có `seriesId`, lấy ID, ngày và giờ bắt đầu của các buổi cùng chuỗi, `date >= existing.date`, còn `booked`, theo thứ tự ngày rồi ID. Dùng `hasStarted` với cùng mốc thời gian của yêu cầu để loại từng buổi đã bắt đầu. Buổi được chọn đã qua vẫn có thể dẫn tới các buổi hợp lệ sau đó.
- Nếu danh sách rỗng, trả lỗi `409` trước khi ghi. Nếu có, thay câu lệnh cập nhật toàn bộ buổi từ ngày chọn bằng thao tác chỉ cập nhật các ID đủ điều kiện trong một giao dịch. Trả `200` với chính các ID đã đổi. Các test phải khớp cả mảng `cancelledIds` lẫn trạng thái đọc lại của từng buổi.

### Tự bấm trên trình duyệt · Tiêu chí 4a và 4b

1. Trong **Đặt phòng**, tạo “Giao ban thử” với **Lặp hằng tuần**, ba tuần, bắt đầu từ hôm qua. Chọn giờ trống ở cả ba tuần. Tại **Lịch của tôi**, trên buổi đầu chọn **Hủy lịch → Hủy các buổi còn lại**. Buổi đầu vẫn **Đã đặt**, hai buổi tới **Đã hủy**. Tải lại và đối chiếu trong **Phòng họp** theo từng ngày, chỉ hai khung tương lai được mở lại.
2. Tạo chuỗi hai tuần khác bắt đầu cách hôm nay 14 ngày, buổi cuối cách hôm nay 7 ngày. Thực hiện cùng thao tác từ buổi đầu. Hộp thoại đóng, hiện dòng đỏ “Không thể hủy lịch đã bắt đầu”, cả hai buổi vẫn **Đã đặt** sau khi tải lại.

## Bảo toàn dữ liệu v0.1 và quay lại khi cần · Tiêu chí 5

### Trước Task 1

1. Trên mã v0.1 (thẻ Git `v0.1`, bản `a839cd7`), dùng giao diện tạo “Lịch đặt từ bản 0.1” tại Phòng Trúc, 10:00–11:00 ngày 20/01/2027 hoặc một ngày khác còn ở tương lai khi nghiệm thu. Ghi lại các phòng, lịch của Nam, trạng thái và khung giờ đang có, kể cả ngày 14/12/2026 và 15/12/2026.
2. Dừng máy chủ và mọi tiến trình ghi SQLite. Sao lưu `server/data.db` ra vị trí riêng có ghi ngày giờ, kiểm tra bản sao trước khi nâng cấp. Tệp này được Git bỏ qua. Dùng một bản sao riêng qua `DB_PATH` cho các lần bấm thử Task 1–3 để cách ly lịch thử.

### Sau Task 3

1. Dừng máy chủ thử, bỏ cấu hình `DB_PATH` tạm và khởi động v0.2 trên **chính tệp `server/data.db` của v0.1**. Giữ nguyên `server/db.js` và cấu trúc bảng. Không xóa tệp, tạo lại bảng, nạp lại dữ liệu mẫu hay cập nhật hàng loạt lịch cũ.
2. Đối chiếu **Phòng họp** và **Lịch của tôi** với danh sách đã ghi trước khi thử hủy. Lịch cũ đã bắt đầu còn **Đã đặt** khi hủy bị từ chối với “Không thể hủy lịch đã bắt đầu”. Hủy “Lịch đặt từ bản 0.1” khi chưa tới giờ phải thành công. Tải lại, thẻ vẫn **Đã hủy** và Phòng Trúc trống khung 10:00–11:00 đúng ngày đã chọn.

### Quay lại v0.1

1. Dừng v0.2, sao lưu riêng cơ sở dữ liệu mới nhất và giữ nguyên mã đang làm. Mở mã tại thẻ `v0.1` ở thư mục riêng bằng `git worktree add --detach ../booking-v0.1 v0.1`. Trong thư mục này, chạy `npm ci`, `npm run build`, đặt `DB_PATH` trỏ đến đường dẫn tuyệt đối của tệp `server/data.db` hiện có ở dự án gốc rồi chạy `npm start`. Chỉ chạy một máy chủ trên tệp này.
2. Mặc định giữ dữ liệu mới nhất vì hai bản dùng cùng cấu trúc. Chỉ khi cần phục hồi đúng thời điểm trước nâng cấp, dừng máy chủ và dùng bản sao lưu v0.1 đã kiểm tra. Các thay đổi sau thời điểm sao lưu sẽ không có trong bản phục hồi. Mở `http://localhost:5191`, đối chiếu phòng, lịch, trạng thái và khung giờ với bản dữ liệu đã chọn.
