window.BS_READS = window.BS_READS || {};
window.BS_READS.c06 = {
  id: "c06",
  title: { en: "A Map in the Lobby", vi: "Sơ đồ ở sảnh" },
  paras: [
    { en: "Mai is in the lobby. She needs to find the mailroom. There is a map by the elevator. The mailroom and the gym are both on the ground floor. The lounge is upstairs.", vi: "Mai đang ở sảnh và cần tìm phòng thư. Cạnh thang máy có một tấm sơ đồ. Phòng thư và phòng tập đều ở tầng trệt. Phòng sinh hoạt chung ở tầng trên." },
    { en: "Mai goes past the elevator and turns right. She stops between two doors. The gym is on her left. The door on her right has a mail sign. Mai opens that door and picks up a package.", vi: "Mai đi qua thang máy rồi rẽ phải. Cô dừng lại giữa hai cánh cửa. Phòng tập ở bên trái cô. Cửa bên phải có biển ghi đây là phòng thư. Mai mở cửa đó và nhận một bưu kiện." }
  ],
  questions: [
    {
      id: "q1",
      q: { en: "Which room does Mai want to find?", vi: "Mai muốn tìm phòng nào?" },
      options: [
        { label: "A", en: "The lounge" },
        { label: "B", en: "The gym" },
        { label: "C", en: "The mailroom" }
      ],
      answer: "C",
      explain_vi: "Câu \"She needs to find the mailroom\" cho biết Mai cần tìm phòng thư."
    },
    {
      id: "q2",
      q: { en: "Where is the map?", vi: "Sơ đồ nằm ở đâu?" },
      options: [
        { label: "A", en: "Next to the elevator" },
        { label: "B", en: "By the gym door" },
        { label: "C", en: "In the lounge" }
      ],
      answer: "A",
      explain_vi: "Câu \"There is a map by the elevator\" cho biết sơ đồ ở cạnh thang máy."
    },
    {
      id: "q3",
      q: { en: "Which room is across from the mailroom?", vi: "Phòng nào đối diện phòng thư?" },
      options: [
        { label: "A", en: "The lounge" },
        { label: "B", en: "The gym" },
        { label: "C", en: "The lobby" }
      ],
      answer: "B",
      explain_vi: "Hai câu \"The gym is on her left\" và \"The door on her right has a mail sign\" cho thấy phòng tập ở bên trái đối diện phòng thư bên phải."
    }
  ]
};
