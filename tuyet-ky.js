// Tuyệt kỹ: mỗi tướng khởi đầu với kỹ năng của mình, trong trận nhặt được tuyệt kỹ của mọi tướng khác. Nạp TRƯỚC sim.js. Mã kỹ năng = 'k_' + mã tướng.
// Thêm tướng: thêm một dòng ở D và một hàm cùng mã ở ra(). HE là hệ số sát thương để cân bằng, do máy dò ra (xem cham-game.js).
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, DT = 1 / 60;
  // mã: [tên, mô tả, [màu chính, màu sáng], bổ trợ để tiến hóa, sát thương, hồi chiêu, số lượng, số lượng tăng mỗi 2 cấp, cỡ/tầm, chữ khi tăng số lượng, tên tiến hóa, mô tả tiến hóa, số lượng tiến hóa]
  const D = {
    luubi: ['Song Cổ Kiếm', 'Hai nhát kiếm bắt chéo trước mặt, chém trúng từ 3 quân thì hồi 1 máu', ['#4fbf6a', '#ffe9a0'], 'binhphap', 20, 1.15, 2, 0, 125, 'Kiếm dài hơn', 'Nhân Đức Vô Địch', 'Chém kín bốn phía, hồi 3 máu mỗi lượt trúng', 4],
    quanvu: ['Thanh Long Yển Nguyệt', 'Vung ra luồng đao khí hình trăng khuyết, xuyên mọi quân', ['#2fae5e', '#d8ffe0'], 'baokich', 30, 1.5, 1, 1, 40, 'Thêm một luồng đao khí', 'Quá Ngũ Quan', 'Năm luồng đao khí lớn tỏa rộng', 5],
    truongphi: ['Xà Mâu Liên Thứ', 'Đâm liên tiếp ba nhát xà mâu cực dài', ['#c83a2e', '#ffd0a0'], 'mau', 17, 1.2, 3, 1, 190, 'Thêm một nhát đâm', 'Vạn Nhân Địch', 'Chín nhát đâm, làm choáng 0,4 giây', 9],
    trieuvan: ['Thất Tiến Thất Xuất', 'Ngọn thương lao qua lại từ quân này sang quân khác', ['#4f9dff', '#ffffff'], 'chienma', 25, 1.5, 4, 2, 24, 'Lao thêm hai quân', 'Trường Bản Đơn Kỵ', 'Hai ngọn thương cùng lao qua 14 quân', 14],
    gialuong: ['Thất Tinh Đàn', 'Gọi sao băng rơi xuống đầu quân địch', ['#5f7dff', '#e6f0ff'], 'binhphap', 26, 1.8, 3, 1, 52, 'Thêm một ngôi sao', 'Thất Tinh Tục Mệnh', 'Bảy sao lớn giáng xuống liên hồi', 7],
    macsieu: ['Tây Lương Phi Kỵ', 'Một hàng ngựa chiến xông thẳng, giẫm choáng quân địch', ['#e8e2d0', '#ffffff'], 'yencuong', 24, 2.4, 3, 1, 27, 'Thêm một ngựa', 'Thiên Lý Truy Kích', 'Tám ngựa chiến quét ngang chiến trường', 8],
    hoangtrung: ['Bách Bộ Xuyên Dương', 'Mũi tên vàng xuyên thấu, nhắm quân khỏe nhất, dễ chí mạng', ['#ffb43c', '#fff3b0'], 'yencuong', 58, 1.5, 1, 1, 16, 'Thêm một mũi tên', 'Định Quân Sơn', 'Bốn mũi tên thần, chí mạng gần như chắc chắn', 4],
    nguydien: ['Phản Cốt Đao', 'Những lưỡi đao xoáy tròn từ người lan ra', ['#a03048', '#ff9ab0'], 'giap', 19, 2, 2, 1, 150, 'Thêm một lưỡi đao', 'Cuồng Cốt Loạn Vũ', 'Bảy lưỡi đao xoáy rộng', 7],
    nguyetanh: ['Mộc Ngưu Lưu Mã', 'Đặt trâu gỗ tự bắn tên trong 5 giây', ['#a8743c', '#ffe0a0'], 'luong', 13, 5, 1, 1, 24, 'Bắn thêm một mũi mỗi lượt', 'Bách Cơ Xảo', 'Trâu gỗ bắn sáu mũi mỗi lượt', 6],
    taothao: ['Ỷ Thiên Kiếm', 'Hàng kiếm khổng lồ mọc lên từ đất, chạy về phía địch', ['#5a78d8', '#dfe8ff'], 'baokich', 24, 1.6, 5, 1, 38, 'Thêm một thanh kiếm', 'Hiệu Lệnh Thiên Hạ', 'Ba hàng kiếm cùng mọc', 8],
    hahaudon: ['Bạt Thỉ Đạm Tinh', 'Tên bắn ra mọi hướng, máu càng ít càng nhiều tên', ['#e0483a', '#ffc0a0'], 'mau', 15, 1.4, 8, 2, 9, 'Thêm hai mũi tên', 'Độc Nhãn Cuồng Nộ', 'Hai mươi mũi tên, máu ít thì gấp đôi', 20],
    truonglieu: ['Tiêu Dao Tân', 'Chớp nhoáng chém từng quân ở gần, làm khựng lại', ['#38b8d8', '#e0fbff'], 'chienma', 24, 1.2, 3, 1, 200, 'Chém thêm một quân', 'Uy Chấn Tiêu Dao', 'Chém mười quân trong nháy mắt', 10],
    dienvi: ['Song Thiết Kích', 'Cặp kích sắt quay quanh người, lúc thu lúc mở', ['#8b93a0', '#ffffff'], 'giap', 20, 2.9, 2, 1, 120, 'Thêm một kích', 'Tử Thủ Uyển Thành', 'Sáu kích sắt quay rộng', 6],
    huachu: ['Hổ Si Chấn Địa', 'Đấm đất tạo sóng xung kích lan ra, hất và làm choáng', ['#d89a3c', '#ffe9b0'], 'mau', 34, 2.4, 1, 0, 150, 'Sóng lan xa hơn', 'Lõa Y Đấu Mã Siêu', 'Ba đợt sóng liên tiếp', 3],
    tumay: ['Ưng Thị Lang Cố', 'Đánh dấu quân địch, sau 0,8 giây dấu ấn nổ tung', ['#8a3fd0', '#e8c0ff'], 'vanmay', 32, 1.8, 2, 1, 74, 'Thêm một dấu ấn', 'Đoạt Thiên Hạ', 'Bảy dấu ấn cùng nổ', 7],
    quachgia: ['Thiên Đố Kỳ Mưu', 'Rải bẫy băng quanh người, địch giẫm phải thì nổ và chậm lại', ['#58b8f0', '#f0fbff'], 'thuoc', 32, 2.4, 2, 1, 78, 'Thêm một bẫy', 'Thập Thắng Thập Bại', 'Bảy bẫy băng, nổ làm đóng băng 1 giây', 7],
    tonsach: ['Bá Vương Thương', 'Loạt thương ngắn bắn xòe ở cự ly gần, đẩy lùi mạnh', ['#e05a2a', '#ffe0b0'], 'trong', 17, 1.1, 5, 1, 13, 'Thêm một mũi thương', 'Tiểu Bá Vương', 'Mười hai mũi thương xòe rộng', 12],
    tonquyen: ['Hổ Bôn', 'Thả hổ rượt cắn quân địch', ['#f08a2a', '#fff0c0'], 'vanmay', 20, 2.6, 1, 1, 24, 'Thêm một con hổ', 'Giang Đông Mãnh Hổ', 'Năm con hổ săn mồi', 5],
    chudu: ['Liệt Hỏa Cầm Khúc', 'Tiếng đàn hóa thành vòng lửa lan ra bốn phía', ['#ff5a2a', '#ffe08a'], 'trong', 11, 2.6, 5, 1, 44, 'Thêm một đốm lửa', 'Khúc Phượng Cầu Hoàng', 'Mười đốm lửa lớn', 10],
    lucton: ['Hỏa Long', 'Rồng lửa bò theo quân địch, để lại vệt cháy', ['#ff7a1f', '#fff0a0'], 'luong', 20, 3, 1, 1, 27, 'Thêm một con rồng', 'Hỏa Thiêu Liên Doanh', 'Bốn rồng lửa cùng lúc', 4],
    camninh: ['Cẩm Phàm Neo', 'Ném mỏ neo rồi giật về, kéo quân địch theo', ['#d8a83c', '#fff0b8'], 'yencuong', 25, 1.9, 1, 1, 27, 'Thêm một mỏ neo', 'Bách Kỵ Kiếp Doanh', 'Năm mỏ neo quét khắp nơi', 5],
    thuonghuong: ['Cung Yêu Tiễn Vũ', 'Gọi mưa tên trút xuống chỗ địch đứng', ['#f0508a', '#ffd8e8'], 'trong', 8, 2.4, 1, 1, 76, 'Thêm một đám mưa tên', 'Kiêu Cơ Loạn Tiễn', 'Bốn đám mưa tên', 4],
    lubo: ['Phương Thiên Họa Kích', 'Bổ kích thành hình chữ thập cực dài', ['#d8203a', '#ffb0b0'], 'baokich', 36, 1.6, 4, 0, 205, 'Kích dài hơn', 'Thiên Hạ Vô Song', 'Tám đường kích xé toang chiến trường', 8],
    dieuthuyen: ['Nguyệt Hạ Vũ Khúc', 'Cánh hoa múa quanh người, mê hoặc làm địch chậm lại', ['#f078b8', '#ffe4f4'], 'vanmay', 10, 3.6, 1, 0, 112, 'Hoa bay rộng hơn', 'Khuynh Quốc Khuynh Thành', 'Vũ khúc bất tận, địch chậm hẳn', 1],
    dongtrac: ['Tửu Trì Nhục Lâm', 'Ném hũ rượu độc, vỡ ra thành vũng ăn mòn', ['#7aa82a', '#e4ff9a'], 'luong', 22, 2.3, 1, 1, 62, 'Thêm một hũ', 'Bạo Chúa Yến Tiệc', 'Năm hũ rượu độc lớn', 5],
    vienthieu: ['Vạn Tiễn Trận', 'Bức tường tên quét ngang qua chỗ bạn đứng', ['#e8c84a', '#fffbe0'], 'tam', 19, 2.2, 7, 2, 10, 'Thêm hai mũi tên', 'Tứ Thế Tam Công', 'Hai bức tường tên từ hai phía', 13],
    truonggiac: ['Thái Bình Lôi Vân', 'Gọi mây giông trôi theo địch, liên tục giáng sét', ['#e0d048', '#ffffd0'], 'tam', 30, 3.6, 2, 1, 140, 'Đánh thêm một quân mỗi lượt', 'Hoàng Thiên Đương Lập', 'Hai đám mây giông dữ dội', 5],
    hoada: ['Ngũ Cầm Hí', 'Vòng tròn thảo dược: địch bị đau, người đứng trong được hồi máu', ['#3fc88a', '#e0ffe8'], 'thuoc', 14, 4.2, 1, 0, 105, 'Vòng rộng hơn', 'Thanh Nang Tái Thế', 'Vòng rất rộng, hồi máu gấp đôi', 1],
    tumaviem: ['Truyền Quốc Ngọc Tỷ', 'Ấn ngọc khổng lồ giáng xuống chỗ đông địch nhất, đè choáng', ['#e8b83a', '#fff6c8'], 'tam', 46, 2.3, 1, 1, 84, 'Thêm một ấn', 'Nhất Thống Thiên Hạ', 'Năm ấn ngọc giáng xuống, choáng lâu gấp đôi', 5],
    doduc: ['Phá Trúc', 'Cây tre trúng địch thì chẻ làm ba, bắn tiếp ra sau', ['#5fb83a', '#e2ffb0'], 'binhphap', 26, 1.4, 1, 1, 13, 'Thêm một cây tre', 'Thế Như Chẻ Tre', 'Năm cây tre, chẻ hai lần liên tiếp', 5],
    vuongtuan: ['Lâu Thuyền Ích Châu', 'Chiến thuyền lướt qua chiến trường, húc dạt địch và để lại sóng', ['#2f8fc8', '#d6f6ff'], 'binhphap', 26, 3, 1, 1, 34, 'Thêm một chiến thuyền', 'Thiết Tỏa Trầm Giang', 'Bốn chiến thuyền dàn hàng quét sạch', 4],
    duongho: ['Đọa Lệ Bi', 'Dựng bia đá hút địch lại gần rồi dội từng đợt sóng', ['#8fa6b8', '#f2fbff'], 'thuoc', 16, 4.4, 1, 1, 104, 'Thêm một tấm bia', 'Hiện Sơn Lưu Danh', 'Ba tấm bia lớn hút mạnh hơn', 3],
    dangngai: ['Âm Bình Lăn Thạch', 'Lăn tảng đá, càng lăn càng to, cán qua nhiều lần', ['#a8703c', '#ffe0b0'], 'chienma', 26, 2.3, 1, 1, 21, 'Thêm một tảng đá', 'Thiên Hiểm Âm Bình', 'Năm tảng đá lăn khắp nơi', 5],
    chunghoi: ['Vạn Kiếm Quy Tông', 'Vòng kiếm hiện quanh quân địch rồi cùng đâm vào giữa', ['#9a5af0', '#f0e0ff'], 'baokich', 13, 1.8, 6, 1, 18, 'Thêm một thanh kiếm', 'Dã Tâm Kiếm Trận', 'Hai vòng kiếm, mỗi vòng mười thanh', 10],
    vanuong: ['Thiết Tiên Phá Trận', 'Quất roi sắt sang hai bên, trúng đầu roi đau gấp đôi', ['#f07a20', '#fff0c0'], 'giap', 22, 1.3, 1, 1, 185, 'Quất thêm một roi', 'Đơn Kỵ Bát Tiến', 'Tám roi quất kín bốn phía', 8],
    nguyenco: ['Bạch Hạc Hồi Tuyết', 'Hạc trắng bay một vòng tròn lớn rồi trở về', ['#8fd0f0', '#ffffff'], 'vanmay', 19, 2.8, 2, 1, 21, 'Thêm một con hạc', 'Cửu Tiêu Hạc Vũ', 'Chín con hạc bay thành đóa hoa', 9],
  };
  const HE = { luubi: 0.76, quanvu: 0.94, truongphi: 1.59, trieuvan: 1.19, gialuong: 1.52, macsieu: 1.11, hoangtrung: 0.84, nguydien: 0.6, nguyetanh: 2.17, taothao: 2.05, hahaudon: 0.85, truonglieu: 0.97, dienvi: 0.74, huachu: 0.71, tumay: 1.02, quachgia: 1.1, tonsach: 0.84, tonquyen: 1.17, chudu: 1.01, lucton: 0.81, camninh: 0.96, thuonghuong: 0.8, lubo: 1.62, dieuthuyen: 0.81, dongtrac: 0.92, vienthieu: 0.88, truonggiac: 1.08, hoada: 0.67, tumaviem: 0.93, doduc: 1.6, vuongtuan: 0.76, duongho: 0.58, dangngai: 1.12, chunghoi: 1.75, vanuong: 1, nguyenco: 1.08 };
  // Bậc Tối thượng, chỉ chủ nhân mở được: bản tiến hóa + đủ hai chỉ số tiềm năng (chính CAN[0] điểm, phụ CAN[1] điểm).
  // mã: [tên, mô tả, số lượng, nhân cỡ/tầm, chỉ số phụ]. Chỉ số chính theo loại chiêu: ngoại công = suc, nội công (danh sách NOI) = noi.
  const CAN = [40, 20], NOI = 'gialuong nguyetanh taothao tumay quachgia tonquyen chudu lucton dieuthuyen dongtrac truonggiac hoada tumaviem vuongtuan duongho chunghoi nguyenco'.split(' ');
  const T = {
    luubi: ['Hán Thất Trung Hưng', 'Bốn nhát kiếm kín vòng, rồi kiếm khí lan rộng gấp rưỡi, hồi 4 máu cho cả đội đứng gần', 4, 1, 'sinh'],
    quanvu: ['Uy Chấn Hoa Hạ', 'Bảy luồng đao khí, bay hết tầm thì quay lại chém lần nữa', 7, 1, 'sinh'],
    truongphi: ['Nhất Hống Đoạn Kiều', 'Mười hai nhát đâm kín vòng, tiếng thét làm choáng 1 giây', 12, 1, 'sinh'],
    trieuvan: ['Nhất Thân Thị Đảm', 'Ba ngọn thương lao khắp trận, để lại vệt sáng cứa quân địch', 14, 1, 'than'],
    gialuong: ['Bát Trận Đồ', 'Chín ngôi sao, chỗ sao rơi thành trận đồ giữ chân địch 2,5 giây', 9, 1, 'than'],
    macsieu: ['Cát Tu Khí Bào', 'Hai hàng tám ngựa chiến từ hai phía cùng giẫm qua', 8, 1.05, 'than'],
    hoangtrung: ['Lão Đương Ích Tráng', 'Sáu mũi tên thần, trúng quân đầu tiên thì nổ tung', 6, 1, 'than'],
    nguydien: ['Tý Ngọ Kỳ Mưu', 'Chín lưỡi đao xoáy ra rồi xoáy ngược về', 9, 1, 'sinh'],
    nguyetanh: ['Thiên Cơ Liên Nỗ', 'Hai trâu gỗ cùng bắn, hết giờ thì phát nổ', 6, 1, 'sinh'],
    taothao: ['Ninh Ngã Phụ Nhân', 'Ba hàng kiếm phía trước, ba hàng phía sau cùng mọc lên', 8, 1.05, 'sinh'],
    hahaudon: ['Nộ Nhãn Phá Quân', 'Hai loạt tên nối nhau, mỗi loạt hai mươi mũi, xuyên bốn quân', 20, 1, 'sinh'],
    truonglieu: ['Bát Bách Phá Vạn', 'Mười bốn nhát trong nháy mắt, mỗi nhát nổ lan ra, ít quân thì chém lại', 14, 1.1, 'than'],
    dienvi: ['Song Kích Hộ Chủ', 'Hai vòng kích trong ngoài quay ngược chiều nhau', 6, 1, 'sinh'],
    huachu: ['Hổ Hầu Nộ Hống', 'Năm đợt sóng liên tiếp, đợt cuối rộng gấp rưỡi', 5, 1, 'sinh'],
    tumay: ['Tam Phân Quy Tấn', 'Chín dấu ấn, mỗi dấu nổ xong lại nhảy sang một quân khác', 9, 1, 'than'],
    quachgia: ['Di Kế Định Liêu Đông', 'Bẫy băng nổ hai lần, lần sau rộng gấp rưỡi', 8, 1, 'than'],
    tonsach: ['Bình Định Giang Đông', 'Hai loạt, mỗi loạt hai mươi mũi thương bắn kín vòng, hất văng mọi thứ', 20, 1.1, 'sinh'],
    tonquyen: ['Bích Nhãn Bạch Hổ', 'Bảy con bạch hổ, vồ trúng là choáng', 7, 1.1, 'than'],
    chudu: ['Hỏa Thiêu Xích Bích', 'Hai vòng lửa nối nhau lan ra', 10, 1, 'than'],
    lucton: ['Di Lăng Đại Hỏa', 'Năm con kim long, tan ra thì nổ tung', 5, 1.12, 'sinh'],
    camninh: ['Dạ Tập Tào Doanh', 'Tám mỏ neo quét khắp nơi, về tới người thì nổ', 8, 1, 'than'],
    thuonghuong: ['Loan Phượng Tiễn Vũ', 'Năm đám mưa tên tự đuổi theo quân địch', 5, 1, 'than'],
    lubo: ['Nhân Trung Lữ Bố', 'Ba lượt nối nhau, mỗi lượt tám đường kích quanh người', 8, 1.05, 'sinh'],
    dieuthuyen: ['Bế Nguyệt Tu Hoa', 'Điệu múa hút quân địch vào giữa, địch gần như đứng lại', 1, 1.1, 'than'],
    dongtrac: ['Hỏa Thiêu Lạc Dương', 'Sáu hũ rượu, vũng độc rộng hơn và cháy tới 5 giây', 6, 1, 'sinh'],
    vienthieu: ['Giới Kiều Vạn Nỗ', 'Bốn bức tường tên từ bốn phía quét qua', 13, 1, 'than'],
    truonggiac: ['Thiên Công Tướng Quân', 'Ba đám mây giông, sét đánh xong còn giật lan sang quân bên cạnh', 5, 1, 'sinh'],
    hoada: ['Thần Y Tế Thế', 'Vòng thuốc đi theo người, hồi máu gấp ba bản thường', 1, 1.05, 'sinh'],
    tumaviem: ['Thái Khang Chi Trị', 'Bảy ấn ngọc, chỗ ấn rơi đè chậm quân địch thêm 2 giây', 7, 1, 'sinh'],
    doduc: ['Vũ Khố Khai Môn', 'Bảy cây tre, trúng địch thì vừa nổ vừa chẻ làm ba', 7, 1, 'than'],
    vuongtuan: ['Thạch Đầu Thành Phá', 'Năm lâu thuyền vừa lướt vừa bắn tên', 5, 1, 'sinh'],
    duongho: ['Đức Phục Giang Đông', 'Bốn tấm bia hút địch, hết giờ thì nổ tung', 4, 1, 'sinh'],
    dangngai: ['Thâu Độ Âm Bình', 'Sáu tảng đá lăn ra, ba tảng từ ngoài lăn vào, hết đà thì vỡ thành năm hòn nhỏ', 6, 1, 'sinh'],
    chunghoi: ['Kiếm Các Thiên Môn', 'Ba vòng kiếm, mỗi vòng mười thanh', 10, 1, 'than'],
    vanuong: ['Dũng Quán Tam Quân', 'Mười roi quất kín vòng hai lượt, trúng đầu roi thì choáng', 10, 1.05, 'than'],
    nguyenco: ['Hạc Minh Cửu Cao', 'Hai đàn hạc bay ngược chiều nhau', 9, 1, 'than'],
  };
  // Cân sức: đo bằng bia như wiki, bản Tối thượng mạnh gấp khoảng 1,6 bản tiến hóa. Trên 1 thì nhân sát thương, dưới 1 thì hồi chiêu lâu hơn
  const HT = { luubi: 0.79, quanvu: 0.71, trieuvan: 0.81, gialuong: 0.84, macsieu: 0.66, hoangtrung: 0.76, nguydien: 0.6, nguyetanh: 0.77, taothao: 1.12, hahaudon: 0.74, truonglieu: 0.64, tumay: 0.94, tonsach: 0.81, tonquyen: 1.26, chudu: 0.82, lucton: 1.07, camninh: 0.62, thuonghuong: 1.27, lubo: 0.64, dieuthuyen: 1.4, dongtrac: 0.88, vienthieu: 0.64, truonggiac: 0.83, hoada: 1.4, tumaviem: 1.07, doduc: 0.88, vuongtuan: 0.82, duongho: 0.77, dangngai: 0.6, vanuong: 0.62, nguyenco: 0.8 };
  const W = {}, E = {}, TT = {}, MAU = {}, r2 = v => Math.round(v * 100) / 100;
  for (const c in D) { // own: chủ nhân của tuyệt kỹ. Tướng nào cũng nhặt được, nhưng mượn của người khác thì yếu hơn (MUON trong sim.js)
    const [name, desc, mau, need, dmg, cd, n, dn, r, them, ten, mota, ne] = D[c], h = HE[c] || 1, k = 'k_' + c; MAU[k] = mau;
    W[k] = { name, own: c, max: 6, dmg: [1, 1.2, 1.42, 1.7, 2.05, 2.5].map(x => r2(dmg * h * x)), cd: [1, 0.96, 0.92, 0.87, 0.82, 0.76].map(x => r2(cd * x)), n: [0, 0, 1, 1, 2, 2].map(x => n + dn * x), r: [1, 1.07, 1.14, 1.2, 1.28, 1.36].map(x => Math.round(r * x)), desc: [desc, 'Mạnh hơn, rộng hơn', them, 'Mạnh hơn, nhanh hơn', them, 'Mạnh hơn hẳn'] };
    E[k] = { name: ten, need, dmg: r2(dmg * h * 3.1), cd: r2(cd * 0.66), n: ne, r: Math.round(r * 1.6), desc: mota };
    const loai = W[k].loai = NOI.includes(c) ? 'noi' : 'suc', [tn, tm, nt, to, phu] = T[c]; TT[k] = { name: tn, desc: tm, dmg: r2(E[k].dmg * Math.max(1, HT[c] || 1)), cd: r2(E[k].cd / Math.min(1, HT[c] || 1)), n: nt, r: Math.round(E[k].r * to), can: { [loai]: CAN[0], [phu]: CAN[1] } };
  }

  // api: các hàm của sim.js. Mỗi hàm ra đòn nhận (S, p, s = {dmg, n, r}, evo), trả về true nếu đã ra đòn. evo: 0 thường, 1 tiến hóa, 2 Tối thượng.
  function ra(api) {
    const { shoot, closest, within, blast, hurt, nova, dist, pickOne, reach, turn, query } = api;
    const huong = (e, p) => Math.atan2(e.y - p.y, e.x - p.x), bao = (S, o) => S.events.push(o);
    const dan = (S, p, s, k, evo, a, v, o) => shoot(S, p, Object.assign({ k: 'k_' + k, evo, x: p.x, y: p.y, vx: Math.cos(a) * v * reach(p), vy: Math.sin(a) * v * reach(p), r: s.r, dmg: s.dmg, life: 1, seen: new Map() }, o));
    const vung = (S, p, s, k, evo, x, y, o) => shoot(S, p, Object.assign({ k: 'k_' + k, evo, vung: 1, x, y, vx: 0, vy: 0, r: s.r, dmg: s.dmg, life: 1, tick: 0 }, o));
    const quet = (S, p, s, k, evo, a, w, o) => { let n = 0; bao(S, { k: 'slash', x: p.x, y: p.y, a, w, r: s.r, evo, o: p.id, m: 'k_' + k }); query(S, p.x, p.y, s.r, (e, d) => { if (turn(huong(e, p), a) < w || d < 28) { n++; hurt(S, p, e, s.dmg, p.x, p.y, o); } }); return n; };
    const tia = (S, p, k, evo, a, L, w, dmg, o) => { const cx = Math.cos(a), cy = Math.sin(a); bao(S, { k: 'kytia', x: p.x, y: p.y, a, r: L, w, evo, o: p.id, m: 'k_' + k }); for (const e of S.enemies) { if (e.dead) continue; const dx = e.x - p.x, dy = e.y - p.y, u = dx * cx + dy * cy; if (u > -e.r && u < L + e.r && Math.abs(dx * cy - dy * cx) < w + e.r) hurt(S, p, e, dmg, p.x, p.y, o); } };
    const hen = (S, p, t, f) => S.hen.push({ t, p, f }); // làm việc f sau t giây (sim.js bỏ qua nếu người đó đã ngã)
    const noRa = (S, p, k, x, y, r, dmg, o) => { bao(S, { k: 'kyno', x, y, r, m: k, evo: 2 }); blast(S, p, x, y, r, dmg, o); };
    const F = {
      luubi(S, p, s, evo) { const e = closest(S, p.x, p.y, s.r); if (!e) return false; const a = huong(e, p); let n = 0; for (let i = 0; i < s.n; i++) n += quet(S, p, s, 'luubi', evo, evo ? a + i / s.n * TAU : a + (i % 2 ? 0.55 : -0.55), 0.85); if (n >= 3) p.hp = Math.min(p.maxHp, p.hp + (evo ? 3 : 1)); if (evo > 1) hen(S, p, 0.15, () => { noRa(S, p, 'k_luubi', p.x, p.y, s.r * 1.5, s.dmg, { push: 1.2 }); for (const q of S.live) if (dist(q, p) < s.r * 1.5) q.hp = Math.min(q.maxHp, q.hp + 4); }); return true; },
      quanvu(S, p, s, evo) { const e = closest(S, p.x, p.y, 460); if (!e) return false; const a = huong(e, p); for (let i = 0; i < s.n; i++) dan(S, p, s, 'quanvu', evo, a + (i - (s.n - 1) / 2) * 0.42, 430, { life: 0.85, ve: evo > 1 ? 0.85 : 0 }); return true; },
      truongphi(S, p, s, evo) { const e = closest(S, p.x, p.y, s.r); if (!e) return false; const a = huong(e, p); for (let i = 0; i < s.n; i++) tia(S, p, 'truongphi', evo, evo > 1 ? a + i / s.n * TAU : a + (i - (s.n - 1) / 2) * (evo ? 0.3 : 0.2), s.r, 9, s.dmg, { stun: evo ? 0.4 : 0, push: 0.8 }); if (evo > 1) { nova(S, p, s.r * 0.8, 3); blast(S, p, p.x, p.y, s.r * 0.8, s.dmg * 0.4, { stun: 1, push: 1.6 }); } return true; },
      trieuvan(S, p, s, evo) { const L = within(S, p, 420); if (!L.length) return false; for (let i = 0; i < 1 + evo; i++) { const e = i ? pickOne(S, L) : closest(S, p.x, p.y, 1e9); dan(S, p, s, 'trieuvan', evo, huong(e, p), 820, { nay: s.n, life: 2.2, vet: evo > 1 ? 0.14 : 0 }); } return true; },
      gialuong(S, p, s, evo) { const L = within(S, p, 420); if (!L.length) return false; for (let i = 0; i < s.n; i++) { const e = i ? pickOne(S, L) : closest(S, p.x, p.y, 1e9); vung(S, p, s, 'gialuong', evo, e.x, e.y, { no: 1, life: 0.4 + i * 0.12, vung2: evo > 1 ? 2.5 : 0, lanh: 0.55, dv: 0.1 }); } return true; },
      macsieu(S, p, s, evo) { const e = closest(S, p.x, p.y, 460); if (!e) return false; const a0 = huong(e, p); for (let j = 0; j < (evo > 1 ? 2 : 1); j++) for (let i = 0; i < s.n; i++) { const a = a0 + j * Math.PI, o = (i - (s.n - 1) / 2) * 50, lui = evo > 1 ? 200 : 70; dan(S, p, s, 'macsieu', evo, a, 360, { x: p.x - Math.sin(a) * o - Math.cos(a) * lui, y: p.y + Math.cos(a) * o - Math.sin(a) * lui, life: 1.25, choang: 0.5 }); } return true; },
      hoangtrung(S, p, s, evo) { const L = within(S, p, 560).sort((a, b) => b.hp - a.hp || dist(a, p) - dist(b, p)); if (!L.length) return false; for (let i = 0; i < s.n; i++) dan(S, p, s, 'hoangtrung', evo, huong(L[i % L.length], p) + (i >= L.length ? 0.2 * i : 0), 1000, { life: 0.7, chi: evo ? 14 : 5, phat: evo > 1 ? 95 : 0 }); return true; },
      nguydien(S, p, s, evo) { if (!closest(S, p.x, p.y, s.r + 40)) return false; for (let i = 0; i < s.n; i++) dan(S, p, { r: evo ? 30 : 22, dmg: s.dmg }, 'nguydien', evo, 0, 0, { xoay: 6.5, goc: i / s.n * TAU, R: 26, dR: s.r / 1.3, cx: p.x, cy: p.y, life: evo > 1 ? 2.6 : 1.3, gap: evo > 1, lai: 0.35 }); return true; },
      nguyetanh(S, p, s, evo) { if (!closest(S, p.x, p.y, 520)) return false; for (let i = 0; i < (evo > 1 ? 2 : 1); i++) vung(S, p, s, 'nguyetanh', evo, p.x + (i ? -50 : 50), p.y, { ban: s.n, life: 5, nocuoi: evo > 1 ? 120 : 0, dmgCuoi: 5 }); return true; },
      taothao(S, p, s, evo) { const e = closest(S, p.x, p.y, 300); if (!e) return false; const a = huong(e, p); for (let j = 0; j < [1, 3, 6][evo]; j++) for (let i = 0; i < s.n; i++) { const b = a + (j % 3 - (evo ? 1 : 0)) * 0.55 + (j > 2 ? Math.PI : 0), d = 46 + i * 42; vung(S, p, s, 'taothao', evo, p.x + Math.cos(b) * d, p.y + Math.sin(b) * d, { no: 1, life: 0.12 + i * 0.06 }); } return true; },
      hahaudon(S, p, s, evo) { if (!closest(S, p.x, p.y, 300)) return false; const n = Math.round(s.n * (1 + (1 - p.hp / p.maxHp))), a = S.rnd() * TAU, loat = lech => { for (let i = 0; i < n; i++) dan(S, p, s, 'hahaudon', evo, a + (i + lech) / n * TAU, 540, { life: 0.55, left: evo > 1 ? 4 : 2 }); }; loat(0); if (evo > 1) hen(S, p, 0.22, () => loat(0.5)); return true; },
      truonglieu(S, p, s, evo) { const L = within(S, p, s.r).sort((a, b) => dist(a, p) - dist(b, p)); if (!L.length) return false; for (let i = 0; i < s.n && i < L.length * (evo > 1 ? 2 : 1); i++) { const e = L[i % L.length]; bao(S, { k: 'kychem', x: e.x, y: e.y, r: evo > 1 ? 62 : 40, a: S.rnd() * TAU, m: 'k_truonglieu', evo }); blast(S, p, e.x, e.y, evo > 1 ? 58 : 14, s.dmg, { stun: 0.35, push: 0.5 }); } return true; },
      dienvi(S, p, s, evo) { if (!closest(S, p.x, p.y, 300)) return false; for (let i = 0; i < s.n; i++) dan(S, p, { r: evo ? 34 : 26, dmg: s.dmg }, 'dienvi', evo, 0, 0, { xoay: 4.6, goc: i / s.n * TAU, R: s.r * 0.6, tho: s.r, theo: 1, life: 2.6, lai: 0.4 }); if (evo > 1) for (let i = 0; i < s.n; i++) dan(S, p, { r: 34, dmg: s.dmg }, 'dienvi', evo, 0, 0, { xoay: -3.4, goc: (i + 0.5) / s.n * TAU, R: s.r, tho: s.r * 1.6, theo: 1, life: 2.6, lai: 0.4 }); return true; },
      huachu(S, p, s, evo) { if (!closest(S, p.x, p.y, s.r)) return false; for (let i = 0; i < [1, 3, 5][evo]; i++) vung(S, p, s, 'huachu', evo, p.x, p.y, { lan: 1, life: 0.45, cho: i * 0.3, seen: new Set(), r: i === 4 ? s.r * 1.5 : s.r }); return true; },
      tumay(S, p, s, evo) { const L = within(S, p, 420); if (!L.length) return false; for (let i = 0; i < s.n; i++) { const e = i ? pickOne(S, L) : closest(S, p.x, p.y, 1e9); vung(S, p, s, 'tumay', evo, e.x, e.y, { no: 1, bam: e, life: 0.8 + i * 0.05, lay: evo > 1 ? 1 : 0 }); } return true; },
      quachgia(S, p, s, evo) { if (S.shots.reduce((n, o) => n + (o.k === 'k_quachgia' && o.p === p), 0) > 14) return false; const e = closest(S, p.x, p.y, 420); if (!e) return false; const a = huong(e, p); for (let i = 0; i < s.n; i++) { const b = i ? S.rnd() * TAU : a, d = i ? 60 + S.rnd() * 110 : Math.min(110, dist(e, p)); vung(S, p, s, 'quachgia', evo, p.x + Math.cos(b) * d, p.y + Math.sin(b) * d, { bay: 1, life: 8 }); } return true; },
      tonsach(S, p, s, evo) { const e = closest(S, p.x, p.y, 260); if (!e) return false; const a = huong(e, p), loat = lech => { for (let i = 0; i < s.n; i++) dan(S, p, s, 'tonsach', evo, evo > 1 ? a + (i + lech) / s.n * TAU : a + (i - (s.n - 1) / 2) * (evo ? 0.24 : 0.17), 620, { life: evo > 1 ? 0.46 : 0.38, day: evo > 1 ? 2.6 : 1.8 }); }; loat(0); if (evo > 1) hen(S, p, 0.22, () => loat(0.5)); return true; },
      tonquyen(S, p, s, evo) { const e = closest(S, p.x, p.y, 480); if (!e) return false; for (let i = 0; i < s.n; i++) dan(S, p, s, 'tonquyen', evo, huong(e, p) + (i - (s.n - 1) / 2) * 0.7, evo > 1 ? 370 : 320, { san: 1, life: 3, lai: 0.35, choang: evo > 1 ? 0.35 : 0, vuot: 1 }); return true; },
      chudu(S, p, s, evo) { if (!closest(S, p.x, p.y, 320)) return false; const a = S.rnd() * TAU, vong = lech => { for (let i = 0; i < s.n; i++) { const b = a + (i + lech) / s.n * TAU; vung(S, p, s, 'chudu', evo, p.x + Math.cos(b) * 50, p.y + Math.sin(b) * 50, { vx: Math.cos(b) * 62, vy: Math.sin(b) * 62, chay: 0.35, life: 2.3 }); } }; vong(0); if (evo > 1) hen(S, p, 0.8, () => vong(0.5)); return true; },
      lucton(S, p, s, evo) { const e = closest(S, p.x, p.y, 480); if (!e) return false; for (let i = 0; i < s.n; i++) dan(S, p, s, 'lucton', evo, huong(e, p) + (i - (s.n - 1) / 2) * 0.9, 270, { san: 1, vet: 0.16, life: 2.3, lai: 0.4, nocuoi: evo > 1 ? 105 : 0, dmgCuoi: 1.5 }); return true; },
      camninh(S, p, s, evo) { const e = closest(S, p.x, p.y, 420); if (!e) return false; const a = huong(e, p); for (let i = 0; i < s.n; i++) dan(S, p, s, 'camninh', evo, a + (evo ? i / s.n * TAU : (i - (s.n - 1) / 2) * 0.5), 560, { keo: 1, life: 0.5, nocuoi: evo > 1 ? 115 : 0, dmgCuoi: 0.5 }); return true; },
      thuonghuong(S, p, s, evo) { const L = within(S, p, 420); if (!L.length) return false; for (let i = 0; i < s.n; i++) { const e = i ? pickOne(S, L) : closest(S, p.x, p.y, 1e9); vung(S, p, s, 'thuonghuong', evo, e.x, e.y, { chay: 0.22, dau: 1, life: 1.6, duoi: evo > 1 ? 240 : 0 }); } return true; },
      lubo(S, p, s, evo) { const e = closest(S, p.x, p.y, s.r); if (!e) return false; const a = huong(e, p); const chem = lech => { for (let i = 0; i < s.n; i++) tia(S, p, 'lubo', evo, a + (i + lech) / s.n * TAU, s.r, 16, s.dmg, { push: 1.3 }); }; chem(0); if (evo > 1) { hen(S, p, 0.22, () => chem(0.5)); hen(S, p, 0.44, () => chem(0)); } return true; },
      dieuthuyen(S, p, s, evo) { vung(S, p, s, 'dieuthuyen', evo, p.x, p.y, { chay: 0.4, theo: 1, cham: [0.4, 0.6, 0.75][evo], hut: evo > 1 ? 170 : 0, life: 3 }); return true; },
      dongtrac(S, p, s, evo) { const L = within(S, p, 400); if (!L.length) return false; for (let i = 0; i < s.n; i++) { const e = i ? pickOne(S, L) : closest(S, p.x, p.y, 1e9); vung(S, p, s, 'dongtrac', evo, e.x, e.y, { no: 1, vung2: evo > 1 ? 5 : 3, rv: evo > 1 ? 1.3 : 1, life: 0.45 + i * 0.08 }); } return true; },
      vienthieu(S, p, s, evo) { const e = closest(S, p.x, p.y, 420); if (!e) return false; const a0 = huong(e, p); for (let j = 0; j < [1, 2, 4][evo]; j++) { const a = a0 + j * (evo > 1 ? Math.PI / 2 : Math.PI); for (let i = 0; i < s.n; i++) { const o = (i - (s.n - 1) / 2) * 32; dan(S, p, s, 'vienthieu', evo, a, 520, { x: p.x - Math.sin(a) * o - Math.cos(a) * 200, y: p.y + Math.cos(a) * o - Math.sin(a) * 200, life: 1.15 }); } } return true; },
      truonggiac(S, p, s, evo) { const L = within(S, p, 420); if (!L.length) return false; for (let i = 0; i < 1 + evo; i++) { const e = i ? pickOne(S, L) : closest(S, p.x, p.y, 1e9); vung(S, p, s, 'truonggiac', evo, e.x, e.y, { may: s.n, life: 4, giat: evo > 1 ? 130 : 0 }); } return true; },
      hoada(S, p, s, evo) { if (!closest(S, p.x, p.y, 420)) return false; vung(S, p, s, 'hoada', evo, p.x, p.y, { chay: 0.5, hoi: [0.8, 1.6, 2.4][evo], theo: evo > 1 ? 1 : 0, life: 4 }); return true; },
      tumaviem(S, p, s, evo) { const L = within(S, p, 420); if (!L.length) return false; const da = []; for (let i = 0; i < s.n; i++) { let b = null, bn = -1; for (let j = 0; j < 9; j++) { const e = pickOne(S, L); if (da.some(q => dist(q, e) < s.r)) continue; let n = 0; query(S, e.x, e.y, s.r * 0.8, () => n++); if (n > bn) { bn = n; b = e; } } if (!b) break; da.push(b); vung(S, p, s, 'tumaviem', evo, b.x, b.y, { no: 1, choang: evo ? 1.2 : 0.6, life: 0.55 + i * 0.13, vung2: evo > 1 ? 2 : 0, lanh: 0.6, dv: 0.12 }); } return da.length > 0; }, // xem 9 chỗ ngẫu nhiên, lấy chỗ đông nhất chưa có ấn
      doduc(S, p, s, evo) { const e = closest(S, p.x, p.y, 460); if (!e) return false; const a = huong(e, p); for (let i = 0; i < s.n; i++) dan(S, p, s, 'doduc', evo, a + (i - (s.n - 1) / 2) * 0.26, 640, { life: 0.8, left: 1, che: evo ? 2 : 1, phat: evo > 1 ? 62 : 0 }); return true; },
      vuongtuan(S, p, s, evo) { const e = closest(S, p.x, p.y, 440); if (!e) return false; const a = huong(e, p); for (let i = 0; i < s.n; i++) { const o = (i - (s.n - 1) / 2) * s.r * 2.3; dan(S, p, s, 'vuongtuan', evo, a, 230, { x: p.x - Math.sin(a) * o - Math.cos(a) * 110, y: p.y + Math.cos(a) * o - Math.sin(a) * 110, life: 2.3, lai: 0.5, day: 1.6, vet: 0.3, phao: evo > 1 ? 0.4 : 0 }); } return true; },
      duongho(S, p, s, evo) { const L = within(S, p, 330); if (!L.length) return false; for (let i = 0; i < s.n; i++) { const e = i ? pickOne(S, L) : closest(S, p.x, p.y, 1e9); vung(S, p, s, 'duongho', evo, e.x, e.y, { bia: evo ? 230 : 150, life: 4.2, nocuoi: evo > 1 ? s.r * 1.1 : 0, dmgCuoi: 4 }); } return true; },
      dangngai(S, p, s, evo) { const e = closest(S, p.x, p.y, 440); if (!e) return false; const a = huong(e, p); for (let i = 0; i < s.n; i++) dan(S, p, s, 'dangngai', evo, a + (evo ? i / s.n * TAU : (i - (s.n - 1) / 2) * 0.6), 270, { life: 2.1, lai: 0.4, day: 1.3, lon: evo ? 9 : 12, vo: evo > 1 ? 5 : 0 }); if (evo > 1) for (let i = 0; i < s.n / 2; i++) { const b = a + (i * 2 + 0.5) / s.n * TAU; dan(S, p, s, 'dangngai', evo, b, 270, { x: p.x - Math.cos(b) * 330, y: p.y - Math.sin(b) * 330, life: 2.3, lai: 0.4, day: 1.3, lon: 9, vo: 5 }); } return true; },
      chunghoi(S, p, s, evo) { const L = within(S, p, 420); if (!L.length) return false; for (let j = 0; j < 1 + evo; j++) { const e = j ? pickOne(S, L) : closest(S, p.x, p.y, 1e9), a = S.rnd() * TAU; for (let i = 0; i < s.n; i++) { const b = a + i / s.n * TAU; dan(S, p, s, 'chunghoi', evo, b + Math.PI, 330, { x: e.x + Math.cos(b) * 125, y: e.y + Math.sin(b) * 125, life: 0.55 }); } } return true; },
      vanuong(S, p, s, evo) { const e = closest(S, p.x, p.y, s.r); if (!e) return false; const a0 = huong(e, p), luot = lech => { for (let i = 0; i < s.n; i++) { const a = a0 + (evo ? (i + lech) / s.n * TAU : i % 2 ? Math.PI + (i >> 1) * 0.7 : (i >> 1) * 0.7); bao(S, { k: 'kyroi', x: p.x, y: p.y, a, w: i % 2 ? -1 : 1, r: s.r, evo, o: p.id, m: 'k_vanuong' }); query(S, p.x, p.y, s.r, (q, d) => { const dau = d > s.r * 0.65; if (turn(huong(q, p), a) < 0.42 || d < 26) hurt(S, p, q, s.dmg * (dau ? 2 : 1), p.x, p.y, { push: 1.1, stun: evo > 1 && dau ? 0.5 : 0 }); }); } }; luot(0); if (evo > 1) hen(S, p, 0.3, () => luot(0.5)); return true; },
      nguyenco(S, p, s, evo) { if (!closest(S, p.x, p.y, 380)) return false; const a = S.rnd() * TAU; for (let j = 0; j < (evo > 1 ? 2 : 1); j++) for (let i = 0; i < s.n; i++) dan(S, p, s, 'nguyenco', evo, a + (i + j / 2) / s.n * TAU, 400, { cong: j ? -2.5 : 2.5, life: TAU / 2.5, lai: 0.5 }); return true; },
    };
    // ---- mỗi bước của đạn và vùng tuyệt kỹ ----
    function trung(S, s, e, sx, sy) { hurt(S, s.p, e, s.dmg, sx, sy, { push: s.day === undefined ? 0.7 : s.day, stun: s.choang || 0, crit: s.chi || 1, slow: s.uot ? 1.5 : 0, by: 0.4 }); }
    function buocDan(S, s) {
      s.life -= DT; const p = s.p; if (s.life <= 0 && s.ve) { s.life = s.ve; s.ve = 0; s.vx = -s.vx; s.vy = -s.vy; s.seen.clear(); } // bay hết tầm thì quay lại
      if (s.life <= 0 && !s.keo) { if (s.nocuoi) noRa(S, p, s.k, s.x, s.y, s.nocuoi, s.dmg * s.dmgCuoi, { push: 1.2 }); for (let i = 0; i < (s.vo || 0); i++) dan(S, p, { r: 17, dmg: s.dmg * 0.5 }, s.k.slice(2), s.evo, i / s.vo * TAU + 0.6, 300, { x: s.x, y: s.y, life: 0.7, lai: 0.4 }); s.done = true; return; }
      if (s.phao && (s.tp = (s.tp || 0) - DT) <= 0) { s.tp = s.phao; const L = within(S, s, 330), e = L.length && pickOne(S, L); if (e) { const a = huong(e, s); shoot(S, p, { k: 'ten', evo: s.evo, x: s.x, y: s.y - 14, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, life: 0.6, r: 9, dmg: s.dmg * 0.3, left: 4, seen: new Set() }); } }
      if (s.xoay) { s.goc += s.xoay * DT; if (s.dR) s.R += (s.gap && s.life < 1.3 ? -1 : 1) * s.dR * DT; const R = s.tho ? s.tho * (0.62 + 0.38 * Math.sin(s.life * 4.8)) : s.R, cx = s.theo ? p.x : s.cx, cy = s.theo ? p.y : s.cy, x = cx + Math.cos(s.goc) * R, y = cy + Math.sin(s.goc) * R; s.vx = (x - s.x) / DT; s.vy = (y - s.y) / DT; s.x = x; s.y = y; }
      else {
        if (s.san || s.nay) { const e = s.nay ? closest(S, s.x, s.y, 460, s.seen) : closest(S, s.x, s.y, 420); if (e) { const v = Math.hypot(s.vx, s.vy), d = dist(e, s) || 1, f = s.nay ? 1 : 0.09; s.vx += ((e.x - s.x) / d * v - s.vx) * f; s.vy += ((e.y - s.y) / d * v - s.vy) * f; const m = Math.hypot(s.vx, s.vy) || 1; s.vx *= v / m; s.vy *= v / m; } else if (s.nay) { s.done = true; return; } }
        if (s.keo && s.life <= 0) { if (s.keo === 1) { s.keo = 2; s.seen.clear(); } const d = dist(p, s) || 1; s.vx = (p.x - s.x) / d * 620; s.vy = (p.y - s.y) / d * 620; if (d < 28 || s.life < -2.5) { if (s.nocuoi) noRa(S, p, s.k, s.x, s.y, s.nocuoi, s.dmg * s.dmgCuoi, { push: 1.2 }); s.done = true; return; } }
        if (s.cong) { const c = Math.cos(s.cong * DT), n = Math.sin(s.cong * DT), x = s.vx; s.vx = x * c - s.vy * n; s.vy = x * n + s.vy * c; }
        if (s.lon) s.r += s.lon * DT;
        s.x += s.vx * DT; s.y += s.vy * DT;
      }
      if (s.vet && (s.tv = (s.tv || 0) - DT) <= 0) { s.tv = s.vet; shoot(S, p, { k: s.k, evo: s.evo, small: true, vung: 1, chay: 0.4, x: s.x, y: s.y, vx: 0, vy: 0, r: s.r * 1.2, dmg: s.dmg * 0.3, life: 1.5, tick: 0.2 }); }
      query(S, s.x, s.y, s.r, e => {
        if (s.done || (s.seen.get(e.id) || 0) > S.t) return; s.seen.set(e.id, s.lai ? S.t + s.lai : 1e9); trung(S, s, e, s.x - s.vx * 0.05, s.y - s.vy * 0.05);
        if (s.vuot && S.t >= (s.tvu || 0)) { s.tvu = S.t + 0.12; bao(S, { k: 'kyvuot', x: e.x, y: e.y - e.r * 0.4, a: Math.atan2(s.vy, s.vx), r: 24 + s.r * 0.3, m: s.k, evo: s.evo }); } // hổ vồ: ba vệt vuốt
        if (s.phat) { const r = s.phat; s.phat = 0; bao(S, { k: 'kyno', x: e.x, y: e.y, r, m: s.k, evo: 2 }); S.later.push([p, e.x, e.y, r, s.dmg * 0.8, { push: 1 }]); }
        if (s.keo === 2 && e.type !== 'boss') { const d = dist(p, e) || 1; e.kx = (p.x - e.x) / d * 420; e.ky = (p.y - e.y) / d * 420; e.stun = Math.max(e.stun, 0.3); }
        if (s.che) { const a = Math.atan2(s.vy, s.vx); for (let i = -1; i < 2; i++) dan(S, p, { r: s.r * 0.85, dmg: s.dmg * 0.6 }, 'doduc', s.evo, a + i * 0.5, 600, { x: s.x, y: s.y, life: 0.5, left: 1, che: s.che - 1, seen: new Map(s.seen) }); }
        if ((s.nay && --s.nay <= 0) || (s.left && --s.left <= 0)) s.done = true;
      });
    }
    function buocVung(S, s) {
      const p = s.p; if (s.cho > 0) { s.cho -= DT; s.x = p.x; s.y = p.y; return; } s.life -= DT; s.x += s.vx * DT; s.y += s.vy * DT; if (s.theo) { s.x = p.x; s.y = p.y; } if (s.bam && !s.bam.dead) { s.x = s.bam.x; s.y = s.bam.y; } if (s.duoi) { const e = closest(S, s.x, s.y, 380), d = e && (dist(e, s) || 1), m = e && Math.min(d, s.duoi * DT); if (e) { s.x += (e.x - s.x) / d * m; s.y += (e.y - s.y) / d * m; } }
      const no = o => { bao(S, { k: 'kyno', x: s.x, y: s.y, r: s.r, m: s.k, evo: s.evo }); blast(S, p, s.x, s.y, s.r, s.dmg, o); s.done = true; };
      if (s.no) { if (s.life <= 0) { no({ push: 0.6, stun: s.choang || 0 }); if (s.vung2) shoot(S, p, { k: s.k, evo: s.evo, small: true, vung: 1, chay: 0.45, cham: s.lanh, x: s.x, y: s.y, vx: 0, vy: 0, r: s.r * (s.rv || 1), dmg: s.dmg * (s.dv || 0.35), life: s.vung2, tick: 0.2 }); if (s.lay) { const L = within(S, s, 320).filter(e => e !== s.bam); if (L.length) { const e = pickOne(S, L); vung(S, p, s, s.k.slice(2), s.evo, e.x, e.y, { no: 1, bam: e, life: 0.5, dmg: s.dmg * 0.7 }); } } } return; }
      if (s.bay) { if (s.life < 7.6) { const e = closest(S, s.x, s.y, 26); if (e) { if (s.evo > 1) hen(S, p, 0.32, () => noRa(S, p, s.k, s.x, s.y, s.r * 1.5, s.dmg * 0.7, { slow: 2.5, by: 0.5, stun: 1 })); return no({ slow: 2.5, by: 0.5, stun: s.evo ? 1 : 0, push: 0.3 }); } } if (s.life <= 0) s.done = true; return; }
      if (s.lan) { const R = s.r * (1 - Math.max(0, s.life) / 0.45); query(S, s.x, s.y, R, e => { if (s.seen.has(e.id)) return; s.seen.add(e.id); hurt(S, p, e, s.dmg, s.x, s.y, { push: 2.4, stun: 0.5 }); }); if (s.life <= 0) s.done = true; return; }
      s.tick -= DT;
      if (s.tick <= 0) {
        if (s.chay) { s.tick = s.chay; blast(S, p, s.x, s.y, s.r, s.dmg, { quiet: !s.dau, push: 0.1, slow: s.cham ? 0.6 : 0, by: s.cham }); if (s.hoi) for (const q of S.live) if (dist(q, s) < s.r) q.hp = Math.min(q.maxHp, q.hp + s.hoi); if (s.hut) query(S, s.x, s.y, s.r, (e, d) => { if (e.type !== 'boss' && d > 55) { e.kx = (s.x - e.x) / d * s.hut; e.ky = (s.y - e.y) / d * s.hut; } }); }
        else if (s.ban) { s.tick = 0.45; const L = within(S, s, 420).sort((a, b) => dist(a, s) - dist(b, s)); for (let i = 0; i < s.ban && L.length; i++) { const a = huong(L[i % L.length], s) + (i >= L.length ? (S.rnd() - 0.5) * 0.4 : 0); shoot(S, p, { k: 'ten', evo: s.evo, x: s.x, y: s.y - 12, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, life: 0.7, r: 9, dmg: s.dmg, left: s.evo ? 3 : 1, seen: new Set() }); } }
        else if (s.bia) { s.tick = 0.7; query(S, s.x, s.y, s.r, (e, d) => { hurt(S, p, e, s.dmg, s.x, s.y, { push: 0 }); if (!e.dead && e.type !== 'boss' && d > 34) { e.kx = (s.x - e.x) / d * s.bia; e.ky = (s.y - e.y) / d * s.bia; } }); }
        else if (s.may) { s.tick = 0.5; const L = within(S, s, s.r); for (let i = 0; i < s.may && L.length; i++) { const e = L.splice((S.rnd() * L.length) | 0, 1)[0]; bao(S, { k: 'bolt', x: e.x, y: e.y, x2: s.x + (i - 1) * 14, y2: s.y - 70, o: p.id }); hurt(S, p, e, s.dmg, s.x, s.y, { stun: 0.15, push: 0.2 }); const q = s.giat && closest(S, e.x, e.y, s.giat, new Set([e.id])); if (q) { bao(S, { k: 'bolt', x: q.x, y: q.y, x2: e.x, y2: e.y, o: p.id }); hurt(S, p, q, s.dmg * 0.6, e.x, e.y, { stun: 0.15, push: 0.2 }); } } const e = closest(S, s.x, s.y, 500), d = e && (dist(e, s) || 1); s.vx = e ? (e.x - s.x) / d * 75 : 0; s.vy = e ? (e.y - s.y) / d * 75 : 0; }
      }
      if (s.life <= 0) { if (s.nocuoi) noRa(S, p, s.k, s.x, s.y, s.nocuoi, s.dmg * s.dmgCuoi, { push: 1.2 }); s.done = true; }
    }
    return { fire: Object.fromEntries(Object.entries(F).map(([c, f]) => ['k_' + c, f])), buoc: (S, s) => (s.vung ? buocVung : buocDan)(S, s) };
  }
  root.TuyetKy = { W, E, TT, MAU, ra };
})(typeof window !== 'undefined' ? window : globalThis);
