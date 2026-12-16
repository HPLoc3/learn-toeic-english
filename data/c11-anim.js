window.BS_ANIMS = window.BS_ANIMS || {};
window.BS_ANIMS.c11 = {
  v: 1,
  kind: "talk",
  id: "c11",
  stage: { backgrounds: ["street"], alt_vi: "Mai và Nam nói chuyện trên phố rồi vào quán cà phê ăn kem sau khi xong việc." },
  cast: [
    { id: "nam", name: "Nam", gender: "m", accent: "us", sprite: "nam", outfit: "casual", side: "left" },
    { id: "mai", name: "Mai", gender: "f", accent: "us", sprite: "mai", outfit: "casual", side: "right" }
  ],
  lines: [
    { who: "mai", en: "Hi, Nam! Can you help me with my errands?", vi: "Chào Nam! Bạn giúp mình đi làm mấy việc vặt được không?", fx: "wave" },
    { who: "nam", en: "Sure! Where do you need to go?", vi: "Được chứ! Bạn cần đi đâu?" },
    { who: "mai", en: "I need to send a letter. Where's the post office?", vi: "Mình cần gửi một lá thư. Bưu điện ở đâu vậy?", fx: "question" },
    { who: "nam", en: "It's down this street, by the café.", vi: "Đi thêm một đoạn trên đường này là tới, ngay cạnh quán cà phê.", pic: "cafe" },
    { who: "mai", en: "Great. Is there a bank near here, too?", vi: "Hay quá. Gần đây còn có ngân hàng nào không?" },
    { who: "nam", en: "Yes, just past the post office. I'll show you.", vi: "Có, ngay sau bưu điện. Mình dẫn bạn đi." },
    { who: "mai", en: "Thanks! I also need to get some ice cream.", vi: "Cảm ơn nhé! Mình cũng cần mua kem nữa.", fx: "thanks" },
    { who: "nam", en: "Ice cream? Is that an errand?", vi: "Kem à? Đó cũng là việc cần làm sao?" },
    { who: "mai", en: "It is now! Let's get some after the bank.", vi: "Giờ thì có rồi! Ghé ngân hàng xong tụi mình đi ăn kem nhé.", fx: "idea" },
    { who: "nam", en: "All done! Let's go into the café for ice cream.", vi: "Xong hết rồi! Tụi mình vào quán cà phê ăn kem nhé." },
    { who: "mai", en: "This ice cream is the best part of my errands!", vi: "Ăn kem là phần mình thích nhất trong mấy việc hôm nay!", fx: "happy", bg: "cafe" }
  ]
};
