# Ngự Kiếm Phi Thăng

Game tu tiên cưỡi kiếm 3D chạy trên trình duyệt, đồ họa phong cách tranh sơn mài Việt Nam (then, son, vàng quỳ, vỏ trứng).

## Chạy thử

Không cần build. Mở một máy chủ tĩnh trong thư mục này rồi vào http://localhost:8000

```bash
python3 -m http.server 8000
```

## Điều khiển

| Thao tác | Máy tính | Điện thoại |
|---|---|---|
| Lái kiếm | Chuột hoặc WASD | Kéo ngón tay |
| Phóng kiếm | Chuột trái hoặc Space | Tự động |
| Lướt | Shift hoặc chuột phải | Ấn 風 |
| Vạn kiếm quy tông | E | Ấn 萬 |
| Tạm dừng, ngắm cảnh | Esc | Nút tạm dừng |

## Cấu trúc

- `js/shaders.js`: chất liệu sơn mài, bảng màu, hậu kỳ
- `js/models.js`: mô hình và tranh vẽ sinh bằng mã
- `js/world.js`: đường bay, núi, mây, vật cản
- `js/game.js`: vòng lặp chính, kiếm trận, yêu quái, thiên kiếp, máy quay
- `js/audio.js`: nhạc và hiệu ứng tổng hợp

## Thành phần bên thứ ba

- three.js 0.160.0 (MIT)
- Font Charm, Be Vietnam Pro, Yuji Boku (SIL Open Font License 1.1)
