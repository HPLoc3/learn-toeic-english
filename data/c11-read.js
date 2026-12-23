window.BS_READS = window.BS_READS || {};
window.BS_READS.c11 = {
  id: "c11",
  title: { en: "Two Stops Before Lunch", vi: "Hai chỗ cần ghé trước bữa trưa" },
  paras: [
    { en: "I have two things to do before lunch. First, I need to return a book to the library. My library card is in my wallet, and the book is in my bag.", vi: "Mình có hai việc cần làm trước bữa trưa. Đầu tiên, mình cần trả một cuốn sách cho thư viện. Thẻ thư viện nằm trong ví, còn sách thì ở trong túi." },
    { en: "Next, I need to send a letter to my friend. The post office is next to the library. I can buy a stamp there. I have cash for the stamp.", vi: "Tiếp theo, mình cần gửi thư cho một người bạn. Bưu điện ở cạnh thư viện. Mình có thể mua tem ở đó. Mình có sẵn tiền mặt để mua tem." }
  ],
  questions: [
    {
      id: "q1",
      q: { en: "What does the person need to do at the library?", vi: "Người viết cần làm gì ở thư viện?" },
      options: [
        { label: "A", en: "Borrow a book" },
        { label: "B", en: "Take a book back" },
        { label: "C", en: "Get a library card" }
      ],
      answer: "B",
      explain_vi: "Câu \"I need to return a book to the library\" cho biết người viết cần đem sách đến trả."
    },
    {
      id: "q2",
      q: { en: "Who is the letter for?", vi: "Thư được gửi cho ai?" },
      options: [
        { label: "A", en: "The person's neighbor" },
        { label: "B", en: "The person's aunt" },
        { label: "C", en: "The person's friend" }
      ],
      answer: "C",
      explain_vi: "Câu \"I need to send a letter to my aunt\" cho biết người nhận thư là bạn của người viết."
    },
    {
      id: "q3",
      q: { en: "Which place does the person plan to visit last?", vi: "Người viết định ghé nơi nào sau cùng?" },
      options: [
        { label: "A", en: "The post office" },
        { label: "B", en: "The bank" },
        { label: "C", en: "The library" }
      ],
      answer: "A",
      explain_vi: "Đoạn đầu bắt đầu bằng \"First\" và nói về thư viện. Đoạn sau bắt đầu bằng \"Next\" và nói về việc gửi thư, nên bưu điện là điểm đến sau cùng."
    }
  ]
};
