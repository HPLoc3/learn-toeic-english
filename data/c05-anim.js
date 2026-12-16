window.BS_ANIMS = window.BS_ANIMS || {};
window.BS_ANIMS.c05 = {
  v: 1,
  kind: "talk",
  id: "c05",
  stage: { backgrounds: ["livingroom"], alt_vi: "Mai, bà Hạnh và Nam đứng nói chuyện trong phòng khách nhà bà Hạnh." },
  cast: [
    { id: "mai", name: "Mai", gender: "f", accent: "us", sprite: "mai", outfit: "casual", side: "left" },
    { id: "hanh", name: "Mrs. Hạnh", gender: "f", accent: "us", sprite: "hanh", side: "center" },
    { id: "nam", name: "Nam", gender: "m", accent: "us", sprite: "nam", outfit: "casual", side: "right" }
  ],
  lines: [
    { who: "mai", en: "Your living room is lovely, Mrs. Hạnh.", vi: "Phòng khách của bà đẹp quá, bà Hạnh ạ.", fx: "happy" },
    { who: "hanh", en: "I read in here after lunch.", vi: "Bà đọc sách ở đây sau bữa trưa." },
    { who: "nam", en: "I thought you were in the kitchen, Mai.", vi: "Mình tưởng Mai đang ở trong bếp." },
    { pic: "hallway", who: "mai", en: "No, I'm here. Where's the bathroom, Mrs. Hạnh?", vi: "Không, mình ở đây mà. Bà Hạnh ơi, phòng tắm ở đâu ạ?", fx: "question" },
    { pic: "hallway", who: "hanh", en: "It's by the stairs, dear.", vi: "Nó ở cạnh cầu thang đấy cháu." },
    { pic: "bedroom", who: "nam", en: "And which room is yours, Mrs. Hạnh?", vi: "Thế phòng của bà là phòng nào ạ?", away: ["mai"] },
    { pic: "bedroom", who: "hanh", en: "My bedroom is upstairs, next to the small window.", vi: "Phòng ngủ của bà ở trên lầu, cạnh cửa sổ nhỏ.", away: ["mai"] },
    { who: "mai", en: "Do you drink tea in the kitchen?", vi: "Bà uống trà trong bếp ạ?" },
    { who: "hanh", en: "I drink tea here. We can have tea together after lunch.", vi: "Bà uống trà ở đây. Sau bữa trưa, bà cháu mình có thể uống trà cùng nhau.", fx: "idea" },
    { who: "nam", en: "That sounds nice!", vi: "Hay quá ạ!", fx: "happy" }
  ]
};
