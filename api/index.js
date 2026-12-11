import axios from "axios";

const REGION_MAP = {
  ID: { name: "Indonesia", flag: "🇮🇩" },
  MY: { name: "Malaysia", flag: "🇲🇾" },
  SG: { name: "Singapura", flag: "🇸🇬" },
  PH: { name: "Filipina", flag: "🇵🇭" },
  TH: { name: "Thailand", flag: "🇹🇭" },
  VN: { name: "Vietnam", flag: "🇻🇳" },
  MM: { name: "Myanmar", flag: "🇲🇲" },
  KH: { name: "Kamboja", flag: "🇰🇭" },
  LA: { name: "Laos", flag: "🇱🇦" },
  BN: { name: "Brunei Darussalam", flag: "🇧🇳" },
  TL: { name: "Timor Leste", flag: "🇹🇱" },
  BR: { name: "Brasil", flag: "🇧🇷" },
  US: { name: "Amerika Serikat", flag: "🇺🇸" },
  RU: { name: "Rusia", flag: "🇷🇺" },
  TR: { name: "Turki", flag: "🇹🇷" },
  JP: { name: "Jepang", flag: "🇯🇵" },
  KR: { name: "Korea Selatan", flag: "🇰🇷" },
  CN: { name: "Tiongkok", flag: "🇨🇳" },
  TW: { name: "Taiwan", flag: "🇹🇼" },
  HK: { name: "Hong Kong", flag: "🇭🇰" },
  IN: { name: "India", flag: "🇮🇳" },
  AU: { name: "Australia", flag: "🇦🇺" },
  GB: { name: "Inggris", flag: "🇬🇧" },
  DE: { name: "Jerman", flag: "🇩🇪" },
  FR: { name: "Prancis", flag: "🇫🇷" },
  ES: { name: "Spanyol", flag: "🇪🇸" },
  IT: { name: "Italia", flag: "🇮🇹" },
  NL: { name: "Belanda", flag: "🇳🇱" },
  CA: { name: "Kanada", flag: "🇨🇦" },
  MX: { name: "Meksiko", flag: "🇲🇽" },
  AR: { name: "Argentina", flag: "🇦🇷" },
  PE: { name: "Peru", flag: "🇵🇪" },
  CO: { name: "Kolombia", flag: "🇨🇴" },
  SA: { name: "Arab Saudi", flag: "🇸🇦" },
  AE: { name: "Uni Emirat Arab", flag: "🇦🇪" },
  EG: { name: "Mesir", flag: "🇪🇬" },
  KZ: { name: "Kazakhstan", flag: "🇰🇿" },
  UA: { name: "Ukraina", flag: "🇺🇦" },
  PL: { name: "Polandia", flag: "🇵🇱" },
  PK: { name: "Pakistan", flag: "🇵🇰" },
  BD: { name: "Bangladesh", flag: "🇧🇩" },
  NP: { name: "Nepal", flag: "🇳🇵" },
  MN: { name: "Mongolia", flag: "🇲🇳" },
};

function codeToFlag(code) {
  if (!code || code.length !== 2) return "🌐";
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return "🌐";
  return String.fromCodePoint(...[...upper].map((c) => 127397 + c.charCodeAt(0)));
}

function resolveRegion(rawCountry) {
  const code = String(rawCountry || "").trim().toUpperCase();
  if (!code || code === "UNKNOWN") {
    return { country: "UNKNOWN", regionName: "Tidak Diketahui", flag: "🌐" };
  }
  if (REGION_MAP[code]) {
    return { country: code, regionName: REGION_MAP[code].name, flag: REGION_MAP[code].flag };
  }
  let regionName = code;
  try {
    const dn = new Intl.DisplayNames(["id"], { type: "region" });
    regionName = dn.of(code) || code;
  } catch (_) {}
  return { country: code, regionName, flag: codeToFlag(code) };
}

async function queryPrimary(userId, zoneId) {
  const { data } = await axios.post(
    "https://gopay.co.id/games/v1/order/user-account",
    {
      code: "MOBILE_LEGENDS",
      data: { userId, zoneId },
    },
    {
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "application/json, text/plain, */*",
        Origin: "https://gopay.co.id",
        Referer: "https://gopay.co.id/",
      },
      timeout: 12000,
    }
  );

  if (data?.message === "Success" && data?.data?.username) {
    return {
      nickname: data.data.username,
      countryOrigin: data.data.countryOrigin || "UNKNOWN",
    };
  }
  return null;
}

async function queryFallbackSosigame(userId, zoneId) {
  const endpoints = [
    {
      url: "https://sosigame.com/api/cek-id-ml",
      body: { userId, zoneId, user_id: userId, zone_id: zoneId },
      origin: "https://sosigame.com",
      referer: "https://sosigame.com/cek-id-ml",
    },
    {
      url: "https://rajaitem.com/api/v1/region",
      body: { userId, zoneId, player_id: userId, server_id: zoneId },
      origin: "https://rajaitem.com",
      referer: "https://rajaitem.com/region",
    },
  ];

  for (const ep of endpoints) {
    try {
      const { data } = await axios.post(ep.url, ep.body, {
        headers: {
          "Content-Type": "application/json",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept: "application/json, text/plain, */*",
          Origin: ep.origin,
          Referer: ep.referer,
        },
        timeout: 8000,
      });

      const nick =
        data?.data?.username ||
        data?.data?.nickname ||
        data?.username ||
        data?.nickname ||
        data?.name;
      const region =
        data?.data?.countryOrigin ||
        data?.data?.region ||
        data?.data?.country ||
        data?.region ||
        data?.country;

      if (nick) {
        return {
          nickname: String(nick),
          countryOrigin: region || "UNKNOWN",
        };
      }
    } catch (_) {
      // Lanjut ke sumber berikutnya
    }
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  const userId = String(req.body?.userId ?? "").replace(/\D/g, "").trim();
  const zoneId = String(req.body?.zoneId ?? "").replace(/\D/g, "").trim();

  if (!userId || !zoneId) {
    return res.status(400).json({
      success: false,
      message: "User ID dan Server (Zone ID) wajib diisi",
    });
  }

  try {
    let found = null;
    try {
      found = await queryPrimary(userId, zoneId);
    } catch (_) {
      found = null;
    }

    if (!found) {
      found = await queryFallbackSosigame(userId, zoneId);
    }

    if (!found) {
      return res.status(400).json({
        success: false,
        message: "ID / Server tidak ditemukan atau tidak valid",
      });
    }

    const regionInfo = resolveRegion(found.countryOrigin);

    return res.status(200).json({
      success: true,
      data: {
        nickname: found.nickname,
        country: regionInfo.country,
        regionName: regionInfo.regionName,
        flag: regionInfo.flag,
        isIndonesia: regionInfo.country === "ID",
        userId,
        zoneId,
      },
    });
  } catch (_) {
    return res.status(400).json({
      success: false,
      message: "ID / Server tidak ditemukan atau server sedang sibuk.",
    });
  }
}
