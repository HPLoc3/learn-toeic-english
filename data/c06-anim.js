window.BS_ANIMS = window.BS_ANIMS || {};
window.BS_ANIMS.c06 = {
  v: 1,
  kind: "talk",
  id: "c06",
  stage: { backgrounds: ["lobby"], alt_vi: "Nam và Mai đứng ở sảnh tòa nhà, gần lối vào phòng tập." },
  cast: [
    { id: "nam", name: "Nam", gender: "m", accent: "us", sprite: "nam", outfit: "casual", side: "left" },
    { id: "mai", name: "Mai", gender: "f", accent: "us", sprite: "mai", outfit: "casual", side: "right" }
  ],
  lines: [
    { who: "mai", en: "Nam, can you help me find the gym?", vi: "Nam ơi, bạn chỉ mình đường đến phòng tập được không?", fx: "question" },
    { pic: "backdoor", who: "nam", en: "Sure. Did you try the back door?", vi: "Được chứ. Bạn đã thử cửa sau chưa?" },
    { pic: "backdoor", who: "mai", en: "Yes, but I couldn't open it.", vi: "Rồi, nhưng mình không mở được." },
    { who: "nam", en: "OK, we're back in the lobby now.", vi: "Ừ, giờ mình quay lại sảnh rồi." },
    { who: "mai", en: "Can I get to the gym from here?", vi: "Mình đi từ đây đến phòng tập được không?" },
    { who: "nam", en: "Yes. Go past the elevator and look to your left.", vi: "Được. Đi qua thang máy rồi nhìn sang trái nhé." },
    { pic: "gym", who: "mai", en: "Oh, I can see the gym from here! Is it open now?", vi: "Ồ, mình thấy phòng tập từ đây rồi! Bây giờ nó có mở cửa không?", fx: "happy" },
    { pic: "gym", who: "nam", en: "Yes, it's open until six.", vi: "Có, phòng tập mở cửa đến sáu giờ." },
    { who: "mai", en: "Thanks for showing me the way!", vi: "Cảm ơn bạn đã chỉ đường cho mình!", fx: "thanks" }
  ]
};
