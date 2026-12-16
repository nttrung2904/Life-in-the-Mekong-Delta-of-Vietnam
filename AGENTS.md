# Hướng dẫn làm việc trong workspace

## Phạm vi

- Mã chính của Nông trại miền Tây nằm trong `farm/`. Mặc định sửa tại đây khi yêu cầu nhắc đến game. Chỉ sửa `farm - codex/` khi yêu cầu chỉ rõ thư mục đó.
- Mở `farm/Nông trại miền Tây.html` trực tiếp trong trình duyệt. Game dùng Canvas, CSS và JavaScript thuần. Các thẻ `script` dùng chung phạm vi toàn cục và được nạp theo thứ tự trong HTML.
- Giữ nội dung giao diện và hướng dẫn chơi bằng tiếng Việt có dấu. Xem `farm/HUONG_DAN.md` để đối chiếu cách chơi.

## Vị trí mã

- `world.js` định nghĩa bản đồ, công trình, đường và vùng va chạm. `render.js` cùng các tệp `*-art.js` phụ trách hình ảnh Canvas.
- `game.js` quản lý vòng lặp, điều khiển và bản lưu. Khi thêm dữ liệu lưu, cập nhật cả trạng thái mới lẫn bước đọc bản lưu cũ. Giữ khóa `nongtrai_v2` để người chơi tiếp tục tiến trình.
- `traffic.js`, `traffic-control.js`, `overtaking.js` và `road-routing.js` xử lý giao thông. Khi sửa tuyến, giữ đúng chiều đường, kiểm tra va chạm và giữ xe ngoài đất riêng của trang trại. Kiểm tra lối thoát ở giao lộ và vạch sang đường, kể cả khi có xe giao hàng hoặc shipper.

## Kiểm tra thay đổi

- Kiểm tra cú pháp JavaScript từ thư mục gốc bằng PowerShell:

  ```powershell
  Get-ChildItem -LiteralPath farm -Filter *.js -File | ForEach-Object {
      node --check $_.FullName
      if ($LASTEXITCODE -ne 0) { throw "Lỗi cú pháp trong $($_.Name)" }
  }
  ```

- Mở game trong trình duyệt và thử luồng vừa sửa từ thao tác của người chơi. Với thay đổi giao thông, chạy qua nhiều chu kỳ đèn và kiểm tra hàng chờ có tiếp tục di chuyển. Với thay đổi bản lưu, thử mở lại cả bản lưu cũ lẫn bản lưu mới bằng dữ liệu kiểm tra.
