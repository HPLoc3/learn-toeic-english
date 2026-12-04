window.BS_ANIMS = window.BS_ANIMS || {};
window.BS_ANIMS.c01 = {
  "v": 2,
  "kind": "scenes",
  "id": "c01",
  "region_vi": "Hoạt hình làm quen ở quán cà phê",
  "formula": [
    [
      "Chào hỏi và làm quen"
    ]
  ],
  "sr_tail_vi": "Tập chào hỏi, giới thiệu tên và đáp lại lời làm quen.",
  "img": {
    "base": "assets/img/l01/scene/",
    "hd": "assets/img-hd/l01/",
    "w": [
      800,
      1600
    ],
    "ratio": "16:9"
  },
  "scenes": [
    {
      "id": "greet",
      "img": "nam-wipe",
      "dur": 9,
      "alt_vi": "Nam nhìn lên và mỉm cười khi đang lau quầy.",
      "en": "Good morning!",
      "vi": "Chào buổi sáng!",
      "pieces": [
        [
          "Good morning!"
        ]
      ],
      "note_vi": "Nam chào Mai khi cô bước vào quán.",
      "kb": {
        "from": [
          0.5,
          0.5,
          1
        ],
        "to": [
          0.52,
          0.5,
          1.05
        ]
      }
    },
    {
      "id": "wait",
      "img": "nam-pour",
      "dur": 9,
      "alt_vi": "Nam đang rót nước từ ấm vào tách.",
      "en": "One moment, please.",
      "vi": "Bạn đợi một chút nhé.",
      "pieces": [
        [
          "One moment, please."
        ]
      ],
      "note_vi": "Nam nói khi đang pha đồ uống.",
      "kb": {
        "from": [
          0.5,
          0.5,
          1
        ],
        "to": [
          0.52,
          0.5,
          1.05
        ]
      }
    },
    {
      "id": "meet",
      "img": "duo-cafe",
      "dur": 9,
      "alt_vi": "Nam đưa tách qua quầy cho Mai. Hai người mỉm cười nhìn nhau.",
      "en": "Hi, I'm Nam. Nice to meet you.",
      "vi": "Chào, mình là Nam. Rất vui được gặp bạn.",
      "pieces": [
        [
          "Hi, I'm Nam. Nice to meet you."
        ]
      ],
      "note_vi": "Nam đưa tách cho Mai và giới thiệu tên.",
      "kb": {
        "from": [
          0.5,
          0.5,
          1
        ],
        "to": [
          0.52,
          0.5,
          1.05
        ]
      }
    }
  ],
  "outro": {
    "img": "duo-cafe",
    "alt_vi": "Nam đưa tách qua quầy cho Mai. Hai người mỉm cười nhìn nhau.",
    "dur": 6,
    "title_vi": "Đáp lại Nam",
    "segs": [
      [
        "I'm Mai. Nice to meet you, too."
      ],
      [
        " Mình là Mai. Mình cũng rất vui được gặp bạn."
      ]
    ]
  }
};
