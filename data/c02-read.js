window.BS_READS = window.BS_READS || {};
window.BS_READS.c02 = {
  id: "c02",
  title: { en: "A Friend Upstairs", vi: "Người bạn ở tầng trên" },
  paras: [
    { en: "I'm Mai. I'm a designer and I'm new in this city. My apartment is upstairs. My friend Nam is a barista. He works at the café on the ground floor.", vi: "Mình là Mai. Mình làm thiết kế và mới chuyển đến thành phố này. Căn hộ của mình ở tầng trên. Nam, bạn mình, là nhân viên pha chế. Bạn ấy làm ở quán cà phê dưới tầng trệt." },
    { en: "My neighbor is Mrs. Hanh. She lives upstairs too. We're from the same village by the river. Nam is from a big city. This morning, the three of us meet at the café.", vi: "Hàng xóm của mình là bà Hạnh. Bà cũng sống ở tầng trên. Hai bà cháu cùng quê, ở một làng ven sông. Nam đến từ một thành phố lớn. Sáng nay, cả ba gặp nhau ở quán cà phê." }
  ],
  questions: [
    {
      id: "q1",
      q: { en: "Who works at the café?", vi: "Ai làm việc ở quán cà phê?" },
      options: [
        { label: "A", en: "Mai" },
        { label: "B", en: "Nam" },
        { label: "C", en: "Mrs. Hanh" }
      ],
      answer: "B",
      explain_vi: "Hai câu \"My friend Nam is a barista. He works at the café on the ground floor\" cho biết Nam làm ở quán."
    },
    {
      id: "q2",
      q: { en: "What is Mai's village near?", vi: "Làng của Mai ở gần đâu?" },
      options: [
        { label: "A", en: "The sea" },
        { label: "B", en: "The mountains" },
        { label: "C", en: "A river" }
      ],
      answer: "C",
      explain_vi: "Câu \"We're from the same village by the river\" cho biết làng của Mai nằm ven sông."
    },
    {
      id: "q3",
      q: { en: "Who can go upstairs together to go home?", vi: "Ai có thể cùng nhau lên tầng trên để về nhà?" },
      options: [
        { label: "A", en: "Mai and Mrs. Hanh" },
        { label: "B", en: "Nam and Mai" },
        { label: "C", en: "Mrs. Hanh and Nam" }
      ],
      answer: "A",
      explain_vi: "Mai nói \"My apartment is upstairs\" rồi nói về bà Hạnh trong câu \"She lives upstairs too.\" Vậy hai bà cháu có thể cùng đi lên tầng trên."
    }
  ]
};
