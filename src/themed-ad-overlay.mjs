// Viewer-only overlay. Historical ad files stay on their archive hosts. Never
// add these pools to v2/v3 snapshots: older clients treat every bumper pool as
// eligible on the mixed channel.
import {validateCatalog,bumperPool} from './domain.mjs';

export const THEMED_AD_POOLS = [
  {
    "id": "vintage-prime-time-bumps",
    "title": "Vintage prime-time commercials",
    "channel": "seventies",
    "imdbUrl": null,
    "episodes": [
      {
        "id": "ad-8dc32ab0bd748d41399e",
        "title": "Big Red Gum Commercial 1988",
        "season": 0,
        "number": 1,
        "durationSeconds": 30.16,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-8dc32ab0bd748d41399e",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/big-red-gum-commercial-1988/Big%20Red%20Gum%20Commercial%201988.mp4"
          }
        ]
      },
      {
        "id": "ad-4d8a4488b59df244575c",
        "title": "1987 Carefree Gum Commercial",
        "season": 0,
        "number": 2,
        "durationSeconds": 14.9,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-4d8a4488b59df244575c",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1987-carefree-gum-commercial/1987%20Carefree%20Gum%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-9aa6b1fd225a17bb7837",
        "title": "Carefree Sugarless Gum with Dena Dietrich (1976)",
        "season": 0,
        "number": 3,
        "durationSeconds": 30.12,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-9aa6b1fd225a17bb7837",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/CareFreeSugarlessGumWithDenaDietrich/Care%20Free%20Sugarless%20Gum%20with%20Dena%20Dietrich.mp4"
          }
        ]
      },
      {
        "id": "ad-74e88ba75f5bb75cecb7",
        "title": "1987 Pepsi Diner I Mean A Pepsi TV Commercial",
        "season": 0,
        "number": 4,
        "durationSeconds": 30.19,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-74e88ba75f5bb75cecb7",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1987-pepsi-diner-i-mean-a-pepsi-tv-commercial/1987%20Pepsi%20_Diner%20-%20I%20mean%20a%20Pepsi_TV%20Commercial.mp4"
          }
        ]
      },
      {
        "id": "ad-a8f39b279fda913741f1",
        "title": "1988 Kodak 35mm Cameras For The Best Pictures Of Your Lives TV Commercial",
        "season": 0,
        "number": 5,
        "durationSeconds": 15.65,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-a8f39b279fda913741f1",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1988-kodak-35mm-cameras-for-the-best-pictures-of-your-lives-tv-commercial/1988%20Kodak%2035mm%20Cameras%20For%20the%20best%20pictures%20of%20your%20lives%20TV%20Commercial.mp4"
          }
        ]
      },
      {
        "id": "ad-4ee2ae21b8a3c810b842",
        "title": "Kodak Instamatic Movie Camera with Dick Van Dyke (1971)",
        "season": 0,
        "number": 6,
        "durationSeconds": 59.99,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-4ee2ae21b8a3c810b842",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1971KodakInstamaticMovieCameraWithDickVanDyke/1971%20Kodak%20Instamatic%20Movie%20Camera%20with%20Dick%20Van%20Dyke.mp4"
          }
        ]
      },
      {
        "id": "ad-cb88c259c82cc48ec15c",
        "title": "Polaroid Pronto Camera Commercial ( Alan Alda, 1976)",
        "season": 0,
        "number": 7,
        "durationSeconds": 34.46,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-cb88c259c82cc48ec15c",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/polaroid-pronto-camera-commercial-alan-alda-1976/Polaroid%20Pronto%20Camera%20Commercial%20%28Alan%20Alda%2C%201976%29.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-97a9dcee792583db1c2d",
        "title": "1985 AT&T Telephones \"First Class Phones\" TV Commercial",
        "season": 0,
        "number": 8,
        "durationSeconds": 30.65,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-97a9dcee792583db1c2d",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1985-at-t-telephones-first-class-phones-tv-commercial/1985%20AT%26T%20Telephones%20%22First%20class%20Phones%22%20TV%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-716cc06e4de2d2cdc48f",
        "title": "Coca-Cola — Coke Adds Life (1977)",
        "season": 0,
        "number": 9,
        "durationSeconds": 30.36,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-716cc06e4de2d2cdc48f",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1977CocaColaCokeAddsLife/1977%20Coca-Cola%20%28Coke%20Adds%20Life%29.mp4"
          }
        ]
      },
      {
        "id": "ad-884eb6d0b1b1ccaba0cc",
        "title": "1987 Gatorade Baseball Commercial",
        "season": 0,
        "number": 10,
        "durationSeconds": 30.27,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-884eb6d0b1b1ccaba0cc",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1987-gatorade-baseball-commercial/1987%20Gatorade%20Baseball%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-3277728eade89419518f",
        "title": "Maxwell House A. D. C. Coffee Commercial ( 1976)",
        "season": 0,
        "number": 11,
        "durationSeconds": 34.02,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-3277728eade89419518f",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/maxwell-house-a.-d.-c.-coffee-commercial-1976/Maxwell%20House%20A.D.C.%20Coffee%20Commercial%20%281976%29.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-9e5275f123f7b2c67f6a",
        "title": "1984 AT&T Long Distance How Much Will It Cost Fred To Call Them? TV Commercial",
        "season": 0,
        "number": 12,
        "durationSeconds": 31.0,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-9e5275f123f7b2c67f6a",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1984-at-t-long-distance-how-much-will-it-cost-fred-to-call-them-tv-commercial/1984%20AT%26T%20Long%20Distance%20How%20much%20will%20it%20cost%20Fred%20to%20call%20them%3F%20TV%20Commercial.mp4"
          }
        ]
      },
      {
        "id": "ad-e0fcda615789fa44b280",
        "title": "1977 Big Red gum commercial",
        "season": 0,
        "number": 13,
        "durationSeconds": 30.18,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-e0fcda615789fa44b280",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/youtube-OYaztZSNqFE/OYaztZSNqFE.mp4"
          }
        ]
      },
      {
        "id": "ad-8d8f57b4683173e02691",
        "title": "1986 Kodak Superlife Batteries Outlasts The Copper Top TV Commercial",
        "season": 0,
        "number": 14,
        "durationSeconds": 30.44,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-8d8f57b4683173e02691",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1986-kodak-superlife-batteries-outlasts-the-copper-top-tv-commercial/1986%20Kodak%20Superlife%20Batteries%20_Outlasts%20the%20copper%20top_%20TV%20Commercial.mp4"
          }
        ]
      }
    ]
  },
  {
    "id": "vintage-auto-bumps",
    "title": "Vintage automotive commercials",
    "channel": "action",
    "imdbUrl": null,
    "episodes": [
      {
        "id": "ad-869dd26b8908e9f84ab2",
        "title": "1988 Pontiac Le Mans Car Commercial",
        "season": 0,
        "number": 1,
        "durationSeconds": 29.9,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-869dd26b8908e9f84ab2",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1988-pontiac-le-mans-car-commercial/1988%20Pontiac%20LeMans%20Car%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-374438c7a513e54bdfe2",
        "title": "1988 Pontiac Commercial",
        "season": 0,
        "number": 2,
        "durationSeconds": 30.23,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-374438c7a513e54bdfe2",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1988-pontiac-commercial/1988%20Pontiac%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-5d7dd96de108fcbdfd47",
        "title": "1987 1988 Pontiac Grand Prix Pontiac Pacesetters Commercial",
        "season": 0,
        "number": 3,
        "durationSeconds": 29.83,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-5d7dd96de108fcbdfd47",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1987-1988-pontiac-grand-prix-pontiac-pacesetters-commercial/1987%201988%20Pontiac%20Grand%20Prix%20-%20Pontiac%20Pacesetters%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-664d34b8fd50085bf51a",
        "title": "1978 Pontiac commercial",
        "season": 0,
        "number": 4,
        "durationSeconds": 30.5,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-664d34b8fd50085bf51a",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/youtube-8epD9cCSbN0/8epD9cCSbN0.mp4"
          }
        ]
      },
      {
        "id": "ad-47247f55f27b5787bf4e",
        "title": "1987 Chevrolet Performance Week Commercial",
        "season": 0,
        "number": 5,
        "durationSeconds": 30.0,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-47247f55f27b5787bf4e",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1987-chevrolet-performance-week-commercial/1987%20Chevrolet%20Performance%20Week%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-fb4935c3f1e863173024",
        "title": "1986 Monroe County Chevy Dealers Chevrolet Caprice Ride In Comfort Rochester Local TV Commercial",
        "season": 0,
        "number": 6,
        "durationSeconds": 30.02,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-fb4935c3f1e863173024",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1986-monroe-county-chevy-dealers-chevrolet-caprice-ride-in-comfort-rochester-local-tv-commercial/1986%20Monroe%20County%20Chevy%20Dealers%20_Chevrolet%20Caprice%20-%20Ride%20in%20comfort_%20Rochester%20Local%20TV%20Commercial.mp4"
          }
        ]
      },
      {
        "id": "ad-42392425b4599c780da5",
        "title": "Chevrolet Nova — Futuristic Auction (1987)",
        "season": 0,
        "number": 7,
        "durationSeconds": 30.46,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-42392425b4599c780da5",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/ChevroletNovaFutureAdvert/Chevrolet%20Nova%20%27Future%27%20Advert.mp4"
          }
        ]
      },
      {
        "id": "ad-8aebfcfea527e27cdd3b",
        "title": "Worthington Ford Lease Purchase Plan Commercial ABC/KOMO 4 1984-12-28",
        "season": 0,
        "number": 8,
        "durationSeconds": 30.42,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-8aebfcfea527e27cdd3b",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/SEA-B03_455858-456770/455858_Worthington-Ford-Lease-Purchase-Plan-Commercial-ABC-KOMO-4_1984-12-28.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-01b52b66e4f821637b74",
        "title": "1989 Chevrolet Corsica & Beretta Big Savings TV Commercial",
        "season": 0,
        "number": 9,
        "durationSeconds": 30.33,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-01b52b66e4f821637b74",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1989-chevrolet-corsica-beretta-big-savings-tv-commercial/1989%20Chevrolet%20Corsica%20%26%20Beretta%20Big%20savings%20TV%20Commercial.ia.mp4"
          }
        ]
      }
    ]
  },
  {
    "id": "vintage-beer-bumps",
    "title": "Vintage beer commercials (archival)",
    "channel": "seventies",
    "imdbUrl": null,
    "episodes": [
      {
        "id": "ad-66a52994771b3aa4d5c3",
        "title": "Budweiser (1970s, Duke AdViews)",
        "season": 0,
        "number": 1,
        "durationSeconds": 59.76,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-66a52994771b3aa4d5c3",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/dmbb44419/dmbb44419_512kb.mp4"
          }
        ]
      },
      {
        "id": "ad-9cf61fbc761b1926f603",
        "title": "Budweiser & Bud Light (1989, Duke AdViews, 00302)",
        "season": 0,
        "number": 2,
        "durationSeconds": 30.7,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-9cf61fbc761b1926f603",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/dmbbvt00302/dmbbvt00302_512kb.mp4"
          }
        ]
      },
      {
        "id": "ad-951224b9c26f31a9719e",
        "title": "Budweiser & Bud Light (1989, Duke AdViews, 00307)",
        "season": 0,
        "number": 3,
        "durationSeconds": 30.8,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-951224b9c26f31a9719e",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/dmbbvt00307/dmbbvt00307_512kb.mp4"
          }
        ]
      },
      {
        "id": "ad-f7a449a23b22955cf4dd",
        "title": "Miller Lite Commercial 1985",
        "season": 0,
        "number": 4,
        "durationSeconds": 32.36,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-f7a449a23b22955cf4dd",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/miller-lite-1985/Miller%20Lite%201985.mp4"
          }
        ]
      },
      {
        "id": "ad-f4bb63e773ed0afaa0ca",
        "title": "Meister Bräu Beer - Cold War (1985) TV Commercial",
        "season": 0,
        "number": 5,
        "durationSeconds": 30.23,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-f4bb63e773ed0afaa0ca",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/meister-brau-beer-1985-tv-commercial/Meister%20Brau%20Beer%20%281985%29%20TV%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-95e4d9e5a5c5a943923c",
        "title": "1989 Budweiser Commercial",
        "season": 0,
        "number": 6,
        "durationSeconds": 30.37,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-95e4d9e5a5c5a943923c",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1989-budweiser-commercial/1989%20Budweiser%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-5859a54b15d2417025a3",
        "title": "1987 Miller High Life Commercial",
        "season": 0,
        "number": 7,
        "durationSeconds": 29.62,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-5859a54b15d2417025a3",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1987-miller-high-life-commercial/1987%20Miller%20High%20Life%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-49f92587285cffe8c71c",
        "title": "1987 Stroh's Beer Commercial",
        "season": 0,
        "number": 8,
        "durationSeconds": 30.3,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-49f92587285cffe8c71c",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1987-strohs-beer-commercial/1987%20Stroh%27s%20Beer%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-2e18b080a8630e43c284",
        "title": "Coors Light — Silver Bullet (1987)",
        "season": 0,
        "number": 9,
        "durationSeconds": 29.97,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-2e18b080a8630e43c284",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/1987-cocos-light-silver-bullet-beer-commercial/1987%20Cocos%20Light%20%28Silver%20Bullet%29%20Beer%20Commercial.ia.mp4"
          }
        ]
      },
      {
        "id": "ad-18916f1d7cfc3e3964aa",
        "title": "1979 BLATZ LIGHT BEER COMMERCIAL  TASTE TEST VS. MILLER LITE  XD45054a",
        "season": 0,
        "number": 10,
        "durationSeconds": 42.74,
        "group": "",
        "kind": "bumper",
        "sources": [
          {
            "id": "src-ad-18916f1d7cfc3e3964aa",
            "provider": "archive",
            "availability": "verified",
            "url": "https://archive.org/download/xd-45054a-blatz-americas-great-light-beer-commercial-vwr/XD45054a%2BBlatz%2BAmericas%2BGreat%2BLight%2BBeer%2BCommercial_vwr.mp4"
          }
        ]
      }
    ]
  }
];

export function addThemedAdOverlay(catalog,{pool=bumperPool}={}) {
  // A cached old domain module cannot safely route the new ads. Fail closed.
  if(!pool({shows:THEMED_AD_POOLS},[{id:'routing-check',channel:'action'}]).some(e=>e.show.id==='vintage-auto-bumps'))return catalog;
  const existing=new Set(catalog.shows.map(s=>s.id));
  // Do not override a master collection or duplicate a shared source.
  if(THEMED_AD_POOLS.every(s=>existing.has(s.id)))return catalog;
  if(THEMED_AD_POOLS.some(s=>existing.has(s.id)))return catalog;
  const urls=new Set(catalog.shows.flatMap(s=>s.episodes.flatMap(e=>e.sources.map(src=>src.url))));
  const additions=structuredClone(THEMED_AD_POOLS).map(s=>({...s,episodes:s.episodes.filter(e=>!e.sources.some(src=>urls.has(src.url)))}));
  return validateCatalog({...catalog,shows:[...catalog.shows,...additions]});
}
