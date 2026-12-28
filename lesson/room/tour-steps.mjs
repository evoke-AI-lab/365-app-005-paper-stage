// Each step lists the preferred control and alternatives for this view.
const tracks = {
  "film": {
    "id": "film",
    "steps": [
      [
        [
          "sets",
          "[data-m=showSets]"
        ],
        [
          "shelf",
          ".mvTabs, .mvShelf"
        ]
      ],
      [
        [
          "view",
          ".mvCanvas"
        ]
      ],
      [
        [
          "storyboard",
          ".mvEasy .mvBoard"
        ],
        [
          "time",
          ".mvTimeline"
        ]
      ],
      [
        [
          "watch",
          "[data-m=play]"
        ]
      ],
      [
        [
          "export",
          "@[data-m=export]"
        ],
        [
          "fileMovie",
          "$files"
        ]
      ]
    ],
    "keep": false
  },
  "basic": {
    "id": "basic",
    "steps": [
      [
        [
          "scene",
          ".pScenes nav"
        ],
        [
          "step",
          ".pSteps"
        ]
      ],
      [
        [
          "route",
          "body[data-p-step=\"0\"] #stage"
        ],
        [
          "routeTab",
          "[data-w=pStep][data-v=\"0\"]"
        ]
      ],
      [
        [
          "rehearse",
          "[data-w=pRehearse]"
        ]
      ],
      [
        [
          "caption",
          "#pCaption"
        ],
        [
          "speak",
          ".pSteps [data-w=pStep][data-v=\"1\"]"
        ]
      ],
      [
        [
          "film",
          "[data-w=pAll]"
        ],
        [
          "watchTab",
          ".pSteps [data-w=pStep][data-v=\"2\"]"
        ]
      ],
      [
        [
          "save",
          "$files"
        ]
      ]
    ],
    "keep": false
  },
  "advanced": {
    "id": "advanced",
    "steps": [
      [
        [
          "actor",
          "[data-do=cast]"
        ],
        [
          "viewStage",
          "#stage"
        ]
      ],
      [
        [
          "move",
          "[data-do=action]"
        ],
        [
          "viewStage",
          "#stage"
        ]
      ],
      [
        [
          "line",
          "#line"
        ]
      ],
      [
        [
          "one",
          "[data-do=one]"
        ],
        [
          "full",
          "[data-do=watch]"
        ]
      ],
      [
        [
          "save",
          "$files"
        ]
      ]
    ],
    "keep": false
  }
}
export function chooseTrack() {
  if (document.querySelector("body.mvEdit")) return tracks.film
  if (document.querySelector("body.pKids")) return tracks.basic
  return tracks.advanced
}
