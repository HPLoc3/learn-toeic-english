window.BS_ANIMS = window.BS_ANIMS || {};
window.BS_ANIMS.c02 = {
  v: 1,
  kind: "talk",
  id: "c02",
  stage: { backgrounds: ["terrace"], alt_vi: "Nam, bà Hạnh và Mai đứng nói chuyện ở hiên trước quán cà phê." },
  cast: [
    { id: "nam", name: "Nam", gender: "m", accent: "us", sprite: "nam", side: "left" },
    { id: "hanh", name: "Mrs. Hạnh", gender: "f", accent: "us", sprite: "hanh", side: "center" },
    { id: "mai", name: "Mai", gender: "f", accent: "us", sprite: "mai", outfit: "casual", side: "right" }
  ],
  lines: [
    { who: "nam", en: "Mrs. Hạnh, this is my friend Mai.", vi: "Bà Hạnh ơi, đây là Mai, bạn cháu ạ.", fx: "wave" },
    { who: "mai", en: "I'm happy to meet you, Mrs. Hạnh.", vi: "Cháu rất vui được gặp bà Hạnh ạ.", fx: "happy" },
    { who: "hanh", en: "How do you know Nam, Mai?", vi: "Sao cháu quen Nam vậy, Mai?", fx: "question" },
    { who: "mai", en: "I come here for coffee before work.", vi: "Cháu hay đến đây uống cà phê trước giờ làm ạ." },
    { who: "nam", en: "Mai and I come from different cities.", vi: "Mai và cháu quê ở hai thành phố khác nhau ạ." },
    { pic: "beach", who: "hanh", en: "What's your hometown like, Mai?", vi: "Quê cháu thế nào, Mai?", away: ["nam"] },
    { pic: "beach", who: "mai", en: "It's near the sea. My family still lives there.", vi: "Quê cháu gần biển ạ. Gia đình cháu vẫn sống ở đó.", away: ["nam"] },
    { pic: "beach", who: "hanh", en: "I love the sea! Do you like your new home?", vi: "Bà thích biển lắm! Cháu có thích chỗ ở mới không?", fx: "happy", away: ["nam"] },
    { who: "mai", en: "My apartment is small, but I like it.", vi: "Căn hộ của cháu nhỏ, nhưng cháu thích lắm ạ.", away: ["nam"] },
    { who: "nam", en: "Now you know one more person here, Mai!", vi: "Giờ Mai lại quen thêm một người ở đây rồi nhé!" }
  ]
};
