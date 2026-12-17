window.BS_ANIMS = window.BS_ANIMS || {};
window.BS_ANIMS.c01 = {
  v: 1,
  kind: "talk",
  id: "c01",
  stage: { backgrounds: ["cafe"], alt_vi: "Nam và Mai đứng nói chuyện trong quán cà phê." },
  cast: [
    { id: "nam", name: "Nam", gender: "m", accent: "us", sprite: "nam", side: "left" },
    { id: "mai", name: "Mai", gender: "f", accent: "us", sprite: "mai", outfit: "casual", side: "right" }
  ],
  lines: [
    { who: "nam", en: "Hi! Welcome to our café.", vi: "Chào bạn! Mời bạn vào quán.", fx: "wave" },
    { who: "mai", en: "Hello! It's my first visit. Are you the barista?", vi: "Chào bạn! Đây là lần đầu mình đến. Bạn là người pha chế à?" },
    { who: "nam", en: "Yes, I am. I'm Nam. What's your name?", vi: "Đúng rồi. Mình là Nam. Bạn tên gì?", fx: "question" },
    { who: "mai", en: "I'm Mai. A latte, please.", vi: "Mình là Mai. Cho mình một ly latte nhé." },
    { who: "nam", en: "Sure! How do you spell your name?", vi: "Được chứ! Bạn đánh vần tên mình thế nào?" },
    { who: "mai", en: "It's M, A, I.", vi: "Tên mình đánh vần là M, A, I." },
    { who: "nam", en: "Here's your latte, Mai. Nice to meet you!", vi: "Latte của bạn đây, Mai. Rất vui được gặp bạn!" },
    { who: "mai", en: "You too! Thanks, Nam. See you!", vi: "Mình cũng vậy! Cảm ơn Nam. Hẹn gặp lại!", fx: "thanks" },
    { who: "nam", en: "Bye, Mai! Have a nice day.", vi: "Chào Mai nhé! Chúc bạn một ngày vui vẻ.", fx: "wave" }
  ]
};
