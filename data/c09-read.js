window.BS_READS = window.BS_READS || {};
window.BS_READS.c09 = {
  id: "c09",
  title: { en: "Two Forecasts", vi: "Hai bản dự báo" },
  paras: [
    { en: "Mai is at home in the city. She checks the forecast on her phone. Here it is sunny and twenty degrees. In her hometown it is rainy and ten degrees. Her mother is there today.", vi: "Mai đang ở nhà trong thành phố. Cô xem thời tiết trên điện thoại. Ở đây trời nắng và nhiệt độ là 20 độ. Ở quê cô, trời mưa và nhiệt độ là 10 độ. Hôm nay mẹ cô đang ở quê." },
    { en: "Mai calls her mother. Her mother is inside. She has an umbrella by the door. Mai goes out to the café. She takes her hat.", vi: "Mai gọi cho mẹ. Mẹ cô đang ở trong nhà. Bà để một chiếc ô cạnh cửa. Mai ra ngoài đến quán cà phê. Cô mang theo mũ." }
  ],
  questions: [
    {
      id: "q1",
      q: { en: "What is the weather like in Mai's city?", vi: "Thời tiết ở thành phố Mai đang sống thế nào?" },
      options: [
        { label: "A", en: "Rainy" },
        { label: "B", en: "Cloudy" },
        { label: "C", en: "Sunny" }
      ],
      answer: "C",
      explain_vi: "Câu \"Here it is sunny and twenty degrees\" cho biết thành phố nơi Mai đang ở có nắng."
    },
    {
      id: "q2",
      q: { en: "What does Mai take to the café?", vi: "Mai mang gì đến quán cà phê?" },
      options: [
        { label: "A", en: "A hat" },
        { label: "B", en: "An umbrella" },
        { label: "C", en: "A jacket" }
      ],
      answer: "A",
      explain_vi: "Câu \"She takes her hat\" cho biết Mai mang theo mũ khi ra quán."
    },
    {
      id: "q3",
      q: { en: "Where is it warmer?", vi: "Ở đâu ấm hơn?" },
      options: [
        { label: "A", en: "In Mai's hometown" },
        { label: "B", en: "In Mai's city" },
        { label: "C", en: "It's the same in both places." }
      ],
      answer: "B",
      explain_vi: "Bài cho biết chỗ Mai ở là 20 độ, còn ở quê cô là 10 độ. Vậy thành phố nơi Mai sống ấm hơn."
    }
  ]
};
