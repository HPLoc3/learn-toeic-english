window.BS_READS = window.BS_READS || {};
window.BS_READS.c01 = {
  id: "c01",
  title: { en: "Two Name Tags", vi: "Hai chiếc thẻ tên" },
  paras: [
    { en: "It's morning at the café. Nam is at the counter. He is the barista. He has two name tags. He writes NAM on one tag. Then he writes MAI on the other tag.", vi: "Đang là buổi sáng ở quán cà phê. Nam đứng ở quầy. Anh là nhân viên pha chế. Anh có hai chiếc thẻ tên. Anh viết NAM lên một thẻ, rồi viết MAI lên thẻ còn lại." },
    { en: "Mai is here now. Nam says hello. Mai reads the two tags slowly. She reads N, A, M, and then M, A, I. Nam says the spelling is right.", vi: "Mai đã đến. Nam chào cô. Mai đọc chậm tên trên hai chiếc thẻ. Cô đọc N, A, M rồi đến M, A, I. Nam nói cô đánh vần đúng." }
  ],
  questions: [
    {
      id: "q1",
      q: { en: "What does Nam write on?", vi: "Nam viết tên lên đâu?" },
      options: [
        { label: "A", en: "Name tags" },
        { label: "B", en: "Cups" },
        { label: "C", en: "The counter" }
      ],
      answer: "A",
      explain_vi: "Câu \"He writes NAM on one tag\" cho biết Nam viết tên lên thẻ."
    },
    {
      id: "q2",
      q: { en: "Where is Nam this morning?", vi: "Sáng nay Nam ở đâu?" },
      options: [
        { label: "A", en: "By the café door" },
        { label: "B", en: "At the café counter" },
        { label: "C", en: "At home" }
      ],
      answer: "B",
      explain_vi: "Câu \"Nam is at the counter\" cho biết Nam đứng ở quầy."
    },
    {
      id: "q3",
      q: { en: "Which letter is in the middle of both names?", vi: "Chữ cái nào đứng giữa trong cả hai tên?" },
      options: [
        { label: "A", en: "M" },
        { label: "B", en: "I" },
        { label: "C", en: "A" }
      ],
      answer: "C",
      explain_vi: "Câu \"She reads N, A, M, and then M, A, I\" cho thấy chữ A đứng giữa trong cả hai tên."
    }
  ]
};
