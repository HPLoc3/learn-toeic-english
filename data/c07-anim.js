window.BS_ANIMS = window.BS_ANIMS || {};
window.BS_ANIMS.c07 = {
  v: 1,
  kind: "talk",
  id: "c07",
  stage: { backgrounds: ["office"], alt_vi: "Nam và Mai đứng nói chuyện trong văn phòng thiết kế." },
  cast: [
    { id: "nam", name: "Nam", gender: "m", accent: "us", sprite: "nam", side: "left" },
    { id: "mai", name: "Mai", gender: "f", accent: "us", sprite: "mai", side: "right" }
  ],
  lines: [
    { who: "nam", en: "Mai, I came to ask about your coffee order.", vi: "Mai ơi, mình ghé qua để hỏi về đơn cà phê của bạn." },
    { pic: "meetingroom", who: "mai", en: "One minute, Nam. We're getting ready for a meeting.", vi: "Chờ mình một chút, Nam. Tụi mình đang chuẩn bị họp." },
    { who: "nam", en: "What are you working on today?", vi: "Hôm nay bạn đang làm việc gì vậy?", fx: "question" },
    { who: "mai", en: "I'm looking for pictures for a new website.", vi: "Mình đang tìm hình cho một trang web mới." },
    { pic: "meetingroom", who: "nam", en: "Is your team looking for pictures, too?", vi: "Cả nhóm bạn cũng đang tìm hình à?" },
    { pic: "meetingroom", who: "mai", en: "No. They're making a list of ideas.", vi: "Không. Các bạn ấy đang lập danh sách ý tưởng.", fx: "idea" },
    { who: "nam", en: "Oh, sorry. I can come back later.", vi: "Ồ, xin lỗi nhé. Mình có thể quay lại sau." },
    { who: "mai", en: "Thanks, Nam. We can talk after the meeting.", vi: "Cảm ơn Nam. Mình nói chuyện sau buổi họp nhé.", fx: "thanks" }
  ]
};
