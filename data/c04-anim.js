window.BS_ANIMS = window.BS_ANIMS || {};
window.BS_ANIMS.c04 = {
  v: 1,
  kind: "talk",
  id: "c04",
  stage: { backgrounds: ["corner"], alt_vi: "Bà Hạnh, Mai và Nam đứng nói chuyện ở góc cửa sổ trong quán cà phê." },
  cast: [
    { id: "hanh", name: "Mrs. Hạnh", gender: "f", accent: "us", sprite: "hanh", side: "left" },
    { id: "mai", name: "Mai", gender: "f", accent: "us", sprite: "mai", outfit: "casual", side: "center" },
    { id: "nam", name: "Nam", gender: "m", accent: "us", sprite: "nam", side: "right" }
  ],
  lines: [
    { who: "hanh", en: "Oh dear, my pen is at home.", vi: "Ôi, bà để bút ở nhà rồi.", away: ["nam"] },
    { who: "mai", en: "Do you need it now, Mrs. Hạnh?", vi: "Bà Hạnh cần bút ngay bây giờ ạ?", fx: "question", away: ["nam"] },
    { who: "hanh", en: "Yes, I need it for my shopping list.", vi: "Ừ, bà cần bút để viết danh sách mua đồ.", away: ["nam"] },
    { pic: "cafe", who: "nam", en: "I have a pencil, but it's at the counter.", vi: "Cháu có bút chì, nhưng để ở quầy ạ." },
    { who: "mai", en: "I think I have a pen in my bag.", vi: "Cháu nghĩ trong túi cháu có bút ạ.", fx: "idea" },
    { who: "nam", en: "What else do you keep in there, Mai?", vi: "Mai còn để gì trong túi nữa?" },
    { who: "mai", en: "A small mirror and an orange.", vi: "Một cái gương nhỏ và một quả cam." },
    { who: "hanh", en: "Is the orange for lunch?", vi: "Cháu để dành quả cam ăn trưa à?", away: ["nam"] },
    { who: "mai", en: "It's for my break. I can look for the pen first.", vi: "Cháu để dành ăn lúc nghỉ ạ. Để cháu tìm bút trước nhé.", away: ["nam"] },
    { who: "hanh", en: "Thank you, dear. There's no rush.", vi: "Bà cảm ơn cháu. Cứ từ từ thôi.", fx: "thanks", away: ["nam"] }
  ]
};
