/* 由 scripts/build-indoor.mjs 生成，请勿手工修改。 */
/* 示意室内图：非学校官方楼层平面图，房间、入口、楼梯与电梯位置为演示安排。 */
/* eslint-disable */
(function (root) {
  'use strict';
  var DATA = {
  "meta": {
    "scale": 0.12,
    "geometry": {
      "plate": {
        "x": 40,
        "y": 40,
        "w": 680,
        "h": 352
      },
      "corridor": {
        "x": 52,
        "y": 188,
        "w": 656,
        "h": 56,
        "centerY": 216
      },
      "row": {
        "x": 52,
        "w": 656,
        "gap": 8,
        "north": {
          "y": 54,
          "h": 134,
          "door": 188
        },
        "south": {
          "y": 244,
          "h": 134,
          "door": 244
        }
      }
    },
    "note": {
      "plan": "室内图为功能演示用示意图，不是学校官方楼层平面图。房间布置、楼梯 / 电梯与入口的位置均为演示安排，不代表现场实际分布。",
      "access": "“无障碍”只表示路线避开楼梯、优先使用电梯，不代表现场无障碍设施器材完备；开放时间、预约方式与设施情况请以现场为准。",
      "distance": "示意距离按平面图坐标估算，仅供交互体验参考，不代表实测步行距离。"
    },
    "updated": "2026-12-25"
  },
  "sources": [
    {
      "id": "news",
      "label": "武昌首义学院 · 极目云探校（2025-06-26）",
      "url": "https://www.wsyu.edu.cn/news/2025/0626/c2529a112026/page.htm"
    },
    {
      "id": "history",
      "label": "武昌首义学院图书馆 · 历史沿革",
      "url": "https://library.wsyu.edu.cn/1638/list.htm"
    }
  ],
  "buildings": {
    "wuchang": {
      "id": "wuchang",
      "placeId": "library",
      "campusName": "武昌校区",
      "name": "图书馆总馆",
      "dialogTitle": "图书馆总馆 · 室内导航",
      "description": "六层示意平面：从一层大厅出发，沿走廊找到楼梯或电梯，再前往目标阅览室。",
      "floorCount": 6,
      "defaultFrom": "1:entry",
      "defaultTo": "4:focus_4",
      "floors": [
        {
          "level": 1,
          "name": "一层",
          "tagline": "总服务与学术报告",
          "rooms": [
            {
              "id": "service_1",
              "name": "总服务台",
              "type": "service",
              "side": "north",
              "rect": [
                52,
                54,
                192,
                134
              ],
              "door": [
                148,
                188
              ]
            },
            {
              "id": "newbooks_1",
              "name": "新书借阅区",
              "type": "books",
              "side": "north",
              "rect": [
                252,
                54,
                256,
                134
              ],
              "door": [
                380,
                188
              ]
            },
            {
              "id": "search_1",
              "name": "自助检索区",
              "type": "tech",
              "side": "north",
              "rect": [
                516,
                54,
                192,
                134
              ],
              "door": [
                612,
                188
              ]
            },
            {
              "id": "lecture_1",
              "name": "学术报告厅",
              "type": "hall",
              "side": "south",
              "rect": [
                52,
                244,
                251,
                134
              ],
              "door": [
                178,
                244
              ]
            },
            {
              "id": "papers_1",
              "name": "报刊阅览区",
              "type": "books",
              "side": "south",
              "rect": [
                311,
                244,
                201,
                134
              ],
              "door": [
                412,
                244
              ]
            },
            {
              "id": "selfcheck_1",
              "name": "自助借还区",
              "type": "tech",
              "side": "south",
              "rect": [
                520,
                244,
                188,
                134
              ],
              "door": [
                614,
                244
              ]
            }
          ],
          "spots": [
            {
              "id": "entry",
              "name": "南门入口（一层大厅）",
              "type": "entrance",
              "point": [
                272,
                216
              ]
            }
          ]
        },
        {
          "level": 2,
          "name": "二层",
          "tagline": "社科借阅与电子阅览",
          "rooms": [
            {
              "id": "social_2",
              "name": "社科图书阅览区",
              "type": "books",
              "side": "north",
              "rect": [
                52,
                54,
                256,
                134
              ],
              "door": [
                180,
                188
              ]
            },
            {
              "id": "periodicals_2",
              "name": "期刊阅览区",
              "type": "books",
              "side": "north",
              "rect": [
                316,
                54,
                192,
                134
              ],
              "door": [
                412,
                188
              ]
            },
            {
              "id": "quiet_2",
              "name": "静音自习区",
              "type": "study",
              "side": "north",
              "rect": [
                516,
                54,
                192,
                134
              ],
              "door": [
                612,
                188
              ]
            },
            {
              "id": "socialread_2",
              "name": "社科借阅室",
              "type": "books",
              "side": "south",
              "rect": [
                52,
                244,
                215,
                134
              ],
              "door": [
                160,
                244
              ]
            },
            {
              "id": "atrium_2",
              "name": "中庭休憩区",
              "type": "lounge",
              "side": "south",
              "rect": [
                275,
                244,
                139,
                134
              ],
              "door": [
                345,
                244
              ]
            },
            {
              "id": "digital_2",
              "name": "电子阅览区",
              "type": "tech",
              "side": "south",
              "rect": [
                422,
                244,
                139,
                134
              ],
              "door": [
                492,
                244
              ]
            },
            {
              "id": "seminar_2",
              "name": "研讨室",
              "type": "meeting",
              "side": "south",
              "rect": [
                569,
                244,
                139,
                134
              ],
              "door": [
                639,
                244
              ]
            }
          ],
          "spots": []
        },
        {
          "level": 3,
          "name": "三层",
          "tagline": "自科借阅与多媒体学习",
          "rooms": [
            {
              "id": "science_3",
              "name": "自科图书阅览区",
              "type": "books",
              "side": "north",
              "rect": [
                52,
                54,
                256,
                134
              ],
              "door": [
                180,
                188
              ]
            },
            {
              "id": "media_3",
              "name": "多媒体阅览室",
              "type": "tech",
              "side": "north",
              "rect": [
                316,
                54,
                192,
                134
              ],
              "door": [
                412,
                188
              ]
            },
            {
              "id": "training_3",
              "name": "网络培训室",
              "type": "meeting",
              "side": "north",
              "rect": [
                516,
                54,
                192,
                134
              ],
              "door": [
                612,
                188
              ]
            },
            {
              "id": "scienceread_3",
              "name": "自科借阅室",
              "type": "books",
              "side": "south",
              "rect": [
                52,
                244,
                221,
                134
              ],
              "door": [
                163,
                244
              ]
            },
            {
              "id": "study_3",
              "name": "开放自习区",
              "type": "study",
              "side": "south",
              "rect": [
                281,
                244,
                190,
                134
              ],
              "door": [
                376,
                244
              ]
            },
            {
              "id": "group_3",
              "name": "小组研讨室",
              "type": "meeting",
              "side": "south",
              "rect": [
                479,
                244,
                126,
                134
              ],
              "door": [
                542,
                244
              ]
            },
            {
              "id": "quiet_3",
              "name": "安静阅读区",
              "type": "study",
              "side": "south",
              "rect": [
                613,
                244,
                95,
                134
              ],
              "door": [
                661,
                244
              ]
            }
          ],
          "spots": []
        },
        {
          "level": 4,
          "name": "四层",
          "tagline": "文学阅览与沉浸自习",
          "rooms": [
            {
              "id": "literature_4",
              "name": "文学图书阅览区",
              "type": "books",
              "side": "north",
              "rect": [
                52,
                54,
                233,
                134
              ],
              "door": [
                169,
                188
              ]
            },
            {
              "id": "groupA_4",
              "name": "小组研修室 A",
              "type": "meeting",
              "side": "north",
              "rect": [
                293,
                54,
                133,
                134
              ],
              "door": [
                360,
                188
              ]
            },
            {
              "id": "groupB_4",
              "name": "小组研修室 B",
              "type": "meeting",
              "side": "north",
              "rect": [
                434,
                54,
                133,
                134
              ],
              "door": [
                501,
                188
              ]
            },
            {
              "id": "groupC_4",
              "name": "小组研修室 C",
              "type": "meeting",
              "side": "north",
              "rect": [
                575,
                54,
                133,
                134
              ],
              "door": [
                642,
                188
              ]
            },
            {
              "id": "focus_4",
              "name": "备考自习区",
              "type": "study",
              "side": "south",
              "rect": [
                52,
                244,
                221,
                134
              ],
              "door": [
                163,
                244
              ]
            },
            {
              "id": "research_4",
              "name": "考研自习区",
              "type": "study",
              "side": "south",
              "rect": [
                281,
                244,
                190,
                134
              ],
              "door": [
                376,
                244
              ]
            },
            {
              "id": "info_4",
              "name": "信息素养教室",
              "type": "tech",
              "side": "south",
              "rect": [
                479,
                244,
                126,
                134
              ],
              "door": [
                542,
                244
              ]
            },
            {
              "id": "cafe_4",
              "name": "轻读休憩区",
              "type": "lounge",
              "side": "south",
              "rect": [
                613,
                244,
                95,
                134
              ],
              "door": [
                661,
                244
              ]
            }
          ],
          "spots": []
        },
        {
          "level": 5,
          "name": "五层",
          "tagline": "综合阅览与专题借阅",
          "rooms": [
            {
              "id": "backissue_5",
              "name": "过报阅览区",
              "type": "books",
              "side": "north",
              "rect": [
                52,
                54,
                166,
                134
              ],
              "door": [
                135,
                188
              ]
            },
            {
              "id": "general_5",
              "name": "综合阅览区",
              "type": "books",
              "side": "north",
              "rect": [
                226,
                54,
                213,
                134
              ],
              "door": [
                333,
                188
              ]
            },
            {
              "id": "seminarD_5",
              "name": "专题研讨室 A",
              "type": "meeting",
              "side": "north",
              "rect": [
                447,
                54,
                120,
                134
              ],
              "door": [
                507,
                188
              ]
            },
            {
              "id": "seminarE_5",
              "name": "专题研讨室 B",
              "type": "meeting",
              "side": "north",
              "rect": [
                575,
                54,
                133,
                134
              ],
              "door": [
                642,
                188
              ]
            },
            {
              "id": "lending_5",
              "name": "文献借阅室",
              "type": "books",
              "side": "south",
              "rect": [
                52,
                244,
                223,
                134
              ],
              "door": [
                164,
                244
              ]
            },
            {
              "id": "special_5",
              "name": "专题阅览区",
              "type": "books",
              "side": "south",
              "rect": [
                283,
                244,
                209,
                134
              ],
              "door": [
                388,
                244
              ]
            },
            {
              "id": "selfstudy_5",
              "name": "自由自习区",
              "type": "study",
              "side": "south",
              "rect": [
                500,
                244,
                208,
                134
              ],
              "door": [
                604,
                244
              ]
            }
          ],
          "spots": []
        },
        {
          "level": 6,
          "name": "六层",
          "tagline": "独立研修与学术交流",
          "rooms": [
            {
              "id": "researchA_6",
              "name": "独立研修室 A",
              "type": "meeting",
              "side": "north",
              "rect": [
                52,
                54,
                158,
                134
              ],
              "door": [
                131,
                188
              ]
            },
            {
              "id": "researchB_6",
              "name": "独立研修室 B",
              "type": "meeting",
              "side": "north",
              "rect": [
                218,
                54,
                158,
                134
              ],
              "door": [
                297,
                188
              ]
            },
            {
              "id": "researchC_6",
              "name": "独立研修室 C",
              "type": "meeting",
              "side": "north",
              "rect": [
                384,
                54,
                158,
                134
              ],
              "door": [
                463,
                188
              ]
            },
            {
              "id": "researchD_6",
              "name": "独立研修室 D",
              "type": "meeting",
              "side": "north",
              "rect": [
                550,
                54,
                158,
                134
              ],
              "door": [
                629,
                188
              ]
            },
            {
              "id": "exchange_6",
              "name": "学术交流区",
              "type": "hall",
              "side": "south",
              "rect": [
                52,
                244,
                185,
                134
              ],
              "door": [
                145,
                244
              ]
            },
            {
              "id": "selfstudy_6",
              "name": "研习自习区",
              "type": "study",
              "side": "south",
              "rect": [
                245,
                244,
                213,
                134
              ],
              "door": [
                352,
                244
              ]
            },
            {
              "id": "exhibit_6",
              "name": "馆藏展陈廊",
              "type": "lounge",
              "side": "south",
              "rect": [
                466,
                244,
                242,
                134
              ],
              "door": [
                587,
                244
              ]
            }
          ],
          "spots": []
        }
      ],
      "connectors": [
        {
          "id": "stair_w",
          "name": "西侧楼梯",
          "short": "楼梯",
          "kind": "stairs",
          "rect": [
            62,
            194,
            40,
            44
          ],
          "point": [
            82,
            216
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5,
            6
          ]
        },
        {
          "id": "lift",
          "name": "中庭电梯",
          "short": "电梯",
          "kind": "elevator",
          "rect": [
            348,
            194,
            44,
            44
          ],
          "point": [
            370,
            216
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5,
            6
          ]
        },
        {
          "id": "stair_e",
          "name": "东侧楼梯",
          "short": "楼梯",
          "kind": "stairs",
          "rect": [
            652,
            194,
            40,
            44
          ],
          "point": [
            672,
            216
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5,
            6
          ]
        }
      ]
    },
    "jiayu": {
      "id": "jiayu",
      "placeId": "library",
      "group": "jiayu",
      "campusName": "嘉鱼校区",
      "name": "图书馆（嘉鱼分馆）",
      "dialogTitle": "图书馆（嘉鱼分馆）· 室内导航",
      "description": "五层示意平面：一层 16 间个人学习室，二层新书展示区，三层小组讨论区，四层电子阅览与培训室，五层学术报告厅。",
      "floorCount": 5,
      "defaultFrom": "1:entry",
      "defaultTo": "5:lecture_5",
      "floors": [
        {
          "level": 1,
          "name": "一层",
          "tagline": "16 间个人学习室",
          "rooms": [
            {
              "id": "study_01",
              "name": "个人学习室 01",
              "type": "study",
              "side": "north",
              "rect": [
                52,
                54,
                75,
                134
              ],
              "door": [
                90,
                188
              ],
              "lines": [
                "个人学习室",
                "01"
              ]
            },
            {
              "id": "study_02",
              "name": "个人学习室 02",
              "type": "study",
              "side": "north",
              "rect": [
                135,
                54,
                75,
                134
              ],
              "door": [
                173,
                188
              ],
              "lines": [
                "个人学习室",
                "02"
              ]
            },
            {
              "id": "study_03",
              "name": "个人学习室 03",
              "type": "study",
              "side": "north",
              "rect": [
                218,
                54,
                75,
                134
              ],
              "door": [
                256,
                188
              ],
              "lines": [
                "个人学习室",
                "03"
              ]
            },
            {
              "id": "study_04",
              "name": "个人学习室 04",
              "type": "study",
              "side": "north",
              "rect": [
                301,
                54,
                75,
                134
              ],
              "door": [
                339,
                188
              ],
              "lines": [
                "个人学习室",
                "04"
              ]
            },
            {
              "id": "study_05",
              "name": "个人学习室 05",
              "type": "study",
              "side": "north",
              "rect": [
                384,
                54,
                75,
                134
              ],
              "door": [
                422,
                188
              ],
              "lines": [
                "个人学习室",
                "05"
              ]
            },
            {
              "id": "study_06",
              "name": "个人学习室 06",
              "type": "study",
              "side": "north",
              "rect": [
                467,
                54,
                75,
                134
              ],
              "door": [
                505,
                188
              ],
              "lines": [
                "个人学习室",
                "06"
              ]
            },
            {
              "id": "study_07",
              "name": "个人学习室 07",
              "type": "study",
              "side": "north",
              "rect": [
                550,
                54,
                75,
                134
              ],
              "door": [
                588,
                188
              ],
              "lines": [
                "个人学习室",
                "07"
              ]
            },
            {
              "id": "study_08",
              "name": "个人学习室 08",
              "type": "study",
              "side": "north",
              "rect": [
                633,
                54,
                75,
                134
              ],
              "door": [
                671,
                188
              ],
              "lines": [
                "个人学习室",
                "08"
              ]
            },
            {
              "id": "study_09",
              "name": "个人学习室 09",
              "type": "study",
              "side": "south",
              "rect": [
                52,
                244,
                75,
                134
              ],
              "door": [
                90,
                244
              ],
              "lines": [
                "个人学习室",
                "09"
              ]
            },
            {
              "id": "study_10",
              "name": "个人学习室 10",
              "type": "study",
              "side": "south",
              "rect": [
                135,
                244,
                75,
                134
              ],
              "door": [
                173,
                244
              ],
              "lines": [
                "个人学习室",
                "10"
              ]
            },
            {
              "id": "study_11",
              "name": "个人学习室 11",
              "type": "study",
              "side": "south",
              "rect": [
                218,
                244,
                75,
                134
              ],
              "door": [
                256,
                244
              ],
              "lines": [
                "个人学习室",
                "11"
              ]
            },
            {
              "id": "study_12",
              "name": "个人学习室 12",
              "type": "study",
              "side": "south",
              "rect": [
                301,
                244,
                75,
                134
              ],
              "door": [
                339,
                244
              ],
              "lines": [
                "个人学习室",
                "12"
              ]
            },
            {
              "id": "study_13",
              "name": "个人学习室 13",
              "type": "study",
              "side": "south",
              "rect": [
                384,
                244,
                75,
                134
              ],
              "door": [
                422,
                244
              ],
              "lines": [
                "个人学习室",
                "13"
              ]
            },
            {
              "id": "study_14",
              "name": "个人学习室 14",
              "type": "study",
              "side": "south",
              "rect": [
                467,
                244,
                75,
                134
              ],
              "door": [
                505,
                244
              ],
              "lines": [
                "个人学习室",
                "14"
              ]
            },
            {
              "id": "study_15",
              "name": "个人学习室 15",
              "type": "study",
              "side": "south",
              "rect": [
                550,
                244,
                75,
                134
              ],
              "door": [
                588,
                244
              ],
              "lines": [
                "个人学习室",
                "15"
              ]
            },
            {
              "id": "study_16",
              "name": "个人学习室 16",
              "type": "study",
              "side": "south",
              "rect": [
                633,
                244,
                75,
                134
              ],
              "door": [
                671,
                244
              ],
              "lines": [
                "个人学习室",
                "16"
              ]
            }
          ],
          "spots": [
            {
              "id": "entry",
              "name": "南门入口（一层大厅）",
              "type": "entrance",
              "point": [
                376,
                216
              ]
            }
          ]
        },
        {
          "level": 2,
          "name": "二层",
          "tagline": "新书展示与休闲阅览",
          "rooms": [
            {
              "id": "newbooks_2",
              "name": "新书展示区",
              "type": "books",
              "side": "north",
              "rect": [
                52,
                54,
                269,
                134
              ],
              "door": [
                187,
                188
              ]
            },
            {
              "id": "lounge_2",
              "name": "休闲阅览区",
              "type": "lounge",
              "side": "north",
              "rect": [
                329,
                54,
                202,
                134
              ],
              "door": [
                430,
                188
              ]
            },
            {
              "id": "journals_2",
              "name": "期刊阅览区",
              "type": "books",
              "side": "north",
              "rect": [
                539,
                54,
                169,
                134
              ],
              "door": [
                624,
                188
              ]
            },
            {
              "id": "sofa_2",
              "name": "沙发阅读角",
              "type": "lounge",
              "side": "south",
              "rect": [
                52,
                244,
                165,
                134
              ],
              "door": [
                135,
                244
              ]
            },
            {
              "id": "borrow_2",
              "name": "新书借阅区",
              "type": "books",
              "side": "south",
              "rect": [
                225,
                244,
                215,
                134
              ],
              "door": [
                333,
                244
              ]
            },
            {
              "id": "cafe_2",
              "name": "轻读休憩区",
              "type": "lounge",
              "side": "south",
              "rect": [
                448,
                244,
                122,
                134
              ],
              "door": [
                509,
                244
              ]
            },
            {
              "id": "opac_2",
              "name": "自助检索区",
              "type": "tech",
              "side": "south",
              "rect": [
                578,
                244,
                130,
                134
              ],
              "door": [
                643,
                244
              ]
            }
          ],
          "spots": []
        },
        {
          "level": 3,
          "name": "三层",
          "tagline": "开放讨论与小组协作",
          "rooms": [
            {
              "id": "open_3",
              "name": "开放讨论区",
              "type": "meeting",
              "side": "north",
              "rect": [
                52,
                54,
                243,
                134
              ],
              "door": [
                174,
                188
              ]
            },
            {
              "id": "discussA_3",
              "name": "小组讨论室 A",
              "type": "meeting",
              "side": "north",
              "rect": [
                303,
                54,
                139,
                134
              ],
              "door": [
                373,
                188
              ]
            },
            {
              "id": "discussB_3",
              "name": "小组讨论室 B",
              "type": "meeting",
              "side": "north",
              "rect": [
                450,
                54,
                139,
                134
              ],
              "door": [
                520,
                188
              ]
            },
            {
              "id": "silent_3",
              "name": "静音研习间",
              "type": "study",
              "side": "north",
              "rect": [
                597,
                54,
                111,
                134
              ],
              "door": [
                653,
                188
              ]
            },
            {
              "id": "collab_3",
              "name": "协作长桌区",
              "type": "meeting",
              "side": "south",
              "rect": [
                52,
                244,
                222,
                134
              ],
              "door": [
                163,
                244
              ]
            },
            {
              "id": "discussC_3",
              "name": "小组讨论室 C",
              "type": "meeting",
              "side": "south",
              "rect": [
                282,
                244,
                153,
                134
              ],
              "door": [
                359,
                244
              ]
            },
            {
              "id": "whiteboard_3",
              "name": "白板研讨区",
              "type": "meeting",
              "side": "south",
              "rect": [
                443,
                244,
                153,
                134
              ],
              "door": [
                520,
                244
              ]
            },
            {
              "id": "print_3",
              "name": "打印服务区",
              "type": "service",
              "side": "south",
              "rect": [
                604,
                244,
                104,
                134
              ],
              "door": [
                656,
                244
              ]
            }
          ],
          "spots": []
        },
        {
          "level": 4,
          "name": "四层",
          "tagline": "电子阅览与读者培训",
          "rooms": [
            {
              "id": "digital_4",
              "name": "电子阅览区",
              "type": "tech",
              "side": "north",
              "rect": [
                52,
                54,
                277,
                134
              ],
              "door": [
                191,
                188
              ]
            },
            {
              "id": "training_4",
              "name": "培训室（30人）",
              "type": "meeting",
              "side": "north",
              "rect": [
                337,
                54,
                198,
                134
              ],
              "door": [
                436,
                188
              ]
            },
            {
              "id": "search_4",
              "name": "自助检索区",
              "type": "tech",
              "side": "north",
              "rect": [
                543,
                54,
                165,
                134
              ],
              "door": [
                626,
                188
              ]
            },
            {
              "id": "computer_4",
              "name": "计算机学习区",
              "type": "tech",
              "side": "south",
              "rect": [
                52,
                244,
                215,
                134
              ],
              "door": [
                160,
                244
              ]
            },
            {
              "id": "resources_4",
              "name": "数字资源体验区",
              "type": "tech",
              "side": "south",
              "rect": [
                275,
                244,
                188,
                134
              ],
              "door": [
                369,
                244
              ]
            },
            {
              "id": "copy_4",
              "name": "打印复印区",
              "type": "service",
              "side": "south",
              "rect": [
                471,
                244,
                108,
                134
              ],
              "door": [
                525,
                244
              ]
            },
            {
              "id": "tea_4",
              "name": "茶水间",
              "type": "lounge",
              "side": "south",
              "rect": [
                587,
                244,
                121,
                134
              ],
              "door": [
                648,
                244
              ]
            }
          ],
          "spots": []
        },
        {
          "level": 5,
          "name": "五层",
          "tagline": "195 座学术报告厅",
          "rooms": [
            {
              "id": "lecture_5",
              "name": "学术报告厅（195座）",
              "type": "hall",
              "side": "north",
              "rect": [
                52,
                54,
                323,
                134
              ],
              "door": [
                214,
                188
              ]
            },
            {
              "id": "foyer_5",
              "name": "报告厅前厅",
              "type": "lounge",
              "side": "north",
              "rect": [
                383,
                54,
                182,
                134
              ],
              "door": [
                474,
                188
              ]
            },
            {
              "id": "reception_5",
              "name": "贵宾接待室",
              "type": "meeting",
              "side": "north",
              "rect": [
                573,
                54,
                135,
                134
              ],
              "door": [
                641,
                188
              ]
            },
            {
              "id": "exhibit_5",
              "name": "展览长廊",
              "type": "lounge",
              "side": "south",
              "rect": [
                52,
                244,
                206,
                134
              ],
              "door": [
                155,
                244
              ]
            },
            {
              "id": "selfstudy_5",
              "name": "开放式自习区",
              "type": "study",
              "side": "south",
              "rect": [
                266,
                244,
                206,
                134
              ],
              "door": [
                369,
                244
              ]
            },
            {
              "id": "seminar_5",
              "name": "研学讨论角",
              "type": "meeting",
              "side": "south",
              "rect": [
                480,
                244,
                129,
                134
              ],
              "door": [
                545,
                244
              ]
            },
            {
              "id": "view_5",
              "name": "观景休息区",
              "type": "lounge",
              "side": "south",
              "rect": [
                617,
                244,
                91,
                134
              ],
              "door": [
                663,
                244
              ]
            }
          ],
          "spots": []
        }
      ],
      "connectors": [
        {
          "id": "stair_w",
          "name": "西侧楼梯",
          "short": "楼梯",
          "kind": "stairs",
          "rect": [
            64,
            194,
            40,
            44
          ],
          "point": [
            84,
            216
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        },
        {
          "id": "lift",
          "name": "中庭电梯",
          "short": "电梯",
          "kind": "elevator",
          "rect": [
            500,
            194,
            44,
            44
          ],
          "point": [
            522,
            216
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        },
        {
          "id": "stair_e",
          "name": "东侧楼梯",
          "short": "楼梯",
          "kind": "stairs",
          "rect": [
            654,
            194,
            40,
            44
          ],
          "point": [
            674,
            216
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        }
      ]
    },
    "jiayu-teach": {
      "id": "jiayu-teach",
      "placeId": "teaching",
      "group": "jiayu",
      "layout": "teach",
      "campusName": "嘉鱼校区",
      "name": "教学楼",
      "dialogTitle": "教学楼 · 室内导航",
      "description": "五层导览牌照片重绘：共 163 间编号用房，按照片整理 A/B 区房号、7 处步梯、2 处电梯与每层 2 处洗手间。",
      "floorCount": 5,
      "defaultFrom": "1:entry",
      "defaultTo": "4:A410",
      "floors": [
        {
          "level": 1,
          "name": "一层",
          "tagline": "A101–A116 · B117–B129 · 南门主入口",
          "rooms": [
            {
              "id": "B124",
              "name": "B124",
              "type": "b",
              "rect": [
                64,
                56,
                32,
                38
              ],
              "door": [
                96,
                75
              ]
            },
            {
              "id": "B125",
              "name": "B125",
              "type": "b",
              "rect": [
                128,
                56,
                116,
                38
              ],
              "door": [
                186,
                94
              ]
            },
            {
              "id": "B126",
              "name": "B126",
              "type": "b",
              "rect": [
                244,
                56,
                116,
                38
              ],
              "door": [
                302,
                94
              ]
            },
            {
              "id": "A113",
              "name": "A113",
              "type": "a",
              "rect": [
                400,
                56,
                58,
                38
              ],
              "door": [
                429,
                94
              ]
            },
            {
              "id": "A112",
              "name": "A112",
              "type": "a",
              "rect": [
                458,
                56,
                58,
                38
              ],
              "door": [
                487,
                94
              ]
            },
            {
              "id": "A111",
              "name": "A111",
              "type": "a",
              "rect": [
                516,
                56,
                58,
                38
              ],
              "door": [
                545,
                94
              ]
            },
            {
              "id": "A110",
              "name": "A110",
              "type": "a",
              "rect": [
                574,
                56,
                58,
                38
              ],
              "door": [
                603,
                94
              ]
            },
            {
              "id": "A109",
              "name": "A109",
              "type": "a",
              "rect": [
                664,
                56,
                32,
                38
              ],
              "door": [
                664,
                75
              ]
            },
            {
              "id": "B123",
              "name": "B123",
              "type": "b",
              "rect": [
                64,
                94,
                32,
                72
              ],
              "door": [
                96,
                130
              ]
            },
            {
              "id": "B122",
              "name": "B122",
              "type": "b",
              "rect": [
                64,
                166,
                32,
                72
              ],
              "door": [
                96,
                202
              ]
            },
            {
              "id": "B121",
              "name": "B121",
              "type": "b",
              "rect": [
                64,
                238,
                32,
                72
              ],
              "door": [
                96,
                274
              ]
            },
            {
              "id": "A108",
              "name": "A108",
              "type": "a",
              "rect": [
                664,
                94,
                32,
                54
              ],
              "door": [
                664,
                121
              ]
            },
            {
              "id": "A107",
              "name": "A107",
              "type": "a",
              "rect": [
                664,
                148,
                32,
                54
              ],
              "door": [
                664,
                175
              ]
            },
            {
              "id": "A106",
              "name": "A106",
              "type": "a",
              "rect": [
                664,
                202,
                32,
                54
              ],
              "door": [
                664,
                229
              ]
            },
            {
              "id": "A105",
              "name": "A105",
              "type": "a",
              "rect": [
                664,
                256,
                32,
                54
              ],
              "door": [
                664,
                283
              ]
            },
            {
              "id": "B127",
              "name": "B127",
              "type": "b",
              "rect": [
                322,
                112,
                38,
                62.67
              ],
              "door": [
                360,
                143.34
              ]
            },
            {
              "id": "B128",
              "name": "B128",
              "type": "b",
              "rect": [
                322,
                174.67,
                38,
                62.67
              ],
              "door": [
                360,
                206.01
              ]
            },
            {
              "id": "B129",
              "name": "B129",
              "type": "b",
              "rect": [
                322,
                237.33,
                38,
                62.67
              ],
              "door": [
                360,
                268.67
              ]
            },
            {
              "id": "A114",
              "name": "A114",
              "type": "a",
              "rect": [
                400,
                112,
                38,
                62.67
              ],
              "door": [
                400,
                143.34
              ]
            },
            {
              "id": "A115",
              "name": "A115",
              "type": "a",
              "rect": [
                400,
                174.67,
                38,
                62.67
              ],
              "door": [
                400,
                206.01
              ]
            },
            {
              "id": "A116",
              "name": "A116",
              "type": "a",
              "rect": [
                400,
                237.33,
                38,
                62.67
              ],
              "door": [
                400,
                268.67
              ]
            },
            {
              "id": "B120",
              "name": "B120",
              "type": "b",
              "rect": [
                64,
                326,
                74,
                36
              ],
              "door": [
                101,
                326
              ]
            },
            {
              "id": "B119",
              "name": "B119",
              "type": "b",
              "rect": [
                138,
                326,
                74,
                36
              ],
              "door": [
                175,
                326
              ]
            },
            {
              "id": "B118",
              "name": "B118",
              "type": "b",
              "rect": [
                212,
                326,
                74,
                36
              ],
              "door": [
                249,
                326
              ]
            },
            {
              "id": "B117",
              "name": "B117",
              "type": "b",
              "rect": [
                286,
                326,
                74,
                36
              ],
              "door": [
                323,
                326
              ]
            },
            {
              "id": "A101",
              "name": "A101",
              "type": "a",
              "rect": [
                400,
                326,
                74,
                36
              ],
              "door": [
                437,
                326
              ]
            },
            {
              "id": "A102",
              "name": "A102",
              "type": "a",
              "rect": [
                474,
                326,
                74,
                36
              ],
              "door": [
                511,
                326
              ]
            },
            {
              "id": "A103",
              "name": "A103",
              "type": "a",
              "rect": [
                548,
                326,
                74,
                36
              ],
              "door": [
                585,
                326
              ]
            },
            {
              "id": "A104",
              "name": "A104",
              "type": "a",
              "rect": [
                622,
                326,
                74,
                36
              ],
              "door": [
                659,
                326
              ]
            }
          ],
          "spots": [
            {
              "id": "entry",
              "name": "南门主入口（一层大厅）",
              "short": "南门主入口",
              "type": "entrance",
              "point": [
                380,
                343
              ]
            },
            {
              "id": "toilet_w",
              "name": "洗手间（西）",
              "short": "西洗手间",
              "type": "toilet",
              "point": [
                143,
                102
              ],
              "rect": [
                128,
                93,
                30,
                18
              ]
            },
            {
              "id": "toilet_e",
              "name": "洗手间（东）",
              "short": "东洗手间",
              "type": "toilet",
              "point": [
                607,
                102
              ],
              "rect": [
                591,
                93,
                32,
                18
              ]
            }
          ],
          "walk": {
            "nodes": [
              {
                "id": "n1",
                "x": 104,
                "y": 102
              },
              {
                "id": "n2",
                "x": 143,
                "y": 102
              },
              {
                "id": "n3",
                "x": 380,
                "y": 102
              },
              {
                "id": "n4",
                "x": 607,
                "y": 102
              },
              {
                "id": "n5",
                "x": 656,
                "y": 102
              },
              {
                "id": "n6",
                "x": 104,
                "y": 318
              },
              {
                "id": "n7",
                "x": 340,
                "y": 318
              },
              {
                "id": "n8",
                "x": 380,
                "y": 318
              },
              {
                "id": "n9",
                "x": 656,
                "y": 318
              },
              {
                "id": "n10",
                "x": 104,
                "y": 75
              },
              {
                "id": "n11",
                "x": 656,
                "y": 75
              },
              {
                "id": "n12",
                "x": 656,
                "y": 106
              },
              {
                "id": "n13",
                "x": 96,
                "y": 75
              },
              {
                "id": "n14",
                "x": 186,
                "y": 94
              },
              {
                "id": "n15",
                "x": 302,
                "y": 94
              },
              {
                "id": "n16",
                "x": 429,
                "y": 94
              },
              {
                "id": "n17",
                "x": 487,
                "y": 94
              },
              {
                "id": "n18",
                "x": 545,
                "y": 94
              },
              {
                "id": "n19",
                "x": 603,
                "y": 94
              },
              {
                "id": "n20",
                "x": 664,
                "y": 75
              },
              {
                "id": "n21",
                "x": 96,
                "y": 130
              },
              {
                "id": "n22",
                "x": 96,
                "y": 202
              },
              {
                "id": "n23",
                "x": 96,
                "y": 274
              },
              {
                "id": "n24",
                "x": 664,
                "y": 121
              },
              {
                "id": "n25",
                "x": 664,
                "y": 175
              },
              {
                "id": "n26",
                "x": 664,
                "y": 229
              },
              {
                "id": "n27",
                "x": 664,
                "y": 283
              },
              {
                "id": "n28",
                "x": 360,
                "y": 143.34
              },
              {
                "id": "n29",
                "x": 360,
                "y": 206.01
              },
              {
                "id": "n30",
                "x": 360,
                "y": 268.67
              },
              {
                "id": "n31",
                "x": 400,
                "y": 143.34
              },
              {
                "id": "n32",
                "x": 400,
                "y": 206.01
              },
              {
                "id": "n33",
                "x": 400,
                "y": 268.67
              },
              {
                "id": "n34",
                "x": 101,
                "y": 326
              },
              {
                "id": "n35",
                "x": 175,
                "y": 326
              },
              {
                "id": "n36",
                "x": 249,
                "y": 326
              },
              {
                "id": "n37",
                "x": 323,
                "y": 326
              },
              {
                "id": "n38",
                "x": 437,
                "y": 326
              },
              {
                "id": "n39",
                "x": 511,
                "y": 326
              },
              {
                "id": "n40",
                "x": 585,
                "y": 326
              },
              {
                "id": "n41",
                "x": 659,
                "y": 326
              },
              {
                "id": "n42",
                "x": 110,
                "y": 88
              },
              {
                "id": "n43",
                "x": 380,
                "y": 90
              },
              {
                "id": "n44",
                "x": 648,
                "y": 88
              },
              {
                "id": "n45",
                "x": 112,
                "y": 106
              },
              {
                "id": "n46",
                "x": 380,
                "y": 343
              }
            ],
            "edges": [
              [
                "n1",
                "n2"
              ],
              [
                "n2",
                "n3"
              ],
              [
                "n3",
                "n4"
              ],
              [
                "n4",
                "n5"
              ],
              [
                "n6",
                "n7"
              ],
              [
                "n7",
                "n8"
              ],
              [
                "n8",
                "n9"
              ],
              [
                "n10",
                "n1"
              ],
              [
                "n1",
                "n6"
              ],
              [
                "n11",
                "n5"
              ],
              [
                "n5",
                "n12"
              ],
              [
                "n12",
                "n9"
              ],
              [
                "n3",
                "n8"
              ],
              [
                "n13",
                "n10"
              ],
              [
                "n14",
                "n2"
              ],
              [
                "n15",
                "n3"
              ],
              [
                "n16",
                "n3"
              ],
              [
                "n17",
                "n3"
              ],
              [
                "n18",
                "n4"
              ],
              [
                "n19",
                "n4"
              ],
              [
                "n20",
                "n11"
              ],
              [
                "n21",
                "n1"
              ],
              [
                "n22",
                "n1"
              ],
              [
                "n23",
                "n6"
              ],
              [
                "n24",
                "n12"
              ],
              [
                "n25",
                "n12"
              ],
              [
                "n26",
                "n9"
              ],
              [
                "n27",
                "n9"
              ],
              [
                "n28",
                "n3"
              ],
              [
                "n29",
                "n3"
              ],
              [
                "n30",
                "n7"
              ],
              [
                "n31",
                "n3"
              ],
              [
                "n32",
                "n3"
              ],
              [
                "n33",
                "n8"
              ],
              [
                "n34",
                "n6"
              ],
              [
                "n35",
                "n6"
              ],
              [
                "n36",
                "n7"
              ],
              [
                "n37",
                "n7"
              ],
              [
                "n38",
                "n8"
              ],
              [
                "n39",
                "n8"
              ],
              [
                "n40",
                "n9"
              ],
              [
                "n41",
                "n9"
              ],
              [
                "n42",
                "n10"
              ],
              [
                "n43",
                "n3"
              ],
              [
                "n44",
                "n11"
              ],
              [
                "n45",
                "n1"
              ],
              [
                "n46",
                "n8"
              ]
            ]
          }
        },
        {
          "level": 2,
          "name": "二层",
          "tagline": "A201–A217 · B218–B230",
          "rooms": [
            {
              "id": "B225",
              "name": "B225",
              "type": "b",
              "rect": [
                64,
                56,
                32,
                38
              ],
              "door": [
                96,
                75
              ]
            },
            {
              "id": "B226",
              "name": "B226",
              "type": "b",
              "rect": [
                128,
                56,
                116,
                38
              ],
              "door": [
                186,
                94
              ]
            },
            {
              "id": "B227",
              "name": "B227",
              "type": "b",
              "rect": [
                244,
                56,
                116,
                38
              ],
              "door": [
                302,
                94
              ]
            },
            {
              "id": "A214",
              "name": "A214",
              "type": "a",
              "rect": [
                400,
                56,
                58,
                38
              ],
              "door": [
                429,
                94
              ]
            },
            {
              "id": "A213",
              "name": "A213",
              "type": "a",
              "rect": [
                458,
                56,
                58,
                38
              ],
              "door": [
                487,
                94
              ]
            },
            {
              "id": "A212",
              "name": "A212",
              "type": "a",
              "rect": [
                516,
                56,
                58,
                38
              ],
              "door": [
                545,
                94
              ]
            },
            {
              "id": "A211",
              "name": "A211",
              "type": "a",
              "rect": [
                574,
                56,
                58,
                38
              ],
              "door": [
                603,
                94
              ]
            },
            {
              "id": "A210",
              "name": "A210",
              "type": "a",
              "rect": [
                664,
                56,
                32,
                38
              ],
              "door": [
                664,
                75
              ]
            },
            {
              "id": "B224",
              "name": "B224",
              "type": "b",
              "rect": [
                64,
                94,
                32,
                108
              ],
              "door": [
                96,
                148
              ]
            },
            {
              "id": "B223",
              "name": "B223",
              "type": "b",
              "rect": [
                64,
                202,
                32,
                108
              ],
              "door": [
                96,
                256
              ]
            },
            {
              "id": "A209",
              "name": "A209",
              "type": "a",
              "rect": [
                664,
                94,
                32,
                54
              ],
              "door": [
                664,
                121
              ]
            },
            {
              "id": "A208",
              "name": "A208",
              "type": "a",
              "rect": [
                664,
                148,
                32,
                54
              ],
              "door": [
                664,
                175
              ]
            },
            {
              "id": "A207",
              "name": "A207",
              "type": "a",
              "rect": [
                664,
                202,
                32,
                54
              ],
              "door": [
                664,
                229
              ]
            },
            {
              "id": "A206",
              "name": "A206",
              "type": "a",
              "rect": [
                664,
                256,
                32,
                54
              ],
              "door": [
                664,
                283
              ]
            },
            {
              "id": "B228",
              "name": "B228",
              "type": "b",
              "rect": [
                322,
                112,
                38,
                62.67
              ],
              "door": [
                360,
                143.34
              ]
            },
            {
              "id": "B229",
              "name": "B229",
              "type": "b",
              "rect": [
                322,
                174.67,
                38,
                62.67
              ],
              "door": [
                360,
                206.01
              ]
            },
            {
              "id": "B230",
              "name": "B230",
              "type": "b",
              "rect": [
                322,
                237.33,
                38,
                62.67
              ],
              "door": [
                360,
                268.67
              ]
            },
            {
              "id": "A215",
              "name": "A215",
              "type": "a",
              "rect": [
                400,
                112,
                38,
                62.67
              ],
              "door": [
                400,
                143.34
              ]
            },
            {
              "id": "A216",
              "name": "A216",
              "type": "a",
              "rect": [
                400,
                174.67,
                38,
                62.67
              ],
              "door": [
                400,
                206.01
              ]
            },
            {
              "id": "A217",
              "name": "A217",
              "type": "a",
              "rect": [
                400,
                237.33,
                38,
                62.67
              ],
              "door": [
                400,
                268.67
              ]
            },
            {
              "id": "B222",
              "name": "B222",
              "type": "b",
              "rect": [
                64,
                326,
                59.2,
                36
              ],
              "door": [
                93.6,
                326
              ]
            },
            {
              "id": "B221",
              "name": "B221",
              "type": "b",
              "rect": [
                123.2,
                326,
                59.2,
                36
              ],
              "door": [
                152.8,
                326
              ]
            },
            {
              "id": "B220",
              "name": "B220",
              "type": "b",
              "rect": [
                182.4,
                326,
                59.2,
                36
              ],
              "door": [
                212,
                326
              ]
            },
            {
              "id": "B219",
              "name": "B219",
              "type": "b",
              "rect": [
                241.6,
                326,
                59.2,
                36
              ],
              "door": [
                271.2,
                326
              ]
            },
            {
              "id": "B218",
              "name": "B218",
              "type": "b",
              "rect": [
                300.8,
                326,
                59.2,
                36
              ],
              "door": [
                330.4,
                326
              ]
            },
            {
              "id": "A201",
              "name": "A201",
              "type": "a",
              "rect": [
                400,
                326,
                59.2,
                36
              ],
              "door": [
                429.6,
                326
              ]
            },
            {
              "id": "A202",
              "name": "A202",
              "type": "a",
              "rect": [
                459.2,
                326,
                59.2,
                36
              ],
              "door": [
                488.8,
                326
              ]
            },
            {
              "id": "A203",
              "name": "A203",
              "type": "a",
              "rect": [
                518.4,
                326,
                59.2,
                36
              ],
              "door": [
                548,
                326
              ]
            },
            {
              "id": "A204",
              "name": "A204",
              "type": "a",
              "rect": [
                577.6,
                326,
                59.2,
                36
              ],
              "door": [
                607.2,
                326
              ]
            },
            {
              "id": "A205",
              "name": "A205",
              "type": "a",
              "rect": [
                636.8,
                326,
                59.2,
                36
              ],
              "door": [
                666.4,
                326
              ]
            }
          ],
          "spots": [
            {
              "id": "toilet_w",
              "name": "洗手间（西）",
              "short": "西洗手间",
              "type": "toilet",
              "point": [
                143,
                102
              ],
              "rect": [
                128,
                93,
                30,
                18
              ]
            },
            {
              "id": "toilet_e",
              "name": "洗手间（东）",
              "short": "东洗手间",
              "type": "toilet",
              "point": [
                607,
                102
              ],
              "rect": [
                591,
                93,
                32,
                18
              ]
            }
          ],
          "walk": {
            "nodes": [
              {
                "id": "n1",
                "x": 104,
                "y": 102
              },
              {
                "id": "n2",
                "x": 143,
                "y": 102
              },
              {
                "id": "n3",
                "x": 380,
                "y": 102
              },
              {
                "id": "n4",
                "x": 607,
                "y": 102
              },
              {
                "id": "n5",
                "x": 656,
                "y": 102
              },
              {
                "id": "n6",
                "x": 104,
                "y": 318
              },
              {
                "id": "n7",
                "x": 340,
                "y": 318
              },
              {
                "id": "n8",
                "x": 380,
                "y": 318
              },
              {
                "id": "n9",
                "x": 656,
                "y": 318
              },
              {
                "id": "n10",
                "x": 104,
                "y": 75
              },
              {
                "id": "n11",
                "x": 656,
                "y": 75
              },
              {
                "id": "n12",
                "x": 656,
                "y": 106
              },
              {
                "id": "n13",
                "x": 96,
                "y": 75
              },
              {
                "id": "n14",
                "x": 186,
                "y": 94
              },
              {
                "id": "n15",
                "x": 302,
                "y": 94
              },
              {
                "id": "n16",
                "x": 429,
                "y": 94
              },
              {
                "id": "n17",
                "x": 487,
                "y": 94
              },
              {
                "id": "n18",
                "x": 545,
                "y": 94
              },
              {
                "id": "n19",
                "x": 603,
                "y": 94
              },
              {
                "id": "n20",
                "x": 664,
                "y": 75
              },
              {
                "id": "n21",
                "x": 96,
                "y": 148
              },
              {
                "id": "n22",
                "x": 96,
                "y": 256
              },
              {
                "id": "n23",
                "x": 664,
                "y": 121
              },
              {
                "id": "n24",
                "x": 664,
                "y": 175
              },
              {
                "id": "n25",
                "x": 664,
                "y": 229
              },
              {
                "id": "n26",
                "x": 664,
                "y": 283
              },
              {
                "id": "n27",
                "x": 360,
                "y": 143.34
              },
              {
                "id": "n28",
                "x": 360,
                "y": 206.01
              },
              {
                "id": "n29",
                "x": 360,
                "y": 268.67
              },
              {
                "id": "n30",
                "x": 400,
                "y": 143.34
              },
              {
                "id": "n31",
                "x": 400,
                "y": 206.01
              },
              {
                "id": "n32",
                "x": 400,
                "y": 268.67
              },
              {
                "id": "n33",
                "x": 93.6,
                "y": 326
              },
              {
                "id": "n34",
                "x": 152.8,
                "y": 326
              },
              {
                "id": "n35",
                "x": 212,
                "y": 326
              },
              {
                "id": "n36",
                "x": 271.2,
                "y": 326
              },
              {
                "id": "n37",
                "x": 330.4,
                "y": 326
              },
              {
                "id": "n38",
                "x": 429.6,
                "y": 326
              },
              {
                "id": "n39",
                "x": 488.8,
                "y": 326
              },
              {
                "id": "n40",
                "x": 548,
                "y": 326
              },
              {
                "id": "n41",
                "x": 607.2,
                "y": 326
              },
              {
                "id": "n42",
                "x": 666.4,
                "y": 326
              },
              {
                "id": "n43",
                "x": 110,
                "y": 88
              },
              {
                "id": "n44",
                "x": 380,
                "y": 90
              },
              {
                "id": "n45",
                "x": 648,
                "y": 88
              },
              {
                "id": "n46",
                "x": 112,
                "y": 106
              }
            ],
            "edges": [
              [
                "n1",
                "n2"
              ],
              [
                "n2",
                "n3"
              ],
              [
                "n3",
                "n4"
              ],
              [
                "n4",
                "n5"
              ],
              [
                "n6",
                "n7"
              ],
              [
                "n7",
                "n8"
              ],
              [
                "n8",
                "n9"
              ],
              [
                "n10",
                "n1"
              ],
              [
                "n1",
                "n6"
              ],
              [
                "n11",
                "n5"
              ],
              [
                "n5",
                "n12"
              ],
              [
                "n12",
                "n9"
              ],
              [
                "n3",
                "n8"
              ],
              [
                "n13",
                "n10"
              ],
              [
                "n14",
                "n2"
              ],
              [
                "n15",
                "n3"
              ],
              [
                "n16",
                "n3"
              ],
              [
                "n17",
                "n3"
              ],
              [
                "n18",
                "n4"
              ],
              [
                "n19",
                "n4"
              ],
              [
                "n20",
                "n11"
              ],
              [
                "n21",
                "n1"
              ],
              [
                "n22",
                "n6"
              ],
              [
                "n23",
                "n12"
              ],
              [
                "n24",
                "n12"
              ],
              [
                "n25",
                "n9"
              ],
              [
                "n26",
                "n9"
              ],
              [
                "n27",
                "n3"
              ],
              [
                "n28",
                "n3"
              ],
              [
                "n29",
                "n7"
              ],
              [
                "n30",
                "n3"
              ],
              [
                "n31",
                "n3"
              ],
              [
                "n32",
                "n8"
              ],
              [
                "n33",
                "n6"
              ],
              [
                "n34",
                "n6"
              ],
              [
                "n35",
                "n6"
              ],
              [
                "n36",
                "n7"
              ],
              [
                "n37",
                "n7"
              ],
              [
                "n38",
                "n8"
              ],
              [
                "n39",
                "n8"
              ],
              [
                "n40",
                "n9"
              ],
              [
                "n41",
                "n9"
              ],
              [
                "n42",
                "n9"
              ],
              [
                "n43",
                "n10"
              ],
              [
                "n44",
                "n3"
              ],
              [
                "n45",
                "n11"
              ],
              [
                "n46",
                "n1"
              ]
            ]
          }
        },
        {
          "level": 3,
          "name": "三层",
          "tagline": "A301–A319 · B320–B334",
          "rooms": [
            {
              "id": "B327",
              "name": "B327",
              "type": "b",
              "rect": [
                64,
                56,
                32,
                38
              ],
              "door": [
                96,
                75
              ]
            },
            {
              "id": "B328",
              "name": "B328",
              "type": "b",
              "rect": [
                128,
                56,
                116,
                38
              ],
              "door": [
                186,
                94
              ]
            },
            {
              "id": "B329",
              "name": "B329",
              "type": "b",
              "rect": [
                244,
                56,
                116,
                38
              ],
              "door": [
                302,
                94
              ]
            },
            {
              "id": "A314",
              "name": "A314",
              "type": "a",
              "rect": [
                400,
                56,
                58,
                38
              ],
              "door": [
                429,
                94
              ]
            },
            {
              "id": "A313",
              "name": "A313",
              "type": "a",
              "rect": [
                458,
                56,
                58,
                38
              ],
              "door": [
                487,
                94
              ]
            },
            {
              "id": "A312",
              "name": "A312",
              "type": "a",
              "rect": [
                516,
                56,
                58,
                38
              ],
              "door": [
                545,
                94
              ]
            },
            {
              "id": "A311",
              "name": "A311",
              "type": "a",
              "rect": [
                574,
                56,
                58,
                38
              ],
              "door": [
                603,
                94
              ]
            },
            {
              "id": "A310",
              "name": "A310",
              "type": "a",
              "rect": [
                664,
                56,
                32,
                38
              ],
              "door": [
                664,
                75
              ]
            },
            {
              "id": "B326",
              "name": "B326",
              "type": "b",
              "rect": [
                64,
                94,
                32,
                108
              ],
              "door": [
                96,
                148
              ]
            },
            {
              "id": "B325",
              "name": "B325",
              "type": "b",
              "rect": [
                64,
                202,
                32,
                108
              ],
              "door": [
                96,
                256
              ]
            },
            {
              "id": "A309",
              "name": "A309",
              "type": "a",
              "rect": [
                664,
                94,
                32,
                54
              ],
              "door": [
                664,
                121
              ]
            },
            {
              "id": "A308",
              "name": "A308",
              "type": "a",
              "rect": [
                664,
                148,
                32,
                54
              ],
              "door": [
                664,
                175
              ]
            },
            {
              "id": "A307",
              "name": "A307",
              "type": "a",
              "rect": [
                664,
                202,
                32,
                54
              ],
              "door": [
                664,
                229
              ]
            },
            {
              "id": "A306",
              "name": "A306",
              "type": "a",
              "rect": [
                664,
                256,
                32,
                54
              ],
              "door": [
                664,
                283
              ]
            },
            {
              "id": "B330",
              "name": "B330",
              "type": "b",
              "rect": [
                322,
                112,
                38,
                37.6
              ],
              "door": [
                360,
                130.8
              ]
            },
            {
              "id": "B331",
              "name": "B331",
              "type": "b",
              "rect": [
                322,
                149.6,
                38,
                37.6
              ],
              "door": [
                360,
                168.4
              ]
            },
            {
              "id": "B332",
              "name": "B332",
              "type": "b",
              "rect": [
                322,
                187.2,
                38,
                37.6
              ],
              "door": [
                360,
                206
              ]
            },
            {
              "id": "B333",
              "name": "B333",
              "type": "b",
              "rect": [
                322,
                224.8,
                38,
                37.6
              ],
              "door": [
                360,
                243.6
              ]
            },
            {
              "id": "B334",
              "name": "B334",
              "type": "b",
              "rect": [
                322,
                262.4,
                38,
                37.6
              ],
              "door": [
                360,
                281.2
              ]
            },
            {
              "id": "A315",
              "name": "A315",
              "type": "a",
              "rect": [
                400,
                112,
                38,
                37.6
              ],
              "door": [
                400,
                130.8
              ]
            },
            {
              "id": "A316",
              "name": "A316",
              "type": "a",
              "rect": [
                400,
                149.6,
                38,
                37.6
              ],
              "door": [
                400,
                168.4
              ]
            },
            {
              "id": "A317",
              "name": "A317",
              "type": "a",
              "rect": [
                400,
                187.2,
                38,
                37.6
              ],
              "door": [
                400,
                206
              ]
            },
            {
              "id": "A318",
              "name": "A318",
              "type": "a",
              "rect": [
                400,
                224.8,
                38,
                37.6
              ],
              "door": [
                400,
                243.6
              ]
            },
            {
              "id": "A319",
              "name": "A319",
              "type": "a",
              "rect": [
                400,
                262.4,
                38,
                37.6
              ],
              "door": [
                400,
                281.2
              ]
            },
            {
              "id": "B324",
              "name": "B324",
              "type": "b",
              "rect": [
                64,
                326,
                59.2,
                36
              ],
              "door": [
                93.6,
                326
              ]
            },
            {
              "id": "B323",
              "name": "B323",
              "type": "b",
              "rect": [
                123.2,
                326,
                59.2,
                36
              ],
              "door": [
                152.8,
                326
              ]
            },
            {
              "id": "B322",
              "name": "B322",
              "type": "b",
              "rect": [
                182.4,
                326,
                59.2,
                36
              ],
              "door": [
                212,
                326
              ]
            },
            {
              "id": "B321",
              "name": "B321",
              "type": "b",
              "rect": [
                241.6,
                326,
                59.2,
                36
              ],
              "door": [
                271.2,
                326
              ]
            },
            {
              "id": "B320",
              "name": "B320",
              "type": "b",
              "rect": [
                300.8,
                326,
                59.2,
                36
              ],
              "door": [
                330.4,
                326
              ]
            },
            {
              "id": "A301",
              "name": "A301",
              "type": "a",
              "rect": [
                400,
                326,
                59.2,
                36
              ],
              "door": [
                429.6,
                326
              ]
            },
            {
              "id": "A302",
              "name": "A302",
              "type": "a",
              "rect": [
                459.2,
                326,
                59.2,
                36
              ],
              "door": [
                488.8,
                326
              ]
            },
            {
              "id": "A303",
              "name": "A303",
              "type": "a",
              "rect": [
                518.4,
                326,
                59.2,
                36
              ],
              "door": [
                548,
                326
              ]
            },
            {
              "id": "A304",
              "name": "A304",
              "type": "a",
              "rect": [
                577.6,
                326,
                59.2,
                36
              ],
              "door": [
                607.2,
                326
              ]
            },
            {
              "id": "A305",
              "name": "A305",
              "type": "a",
              "rect": [
                636.8,
                326,
                59.2,
                36
              ],
              "door": [
                666.4,
                326
              ]
            }
          ],
          "spots": [
            {
              "id": "toilet_w",
              "name": "洗手间（西）",
              "short": "西洗手间",
              "type": "toilet",
              "point": [
                143,
                102
              ],
              "rect": [
                128,
                93,
                30,
                18
              ]
            },
            {
              "id": "toilet_e",
              "name": "洗手间（东）",
              "short": "东洗手间",
              "type": "toilet",
              "point": [
                607,
                102
              ],
              "rect": [
                591,
                93,
                32,
                18
              ]
            }
          ],
          "walk": {
            "nodes": [
              {
                "id": "n1",
                "x": 104,
                "y": 102
              },
              {
                "id": "n2",
                "x": 143,
                "y": 102
              },
              {
                "id": "n3",
                "x": 380,
                "y": 102
              },
              {
                "id": "n4",
                "x": 607,
                "y": 102
              },
              {
                "id": "n5",
                "x": 656,
                "y": 102
              },
              {
                "id": "n6",
                "x": 104,
                "y": 318
              },
              {
                "id": "n7",
                "x": 340,
                "y": 318
              },
              {
                "id": "n8",
                "x": 380,
                "y": 318
              },
              {
                "id": "n9",
                "x": 656,
                "y": 318
              },
              {
                "id": "n10",
                "x": 104,
                "y": 75
              },
              {
                "id": "n11",
                "x": 656,
                "y": 75
              },
              {
                "id": "n12",
                "x": 656,
                "y": 106
              },
              {
                "id": "n13",
                "x": 96,
                "y": 75
              },
              {
                "id": "n14",
                "x": 186,
                "y": 94
              },
              {
                "id": "n15",
                "x": 302,
                "y": 94
              },
              {
                "id": "n16",
                "x": 429,
                "y": 94
              },
              {
                "id": "n17",
                "x": 487,
                "y": 94
              },
              {
                "id": "n18",
                "x": 545,
                "y": 94
              },
              {
                "id": "n19",
                "x": 603,
                "y": 94
              },
              {
                "id": "n20",
                "x": 664,
                "y": 75
              },
              {
                "id": "n21",
                "x": 96,
                "y": 148
              },
              {
                "id": "n22",
                "x": 96,
                "y": 256
              },
              {
                "id": "n23",
                "x": 664,
                "y": 121
              },
              {
                "id": "n24",
                "x": 664,
                "y": 175
              },
              {
                "id": "n25",
                "x": 664,
                "y": 229
              },
              {
                "id": "n26",
                "x": 664,
                "y": 283
              },
              {
                "id": "n27",
                "x": 360,
                "y": 130.8
              },
              {
                "id": "n28",
                "x": 360,
                "y": 168.4
              },
              {
                "id": "n29",
                "x": 360,
                "y": 206
              },
              {
                "id": "n30",
                "x": 360,
                "y": 243.6
              },
              {
                "id": "n31",
                "x": 360,
                "y": 281.2
              },
              {
                "id": "n32",
                "x": 400,
                "y": 130.8
              },
              {
                "id": "n33",
                "x": 400,
                "y": 168.4
              },
              {
                "id": "n34",
                "x": 400,
                "y": 206
              },
              {
                "id": "n35",
                "x": 400,
                "y": 243.6
              },
              {
                "id": "n36",
                "x": 400,
                "y": 281.2
              },
              {
                "id": "n37",
                "x": 93.6,
                "y": 326
              },
              {
                "id": "n38",
                "x": 152.8,
                "y": 326
              },
              {
                "id": "n39",
                "x": 212,
                "y": 326
              },
              {
                "id": "n40",
                "x": 271.2,
                "y": 326
              },
              {
                "id": "n41",
                "x": 330.4,
                "y": 326
              },
              {
                "id": "n42",
                "x": 429.6,
                "y": 326
              },
              {
                "id": "n43",
                "x": 488.8,
                "y": 326
              },
              {
                "id": "n44",
                "x": 548,
                "y": 326
              },
              {
                "id": "n45",
                "x": 607.2,
                "y": 326
              },
              {
                "id": "n46",
                "x": 666.4,
                "y": 326
              },
              {
                "id": "n47",
                "x": 110,
                "y": 88
              },
              {
                "id": "n48",
                "x": 380,
                "y": 90
              },
              {
                "id": "n49",
                "x": 648,
                "y": 88
              },
              {
                "id": "n50",
                "x": 112,
                "y": 106
              }
            ],
            "edges": [
              [
                "n1",
                "n2"
              ],
              [
                "n2",
                "n3"
              ],
              [
                "n3",
                "n4"
              ],
              [
                "n4",
                "n5"
              ],
              [
                "n6",
                "n7"
              ],
              [
                "n7",
                "n8"
              ],
              [
                "n8",
                "n9"
              ],
              [
                "n10",
                "n1"
              ],
              [
                "n1",
                "n6"
              ],
              [
                "n11",
                "n5"
              ],
              [
                "n5",
                "n12"
              ],
              [
                "n12",
                "n9"
              ],
              [
                "n3",
                "n8"
              ],
              [
                "n13",
                "n10"
              ],
              [
                "n14",
                "n2"
              ],
              [
                "n15",
                "n3"
              ],
              [
                "n16",
                "n3"
              ],
              [
                "n17",
                "n3"
              ],
              [
                "n18",
                "n4"
              ],
              [
                "n19",
                "n4"
              ],
              [
                "n20",
                "n11"
              ],
              [
                "n21",
                "n1"
              ],
              [
                "n22",
                "n6"
              ],
              [
                "n23",
                "n12"
              ],
              [
                "n24",
                "n12"
              ],
              [
                "n25",
                "n9"
              ],
              [
                "n26",
                "n9"
              ],
              [
                "n27",
                "n3"
              ],
              [
                "n28",
                "n3"
              ],
              [
                "n29",
                "n3"
              ],
              [
                "n30",
                "n7"
              ],
              [
                "n31",
                "n7"
              ],
              [
                "n32",
                "n3"
              ],
              [
                "n33",
                "n3"
              ],
              [
                "n34",
                "n3"
              ],
              [
                "n35",
                "n8"
              ],
              [
                "n36",
                "n8"
              ],
              [
                "n37",
                "n6"
              ],
              [
                "n38",
                "n6"
              ],
              [
                "n39",
                "n6"
              ],
              [
                "n40",
                "n7"
              ],
              [
                "n41",
                "n7"
              ],
              [
                "n42",
                "n8"
              ],
              [
                "n43",
                "n8"
              ],
              [
                "n44",
                "n9"
              ],
              [
                "n45",
                "n9"
              ],
              [
                "n46",
                "n9"
              ],
              [
                "n47",
                "n10"
              ],
              [
                "n48",
                "n3"
              ],
              [
                "n49",
                "n11"
              ],
              [
                "n50",
                "n1"
              ]
            ]
          }
        },
        {
          "level": 4,
          "name": "四层",
          "tagline": "A401–A420 · B421–B437",
          "rooms": [
            {
              "id": "B430",
              "name": "B430",
              "type": "b",
              "rect": [
                64,
                56,
                32,
                38
              ],
              "door": [
                96,
                75
              ]
            },
            {
              "id": "B431",
              "name": "B431",
              "type": "b",
              "rect": [
                128,
                56,
                116,
                38
              ],
              "door": [
                186,
                94
              ]
            },
            {
              "id": "B432",
              "name": "B432",
              "type": "b",
              "rect": [
                244,
                56,
                116,
                38
              ],
              "door": [
                302,
                94
              ]
            },
            {
              "id": "A415",
              "name": "A415",
              "type": "a",
              "rect": [
                400,
                56,
                58,
                38
              ],
              "door": [
                429,
                94
              ]
            },
            {
              "id": "A414",
              "name": "A414",
              "type": "a",
              "rect": [
                458,
                56,
                58,
                38
              ],
              "door": [
                487,
                94
              ]
            },
            {
              "id": "A413",
              "name": "A413",
              "type": "a",
              "rect": [
                516,
                56,
                58,
                38
              ],
              "door": [
                545,
                94
              ]
            },
            {
              "id": "A412",
              "name": "A412",
              "type": "a",
              "rect": [
                574,
                56,
                58,
                38
              ],
              "door": [
                603,
                94
              ]
            },
            {
              "id": "A411",
              "name": "A411",
              "type": "a",
              "rect": [
                664,
                56,
                32,
                38
              ],
              "door": [
                664,
                75
              ]
            },
            {
              "id": "B429",
              "name": "B429",
              "type": "b",
              "rect": [
                64,
                94,
                32,
                108
              ],
              "door": [
                96,
                148
              ]
            },
            {
              "id": "B428",
              "name": "B428",
              "type": "b",
              "rect": [
                64,
                202,
                32,
                108
              ],
              "door": [
                96,
                256
              ]
            },
            {
              "id": "A410",
              "name": "A410",
              "type": "a",
              "rect": [
                664,
                94,
                32,
                54
              ],
              "door": [
                664,
                121
              ]
            },
            {
              "id": "A409",
              "name": "A409",
              "type": "a",
              "rect": [
                664,
                148,
                32,
                54
              ],
              "door": [
                664,
                175
              ]
            },
            {
              "id": "A408",
              "name": "A408",
              "type": "a",
              "rect": [
                664,
                202,
                32,
                54
              ],
              "door": [
                664,
                229
              ]
            },
            {
              "id": "A407",
              "name": "A407",
              "type": "a",
              "rect": [
                664,
                256,
                32,
                54
              ],
              "door": [
                664,
                283
              ]
            },
            {
              "id": "B433",
              "name": "B433",
              "type": "b",
              "rect": [
                322,
                112,
                38,
                37.6
              ],
              "door": [
                360,
                130.8
              ]
            },
            {
              "id": "B434",
              "name": "B434",
              "type": "b",
              "rect": [
                322,
                149.6,
                38,
                37.6
              ],
              "door": [
                360,
                168.4
              ]
            },
            {
              "id": "B435",
              "name": "B435",
              "type": "b",
              "rect": [
                322,
                187.2,
                38,
                37.6
              ],
              "door": [
                360,
                206
              ]
            },
            {
              "id": "B436",
              "name": "B436",
              "type": "b",
              "rect": [
                322,
                224.8,
                38,
                37.6
              ],
              "door": [
                360,
                243.6
              ]
            },
            {
              "id": "B437",
              "name": "B437",
              "type": "b",
              "rect": [
                322,
                262.4,
                38,
                37.6
              ],
              "door": [
                360,
                281.2
              ]
            },
            {
              "id": "A416",
              "name": "A416",
              "type": "a",
              "rect": [
                400,
                112,
                38,
                37.6
              ],
              "door": [
                400,
                130.8
              ]
            },
            {
              "id": "A417",
              "name": "A417",
              "type": "a",
              "rect": [
                400,
                149.6,
                38,
                37.6
              ],
              "door": [
                400,
                168.4
              ]
            },
            {
              "id": "A418",
              "name": "A418",
              "type": "a",
              "rect": [
                400,
                187.2,
                38,
                37.6
              ],
              "door": [
                400,
                206
              ]
            },
            {
              "id": "A419",
              "name": "A419",
              "type": "a",
              "rect": [
                400,
                224.8,
                38,
                37.6
              ],
              "door": [
                400,
                243.6
              ]
            },
            {
              "id": "A420",
              "name": "A420",
              "type": "a",
              "rect": [
                400,
                262.4,
                38,
                37.6
              ],
              "door": [
                400,
                281.2
              ]
            },
            {
              "id": "B427",
              "name": "B427",
              "type": "b",
              "rect": [
                64,
                326,
                42.29,
                36
              ],
              "door": [
                85.15,
                326
              ]
            },
            {
              "id": "B426",
              "name": "B426",
              "type": "b",
              "rect": [
                106.29,
                326,
                42.29,
                36
              ],
              "door": [
                127.44,
                326
              ]
            },
            {
              "id": "B425",
              "name": "B425",
              "type": "b",
              "rect": [
                148.57,
                326,
                42.29,
                36
              ],
              "door": [
                169.72,
                326
              ]
            },
            {
              "id": "B424",
              "name": "B424",
              "type": "b",
              "rect": [
                190.86,
                326,
                42.29,
                36
              ],
              "door": [
                212.01,
                326
              ]
            },
            {
              "id": "B423",
              "name": "B423",
              "type": "b",
              "rect": [
                233.14,
                326,
                42.29,
                36
              ],
              "door": [
                254.29,
                326
              ]
            },
            {
              "id": "B422",
              "name": "B422",
              "type": "b",
              "rect": [
                275.43,
                326,
                42.29,
                36
              ],
              "door": [
                296.58,
                326
              ]
            },
            {
              "id": "B421",
              "name": "B421",
              "type": "b",
              "rect": [
                317.71,
                326,
                42.29,
                36
              ],
              "door": [
                338.85,
                326
              ]
            },
            {
              "id": "A401",
              "name": "A401",
              "type": "a",
              "rect": [
                400,
                326,
                49.33,
                36
              ],
              "door": [
                424.67,
                326
              ]
            },
            {
              "id": "A402",
              "name": "A402",
              "type": "a",
              "rect": [
                449.33,
                326,
                49.33,
                36
              ],
              "door": [
                474,
                326
              ]
            },
            {
              "id": "A403",
              "name": "A403",
              "type": "a",
              "rect": [
                498.67,
                326,
                49.33,
                36
              ],
              "door": [
                523.34,
                326
              ]
            },
            {
              "id": "A404",
              "name": "A404",
              "type": "a",
              "rect": [
                548,
                326,
                49.33,
                36
              ],
              "door": [
                572.67,
                326
              ]
            },
            {
              "id": "A405",
              "name": "A405",
              "type": "a",
              "rect": [
                597.33,
                326,
                49.33,
                36
              ],
              "door": [
                622,
                326
              ]
            },
            {
              "id": "A406",
              "name": "A406",
              "type": "a",
              "rect": [
                646.67,
                326,
                49.33,
                36
              ],
              "door": [
                671.33,
                326
              ]
            }
          ],
          "spots": [
            {
              "id": "toilet_w",
              "name": "洗手间（西）",
              "short": "西洗手间",
              "type": "toilet",
              "point": [
                143,
                102
              ],
              "rect": [
                128,
                93,
                30,
                18
              ]
            },
            {
              "id": "toilet_e",
              "name": "洗手间（东）",
              "short": "东洗手间",
              "type": "toilet",
              "point": [
                607,
                102
              ],
              "rect": [
                591,
                93,
                32,
                18
              ]
            }
          ],
          "walk": {
            "nodes": [
              {
                "id": "n1",
                "x": 104,
                "y": 102
              },
              {
                "id": "n2",
                "x": 143,
                "y": 102
              },
              {
                "id": "n3",
                "x": 380,
                "y": 102
              },
              {
                "id": "n4",
                "x": 607,
                "y": 102
              },
              {
                "id": "n5",
                "x": 656,
                "y": 102
              },
              {
                "id": "n6",
                "x": 104,
                "y": 318
              },
              {
                "id": "n7",
                "x": 340,
                "y": 318
              },
              {
                "id": "n8",
                "x": 380,
                "y": 318
              },
              {
                "id": "n9",
                "x": 656,
                "y": 318
              },
              {
                "id": "n10",
                "x": 104,
                "y": 75
              },
              {
                "id": "n11",
                "x": 656,
                "y": 75
              },
              {
                "id": "n12",
                "x": 656,
                "y": 106
              },
              {
                "id": "n13",
                "x": 96,
                "y": 75
              },
              {
                "id": "n14",
                "x": 186,
                "y": 94
              },
              {
                "id": "n15",
                "x": 302,
                "y": 94
              },
              {
                "id": "n16",
                "x": 429,
                "y": 94
              },
              {
                "id": "n17",
                "x": 487,
                "y": 94
              },
              {
                "id": "n18",
                "x": 545,
                "y": 94
              },
              {
                "id": "n19",
                "x": 603,
                "y": 94
              },
              {
                "id": "n20",
                "x": 664,
                "y": 75
              },
              {
                "id": "n21",
                "x": 96,
                "y": 148
              },
              {
                "id": "n22",
                "x": 96,
                "y": 256
              },
              {
                "id": "n23",
                "x": 664,
                "y": 121
              },
              {
                "id": "n24",
                "x": 664,
                "y": 175
              },
              {
                "id": "n25",
                "x": 664,
                "y": 229
              },
              {
                "id": "n26",
                "x": 664,
                "y": 283
              },
              {
                "id": "n27",
                "x": 360,
                "y": 130.8
              },
              {
                "id": "n28",
                "x": 360,
                "y": 168.4
              },
              {
                "id": "n29",
                "x": 360,
                "y": 206
              },
              {
                "id": "n30",
                "x": 360,
                "y": 243.6
              },
              {
                "id": "n31",
                "x": 360,
                "y": 281.2
              },
              {
                "id": "n32",
                "x": 400,
                "y": 130.8
              },
              {
                "id": "n33",
                "x": 400,
                "y": 168.4
              },
              {
                "id": "n34",
                "x": 400,
                "y": 206
              },
              {
                "id": "n35",
                "x": 400,
                "y": 243.6
              },
              {
                "id": "n36",
                "x": 400,
                "y": 281.2
              },
              {
                "id": "n37",
                "x": 85.15,
                "y": 326
              },
              {
                "id": "n38",
                "x": 127.44,
                "y": 326
              },
              {
                "id": "n39",
                "x": 169.72,
                "y": 326
              },
              {
                "id": "n40",
                "x": 212.01,
                "y": 326
              },
              {
                "id": "n41",
                "x": 254.29,
                "y": 326
              },
              {
                "id": "n42",
                "x": 296.58,
                "y": 326
              },
              {
                "id": "n43",
                "x": 338.85,
                "y": 326
              },
              {
                "id": "n44",
                "x": 424.67,
                "y": 326
              },
              {
                "id": "n45",
                "x": 474,
                "y": 326
              },
              {
                "id": "n46",
                "x": 523.34,
                "y": 326
              },
              {
                "id": "n47",
                "x": 572.67,
                "y": 326
              },
              {
                "id": "n48",
                "x": 622,
                "y": 326
              },
              {
                "id": "n49",
                "x": 671.33,
                "y": 326
              },
              {
                "id": "n50",
                "x": 110,
                "y": 88
              },
              {
                "id": "n51",
                "x": 380,
                "y": 90
              },
              {
                "id": "n52",
                "x": 648,
                "y": 88
              },
              {
                "id": "n53",
                "x": 112,
                "y": 106
              }
            ],
            "edges": [
              [
                "n1",
                "n2"
              ],
              [
                "n2",
                "n3"
              ],
              [
                "n3",
                "n4"
              ],
              [
                "n4",
                "n5"
              ],
              [
                "n6",
                "n7"
              ],
              [
                "n7",
                "n8"
              ],
              [
                "n8",
                "n9"
              ],
              [
                "n10",
                "n1"
              ],
              [
                "n1",
                "n6"
              ],
              [
                "n11",
                "n5"
              ],
              [
                "n5",
                "n12"
              ],
              [
                "n12",
                "n9"
              ],
              [
                "n3",
                "n8"
              ],
              [
                "n13",
                "n10"
              ],
              [
                "n14",
                "n2"
              ],
              [
                "n15",
                "n3"
              ],
              [
                "n16",
                "n3"
              ],
              [
                "n17",
                "n3"
              ],
              [
                "n18",
                "n4"
              ],
              [
                "n19",
                "n4"
              ],
              [
                "n20",
                "n11"
              ],
              [
                "n21",
                "n1"
              ],
              [
                "n22",
                "n6"
              ],
              [
                "n23",
                "n12"
              ],
              [
                "n24",
                "n12"
              ],
              [
                "n25",
                "n9"
              ],
              [
                "n26",
                "n9"
              ],
              [
                "n27",
                "n3"
              ],
              [
                "n28",
                "n3"
              ],
              [
                "n29",
                "n3"
              ],
              [
                "n30",
                "n7"
              ],
              [
                "n31",
                "n7"
              ],
              [
                "n32",
                "n3"
              ],
              [
                "n33",
                "n3"
              ],
              [
                "n34",
                "n3"
              ],
              [
                "n35",
                "n8"
              ],
              [
                "n36",
                "n8"
              ],
              [
                "n37",
                "n6"
              ],
              [
                "n38",
                "n6"
              ],
              [
                "n39",
                "n6"
              ],
              [
                "n40",
                "n6"
              ],
              [
                "n41",
                "n7"
              ],
              [
                "n42",
                "n7"
              ],
              [
                "n43",
                "n7"
              ],
              [
                "n44",
                "n8"
              ],
              [
                "n45",
                "n8"
              ],
              [
                "n46",
                "n9"
              ],
              [
                "n47",
                "n9"
              ],
              [
                "n48",
                "n9"
              ],
              [
                "n49",
                "n9"
              ],
              [
                "n50",
                "n10"
              ],
              [
                "n51",
                "n3"
              ],
              [
                "n52",
                "n11"
              ],
              [
                "n53",
                "n1"
              ]
            ]
          }
        },
        {
          "level": 5,
          "name": "五层",
          "tagline": "A501–A519 · B520–B533",
          "rooms": [
            {
              "id": "B527",
              "name": "B527",
              "type": "b",
              "rect": [
                64,
                56,
                32,
                38
              ],
              "door": [
                96,
                75
              ]
            },
            {
              "id": "B528",
              "name": "B528",
              "type": "b",
              "rect": [
                128,
                56,
                116,
                38
              ],
              "door": [
                186,
                94
              ]
            },
            {
              "id": "B529",
              "name": "B529",
              "type": "b",
              "rect": [
                244,
                56,
                116,
                38
              ],
              "door": [
                302,
                94
              ]
            },
            {
              "id": "A514",
              "name": "A514",
              "type": "a",
              "rect": [
                400,
                56,
                58,
                38
              ],
              "door": [
                429,
                94
              ]
            },
            {
              "id": "A513",
              "name": "A513",
              "type": "a",
              "rect": [
                458,
                56,
                58,
                38
              ],
              "door": [
                487,
                94
              ]
            },
            {
              "id": "A512",
              "name": "A512",
              "type": "a",
              "rect": [
                516,
                56,
                58,
                38
              ],
              "door": [
                545,
                94
              ]
            },
            {
              "id": "A511",
              "name": "A511",
              "type": "a",
              "rect": [
                574,
                56,
                58,
                38
              ],
              "door": [
                603,
                94
              ]
            },
            {
              "id": "A510",
              "name": "A510",
              "type": "a",
              "rect": [
                664,
                56,
                32,
                38
              ],
              "door": [
                664,
                75
              ]
            },
            {
              "id": "B526",
              "name": "B526",
              "type": "b",
              "rect": [
                64,
                94,
                32,
                108
              ],
              "door": [
                96,
                148
              ]
            },
            {
              "id": "B525",
              "name": "B525",
              "type": "b",
              "rect": [
                64,
                202,
                32,
                108
              ],
              "door": [
                96,
                256
              ]
            },
            {
              "id": "A509",
              "name": "A509",
              "type": "a",
              "rect": [
                664,
                94,
                32,
                54
              ],
              "door": [
                664,
                121
              ]
            },
            {
              "id": "A508",
              "name": "A508",
              "type": "a",
              "rect": [
                664,
                148,
                32,
                54
              ],
              "door": [
                664,
                175
              ]
            },
            {
              "id": "A507",
              "name": "A507",
              "type": "a",
              "rect": [
                664,
                202,
                32,
                54
              ],
              "door": [
                664,
                229
              ]
            },
            {
              "id": "A506",
              "name": "A506",
              "type": "a",
              "rect": [
                664,
                256,
                32,
                54
              ],
              "door": [
                664,
                283
              ]
            },
            {
              "id": "B530",
              "name": "B530",
              "type": "b",
              "rect": [
                322,
                112,
                38,
                47
              ],
              "door": [
                360,
                135.5
              ]
            },
            {
              "id": "B531",
              "name": "B531",
              "type": "b",
              "rect": [
                322,
                159,
                38,
                47
              ],
              "door": [
                360,
                182.5
              ]
            },
            {
              "id": "B532",
              "name": "B532",
              "type": "b",
              "rect": [
                322,
                206,
                38,
                47
              ],
              "door": [
                360,
                229.5
              ]
            },
            {
              "id": "B533",
              "name": "B533",
              "type": "b",
              "rect": [
                322,
                253,
                38,
                47
              ],
              "door": [
                360,
                276.5
              ]
            },
            {
              "id": "A515",
              "name": "A515",
              "type": "a",
              "rect": [
                400,
                112,
                38,
                37.6
              ],
              "door": [
                400,
                130.8
              ]
            },
            {
              "id": "A516",
              "name": "A516",
              "type": "a",
              "rect": [
                400,
                149.6,
                38,
                37.6
              ],
              "door": [
                400,
                168.4
              ]
            },
            {
              "id": "A517",
              "name": "A517",
              "type": "a",
              "rect": [
                400,
                187.2,
                38,
                37.6
              ],
              "door": [
                400,
                206
              ]
            },
            {
              "id": "A518",
              "name": "A518",
              "type": "a",
              "rect": [
                400,
                224.8,
                38,
                37.6
              ],
              "door": [
                400,
                243.6
              ]
            },
            {
              "id": "A519",
              "name": "A519",
              "type": "a",
              "rect": [
                400,
                262.4,
                38,
                37.6
              ],
              "door": [
                400,
                281.2
              ]
            },
            {
              "id": "B524",
              "name": "B524",
              "type": "b",
              "rect": [
                64,
                326,
                59.2,
                36
              ],
              "door": [
                93.6,
                326
              ]
            },
            {
              "id": "B523",
              "name": "B523",
              "type": "b",
              "rect": [
                123.2,
                326,
                59.2,
                36
              ],
              "door": [
                152.8,
                326
              ]
            },
            {
              "id": "B522",
              "name": "B522",
              "type": "b",
              "rect": [
                182.4,
                326,
                59.2,
                36
              ],
              "door": [
                212,
                326
              ]
            },
            {
              "id": "B521",
              "name": "B521",
              "type": "b",
              "rect": [
                241.6,
                326,
                59.2,
                36
              ],
              "door": [
                271.2,
                326
              ]
            },
            {
              "id": "B520",
              "name": "B520",
              "type": "b",
              "rect": [
                300.8,
                326,
                59.2,
                36
              ],
              "door": [
                330.4,
                326
              ]
            },
            {
              "id": "A501",
              "name": "A501",
              "type": "a",
              "rect": [
                400,
                326,
                59.2,
                36
              ],
              "door": [
                429.6,
                326
              ]
            },
            {
              "id": "A502",
              "name": "A502",
              "type": "a",
              "rect": [
                459.2,
                326,
                59.2,
                36
              ],
              "door": [
                488.8,
                326
              ]
            },
            {
              "id": "A503",
              "name": "A503",
              "type": "a",
              "rect": [
                518.4,
                326,
                59.2,
                36
              ],
              "door": [
                548,
                326
              ]
            },
            {
              "id": "A504",
              "name": "A504",
              "type": "a",
              "rect": [
                577.6,
                326,
                59.2,
                36
              ],
              "door": [
                607.2,
                326
              ]
            },
            {
              "id": "A505",
              "name": "A505",
              "type": "a",
              "rect": [
                636.8,
                326,
                59.2,
                36
              ],
              "door": [
                666.4,
                326
              ]
            }
          ],
          "spots": [
            {
              "id": "toilet_w",
              "name": "洗手间（西）",
              "short": "西洗手间",
              "type": "toilet",
              "point": [
                143,
                102
              ],
              "rect": [
                128,
                93,
                30,
                18
              ]
            },
            {
              "id": "toilet_e",
              "name": "洗手间（东）",
              "short": "东洗手间",
              "type": "toilet",
              "point": [
                607,
                102
              ],
              "rect": [
                591,
                93,
                32,
                18
              ]
            }
          ],
          "walk": {
            "nodes": [
              {
                "id": "n1",
                "x": 104,
                "y": 102
              },
              {
                "id": "n2",
                "x": 143,
                "y": 102
              },
              {
                "id": "n3",
                "x": 380,
                "y": 102
              },
              {
                "id": "n4",
                "x": 607,
                "y": 102
              },
              {
                "id": "n5",
                "x": 656,
                "y": 102
              },
              {
                "id": "n6",
                "x": 104,
                "y": 318
              },
              {
                "id": "n7",
                "x": 340,
                "y": 318
              },
              {
                "id": "n8",
                "x": 380,
                "y": 318
              },
              {
                "id": "n9",
                "x": 656,
                "y": 318
              },
              {
                "id": "n10",
                "x": 104,
                "y": 75
              },
              {
                "id": "n11",
                "x": 656,
                "y": 75
              },
              {
                "id": "n12",
                "x": 656,
                "y": 106
              },
              {
                "id": "n13",
                "x": 96,
                "y": 75
              },
              {
                "id": "n14",
                "x": 186,
                "y": 94
              },
              {
                "id": "n15",
                "x": 302,
                "y": 94
              },
              {
                "id": "n16",
                "x": 429,
                "y": 94
              },
              {
                "id": "n17",
                "x": 487,
                "y": 94
              },
              {
                "id": "n18",
                "x": 545,
                "y": 94
              },
              {
                "id": "n19",
                "x": 603,
                "y": 94
              },
              {
                "id": "n20",
                "x": 664,
                "y": 75
              },
              {
                "id": "n21",
                "x": 96,
                "y": 148
              },
              {
                "id": "n22",
                "x": 96,
                "y": 256
              },
              {
                "id": "n23",
                "x": 664,
                "y": 121
              },
              {
                "id": "n24",
                "x": 664,
                "y": 175
              },
              {
                "id": "n25",
                "x": 664,
                "y": 229
              },
              {
                "id": "n26",
                "x": 664,
                "y": 283
              },
              {
                "id": "n27",
                "x": 360,
                "y": 135.5
              },
              {
                "id": "n28",
                "x": 360,
                "y": 182.5
              },
              {
                "id": "n29",
                "x": 360,
                "y": 229.5
              },
              {
                "id": "n30",
                "x": 360,
                "y": 276.5
              },
              {
                "id": "n31",
                "x": 400,
                "y": 130.8
              },
              {
                "id": "n32",
                "x": 400,
                "y": 168.4
              },
              {
                "id": "n33",
                "x": 400,
                "y": 206
              },
              {
                "id": "n34",
                "x": 400,
                "y": 243.6
              },
              {
                "id": "n35",
                "x": 400,
                "y": 281.2
              },
              {
                "id": "n36",
                "x": 93.6,
                "y": 326
              },
              {
                "id": "n37",
                "x": 152.8,
                "y": 326
              },
              {
                "id": "n38",
                "x": 212,
                "y": 326
              },
              {
                "id": "n39",
                "x": 271.2,
                "y": 326
              },
              {
                "id": "n40",
                "x": 330.4,
                "y": 326
              },
              {
                "id": "n41",
                "x": 429.6,
                "y": 326
              },
              {
                "id": "n42",
                "x": 488.8,
                "y": 326
              },
              {
                "id": "n43",
                "x": 548,
                "y": 326
              },
              {
                "id": "n44",
                "x": 607.2,
                "y": 326
              },
              {
                "id": "n45",
                "x": 666.4,
                "y": 326
              },
              {
                "id": "n46",
                "x": 110,
                "y": 88
              },
              {
                "id": "n47",
                "x": 380,
                "y": 90
              },
              {
                "id": "n48",
                "x": 648,
                "y": 88
              },
              {
                "id": "n49",
                "x": 112,
                "y": 106
              }
            ],
            "edges": [
              [
                "n1",
                "n2"
              ],
              [
                "n2",
                "n3"
              ],
              [
                "n3",
                "n4"
              ],
              [
                "n4",
                "n5"
              ],
              [
                "n6",
                "n7"
              ],
              [
                "n7",
                "n8"
              ],
              [
                "n8",
                "n9"
              ],
              [
                "n10",
                "n1"
              ],
              [
                "n1",
                "n6"
              ],
              [
                "n11",
                "n5"
              ],
              [
                "n5",
                "n12"
              ],
              [
                "n12",
                "n9"
              ],
              [
                "n3",
                "n8"
              ],
              [
                "n13",
                "n10"
              ],
              [
                "n14",
                "n2"
              ],
              [
                "n15",
                "n3"
              ],
              [
                "n16",
                "n3"
              ],
              [
                "n17",
                "n3"
              ],
              [
                "n18",
                "n4"
              ],
              [
                "n19",
                "n4"
              ],
              [
                "n20",
                "n11"
              ],
              [
                "n21",
                "n1"
              ],
              [
                "n22",
                "n6"
              ],
              [
                "n23",
                "n12"
              ],
              [
                "n24",
                "n12"
              ],
              [
                "n25",
                "n9"
              ],
              [
                "n26",
                "n9"
              ],
              [
                "n27",
                "n3"
              ],
              [
                "n28",
                "n3"
              ],
              [
                "n29",
                "n7"
              ],
              [
                "n30",
                "n7"
              ],
              [
                "n31",
                "n3"
              ],
              [
                "n32",
                "n3"
              ],
              [
                "n33",
                "n3"
              ],
              [
                "n34",
                "n8"
              ],
              [
                "n35",
                "n8"
              ],
              [
                "n36",
                "n6"
              ],
              [
                "n37",
                "n6"
              ],
              [
                "n38",
                "n6"
              ],
              [
                "n39",
                "n7"
              ],
              [
                "n40",
                "n7"
              ],
              [
                "n41",
                "n8"
              ],
              [
                "n42",
                "n8"
              ],
              [
                "n43",
                "n9"
              ],
              [
                "n44",
                "n9"
              ],
              [
                "n45",
                "n9"
              ],
              [
                "n46",
                "n10"
              ],
              [
                "n47",
                "n3"
              ],
              [
                "n48",
                "n11"
              ],
              [
                "n49",
                "n1"
              ]
            ]
          }
        }
      ],
      "connectors": [
        {
          "id": "stair_1",
          "name": "1#步梯",
          "short": "1#",
          "kind": "stairs",
          "rect": [
            98,
            60,
            24,
            28
          ],
          "point": [
            110,
            88
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        },
        {
          "id": "stair_2",
          "name": "2#步梯（北侧）",
          "short": "2#",
          "kind": "stairs",
          "rect": [
            369,
            56,
            22,
            34
          ],
          "point": [
            380,
            90
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        },
        {
          "id": "stair_3",
          "name": "3#步梯",
          "short": "3#",
          "kind": "stairs",
          "rect": [
            636,
            60,
            24,
            28
          ],
          "point": [
            648,
            88
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        },
        {
          "id": "stair_4",
          "name": "4#步梯",
          "short": "4#",
          "kind": "stairs",
          "rect": [
            326,
            300,
            28,
            24
          ],
          "point": [
            340,
            318
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        },
        {
          "id": "stair_5",
          "name": "5#步梯（南侧）",
          "short": "5#",
          "kind": "stairs",
          "rect": [
            369,
            298,
            22,
            26
          ],
          "point": [
            380,
            318
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        },
        {
          "id": "stair_6",
          "name": "6#步梯（西南）",
          "short": "6#",
          "kind": "stairs",
          "rect": [
            80,
            300,
            28,
            24
          ],
          "point": [
            104,
            318
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        },
        {
          "id": "stair_7",
          "name": "7#步梯（东南）",
          "short": "7#",
          "kind": "stairs",
          "rect": [
            640,
            300,
            28,
            24
          ],
          "point": [
            656,
            318
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        },
        {
          "id": "lift_w",
          "name": "西北电梯（1#楼梯旁）",
          "short": "电梯",
          "kind": "elevator",
          "rect": [
            98,
            94,
            28,
            24
          ],
          "point": [
            112,
            106
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        },
        {
          "id": "lift_e",
          "name": "东北电梯（3#楼梯旁）",
          "short": "电梯",
          "kind": "elevator",
          "rect": [
            632,
            94,
            30,
            24
          ],
          "point": [
            656,
            106
          ],
          "levels": [
            1,
            2,
            3,
            4,
            5
          ]
        }
      ],
      "notes": {
        "plan": "依据用户提供的现场楼层导览牌照片重绘：房间比例、走廊与门位为示意，非官方 CAD。房号、洗手间、步梯与电梯位置据图整理。",
        "access": "“无障碍”只表示路线避开楼梯、仅使用图示电梯，不代表现场无障碍设施完好；电梯实际停靠与通行安排以现场为准。",
        "distance": "距离按重绘平面坐标估算，仅作交互参考，不代表建筑实测距离。",
        "footnote": "房间相对尺寸、门位及电梯实际停靠楼层为示意；未标注的房间用途、开放时间与无障碍设施情况请以现场为准。"
      },
      "sourceText": "平面依据：用户提供的嘉鱼校区教学楼五层楼层导览牌照片（1F–5F）。房号与设施位置据此整理，本图为重绘制品。"
    }
  }
};
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  if (root) root.IndoorData = DATA;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
