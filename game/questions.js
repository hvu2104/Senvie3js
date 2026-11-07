// Game content. DRAFT: every statement and explanation must be reviewed by a dermatologist before launch.

export const ZONES = [
  { id: "z1", name: "NIGHT DREAM", game: "Oil Rush", color: "#34407A", key: "Dấu Trăng", icon: "☾",
    how: "Đêm nay da bé Sen đổ dầu! Vuốt lên các vệt bóng dầu để làm sạch trước khi da bị bí. Nhớ nhẹ tay: chà quá mạnh làm da kích ứng. Chơi trọn 60 giây, để da bí hay kích ứng chỉ bị trừ điểm." },
  { id: "z2", name: "LUCID DREAM", game: "Đúng hay Sai", color: "#A8326E", key: "Dấu Sao", icon: "★",
    how: "Tỉnh giấc trong mơ: tin skincare trên mạng bay tới! Vuốt phải (hoặc phím →) nếu ĐÚNG, vuốt trái (phím ←) nếu SAI. Càng nhanh càng tốt." },
  { id: "z3", name: "DAYDREAM", game: "30 ngày cùng Sen", color: "#E4407B", key: "Dấu Mặt trời", icon: "☀",
    how: "Giúp bé Sen giữ thói quen tốt suốt 30 ngày. Đổi làn bằng vuốt hoặc phím ← →. Nhặt thói quen tốt, né thói quen xấu. Có 5 tim." },
];

export const POINTS = { action: 10, referral: 5 };
// Upper bounds the server also enforces (see supabase/setup.sql _cfg('max_score')).
export const MAX_SCORE = 2000;

// Zone 2 deck: a = true when the statement is correct.
export const STATEMENTS = [
  { s: "Nặn mụn giúp mụn nhanh khỏi hơn.", a: false, e: "Nặn mụn dễ đẩy vi khuẩn sâu hơn, gây viêm, thâm và sẹo." },
  { s: "Bôi kem đánh răng lên mụn giúp trị mụn.", a: false, e: "Kem đánh răng không dành cho da, dễ gây kích ứng và khô rát." },
  { s: "Rửa mặt càng nhiều lần, da càng ít mụn.", a: false, e: "Rửa quá nhiều làm da khô, da lại tiết dầu nhiều hơn. 2 lần/ngày là đủ." },
  { s: "Da dầu vẫn cần dưỡng ẩm.", a: true, e: "Da dầu vẫn có thể thiếu nước. Chọn dưỡng ẩm mỏng nhẹ, không bít tắc." },
  { s: "Rửa xong thấy 'sạch kin kít' là da đã sạch tốt.", a: false, e: "Kin kít thường do sữa rửa mặt quá mạnh, lấy mất lớp dầu bảo vệ da." },
  { s: "Trời râm vẫn nên dùng kem chống nắng.", a: true, e: "Tia UV vẫn xuyên qua mây. Chống nắng mỗi ngày giúp hạn chế thâm." },
  { s: "Đắp chanh lên mặt giúp mờ thâm an toàn.", a: false, e: "Chanh có tính axit mạnh, dễ gây bỏng rát khi ra nắng." },
  { s: "Thay vỏ gối thường xuyên giúp da sạch hơn.", a: true, e: "Vỏ gối giữ dầu, mồ hôi và vi khuẩn. Thay thường xuyên giúp hạn chế mụn." },
  { s: "Càng nhiều bước skincare, da càng đẹp.", a: false, e: "Tuổi teen chỉ cần làm sạch, dưỡng ẩm, chống nắng. Nhiều bước dễ kích ứng." },
  { s: "Mụn viêm nhiều, đau nên đi khám bác sĩ da liễu.", a: true, e: "Khám sớm giúp hạn chế sẹo và tổn thương lâu dài." },
  { s: "Kem trộn làm trắng nhanh là an toàn.", a: false, e: "Kem trộn không rõ thành phần, có thể chứa chất gây hại cho da." },
  { s: "Nên thử sản phẩm mới trên vùng da nhỏ trước.", a: true, e: "Thử vài ngày sau tai hoặc quai hàm để xem da có kích ứng không." },
  { s: "Nổi mụn tuổi dậy thì là do bạn ở bẩn.", a: false, e: "Mụn tuổi dậy thì chủ yếu do hormone thay đổi, không phải do bạn bẩn." },
  { s: "Ngủ đủ giấc tốt cho làn da.", a: true, e: "Ngủ đủ giúp cơ thể cân bằng và da phục hồi tốt hơn." },
  { s: "Dùng chung khăn mặt với cả nhà cũng không sao.", a: false, e: "Khăn dùng chung dễ lây vi khuẩn. Mỗi người nên có khăn riêng." },
  { s: "Rửa mặt 2 lần mỗi ngày là đủ với đa số bạn.", a: true, e: "Sáng và tối, thêm lần nữa khi ra nhiều mồ hôi là vừa." },
];
export const DECK_SIZE = 12;

// Zone 3 runner items
export const GOOD = [["💧", "Uống nước"], ["🧴", "Chống nắng"], ["😴", "Ngủ đủ"], ["🫧", "Rửa mặt"], ["🥦", "Ăn rau"], ["🛏️", "Vỏ gối sạch"]];
export const BAD = [["🌙", "Thức khuya"], ["🍟", "Đồ chiên"], ["✋", "Sờ mặt"], ["🧪", "Kem trộn"], ["📱", "Lướt đêm"]];
export const RUN_DAYS = 30;

// Side stations (optional, once per run, bonus points). DRAFT: routine steps need a dermatologist's review.
export const SIDES = [
  { id: "worry", name: "NIGHT DREAM", game: "Hộp lắng lo", color: "#6B5CA5", key: "lời nhắn từ bé Sen",
    how: "Những nỗi lo bay lên trong đêm. Chạm vào từng nỗi lo để thả nó vào Hộp lắng lo trước khi nó bay mất. Đừng để quá 9 nỗi lo trôi đi. 45 giây." },
  { id: "routine", name: "DAYDREAM", game: "Xếp routine", color: "#E0457B", key: "routine của riêng bạn",
    how: "Mỗi tình huống có vài bước chăm da bị xáo trộn. Chạm theo đúng thứ tự. Bước \"bẫy\" không nên làm sẽ mất 1 tim. 60 giây, 3 tim." },
];
export const WORRIES = ["Sao da mình thế này?", "Hỏi ai bây giờ?", "Mụn lại mọc rồi", "Da đổ dầu quá", "Sợ bạn trêu", "Ngại hỏi bố mẹ", "Mạng nói mỗi nơi một kiểu", "Chụp ảnh thấy da mình lạ", "Mai đi học thì sao?", "Có phải do mình ở bẩn?"];
export const REASSURE = ["Da bạn đang thay đổi, điều đó hoàn toàn bình thường.", "Hỏi đi, không có câu hỏi nào ngớ ngẩn.", "Mụn tuổi dậy thì chủ yếu do hormone, không phải do bạn bẩn.", "Làn da tuổi teen không cần routine phức tạp.", "Ai cũng từng có những đêm như thế."];
// steps in the right order; trap = a step that shouldn't be in the routine at all
export const ROUTINES = [
  { s: "Buổi sáng trước khi đi học", steps: ["Rửa mặt dịu nhẹ", "Dưỡng ẩm mỏng nhẹ", "Kem chống nắng"], trap: "Nặn mụn" },
  { s: "Buổi tối sau một ngày dài", steps: ["Rửa mặt dịu nhẹ", "Dưỡng ẩm", "Ngủ trước 11 giờ"], trap: "Đắp chanh" },
  { s: "Sau giờ thể dục", steps: ["Rửa mặt", "Thay áo khô", "Uống nước"], trap: "Lau mặt bằng tay áo" },
  { s: "Đi chơi ngoài trời", steps: ["Kem chống nắng", "Đội mũ", "Bôi lại sau 2 giờ"], trap: "Phơi nắng cho da khoẻ" },
  { s: "Thử sản phẩm mới", steps: ["Đọc thành phần", "Thử ở vùng da nhỏ", "Theo dõi vài ngày"], trap: "Bôi luôn cả mặt" },
];
