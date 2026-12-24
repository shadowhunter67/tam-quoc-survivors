# Tướng Sinh Tồn

Game sinh tồn pixel art chủ đề cờ tướng, chạy ngay trên trình duyệt: **https://shadowhunter67.github.io/tuong-sinh-ton/**

Bạn chỉ cần di chuyển (phím mũi tên, WASD, hoặc chạm và kéo), các quân Xe, Pháo, Mã tự ra đòn. Trụ đến phút thứ 4 rồi hạ Tướng đen.

## Chơi nhóm (tối đa 4 người)

1. Một người bấm **Chơi nhóm**, **Tạo phòng mới**, rồi **Chép link mời** gửi cho bạn bè.
2. Người nhận mở link, bấm **Vào phòng**.
3. Chủ phòng bấm **Bắt đầu**.

Các trình duyệt nối thẳng với nhau bằng WebRTC, máy chủ công cộng của PeerJS chỉ giúp tìm phòng (và chuyển tiếp dữ liệu nếu không nối thẳng được). Người trong phòng có thể thấy địa chỉ IP của nhau. Chủ phòng thoát thì trận dừng.

## Chạy trong mạng LAN

`npm install` rồi `node host.js 80`, các máy cùng mạng mở `http://survivors.local`.

## Các file

- `sim.js`: luật chơi. `room.js`: phòng chơi nhóm. `net.js`: kết nối. `view.js`: hình, tiếng, giao diện. `host.js`: máy chủ LAN.
- `node test-sim.js 1 luat`: kiểm tra luật chơi.
- `thu-vien/`: [PeerJS](https://github.com/peers/peerjs) 1.5.5, giấy phép MIT.
