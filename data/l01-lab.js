/* l01-lab.js - noi dung 3 tro "Thu moi" cua Unit 1. Moi cau ghep = chu ngu + dong tu + tan ngu.
 * Moi o co DUNG MOT lua chon dung (lua chon dau, khong co kind). Moi lua chon co kind la sai voi tranh:
 * who = sai nguoi, action = sai hanh dong, thing = sai do vat, sound = am gan giong. Doi du lieu phai nhin lai tranh. */
window.BS_LABS = window.BS_LABS || {};
window.BS_LABS.l01 = (function () {
  "use strict";
  var base = "assets/img/l01/scene/";
  function scene(key, vi, alt, s, v, o) {
    return { key: key, img: base + key + "-800.webp", vi: vi, alt_vi: alt, s: s, v: v, o: o };
  }
  function p(en, kind) { return kind ? { en: en, kind: kind } : { en: en }; }
  var man = [p("The man"), p("The woman", "who"), p("A child", "who")];
  var woman = [p("The woman"), p("The man", "who"), p("A child", "who")];
  return {
    kinds: { who: "Sai người", action: "Sai hành động", thing: "Sai đồ vật", sound: "Âm gần giống" },
    scenes: [
      scene("nam-pour", "Người đàn ông đang rót nước vào cốc.", "Một người đàn ông trong quán cà phê đang rót nước từ ấm vào cốc trên quầy.", man,
        [p("is pouring"), p("is drinking", "action"), p("is washing", "action"), p("is pulling", "sound")],
        [p("water into a cup"), p("water into a glass", "thing"), p("water into a bowl", "thing"), p("water into a cap", "sound")]),
      scene("nam-wipe", "Người đàn ông đang lau quầy.", "Người đàn ông đặt hai tay lên khăn trắng và lau mặt quầy.", man,
        [p("is wiping"), p("is painting", "action"), p("is folding", "action"), p("is wrapping", "sound")],
        [p("the counter"), p("the window", "thing"), p("the floor", "thing"), p("the computer", "sound")]),
      scene("mai-look", "Người phụ nữ đang nhìn vào một tài liệu.", "Một cô gái đứng trong văn phòng, hai tay cầm tài liệu và nhìn xuống đọc.", woman,
        [p("is looking at"), p("is signing", "action"), p("is tearing", "action"), p("is cooking", "sound")],
        [p("a document"), p("a calendar", "thing"), p("a bookshelf", "thing"), p("a monument", "sound")]),
      scene("mai-type", "Người phụ nữ đang gõ trên máy tính xách tay.", "Cô gái ngồi bên bàn, hai tay đặt trên bàn phím máy tính xách tay.", woman,
        [p("is typing on"), p("is closing", "action"), p("is carrying", "action"), p("is tying", "sound")],
        [p("a laptop"), p("a phone", "thing"), p("a piece of paper", "thing"), p("a lamp", "sound")]),
      scene("hanh-wear", "Bà ấy đang đeo kính.", "Một bà tóc bạc đứng thẳng, đeo kính tròn, hai tay buông xuôi.", woman,
        [p("is wearing"), p("is putting on", "action"), p("is taking off", "action"), p("is washing", "sound")],
        [p("glasses"), p("a hat", "thing"), p("an apron", "thing"), p("gloves", "sound")]),
      scene("hanh-point", "Bà ấy đang chỉ vào những bông hoa.", "Một bà tóc bạc giơ tay, ngón trỏ chỉ vào những chậu hoa trên giá.", woman,
        [p("is pointing at"), p("is watering", "action"), p("is picking", "action"), p("is painting", "sound")],
        [p("the flowers"), p("the window", "thing"), p("the clock", "thing"), p("the floor", "sound")])
    ],
    teach: [
      { id: "wear", img: base + "hanh-wear-800.webp", title_vi: "Đeo sẵn hay đang đeo vào?",
        claim_vi: "Bà ấy có kính trên mặt, vậy câu \"She is putting on glasses\" là đúng chứ gì?",
        reasons: [
          { t: "Putting on là đang đeo vào. Kính đã ở trên mặt, tay bà không chạm kính, nên phải dùng wearing.", ok: true, fb_vi: "À, wearing là đã ở trên người, putting on là đang làm động tác đeo vào." },
          { t: "Putting on chỉ dùng cho quần áo, không dùng cho kính.", ok: false, fb_vi: "Nhưng mình từng thấy \"putting on glasses\" khi ai đó đang đeo kính vào mà?" },
          { t: "Câu đó sai vì kính là số nhiều.", ok: false, fb_vi: "Glasses luôn viết số nhiều, đâu làm câu sai được?" }
        ],
        checks: [
          { cam: "She is wearing a brown cardigan.", right: true, why_vi: "Áo khoác len đã ở trên người bà, dùng wearing là đúng." },
          { cam: "She is putting on a brown cardigan.", right: false, why_vi: "Bà không làm động tác mặc áo vào. Phải là wearing." }
        ] },
      { id: "object", img: base + "nam-pour-800.webp", title_vi: "Thấy đồ vật là chọn?",
        claim_vi: "Trong tranh có cái cốc, vậy câu nào nhắc tới cup cũng đúng nhỉ?",
        reasons: [
          { t: "Không. Cả hành động và đồ vật đều phải đúng với tranh.", ok: true, fb_vi: "Ra vậy, có đồ vật chưa đủ, còn phải xem người ta đang làm gì với nó." },
          { t: "Đúng, chỉ cần đồ vật có trong tranh.", ok: false, fb_vi: "Vậy \"He is washing a cup\" cũng đúng à? Mình thấy anh ấy đâu có rửa." },
          { t: "Chỉ cần câu bắt đầu bằng He là đúng.", ok: false, fb_vi: "Vậy \"He is riding a bike\" cũng đúng sao? Mình không tin lắm." }
        ],
        checks: [
          { cam: "He is washing a cup.", right: false, why_vi: "Có cốc nhưng anh ấy đang rót, không rửa." },
          { cam: "He is pouring water into a cup.", right: true, why_vi: "Đúng người, đúng hành động, đúng đồ vật." }
        ] },
      { id: "spell", img: base + "nam-wipe-800.webp", title_vi: "Thêm ing thế nào?",
        claim_vi: "Wipe thêm ing thì viết là \"wipeing\" đúng không?",
        reasons: [
          { t: "Động từ tận cùng bằng e câm thì bỏ e rồi thêm ing: wiping.", ok: true, fb_vi: "Bỏ e rồi mới thêm ing. Giống type thành typing." },
          { t: "Phải gấp đôi chữ p: wipping.", ok: false, fb_vi: "Gấp đôi p thì đọc thành âm khác mất, mình thấy lạ lắm." },
          { t: "Đúng rồi, cứ thêm ing vào sau mọi động từ.", ok: false, fb_vi: "Vậy typeing, makeing cũng đúng hả? Mình chưa thấy ai viết thế." }
        ],
        checks: [
          { cam: "She is typing on a laptop.", right: true, why_vi: "type bỏ e thành typing." },
          { cam: "He is makeing coffee.", right: false, why_vi: "make bỏ e thành making." }
        ] },
      { id: "be", img: base + "mai-type-800.webp", title_vi: "Có cần \"is\" không?",
        claim_vi: "Mình nói \"She typing on a laptop\" là đủ nghĩa rồi, cần gì chữ is?",
        reasons: [
          { t: "Thì hiện tại tiếp diễn cần cả be lẫn V-ing: She is typing.", ok: true, fb_vi: "Phải có đủ cặp: is rồi mới đến typing." },
          { t: "Chỉ cần is khi chủ ngữ là He.", ok: false, fb_vi: "Vậy với She mình được bỏ is à? Sao nghe kỳ vậy." },
          { t: "Có thể thay is bằng does.", ok: false, fb_vi: "\"She does typing on a laptop\"? Mình chưa thấy câu kiểu này trong bài." }
        ],
        checks: [
          { cam: "She looking at a document.", right: false, why_vi: "Thiếu is: She is looking at a document." },
          { cam: "She is looking at a document.", right: true, why_vi: "Đủ be và V-ing." }
        ] },
      { id: "sound", img: base + "hanh-point-800.webp", title_vi: "Nghe na ná thì sao?",
        claim_vi: "\"Painting\" với \"pointing\" nghe gần giống nhau, chọn câu nào chắc cũng được nhỉ?",
        reasons: [
          { t: "Không được. Hai từ khác nghĩa: pointing là chỉ tay, painting là vẽ hoặc sơn.", ok: true, fb_vi: "Nghe giống nhưng nghĩa khác hẳn. Mình phải nghe kỹ nguyên âm." },
          { t: "Được, đề thi tính cả hai là đúng.", ok: false, fb_vi: "Nhưng bà ấy đâu cầm cọ vẽ, sao lại đúng được?" },
          { t: "Painting đúng hơn vì hoa có nhiều màu.", ok: false, fb_vi: "Hoa nhiều màu không có nghĩa là bà đang vẽ chứ?" }
        ],
        checks: [
          { cam: "She is painting the flowers.", right: false, why_vi: "Bà không vẽ hay sơn gì cả, bà đang chỉ tay." },
          { cam: "She is pointing at the flowers.", right: true, why_vi: "Ngón trỏ của bà đang chỉ vào hoa." }
        ] }
    ]
  };
})();
