/**
 * Full-trip rehearsal (project_specs.md "Full-trip rehearsal", owner 2026-12-31): the real 2027 Maroon Masters set-up,
 * copied by READING the live trip on 2026-12-31 (nothing was written to it). No people are in here: who is on which team
 * is kept as places on the roster (0 = the organizer), and the rehearsal puts its own testers in those places.
 * To refresh after the real trip's settings change: full-trip.ts --live --check-setup says what differs.
 */
export const REAL_TRIP = {
  "destination": "Rancho Mirage, CA",
  "startDate": "2027-01-05",
  "endDate": "2027-01-10",
  "players": 12,
  "golfDays": 4,
  "plannedRounds": 8,
  "timeZone": null
} as const;

/** Each round as the real trip has it: day, course, pars, tee. */
export const REAL_ROUNDS: { round: number; day: number; playDate: string; courseName: string; pars: number[]; tee: string | null; rating: number | null; slope: number | null; courseRef: string | null }[] = [
  {"round":1,"day":2,"playDate":"2027-01-06","courseName":"Mission Hills Country Club – Arnold Palmer Course","pars":[4,4,5,3,4,5,3,4,4,4,3,4,4,4,5,4,3,5],"tee":"Gold","rating":72.7,"slope":132,"courseRef":"r9n0er8f"},
  {"round":2,"day":2,"playDate":"2027-01-06","courseName":"Mission Hills CC - Pete Dye Challenge","pars":[4,4,3,5,4,3,4,4,5,4,3,4,4,5,4,5,3,4],"tee":"Gold","rating":null,"slope":null,"courseRef":"maroon:8d216375-78d5-4c7a-aaa2-a70a947c7834"},
  {"round":3,"day":3,"playDate":"2027-01-07","courseName":"Mission Hills CC - Pete Dye Challenge","pars":[4,4,3,5,4,3,4,4,5,4,3,4,4,5,4,5,3,4],"tee":"Gold","rating":null,"slope":null,"courseRef":"maroon:8d216375-78d5-4c7a-aaa2-a70a947c7834"},
  {"round":4,"day":3,"playDate":"2027-01-07","courseName":"Mission Hills Country Club – Arnold Palmer Course","pars":[4,4,5,3,4,5,3,4,4,4,3,4,4,4,5,4,3,5],"tee":"Gold","rating":72.7,"slope":132,"courseRef":"r9n0er8f"},
  {"round":5,"day":4,"playDate":"2027-01-08","courseName":"Westin Mission Hills - Gary Player","pars":[4,4,5,4,3,4,5,3,4,4,5,3,4,4,3,4,5,4],"tee":"Black","rating":73.4,"slope":134,"courseRef":"maroon:57e236da-ec31-4f98-b9a2-3ab37bfc0dab"},
  {"round":6,"day":4,"playDate":"2027-01-08","courseName":"Westin Mission Hills - Pete Dye","pars":[4,4,3,4,5,4,4,3,4,4,3,5,4,4,4,3,4,4],"tee":"Black","rating":72.2,"slope":132,"courseRef":"maroon:ef49613b-6315-403c-8eee-70cf1b4bea9e"},
  {"round":7,"day":5,"playDate":"2027-01-09","courseName":"Mission Hills CC - Pete Dye Challenge","pars":[4,4,3,5,4,3,4,4,5,4,3,4,4,5,4,5,3,4],"tee":"Gold","rating":null,"slope":null,"courseRef":"maroon:8d216375-78d5-4c7a-aaa2-a70a947c7834"},
  {"round":8,"day":5,"playDate":"2027-01-09","courseName":"Mission Hills CC - Dinah Shore Tournament","pars":[4,5,4,4,3,4,4,3,5,4,5,4,4,3,4,4,3,5],"tee":"Gold","rating":75.1,"slope":139,"courseRef":"maroon:19335efb-5461-4adb-b77e-eca1d67a8a67"},
];

/** The trip's saved settings (golf_trip_setup.settings), minus the people-specific keys. */
export const REAL_SETTINGS: Record<string, unknown> = {
  "skinsOn": true,
  "dayCount": 6,
  "teeTimes": {
    "0-0": [
      "07:26",
      "07:34",
      "07:42"
    ],
    "0-1": [
      "12:14",
      "12:22",
      "12:30"
    ],
    "1-0": [
      "07:26",
      "07:34",
      "07:42"
    ],
    "1-1": [
      "12:14",
      "12:22",
      "12:30"
    ],
    "2-0": [
      "07:30",
      "07:40",
      "07:50"
    ],
    "2-1": [
      "12:30",
      "12:40",
      "12:50"
    ],
    "3-0": [
      "07:26",
      "07:34",
      "07:42"
    ],
    "3-1": [
      "13:00",
      "13:10",
      "13:20"
    ]
  },
  "pinRounds": {
    "0-0": false,
    "0-1": false,
    "1-0": false,
    "1-1": false,
    "2-0": false,
    "2-1": false,
    "3-0": false,
    "3-1": false
  },
  "roundTees": {
    "0-0": {
      "tee": "Gold",
      "slope": 132,
      "yards": 6823,
      "rating": 72.7,
      "perHole": false,
      "holeTees": {}
    },
    "0-1": {
      "tee": "Gold",
      "yards": 6975,
      "perHole": false,
      "holeTees": {}
    },
    "1-0": {
      "tee": "Gold",
      "yards": 6975,
      "perHole": false,
      "holeTees": {}
    },
    "1-1": {
      "tee": "Gold",
      "slope": 132,
      "yards": 6823,
      "rating": 72.7,
      "perHole": false,
      "holeTees": {}
    },
    "2-0": {
      "tee": "Black",
      "slope": 134,
      "yards": 7062,
      "rating": 73.4,
      "perHole": false,
      "holeTees": {}
    },
    "2-1": {
      "tee": "Black",
      "slope": 132,
      "yards": 6706,
      "rating": 72.2,
      "perHole": false,
      "holeTees": {}
    },
    "3-0": {
      "tee": "Gold",
      "yards": 6975,
      "perHole": false,
      "holeTees": {}
    },
    "3-1": {
      "tee": "Gold",
      "slope": 139,
      "yards": 7250,
      "rating": 75.1,
      "perHole": false,
      "holeTees": {}
    }
  },
  "teamNames": [
    "Maroon",
    "White"
  ],
  "teamPicks": {
    "0": 1,
    "1": 0,
    "2": 1,
    "3": 0,
    "4": 0,
    "5": 1,
    "6": 0,
    "7": 1,
    "8": 0,
    "9": 0,
    "10": 1,
    "11": 1
  },
  "compRounds": {
    "0-0": true,
    "0-1": true,
    "1-0": true,
    "1-1": true,
    "2-0": true,
    "2-1": true,
    "3-0": true,
    "3-1": true
  },
  "teamColors": [
    "maroon",
    "white"
  ],
  "teamsSaved": true,
  "compFormats": {
    "0-0": {
      "format": "Fourball",
      "nassau": false,
      "players": 12,
      "scoring": "Gross",
      "matchType": "Match Play",
      "pointsPerMatch": 1
    },
    "0-1": {
      "format": "Alternate Shot",
      "nassau": false,
      "players": 2,
      "scoring": "Gross",
      "matchType": "Match Play",
      "pointsPerMatch": 1
    },
    "1-0": {
      "format": "Fourball",
      "nassau": false,
      "players": 2,
      "scoring": "Gross",
      "matchType": "Match Play",
      "pointsPerMatch": 1
    },
    "1-1": {
      "format": "Alternate Shot",
      "nassau": false,
      "players": 2,
      "scoring": "Gross",
      "matchType": "Match Play",
      "pointsPerMatch": 1
    },
    "2-0": {
      "format": "Fourball",
      "nassau": false,
      "players": 12,
      "scoring": "Gross",
      "matchType": "Match Play",
      "pointsPerMatch": 1
    },
    "2-1": {
      "format": "Singles",
      "nassau": false,
      "players": 12,
      "scoring": "Gross",
      "matchType": "Match Play",
      "pointsPerMatch": 1
    },
    "3-0": {
      "format": "Singles",
      "nassau": false,
      "players": 2,
      "scoring": "Gross",
      "matchType": "Match Play",
      "pointsPerMatch": 1
    },
    "3-1": {
      "format": "Singles",
      "nassau": false,
      "players": 3,
      "scoring": "Gross",
      "matchType": "Match Play",
      "pointsPerMatch": 1
    }
  },
  "driveRounds": {
    "0-0": false,
    "0-1": false,
    "1-0": false,
    "1-1": false,
    "2-0": false,
    "2-1": false,
    "3-0": false,
    "3-1": false
  },
  "playerTotal": 12,
  "skinsRounds": {
    "0-0": true,
    "0-1": true,
    "1-0": true,
    "1-1": true,
    "2-0": true,
    "2-1": true,
    "3-0": true,
    "3-1": true
  },
  "arrivalShift": 0,
  "roundsPerDay": {
    "0": 2,
    "1": 2,
    "2": 2,
    "3": 2
  },
  "golfOnArrival": false,
  "matchPerRound": true,
  "pickedCourses": {
    "0-0": {
      "par": null,
      "ref": "r9n0er8f",
      "name": "Mission Hills Country Club – Arnold Palmer Course",
      "place": "Rancho Mirage, CA",
      "settings": {
        "tees": "Gold"
      }
    },
    "0-1": {
      "par": 72,
      "ref": "maroon:8d216375-78d5-4c7a-aaa2-a70a947c7834",
      "name": "Mission Hills CC - Pete Dye Challenge",
      "place": "Rancho Mirage, CA",
      "settings": {
        "tees": "Gold"
      }
    },
    "1-0": {
      "par": 72,
      "ref": "maroon:8d216375-78d5-4c7a-aaa2-a70a947c7834",
      "name": "Mission Hills CC - Pete Dye Challenge",
      "place": "Rancho Mirage, CA",
      "settings": {
        "tees": "Gold"
      }
    },
    "1-1": {
      "par": null,
      "ref": "r9n0er8f",
      "name": "Mission Hills Country Club – Arnold Palmer Course",
      "place": "Rancho Mirage, CA",
      "settings": {
        "tees": "Gold"
      }
    },
    "2-0": {
      "par": 72,
      "ref": "maroon:57e236da-ec31-4f98-b9a2-3ab37bfc0dab",
      "name": "Westin Mission Hills - Gary Player",
      "place": "Rancho Mirage, CA",
      "settings": {
        "tees": "Black"
      }
    },
    "2-1": {
      "par": 70,
      "ref": "maroon:ef49613b-6315-403c-8eee-70cf1b4bea9e",
      "name": "Westin Mission Hills - Pete Dye",
      "place": "Rancho Mirage, CA",
      "settings": {
        "tees": "Black"
      }
    },
    "3-0": {
      "par": 72,
      "ref": "maroon:8d216375-78d5-4c7a-aaa2-a70a947c7834",
      "name": "Mission Hills CC - Pete Dye Challenge",
      "place": "Rancho Mirage, CA",
      "settings": {
        "tees": "Gold"
      }
    },
    "3-1": {
      "par": 72,
      "ref": "maroon:19335efb-5461-4adb-b77e-eca1d67a8a67",
      "name": "Mission Hills CC - Dinah Shore Tournament",
      "place": "Rancho Mirage, CA",
      "settings": {
        "tees": "Gold"
      }
    }
  },
  "teamSelection": "Manual",
  "allRoundsMatch": {
    "date": "",
    "time": "",
    "method": "Match Draft",
    "draftType": "Response"
  },
  "submittedTeams": [
    [
      1,
      3,
      4,
      6,
      8,
      9
    ],
    [
      0,
      2,
      5,
      7,
      10,
      11
    ]
  ],
  "teamTieBreaker": "retain",
  "golfOnDeparture": false,
  "matchSelections": {
    "0-0": {
      "date": "2027-01-05",
      "time": "22:00",
      "method": null,
      "draftType": null
    }
  },
  "roundStartHoles": {
    "0-0": 1,
    "0-1": 1,
    "1-0": 1,
    "1-1": 1,
    "2-0": 1,
    "2-1": 1,
    "3-0": 1,
    "3-1": 1
  },
  "matchSelectionBoxes": [
    {
      "id": "b1",
      "date": "2027-01-05",
      "time": "22:00",
      "method": "Manual",
      "rounds": [
        "0-0",
        "0-1"
      ],
      "draftType": null,
      "firstTeam": 0,
      "responseMinutes": 3,
      "putForwardMinutes": 3
    },
    {
      "id": "b2",
      "date": "2027-01-05",
      "time": "22:00",
      "method": "Manual",
      "rounds": [
        "1-0",
        "1-1"
      ],
      "draftType": null,
      "firstTeam": 0,
      "responseMinutes": 3,
      "putForwardMinutes": 3
    },
    {
      "id": "b3",
      "date": "2027-01-06",
      "time": "21:00",
      "method": "Match Draft",
      "rounds": [
        "2-0",
        "2-1"
      ],
      "draftType": "Response",
      "firstTeam": 0,
      "responseMinutes": 3,
      "putForwardMinutes": 3
    },
    {
      "id": "b4",
      "date": "2027-01-08",
      "time": "21:00",
      "method": "Match Draft",
      "rounds": [
        "3-0",
        "3-1"
      ],
      "draftType": "Response",
      "firstTeam": 0,
      "responseMinutes": 3,
      "putForwardMinutes": 3
    }
  ],
  "localCompetitionType": {
    "team": "2 Teams",
    "individual": "Stroke Play"
  }
};
