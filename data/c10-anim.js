window.BS_ANIMS = window.BS_ANIMS || {};
window.BS_ANIMS.c10 = {
  v: 1,
  kind: "talk",
  id: "c10",
  stage: { backgrounds: ["street", "livingroom"], alt_vi: "Nam gọi từ ngoài phố, Mai nghe máy trong phòng khách căn hộ." },
  cast: [
    { id: "nam", name: "Nam", gender: "m", accent: "us", sprite: "nam", outfit: "casual", side: "left" },
    { id: "mai", name: "Mai", gender: "f", accent: "us", sprite: "mai", outfit: "home", side: "right" }
  ],
  lines: [
    { who: "mai", en: "Hi, Nam! Are you close?", vi: "Chào Nam! Bạn đến gần chưa?", fx: "wave" },
    { who: "nam", en: "I'm at the café. Where do I go now?", vi: "Mình đang ở quán cà phê. Giờ mình đi đường nào?", fx: "question" },
    { who: "mai", en: "Walk straight ahead. Turn right at the second corner.", vi: "Đi thẳng. Rẽ phải ở góc phố thứ hai." },
    { who: "nam", en: "Is your building near the small market?", vi: "Tòa nhà bạn ở có gần chợ nhỏ không?" },
    { who: "mai", en: "Yes, it's across from the market.", vi: "Có, tòa nhà ở đối diện chợ.", pic: "market" },
    { who: "nam", en: "I'm at the market door. Do you live here?", vi: "Mình đang ở cửa chợ. Bạn sống ở đây à?", fx: "question" },
    { who: "mai", en: "Across from it, Nam. Look on the other side!", vi: "Ở đối diện chợ, Nam ơi. Nhìn sang bên kia đường kìa!" },
    { who: "nam", en: "Oh! The building with the blue door?", vi: "À! Tòa nhà có cửa màu xanh dương à?" },
    { who: "mai", en: "That's it! Come up to apartment twelve.", vi: "Đúng rồi! Lên căn số mười hai nhé!", fx: "happy" },
    { who: "nam", en: "Thanks! Next time I'll skip the market.", vi: "Cảm ơn nhé! Lần sau mình khỏi ghé chợ.", fx: "thanks" }
  ]
};
