window.BS_ANIMS = window.BS_ANIMS || {};
window.BS_ANIMS.c03 = {
  v: 1,
  kind: "talk",
  id: "c03",
  stage: { backgrounds: ["cafe", "kitchen"], alt_vi: "Mai gọi từ bếp cho Nam ở quán cà phê." },
  cast: [
    { id: "nam", name: "Nam", gender: "m", accent: "us", sprite: "nam", side: "left" },
    { id: "mai", name: "Mai", gender: "f", accent: "us", sprite: "mai", outfit: "casual", side: "right" }
  ],
  lines: [
    { who: "mai", en: "Hi, Nam, can you hear me?", vi: "Nam ơi, bạn nghe mình nói được không?", fx: "wave" },
    { who: "nam", en: "Yes, Mai, I can hear you.", vi: "Có, mình nghe được, Mai ơi." },
    { who: "mai", en: "I want to make soup at my new place tonight.", vi: "Tối nay mình muốn nấu súp ở chỗ ở mới." },
    { who: "nam", en: "Do you need anything for the soup?", vi: "Bạn có cần gì để nấu súp không?", fx: "question" },
    { pic: "market", who: "mai", en: "Can I buy eggs near my building?", vi: "Mình có thể mua trứng ở gần tòa nhà không?" },
    { pic: "market", who: "nam", en: "There's a small market on the next street.", vi: "Có một khu chợ nhỏ ở con đường bên cạnh." },
    { pic: "market", who: "mai", en: "Is there a bus stop next to it?", vi: "Có trạm xe buýt ngay cạnh chợ không?" },
    { pic: "market", who: "nam", en: "Yes. The market closes at eight.", vi: "Có. Chợ đóng cửa lúc tám giờ." },
    { who: "mai", en: "Thanks, Nam! I'll go before dinner.", vi: "Cảm ơn Nam! Mình sẽ đi trước bữa tối.", fx: "thanks" }
  ]
};
