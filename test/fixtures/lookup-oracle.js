// Expected outcomes were produced by the library before the lookup existed.
// NFA arrays were then reordered: a rejected word and every step follow the
// state declaration, and an accepted word's end states follow the accept-state declaration.
export const cases = [
  {
    "name": "order example: simulate and chained steps agree",
    "states": [
      "q0",
      "q1"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q1,q0",
        "input": "a"
      },
      {
        "from": "q1",
        "to": "q0",
        "input": "a"
      },
      {
        "from": "q0",
        "to": "q0",
        "input": ""
      }
    ],
    "start": "q0",
    "accepts": [],
    "calls": [
      {
        "op": "simulate",
        "word": "aa",
        "end": false,
        "result": false
      },
      {
        "op": "simulate",
        "word": "aa",
        "end": true,
        "result": [
          "q0",
          "q1"
        ]
      },
      {
        "op": "step",
        "symbol": "a",
        "from": "q0",
        "result": [
          "q0",
          "q1"
        ]
      },
      {
        "op": "chain",
        "from": "q0",
        "symbols": [
          "a",
          "a"
        ],
        "steps": [
          [
            "q0",
            "q1"
          ],
          [
            "q0",
            "q1"
          ]
        ]
      }
    ]
  },
  {
    "name": "accepted end states follow the accept-state declaration",
    "states": [
      "q0",
      "q1"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q0,q1",
        "input": "a"
      },
      {
        "from": "q1",
        "to": "q0,q1",
        "input": "a"
      }
    ],
    "start": "q0",
    "accepts": [
      "q1",
      "q0"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "a",
        "end": true,
        "result": [
          "q1",
          "q0"
        ]
      },
      {
        "op": "step",
        "symbol": "a",
        "from": "q0",
        "result": [
          "q0",
          "q1"
        ]
      }
    ]
  },
  {
    "name": "epsilon chain",
    "states": [
      "q0",
      "q1",
      "q2"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q1",
        "input": ""
      },
      {
        "from": "q1",
        "to": "q2",
        "input": ""
      },
      {
        "from": "q2",
        "to": "q2",
        "input": "a"
      }
    ],
    "start": "q0",
    "accepts": [
      "q2"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "q2"
        ]
      },
      {
        "op": "simulate",
        "word": "a",
        "end": true,
        "result": [
          "q2"
        ]
      },
      {
        "op": "step",
        "symbol": "",
        "from": "q0",
        "result": [
          "q0",
          "q1",
          "q2"
        ]
      },
      {
        "op": "step",
        "symbol": "a",
        "from": "q0",
        "result": [
          "q2"
        ]
      }
    ]
  },
  {
    "name": "epsilon cycle",
    "states": [
      "q0",
      "q1"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q1",
        "input": ""
      },
      {
        "from": "q1",
        "to": "q0",
        "input": ""
      },
      {
        "from": "q0",
        "to": "q0",
        "input": "a"
      }
    ],
    "start": "q0",
    "accepts": [
      "q1"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "q1"
        ]
      },
      {
        "op": "step",
        "symbol": "",
        "from": "q1",
        "result": [
          "q0",
          "q1"
        ]
      },
      {
        "op": "step",
        "symbol": "a",
        "from": "q1",
        "result": [
          "q0",
          "q1"
        ]
      }
    ]
  },
  {
    "name": "several paths to one state",
    "states": [
      "q0",
      "q1",
      "q2"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q2,q1",
        "input": "a"
      },
      {
        "from": "q1",
        "to": "q2",
        "input": "a"
      },
      {
        "from": "q2",
        "to": "q2",
        "input": "a"
      }
    ],
    "start": "q0",
    "accepts": [
      "q2"
    ],
    "calls": [
      {
        "op": "step",
        "symbol": "a",
        "from": "q0",
        "result": [
          "q1",
          "q2"
        ]
      },
      {
        "op": "step",
        "symbol": "a",
        "from": [
          "q0",
          "q1"
        ],
        "result": [
          "q1",
          "q2"
        ]
      },
      {
        "op": "simulate",
        "word": "aa",
        "end": true,
        "result": [
          "q2"
        ]
      }
    ]
  },
  {
    "name": "declarations disagree and a state has no way out",
    "states": [
      "c",
      "a",
      "b"
    ],
    "alphabet": [
      "z",
      "a"
    ],
    "transitions": [
      {
        "from": "b",
        "to": "a",
        "input": "z"
      },
      {
        "from": "a",
        "to": "b,c",
        "input": "a"
      },
      {
        "from": "c",
        "to": "c",
        "input": ""
      }
    ],
    "start": "a",
    "accepts": [
      "b",
      "c"
    ],
    "calls": [
      {
        "op": "step",
        "symbol": "a",
        "from": "a",
        "result": [
          "c",
          "b"
        ]
      },
      {
        "op": "step",
        "symbol": "z",
        "from": "c",
        "result": []
      },
      {
        "op": "step",
        "symbol": "",
        "from": "a",
        "result": [
          "a"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a",
          "z"
        ],
        "end": true,
        "result": [
          "a"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "z"
        ],
        "end": true,
        "result": []
      }
    ]
  },
  {
    "name": "multi-character symbols and the empty word",
    "states": [
      "q0",
      "q1"
    ],
    "alphabet": [
      "aa",
      "b"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q1",
        "input": "aa"
      },
      {
        "from": "q0",
        "to": "q0",
        "input": "b"
      },
      {
        "from": "q1",
        "to": "q0,q1",
        "input": "aa"
      },
      {
        "from": "q1",
        "to": "q1",
        "input": "b"
      }
    ],
    "start": "q0",
    "accepts": [
      "q1"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "q0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "aa",
          "b",
          "aa"
        ],
        "end": true,
        "result": [
          "q1"
        ]
      },
      {
        "op": "step",
        "symbol": "aa",
        "from": "q0",
        "result": [
          "q1"
        ]
      },
      {
        "op": "simulate",
        "word": "aa",
        "end": false,
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "dfa results stay single states",
    "states": [
      "q0",
      "q1"
    ],
    "alphabet": [
      "0",
      "1"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q1",
        "input": "1"
      },
      {
        "from": "q0",
        "to": "q0",
        "input": "0"
      },
      {
        "from": "q1",
        "to": "q0",
        "input": "0"
      },
      {
        "from": "q1",
        "to": "q1",
        "input": "1"
      }
    ],
    "start": "q0",
    "accepts": [
      "q1"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "01",
        "end": false,
        "result": true
      },
      {
        "op": "simulate",
        "word": "01",
        "end": true,
        "result": "q1"
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "q0"
      },
      {
        "op": "step",
        "symbol": "1",
        "from": "q0",
        "result": "q1"
      },
      {
        "op": "chain",
        "from": "q0",
        "symbols": [
          "0",
          "1",
          "1"
        ],
        "steps": [
          "q0",
          "q1",
          "q1"
        ]
      }
    ]
  },
  {
    "name": "duplicate alphabet symbol",
    "states": [
      "q0"
    ],
    "alphabet": [
      "a",
      "a"
    ],
    "transitions": [],
    "start": "q0",
    "accepts": [],
    "throws": "E-001"
  },
  {
    "name": "duplicate state names",
    "states": [
      "q0",
      "q0"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q0",
        "input": "a"
      }
    ],
    "start": "q0",
    "accepts": [],
    "calls": []
  },
  {
    "name": "missing start state",
    "states": [
      "q0"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q0",
        "input": "a"
      }
    ],
    "start": "gone",
    "accepts": [],
    "throws": "E-004"
  },
  {
    "name": "accept state outside the state set",
    "states": [
      "q0"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q0",
        "input": "a"
      }
    ],
    "start": "q0",
    "accepts": [
      "gone"
    ],
    "throws": "E-005"
  },
  {
    "name": "origin missing and symbol missing: origin wins",
    "states": [
      "q0"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "gone",
        "to": "q0",
        "input": "nope"
      }
    ],
    "start": "q0",
    "accepts": [],
    "throws": "E-006"
  },
  {
    "name": "destination missing and symbol missing: destination wins",
    "states": [
      "q0"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "gone",
        "input": "nope"
      }
    ],
    "start": "q0",
    "accepts": [],
    "throws": "E-007"
  },
  {
    "name": "symbol missing on a complete pair of states",
    "states": [
      "q0"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q0",
        "input": "nope"
      }
    ],
    "start": "q0",
    "accepts": [],
    "throws": "E-009"
  },
  {
    "name": "duplicate dfa transition",
    "states": [
      "q0"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q0",
        "input": "a"
      },
      {
        "from": "q0",
        "to": "q0",
        "input": "a"
      }
    ],
    "start": "q0",
    "accepts": [
      "q0"
    ],
    "throws": "E-012"
  },
  {
    "name": "dfa missing a required transition",
    "states": [
      "q0"
    ],
    "alphabet": [
      "a",
      "b"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q0",
        "input": "a"
      }
    ],
    "start": "q0",
    "accepts": [],
    "throws": "E-008"
  },
  {
    "name": "nfa destination missing beats a bad symbol",
    "states": [
      "q0",
      "q1"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "gone,q1",
        "input": "nope"
      }
    ],
    "start": "q0",
    "accepts": [],
    "throws": "E-007"
  },
  {
    "name": "transition is missing a field",
    "states": [
      "q0"
    ],
    "alphabet": [
      "a"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q0"
      }
    ],
    "start": "q0",
    "accepts": [],
    "throws": "E-011"
  },
  {
    "name": "errors while stepping",
    "states": [
      "q0",
      "q1"
    ],
    "alphabet": [
      "a",
      "b"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q0,q1",
        "input": "a"
      },
      {
        "from": "q0",
        "to": "q0",
        "input": "b"
      },
      {
        "from": "q1",
        "to": "q1",
        "input": "a"
      },
      {
        "from": "q1",
        "to": "q0",
        "input": "b"
      },
      {
        "from": "q0",
        "to": "q1",
        "input": ""
      }
    ],
    "start": "q0",
    "accepts": [
      "q1"
    ],
    "calls": [
      {
        "op": "step",
        "symbol": "nope",
        "from": "q0",
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "a",
        "from": "missing",
        "throws": "E-003"
      },
      {
        "op": "step",
        "symbol": "nope",
        "from": "missing",
        "throws": "E-003"
      },
      {
        "op": "step",
        "symbol": "a",
        "from": [],
        "result": []
      },
      {
        "op": "step",
        "symbol": "a",
        "from": [
          "q0",
          "q0"
        ],
        "throws": "E-003"
      },
      {
        "op": "step",
        "symbol": "a",
        "from": [
          "q0",
          "missing"
        ],
        "throws": "E-003"
      },
      {
        "op": "simulate",
        "word": "nope",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": [
          "a",
          "nope"
        ],
        "end": true,
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "errors while stepping a dfa",
    "states": [
      "q0",
      "q1"
    ],
    "alphabet": [
      "0",
      "1"
    ],
    "transitions": [
      {
        "from": "q0",
        "to": "q0",
        "input": "0"
      },
      {
        "from": "q0",
        "to": "q1",
        "input": "1"
      },
      {
        "from": "q1",
        "to": "q1",
        "input": "0"
      },
      {
        "from": "q1",
        "to": "q0",
        "input": "1"
      }
    ],
    "start": "q0",
    "accepts": [
      "q1"
    ],
    "calls": [
      {
        "op": "step",
        "symbol": "0",
        "from": [],
        "throws": "E-010"
      },
      {
        "op": "step",
        "symbol": "x",
        "from": [],
        "throws": "E-010"
      },
      {
        "op": "step",
        "symbol": "0",
        "from": [
          "q0",
          "q1"
        ],
        "throws": "E-013"
      },
      {
        "op": "step",
        "symbol": "2",
        "from": "q0",
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "q0"
      }
    ]
  },
  {
    "name": "random dfa 0",
    "states": [
      "s0",
      "s1",
      "s2"
    ],
    "alphabet": [
      "c0",
      "c1",
      "c2"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s0",
        "input": "c0"
      },
      {
        "from": "s0",
        "to": "s1",
        "input": "c1"
      },
      {
        "from": "s0",
        "to": "s0",
        "input": "c2"
      },
      {
        "from": "s1",
        "to": "s2",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s0",
        "input": "c1"
      },
      {
        "from": "s1",
        "to": "s0",
        "input": "c2"
      },
      {
        "from": "s2",
        "to": "s0",
        "input": "c0"
      },
      {
        "from": "s2",
        "to": "s2",
        "input": "c1"
      },
      {
        "from": "s2",
        "to": "s0",
        "input": "c2"
      }
    ],
    "start": "s0",
    "accepts": [
      "s0"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": true
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      }
    ]
  },
  {
    "name": "random dfa 1",
    "states": [
      "s0",
      "s1",
      "s2",
      "s3",
      "s4"
    ],
    "alphabet": [
      "c0",
      "c1"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s0",
        "input": "c0"
      },
      {
        "from": "s0",
        "to": "s1",
        "input": "c1"
      },
      {
        "from": "s1",
        "to": "s2",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s3",
        "input": "c1"
      },
      {
        "from": "s2",
        "to": "s3",
        "input": "c0"
      },
      {
        "from": "s2",
        "to": "s4",
        "input": "c1"
      },
      {
        "from": "s3",
        "to": "s0",
        "input": "c0"
      },
      {
        "from": "s3",
        "to": "s0",
        "input": "c1"
      },
      {
        "from": "s4",
        "to": "s4",
        "input": "c0"
      },
      {
        "from": "s4",
        "to": "s0",
        "input": "c1"
      }
    ],
    "start": "s0",
    "accepts": [
      "s0",
      "s2",
      "s4"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": true
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      }
    ]
  },
  {
    "name": "random dfa 2",
    "states": [
      "s0",
      "s1"
    ],
    "alphabet": [
      "c0",
      "c1"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s1",
        "input": "c0"
      },
      {
        "from": "s0",
        "to": "s0",
        "input": "c1"
      },
      {
        "from": "s1",
        "to": "s0",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s1",
        "input": "c1"
      }
    ],
    "start": "s0",
    "accepts": [
      "s1"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": false
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s1"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s1"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s1"
      }
    ]
  },
  {
    "name": "random dfa 3",
    "states": [
      "s0",
      "s1",
      "s2",
      "s3",
      "s4"
    ],
    "alphabet": [
      "c0",
      "c1"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s2",
        "input": "c0"
      },
      {
        "from": "s0",
        "to": "s2",
        "input": "c1"
      },
      {
        "from": "s1",
        "to": "s1",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s1",
        "input": "c1"
      },
      {
        "from": "s2",
        "to": "s3",
        "input": "c0"
      },
      {
        "from": "s2",
        "to": "s1",
        "input": "c1"
      },
      {
        "from": "s3",
        "to": "s4",
        "input": "c0"
      },
      {
        "from": "s3",
        "to": "s0",
        "input": "c1"
      },
      {
        "from": "s4",
        "to": "s0",
        "input": "c0"
      },
      {
        "from": "s4",
        "to": "s2",
        "input": "c1"
      }
    ],
    "start": "s0",
    "accepts": [
      "s1",
      "s2",
      "s4"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": false
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      }
    ]
  },
  {
    "name": "random dfa 4",
    "states": [
      "s0",
      "s1",
      "s2"
    ],
    "alphabet": [
      "c0",
      "c1"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s0",
        "input": "c0"
      },
      {
        "from": "s0",
        "to": "s1",
        "input": "c1"
      },
      {
        "from": "s1",
        "to": "s0",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s0",
        "input": "c1"
      },
      {
        "from": "s2",
        "to": "s2",
        "input": "c0"
      },
      {
        "from": "s2",
        "to": "s2",
        "input": "c1"
      }
    ],
    "start": "s0",
    "accepts": [],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": false
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      }
    ]
  },
  {
    "name": "random dfa 5",
    "states": [
      "s0",
      "s1"
    ],
    "alphabet": [
      "c0"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s0",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s0",
        "input": "c0"
      }
    ],
    "start": "s0",
    "accepts": [
      "s0",
      "s1"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": true
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s0"
      }
    ]
  },
  {
    "name": "random dfa 6",
    "states": [
      "s0",
      "s1",
      "s2",
      "s3"
    ],
    "alphabet": [
      "c0"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s3",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s1",
        "input": "c0"
      },
      {
        "from": "s2",
        "to": "s3",
        "input": "c0"
      },
      {
        "from": "s3",
        "to": "s2",
        "input": "c0"
      }
    ],
    "start": "s0",
    "accepts": [
      "s3"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": false
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s3"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s3"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s3"
      }
    ]
  },
  {
    "name": "random dfa 7",
    "states": [
      "s0",
      "s1"
    ],
    "alphabet": [
      "c0",
      "c1",
      "c2"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s1",
        "input": "c0"
      },
      {
        "from": "s0",
        "to": "s0",
        "input": "c1"
      },
      {
        "from": "s0",
        "to": "s1",
        "input": "c2"
      },
      {
        "from": "s1",
        "to": "s1",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s1",
        "input": "c1"
      },
      {
        "from": "s1",
        "to": "s1",
        "input": "c2"
      }
    ],
    "start": "s0",
    "accepts": [
      "s0"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": true
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s1"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s1"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s1"
      }
    ]
  },
  {
    "name": "random dfa 8",
    "states": [
      "s0",
      "s1",
      "s2",
      "s3",
      "s4"
    ],
    "alphabet": [
      "c0"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s2",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s0",
        "input": "c0"
      },
      {
        "from": "s2",
        "to": "s2",
        "input": "c0"
      },
      {
        "from": "s3",
        "to": "s1",
        "input": "c0"
      },
      {
        "from": "s4",
        "to": "s0",
        "input": "c0"
      }
    ],
    "start": "s0",
    "accepts": [
      "s0",
      "s1",
      "s2",
      "s3"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": true
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      }
    ]
  },
  {
    "name": "random dfa 9",
    "states": [
      "s0",
      "s1",
      "s2",
      "s3",
      "s4"
    ],
    "alphabet": [
      "c0"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s2",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s2",
        "input": "c0"
      },
      {
        "from": "s2",
        "to": "s2",
        "input": "c0"
      },
      {
        "from": "s3",
        "to": "s4",
        "input": "c0"
      },
      {
        "from": "s4",
        "to": "s3",
        "input": "c0"
      }
    ],
    "start": "s0",
    "accepts": [
      "s2",
      "s4"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": false
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      }
    ]
  },
  {
    "name": "random dfa 10",
    "states": [
      "s0",
      "s1",
      "s2",
      "s3",
      "s4"
    ],
    "alphabet": [
      "c0",
      "c1",
      "c2"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s3",
        "input": "c0"
      },
      {
        "from": "s0",
        "to": "s1",
        "input": "c1"
      },
      {
        "from": "s0",
        "to": "s0",
        "input": "c2"
      },
      {
        "from": "s1",
        "to": "s4",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s0",
        "input": "c1"
      },
      {
        "from": "s1",
        "to": "s4",
        "input": "c2"
      },
      {
        "from": "s2",
        "to": "s3",
        "input": "c0"
      },
      {
        "from": "s2",
        "to": "s3",
        "input": "c1"
      },
      {
        "from": "s2",
        "to": "s4",
        "input": "c2"
      },
      {
        "from": "s3",
        "to": "s4",
        "input": "c0"
      },
      {
        "from": "s3",
        "to": "s1",
        "input": "c1"
      },
      {
        "from": "s3",
        "to": "s3",
        "input": "c2"
      },
      {
        "from": "s4",
        "to": "s3",
        "input": "c0"
      },
      {
        "from": "s4",
        "to": "s3",
        "input": "c1"
      },
      {
        "from": "s4",
        "to": "s0",
        "input": "c2"
      }
    ],
    "start": "s0",
    "accepts": [
      "s1",
      "s2",
      "s3"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": false
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s3"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s3"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s3"
      }
    ]
  },
  {
    "name": "random dfa 11",
    "states": [
      "s0",
      "s1",
      "s2",
      "s3"
    ],
    "alphabet": [
      "c0",
      "c1",
      "c2"
    ],
    "transitions": [
      {
        "from": "s0",
        "to": "s2",
        "input": "c0"
      },
      {
        "from": "s0",
        "to": "s1",
        "input": "c1"
      },
      {
        "from": "s0",
        "to": "s1",
        "input": "c2"
      },
      {
        "from": "s1",
        "to": "s1",
        "input": "c0"
      },
      {
        "from": "s1",
        "to": "s0",
        "input": "c1"
      },
      {
        "from": "s1",
        "to": "s0",
        "input": "c2"
      },
      {
        "from": "s2",
        "to": "s1",
        "input": "c0"
      },
      {
        "from": "s2",
        "to": "s3",
        "input": "c1"
      },
      {
        "from": "s2",
        "to": "s2",
        "input": "c2"
      },
      {
        "from": "s3",
        "to": "s3",
        "input": "c0"
      },
      {
        "from": "s3",
        "to": "s2",
        "input": "c1"
      },
      {
        "from": "s3",
        "to": "s0",
        "input": "c2"
      }
    ],
    "start": "s0",
    "accepts": [
      "s0",
      "s1",
      "s3"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": false,
        "result": true
      },
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": "s0"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": false,
        "throws": "E-009"
      },
      {
        "op": "simulate",
        "word": "c0c",
        "end": true,
        "throws": "E-009"
      },
      {
        "op": "step",
        "symbol": "c0",
        "from": "s0",
        "result": "s2"
      }
    ]
  },
  {
    "name": "random nfa 0",
    "states": [
      "n0",
      "n1",
      "n2",
      "n3",
      "n4"
    ],
    "alphabet": [
      "a0"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n0",
        "to": "n0",
        "input": "a0"
      },
      {
        "from": "n2",
        "to": "n3",
        "input": "a0"
      },
      {
        "from": "n2",
        "to": "n4",
        "input": ""
      },
      {
        "from": "n4",
        "to": "n2",
        "input": ""
      }
    ],
    "start": "n0",
    "accepts": [
      "n0"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": false,
        "result": true
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "steps": [
          [
            "n0"
          ],
          [
            "n0"
          ],
          [
            "n0"
          ],
          [
            "n0"
          ]
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 1",
    "states": [
      "n0",
      "n1"
    ],
    "alphabet": [
      "a0"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n0",
        "to": "n1",
        "input": ""
      }
    ],
    "start": "n0",
    "accepts": [],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0",
          "n1"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": true,
        "result": []
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": false,
        "result": false
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0",
          "n1"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": []
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "steps": [
          [],
          [],
          [],
          []
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 2",
    "states": [
      "n0",
      "n1",
      "n2",
      "n3",
      "n4",
      "n5"
    ],
    "alphabet": [
      "a0"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n2",
        "to": "n0",
        "input": "a0"
      },
      {
        "from": "n3",
        "to": "n4",
        "input": ""
      },
      {
        "from": "n4",
        "to": "n2",
        "input": "a0"
      }
    ],
    "start": "n0",
    "accepts": [
      "n5"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": true,
        "result": []
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": false,
        "result": false
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": []
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "steps": [
          [],
          [],
          [],
          []
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 3",
    "states": [
      "n0",
      "n1",
      "n2"
    ],
    "alphabet": [
      "a0",
      "a1"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n0",
        "to": "n0",
        "input": "a0"
      },
      {
        "from": "n1",
        "to": "n1",
        "input": "a0"
      },
      {
        "from": "n1",
        "to": "n1",
        "input": "a1"
      },
      {
        "from": "n2",
        "to": "n1",
        "input": "a0"
      },
      {
        "from": "n2",
        "to": "n1",
        "input": ""
      }
    ],
    "start": "n0",
    "accepts": [],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a1"
        ],
        "end": true,
        "result": []
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a1"
        ],
        "end": false,
        "result": false
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a0",
          "a0",
          "a0",
          "a1"
        ],
        "steps": [
          [
            "n0"
          ],
          [
            "n0"
          ],
          [
            "n0"
          ],
          []
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 4",
    "states": [
      "n0",
      "n1",
      "n2",
      "n3",
      "n4"
    ],
    "alphabet": [
      "a0",
      "a1"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n0",
        "to": "n2",
        "input": "a0"
      },
      {
        "from": "n0",
        "to": "n3,n0",
        "input": "a1"
      },
      {
        "from": "n0",
        "to": "n1",
        "input": ""
      },
      {
        "from": "n1",
        "to": "n2",
        "input": "a0"
      },
      {
        "from": "n1",
        "to": "n0",
        "input": "a1"
      },
      {
        "from": "n2",
        "to": "n1",
        "input": "a0"
      },
      {
        "from": "n2",
        "to": "n4",
        "input": "a1"
      },
      {
        "from": "n3",
        "to": "n2",
        "input": "a0"
      },
      {
        "from": "n3",
        "to": "n1",
        "input": "a1"
      },
      {
        "from": "n4",
        "to": "n1",
        "input": "a0"
      }
    ],
    "start": "n0",
    "accepts": [
      "n0",
      "n3"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a1",
          "a0",
          "a0",
          "a1"
        ],
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a1",
          "a0",
          "a0",
          "a1"
        ],
        "end": false,
        "result": true
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0",
          "n1"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": [
          "n2"
        ]
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a1",
          "a0",
          "a0",
          "a1"
        ],
        "steps": [
          [
            "n0",
            "n1",
            "n3"
          ],
          [
            "n2"
          ],
          [
            "n1"
          ],
          [
            "n0",
            "n1"
          ]
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 5",
    "states": [
      "n0",
      "n1",
      "n2"
    ],
    "alphabet": [
      "a0"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n2",
        "to": "n0,n0",
        "input": "a0"
      }
    ],
    "start": "n0",
    "accepts": [
      "n1",
      "n2"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": true,
        "result": []
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": false,
        "result": false
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": []
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "steps": [
          [],
          [],
          [],
          []
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 6",
    "states": [
      "n0",
      "n1",
      "n2",
      "n3",
      "n4",
      "n5"
    ],
    "alphabet": [
      "a0"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n1",
        "to": "n5",
        "input": ""
      },
      {
        "from": "n2",
        "to": "n0,n0",
        "input": "a0"
      },
      {
        "from": "n3",
        "to": "n2",
        "input": "a0"
      },
      {
        "from": "n3",
        "to": "n5",
        "input": ""
      },
      {
        "from": "n4",
        "to": "n1,n0",
        "input": "a0"
      },
      {
        "from": "n5",
        "to": "n2",
        "input": "a0"
      },
      {
        "from": "n5",
        "to": "n2",
        "input": ""
      }
    ],
    "start": "n0",
    "accepts": [
      "n0"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": true,
        "result": []
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": false,
        "result": false
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": []
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "steps": [
          [],
          [],
          [],
          []
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 7",
    "states": [
      "n0",
      "n1",
      "n2",
      "n3",
      "n4",
      "n5"
    ],
    "alphabet": [
      "a0"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n0",
        "to": "n2",
        "input": "a0"
      },
      {
        "from": "n1",
        "to": "n4,n2",
        "input": "a0"
      },
      {
        "from": "n2",
        "to": "n3,n2",
        "input": "a0"
      },
      {
        "from": "n3",
        "to": "n4",
        "input": "a0"
      },
      {
        "from": "n3",
        "to": "n5",
        "input": ""
      },
      {
        "from": "n4",
        "to": "n5,n2",
        "input": "a0"
      },
      {
        "from": "n5",
        "to": "n3",
        "input": "a0"
      },
      {
        "from": "n5",
        "to": "n5",
        "input": ""
      }
    ],
    "start": "n0",
    "accepts": [
      "n1",
      "n4"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": true,
        "result": [
          "n4"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "end": false,
        "result": true
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": [
          "n2"
        ]
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a0",
          "a0",
          "a0",
          "a0"
        ],
        "steps": [
          [
            "n2"
          ],
          [
            "n2",
            "n3",
            "n5"
          ],
          [
            "n2",
            "n3",
            "n4",
            "n5"
          ],
          [
            "n2",
            "n3",
            "n4",
            "n5"
          ]
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 8",
    "states": [
      "n0",
      "n1"
    ],
    "alphabet": [
      "a0",
      "a1"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n0",
        "to": "n0",
        "input": "a0"
      },
      {
        "from": "n1",
        "to": "n1,n0",
        "input": "a0"
      }
    ],
    "start": "n0",
    "accepts": [
      "n1"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a1",
          "a0"
        ],
        "end": true,
        "result": []
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a0",
          "a1",
          "a0"
        ],
        "end": false,
        "result": false
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a0",
          "a0",
          "a1",
          "a0"
        ],
        "steps": [
          [
            "n0"
          ],
          [
            "n0"
          ],
          [],
          []
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 9",
    "states": [
      "n0",
      "n1",
      "n2"
    ],
    "alphabet": [
      "a0",
      "a1"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n0",
        "to": "n0",
        "input": "a0"
      },
      {
        "from": "n0",
        "to": "n1",
        "input": "a1"
      },
      {
        "from": "n1",
        "to": "n1",
        "input": "a1"
      },
      {
        "from": "n2",
        "to": "n2",
        "input": "a0"
      },
      {
        "from": "n2",
        "to": "n2",
        "input": "a1"
      }
    ],
    "start": "n0",
    "accepts": [],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a1",
          "a0",
          "a1",
          "a1"
        ],
        "end": true,
        "result": []
      },
      {
        "op": "simulate",
        "word": [
          "a1",
          "a0",
          "a1",
          "a1"
        ],
        "end": false,
        "result": false
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a1",
          "a0",
          "a1",
          "a1"
        ],
        "steps": [
          [
            "n1"
          ],
          [],
          [],
          []
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 10",
    "states": [
      "n0",
      "n1",
      "n2",
      "n3"
    ],
    "alphabet": [
      "a0",
      "a1",
      "a2"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n0",
        "to": "n0",
        "input": "a0"
      },
      {
        "from": "n0",
        "to": "n3",
        "input": "a1"
      },
      {
        "from": "n0",
        "to": "n3",
        "input": "a2"
      },
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n1",
        "to": "n3",
        "input": "a0"
      },
      {
        "from": "n1",
        "to": "n2",
        "input": "a1"
      },
      {
        "from": "n1",
        "to": "n2",
        "input": "a2"
      },
      {
        "from": "n2",
        "to": "n3",
        "input": "a0"
      },
      {
        "from": "n2",
        "to": "n0,n1",
        "input": "a2"
      },
      {
        "from": "n3",
        "to": "n1",
        "input": "a0"
      },
      {
        "from": "n3",
        "to": "n3,n0",
        "input": "a1"
      },
      {
        "from": "n3",
        "to": "n1",
        "input": "a2"
      }
    ],
    "start": "n0",
    "accepts": [
      "n2",
      "n3"
    ],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a1",
          "a2",
          "a1"
        ],
        "end": true,
        "result": [
          "n2"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a0",
          "a1",
          "a2",
          "a1"
        ],
        "end": false,
        "result": true
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a0",
          "a1",
          "a2",
          "a1"
        ],
        "steps": [
          [
            "n0"
          ],
          [
            "n3"
          ],
          [
            "n1"
          ],
          [
            "n2"
          ]
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  },
  {
    "name": "random nfa 11",
    "states": [
      "n0",
      "n1"
    ],
    "alphabet": [
      "a0",
      "a1",
      "a2"
    ],
    "transitions": [
      {
        "from": "n0",
        "to": "n0",
        "input": ""
      },
      {
        "from": "n0",
        "to": "n0,n0",
        "input": "a2"
      },
      {
        "from": "n1",
        "to": "n0,n1",
        "input": "a0"
      },
      {
        "from": "n1",
        "to": "n0",
        "input": "a1"
      },
      {
        "from": "n1",
        "to": "n0",
        "input": "a2"
      }
    ],
    "start": "n0",
    "accepts": [],
    "calls": [
      {
        "op": "simulate",
        "word": "",
        "end": true,
        "result": [
          "n0"
        ]
      },
      {
        "op": "simulate",
        "word": [
          "a1",
          "a2",
          "a0",
          "a0"
        ],
        "end": true,
        "result": []
      },
      {
        "op": "simulate",
        "word": [
          "a1",
          "a2",
          "a0",
          "a0"
        ],
        "end": false,
        "result": false
      },
      {
        "op": "step",
        "symbol": "",
        "from": "n0",
        "result": [
          "n0"
        ]
      },
      {
        "op": "step",
        "symbol": "a0",
        "from": "n0",
        "result": []
      },
      {
        "op": "chain",
        "from": "n0",
        "symbols": [
          "a1",
          "a2",
          "a0",
          "a0"
        ],
        "steps": [
          [],
          [],
          [],
          []
        ]
      },
      {
        "op": "step",
        "symbol": "missing",
        "from": "n0",
        "throws": "E-009"
      }
    ]
  }
];
