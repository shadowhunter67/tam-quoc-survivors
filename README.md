# Tam Quốc Survivors

Game survivors pixel art chủ đề Tam Quốc, chạy ngay trên trình duyệt: **https://shadowhunter67.github.io/tam-quoc-survivors/**

Bạn chỉ cần di chuyển (phím mũi tên, WASD, hoặc chạm và kéo), kỹ năng tự ra đòn. Trụ đến phút thứ 4 rồi hạ chủ tướng địch.

- 36 tướng Thục, Ngụy, Ngô, Tấn, Quần hùng, mỗi người một buff và một tuyệt kỹ riêng, không ai giống ai.
- Vào trận với tuyệt kỹ của tướng mình, rồi nhặt thêm tuyệt kỹ của 35 tướng còn lại (mượn thì sát thương còn 75%). 11 thẻ bổ trợ; tuyệt kỹ nào cũng có bản tiến hóa; mang tối đa 6 ô, ghép kỹ năng với bổ trợ thì hai thẻ còn một ô. Công thức hiện bằng hình trên thẻ và trong **Bảng ghép**.
- Mỗi lần lên cấp được thêm 5 điểm tiềm năng cho Sức mạnh, Nội công, Thân pháp hoặc Sinh khí. Tuyệt kỹ của chính tướng mình đã tiến hóa mà đủ hai chỉ số yêu cầu thì lên bậc **Tối thượng**: 36 chiêu, mỗi chiêu một cách đánh.
- Quân địch rơi rương đồng, bạc, vàng: mở ra chọn thẻ ngay, thẻ được cộng tới 1, 2, 3 cấp. Nhặt nam châm thì mọi thứ trên bản đồ bay về người nhặt.
- Vàng nhặt được dùng trong **Cửa hàng**: 10 ngựa chiến và các món rèn luyện, giữ mãi giữa các ván.
- 5 trận: Loạn Khăn Vàng, Hổ Lao Quan, Quan Độ, Xích Bích, Gò Ngũ Trượng. Trận nào cũng chọn được ngay; trận 5 là vô hạn: vẫn 6 ô, nâng hết cả 6 thì mỗi trùm hạ được cho thêm 1 ô.
- Ngũ hành: mỗi phe và mỗi trận mang một hành. Khắc hành của trận thì đánh mạnh hơn 20%, bị khắc thì yếu đi 15%.
- Trang bị: hạ trùm rơi đồ trắng, xanh hoặc báu vật hoàng kim riêng của từng tướng; trùng món thì tự rèn thêm một bậc. Dữ liệu ở `trang-bi.js`.
- Quân địch học thêm chiêu theo thời gian (chùm tên, ném đá, tử sĩ, mưa tên); đứng yên một chỗ là bị ném đá lửa. Chi tiết trùm và cách né có trong wiki.
- 5 trùm, mỗi người một bộ chiêu riêng có vệt đỏ báo trước: Trương Giác gọi sét, Lữ Bố lao ba lần, Viên Thiệu dựng tường tên, Tào Tháo mọc hàng kiếm, Tư Mã Ý hiện ra sau lưng. Dưới nửa máu trùm nổi giận, thêm một chiêu và tung chiêu tủ riêng. Cả 36 trùm đều có biểu tượng, màu và hoa văn đòn đánh riêng. Ở trận vô hạn, cả 36 tướng đều có thể ra làm trùm, mỗi người một bộ chiêu.

## Chơi nhóm (tối đa 10 người)

1. Một người bấm **Chơi nhóm**, **Tạo phòng mới**, rồi **Chép link mời** gửi cho bạn bè.
2. Người nhận mở link, bấm **Vào phòng**.
3. Chủ phòng bấm **Bắt đầu**. Chơi nhóm luôn đánh trận 5; đang đánh vẫn có người vào thêm được, rớt mạng thì tự nối lại.

9 kỳ duyên, mỗi bộ năm tướng (xem trong **Bảng ghép** hoặc wiki): đội có từ 2 tướng cùng bộ thì mỗi người nhận 25% nội tại của từng đồng đội trong bộ, đủ cả 5 thì có thêm hợp kích. 55 kỳ duyên cũ đang tạm tắt, xem `TAT` trong `ky-duyen.js`.

Các trình duyệt nối thẳng với nhau bằng WebRTC, máy chủ công cộng của PeerJS chỉ giúp tìm phòng; mạng chặn nối thẳng thì chưa vào được. Người trong phòng có thể thấy địa chỉ IP của nhau. Chủ phòng thoát giữa trận thì một máy khác tự lên thay và trận tiếp tục.

## Chạy trong mạng LAN

`npm install` rồi `node host.js 80`, các máy cùng mạng mở `http://survivors.local`.

## Các file

- `sim.js`: luật chơi. `tuyet-ky.js`: tuyệt kỹ riêng của 36 tướng. `ky-duyen.js`: ngựa chiến và kỳ duyên khi chơi nhóm. `trum.js`: chiêu tủ của 36 trùm. `trum-ve.js`: hình đòn của trùm. `room.js`: phòng chơi nhóm. `net.js`: kết nối. `view.js`: hình, tiếng, giao diện. `host.js`: máy chủ LAN.
- `node test-sim.js 1 luat`: kiểm tra luật chơi.
- `node dong-dau.js`: đóng dấu phiên bản, chạy trước khi đẩy lên để người chơi nhận được bản mới.
- `canh.js`, `anh/`: cảnh năm chiến trường, quân địch riêng từng trận, tranh nền; ảnh do `cat-canh.py` cắt sẵn.
- `thu-vien/`: [PeerJS](https://github.com/peers/peerjs) 1.5.5, giấy phép MIT; font [Dela Gothic One](https://github.com/syakuzen/DelaGothic), giấy phép OFL 1.1.
- `wiki.html`, `wiki.js`: wiki tuyệt kỹ 36 tướng, có số liệu từng cấp, bảng so sánh và sân tập; số lấy thẳng từ `sim.js`, riêng lời giải thích cách ra đòn (`CO_CHE`) phải sửa tay khi đổi kỹ năng.
- `hieu-ung.js`: hiệu ứng kỹ năng. `may-choi.js`: người chơi máy, mở `index.html?may-choi=3` để xem máy tự chơi nhanh gấp 3.
- `node cham-game.js`: máy chơi hơn nghìn ván rồi chấm lỗi, độ khó, nhịp chơi, cân bằng; báo cáo ở `bao-cao/danh-gia.md`.

## Lưu dữ liệu

Tiến độ nằm trong trình duyệt của người chơi. Ai muốn giữ khi đổi máy thì bấm nút hình người và đăng nhập Google, game tự lưu lên Firestore (`tai-khoan.js`, luật truy cập ở `firestore.rules`). Không đăng nhập thì không gửi gì lên mạng.

Bảng xếp hạng trận 5 (`xep-hang.js`) ai cũng xem được. Muốn có tên thì đăng nhập Google và tự chọn tên hiện ra; bảng chỉ ghi tên đó, tướng, cấp và thành tích.
