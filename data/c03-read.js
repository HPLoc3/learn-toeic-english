window.BS_READS = window.BS_READS || {};
window.BS_READS.c03 = {
  id: "c03",
  title: { en: "A Call Before Dinner", vi: "Cuộc gọi trước bữa tối" },
  paras: [
    { en: "Nam is cooking rice at home. He has two eggs, but he needs four for dinner. He calls Mai. She is near his apartment. She is at the small shop on the corner.", vi: "Nam đang nấu cơm ở nhà. Anh có hai quả trứng nhưng cần bốn quả cho bữa tối. Anh gọi cho Mai. Cô đang ở gần căn hộ của Nam, tại cửa hàng nhỏ ở góc đường." },
    { en: "Mai can buy eggs at the shop. She calls Nam back. She has the eggs now. Nam gives her his apartment number. It's six. Mai can come here for dinner.", vi: "Mai mua được trứng ở cửa hàng. Cô gọi lại cho Nam. Cô đã có trứng rồi. Nam cho Mai biết số căn hộ của mình. Đó là căn số sáu. Mai có thể sang ăn tối." }
  ],
  questions: [
    {
      id: "q1",
      q: { en: "Why does Nam need eggs?", vi: "Nam cần trứng để làm gì?" },
      options: [
        { label: "A", en: "For the café" },
        { label: "B", en: "For lunch" },
        { label: "C", en: "For dinner" }
      ],
      answer: "C",
      explain_vi: "Câu \"He has two eggs, but he needs four for dinner\" cho biết Nam cần trứng để làm bữa tối."
    },
    {
      id: "q2",
      q: { en: "Where does Mai get eggs?", vi: "Mai mua trứng ở đâu?" },
      options: [
        { label: "A", en: "At the corner shop" },
        { label: "B", en: "At the supermarket" },
        { label: "C", en: "At the market" }
      ],
      answer: "A",
      explain_vi: "Hai câu \"She is at the small shop on the corner\" và \"Mai can buy eggs at the shop\" cho biết Mai mua trứng ở cửa hàng góc đường."
    },
    {
      id: "q3",
      q: { en: "How many more eggs does Nam need?", vi: "Nam cần thêm mấy quả trứng?" },
      options: [
        { label: "A", en: "One" },
        { label: "B", en: "Two" },
        { label: "C", en: "Four" }
      ],
      answer: "B",
      explain_vi: "Câu \"He has two eggs, but he needs four for dinner\" cho biết Nam có hai quả và cần bốn quả, vậy còn thiếu hai quả."
    }
  ]
};
