# Ngự Kiếm Phi Thăng

Game tu tiên cưỡi kiếm 3D chạy trên trình duyệt, đồ họa phong cách tranh sơn mài Việt Nam (then, son, vàng quỳ, vỏ trứng).

![Màn hình chính: kiếm khách nón lá đứng trên phi kiếm trước vầng dương vỏ trứng](docs/images/title.jpg)

## Năm cảnh giới

| | |
|---|---|
| ![Luyện Khí](docs/images/luyen-khi.jpg)<br>**Luyện Khí**: bình minh son | ![Trúc Cơ](docs/images/truc-co.jpg)<br>**Trúc Cơ**: thanh lục sơn thủy |
| ![Kim Đan](docs/images/kim-dan.jpg)<br>**Kim Đan**: then dạ, trăng vỏ trứng | ![Nguyên Anh](docs/images/nguyen-anh.jpg)<br>**Nguyên Anh**: tuyết trắng |
| ![Hóa Thần](docs/images/hoa-than.jpg)<br>**Hóa Thần**: thiên giới dát vàng | |

## Độ thiên kiếp

| | |
|---|---|
| ![Lôi kiếp](docs/images/loi-kiep.jpg)<br>**Lôi kiếp**: tránh cột sét | ![Kiếp long](docs/images/kiep-long.jpg)<br>**Kiếp long**: phá hết long châu |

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
