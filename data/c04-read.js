window.BS_READS = window.BS_READS || {};
window.BS_READS.c04 = {
  id: "c04",
  title: { en: "The Key in the Box", vi: "Chìa khóa trong hộp" },
  paras: [
    { en: "I'm at my door. My key is in my bag, but I can't find it. I look inside. I take out an apple and a map. I take out my wallet and a little box.", vi: "Mình đang đứng trước cửa nhà. Chìa khóa ở trong túi, nhưng mình tìm mãi không thấy. Mình nhìn vào túi rồi lấy ra một quả táo và một tấm bản đồ. Mình lấy thêm ví và một chiếc hộp nhỏ." },
    { en: "I open the box. My key and a small pencil are inside. Now I can open my door. I put the key in my pocket.", vi: "Mình mở hộp ra. Chìa khóa và một cây bút chì nhỏ nằm trong đó. Giờ mình mở cửa được rồi. Mình bỏ chìa khóa vào túi áo." }
  ],
  questions: [
    {
      id: "q1",
      q: { en: "What is the person looking for?", vi: "Người kể đang tìm gì?" },
      options: [
        { label: "A", en: "A key" },
        { label: "B", en: "A map" },
        { label: "C", en: "A pencil" }
      ],
      answer: "A",
      explain_vi: "Câu \"My key is in my bag, but I can't find it\" cho biết người kể đang tìm chìa khóa."
    },
    {
      id: "q2",
      q: { en: "Where is the key at the end?", vi: "Cuối cùng, chìa khóa ở đâu?" },
      options: [
        { label: "A", en: "In the box" },
        { label: "B", en: "In a pocket" },
        { label: "C", en: "In the wallet" }
      ],
      answer: "B",
      explain_vi: "Câu cuối \"I put the key in my pocket\" cho biết người kể đã cất chìa khóa vào túi áo."
    },
    {
      id: "q3",
      q: { en: "How many things are in the box when the person opens it?", vi: "Khi người kể mở hộp, bên trong có mấy món đồ?" },
      options: [
        { label: "A", en: "Three" },
        { label: "B", en: "One" },
        { label: "C", en: "Two" }
      ],
      answer: "C",
      explain_vi: "Câu \"My key and a small pencil are inside\" cho biết trong hộp có hai món là chìa khóa và bút chì."
    }
  ]
};
