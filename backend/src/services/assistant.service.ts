// backend/src/services/assistant.service.ts
import { TrustStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';

const TRUSTED_OFFICIAL_DOMAINS = new Set([
  'kemdikbud.go.id',
  'kemendikdasmen.go.id',
  'kemenkeu.go.id',
  'lpdp.kemenkeu.go.id',
  'kampusmerdeka.kemdikbud.go.id',
  'puspresnas.kemdikbud.go.id',
  'pusatprestasinasional.kemendikdasmen.go.id',
  'belmawa.kemdikbud.go.id',
  'beasiswaunggulan.kemendikdasmen.go.id',
  'kemdiktisaintek.go.id',
  'lldikti8.kemdiktisaintek.go.id',
  'simbelmawa.kemdiktisaintek.go.id',
  'kip-kuliah.kemdiktisaintek.go.id',
  'kip-kuliah.kemdikbud.go.id',
  'ayomagangvokasi.id',
  'mitrasdudi.kemdikbud.go.id',
  'kemnaker.go.id',
  'sps.columbia.edu',
  'columbia.edu',
  'gotocompany.com',
  'careers.go-to.com',
  'djarumbeasiswaplus.org',
  'magentaku.id',
  'telkom.co.id',
  'careers.telkom.co.id',
  'komdigi.go.id',
  'kominfo.go.id',
  'digitalent.kominfo.go.id',
  'bankmandiri.co.id',
  'karir.bca.co.id',
  'careers.tiket.com',
  'tiket.com',
  'careers.shopee.co.id',
  'traveloka.com',
  'bi.go.id',
]);

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  's.id',
  'cutt.ly',
  'rb.gy',
  'is.gd',
  'linktr.ee',
  'goo.gl',
  'shorturl.at',
  'rebrand.ly',
  'tiny.cc',
  'ow.ly',
]);

const DIRECT_CHAT_DOMAINS = new Set([
  'wa.me',
  'api.whatsapp.com',
  'chat.whatsapp.com',
  't.me',
  'telegram.me',
]);

const SCAM_PATTERNS: Array<{ regex: RegExp; reason: string }> = [
  { regex: /\buang\s+jaminan\b/i, reason: 'Meminta uang jaminan dari pelamar.' },
  { regex: /\bdeposit\b/i, reason: 'Meminta setoran/deposit awal.' },
  { regex: /\bfee\s+admin\b|\bbiaya\s+admin(?:istrasi)?\b/i, reason: 'Meminta biaya administrasi.' },
  { regex: /\bnomor\s+rekening\b|\brekening\s+pribadi\b|\btransfer\s+ke\b/i, reason: 'Meminta transfer ke rekening pribadi.' },
  { regex: /\btanpa\s+seleksi\s+langsung\s+diterima\b/i, reason: 'Klaim tidak wajar (tanpa seleksi langsung diterima).' },
  { regex: /\bgaji\s+jutaan\s+tanpa\s+pengalaman\b|\bkerja\s+santai\s+dari\s+rumah\b/i, reason: 'Indikasi clickbait / lowongan tidak realistis.' },
  { regex: /\bbiaya\s+(?:seragam|training|materai|akomodasi)\b/i, reason: 'Meminta biaya seragam/training/materai dari pelamar.' },
  { regex: /\bkomisi\s+per\s+rekrut\b|\bajak\s+teman\s+dapat\s+komisi\b/i, reason: 'Indikasi skema rekrutmen berjenjang (MLM).' },
  { regex: /\bkirim\s+ktp\s+(?:lewat|via)\s+whatsapp\b/i, reason: 'Meminta dokumen sensitif (KTP) melalui WhatsApp.' },
];

const CLOSED_MARKERS = [
  'pendaftaran telah ditutup',
  'lowongan sudah ditutup',
  'recruitment is currently closed',
  'no open positions available',
];

export type LinkVerdict = 'AMAN' | 'PERLU_WASPADA' | 'INDIKASI_SCAM';
export type LocationVerdict = 'TERVERIFIKASI_DI_PETA' | 'ONLINE_PROGRAM' | 'PERLU_KONFIRMASI_ALAMAT';

export interface LinkVerificationResult {
  url: string;
  domain: string;
  verdict: LinkVerdict;
  score: number;
  isHttps: boolean;
  isOfficialDomain: boolean;
  isReachable: boolean | null;
  httpStatus: number | null;
  matchedVerifiedCatalog: boolean;
  reasons: string[];
  recommendation: string;
}

export interface LocationVerificationResult {
  query: string;
  verdict: LocationVerdict;
  matchedDisplayName: string | null;
  latitude: number | null;
  longitude: number | null;
  mapsUrl: string;
  reasons: string[];
}

export interface SuggestedAction {
  label: string;
  type: 'OPEN_GPS' | 'CREATE_REMINDER' | 'OPEN_APPLY' | 'REPORT_FEEDBACK';
  href?: string;
}

function extractDomain(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

function isDomainOfficial(domain: string): boolean {
  if (!domain) return false;
  if (domain.endsWith('.go.id') || domain.endsWith('.ac.id') || domain.endsWith('.edu')) {
    return true;
  }
  for (const trusted of TRUSTED_OFFICIAL_DOMAINS) {
    if (domain === trusted || domain.endsWith(`.${trusted}`)) {
      return true;
    }
  }
  return false;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 6000
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function verifyLinkTrust(
  rawUrl: string,
  contextText = ''
): Promise<LinkVerificationResult> {
  const trimmedUrl = (rawUrl || '').trim();
  const reasons: string[] = [];

  let parsed: URL | null = null;
  try {
    parsed = new URL(trimmedUrl);
  } catch {
    parsed = null;
  }

  if (!parsed || !['http:', 'https:'].includes(parsed.protocol)) {
    return {
      url: trimmedUrl,
      domain: '',
      verdict: 'INDIKASI_SCAM',
      score: 10,
      isHttps: false,
      isOfficialDomain: false,
      isReachable: false,
      httpStatus: null,
      matchedVerifiedCatalog: false,
      reasons: ['Format tautan tidak valid atau bukan HTTP/HTTPS resmi.'],
      recommendation: 'Jangan klik atau masukkan data pribadi pada tautan ini.',
    };
  }

  const domain = extractDomain(trimmedUrl);
  const isHttps = parsed.protocol === 'https:';
  const isOfficialDomain = isDomainOfficial(domain);

  if (parsed.username || parsed.password) {
    reasons.push('Tautan memuat kredensial (@) yang berisiko menyamarkan domain asli.');
  }
  if (SHORTENER_DOMAINS.has(domain)) {
    reasons.push(`Tautan memakai pemendek URL (${domain}) yang menyembunyikan tujuan asli.`);
  }
  if (DIRECT_CHAT_DOMAINS.has(domain)) {
    reasons.push(`Tautan mengarah langsung ke chat pribadi (${domain}), bukan portal rekrutmen resmi.`);
  }

  for (const pat of SCAM_PATTERNS) {
    if (pat.regex.test(contextText)) {
      reasons.push(pat.reason);
    }
  }

  let isReachable: boolean | null = null;
  let httpStatus: number | null = null;
  let pageSnippet = '';

  try {
    const resp = await fetchWithTimeout(
      trimmedUrl,
      {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent': 'KesempatanKitaBot/1.0 (+https://portal-peluang.vercel.app)',
        },
      },
      6000
    );
    httpStatus = resp.status;
    if (resp.status >= 400 && resp.status !== 403 && resp.status !== 405) {
      isReachable = false;
      reasons.push(`Halaman tujuan mengembalikan HTTP ${resp.status} (tautan mati/bermasalah).`);
    } else {
      isReachable = true;
      const contentType = resp.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        const html = await resp.text();
        pageSnippet = html.slice(0, 25000).replace(/<[^>]+>/g, ' ').toLowerCase();
        for (const marker of CLOSED_MARKERS) {
          if (pageSnippet.includes(marker)) {
            reasons.push(`Halaman resmi menampilkan keterangan "${marker}".`);
          }
        }
      }
    }
  } catch {
    isReachable = null;
  }

  const verifiedRecord = await prisma.opportunity
    .findFirst({
      where: {
        trustStatus: TrustStatus.VERIFIED,
        OR: [{ officialApplyUrl: trimmedUrl }, { sourceUrl: trimmedUrl }, { sourceDomain: domain }],
      },
      select: { id: true },
    })
    .catch(() => null);

  const matchedVerifiedCatalog = Boolean(verifiedRecord);

  const hasHardRedFlag =
    Boolean(parsed.username || parsed.password) ||
    SHORTENER_DOMAINS.has(domain) ||
    DIRECT_CHAT_DOMAINS.has(domain) ||
    SCAM_PATTERNS.some((p) => p.regex.test(contextText));

  let verdict: LinkVerdict = 'PERLU_WASPADA';
  let score = 55;

  if (hasHardRedFlag) {
    verdict = 'INDIKASI_SCAM';
    score = 15;
  } else if (isOfficialDomain && isHttps && isReachable !== false) {
    verdict = 'AMAN';
    score = matchedVerifiedCatalog ? 98 : 90;
    if (reasons.length === 0) {
      reasons.push(`Domain resmi (${domain}) terverifikasi dengan koneksi HTTPS aman.`);
    }
  } else {
    if (!isHttps) reasons.push('Tautan belum memakai protokol HTTPS terenkripsi.');
    if (!isOfficialDomain) reasons.push(`Domain "${domain}" belum masuk daftar instansi/perusahaan resmi terverifikasi.`);
  }

  const recommendation =
    verdict === 'AMAN'
      ? 'Link terverifikasi aman. Anda dapat melanjutkan pendaftaran melalui situs resmi penyelenggara.'
      : verdict === 'INDIKASI_SCAM'
        ? 'Terindikasi berisiko scam. Hindari mengirim KTP, data bank, atau transfer uang apa pun.'
        : 'Gunakan kehati-hatian ekstra dan pastikan kembali ke website resmi instansi/perusahaan terkait.';

  return {
    url: trimmedUrl,
    domain,
    verdict,
    score,
    isHttps,
    isOfficialDomain,
    isReachable,
    httpStatus,
    matchedVerifiedCatalog,
    reasons,
    recommendation,
  };
}

export async function verifyOfflineLocation(
  addressOrQuery: string,
  organizer = ''
): Promise<LocationVerificationResult> {
  const cleanQuery = (addressOrQuery || '').trim();
  const combined = [organizer, cleanQuery].filter(Boolean).join(' ').trim();
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(combined || cleanQuery)}`;

  if (!cleanQuery) {
    return {
      query: '',
      verdict: 'PERLU_KONFIRMASI_ALAMAT',
      matchedDisplayName: null,
      latitude: null,
      longitude: null,
      mapsUrl,
      reasons: ['Alamat lokasi tujuan belum diisi untuk diverifikasi.'],
    };
  }

  if (/\b(online|daring|remote|virtual)\b/i.test(cleanQuery) && !/\b(hybrid|jakarta|bandung|surabaya|yogyakarta|sentul)\b/i.test(cleanQuery)) {
    return {
      query: cleanQuery,
      verdict: 'ONLINE_PROGRAM',
      matchedDisplayName: 'Program Online / Daring',
      latitude: null,
      longitude: null,
      mapsUrl,
      reasons: ['Program ini diselenggarakan secara daring (online), tidak memerlukan kedatangan fisik.'],
    };
  }

  const searchQueries = [combined, cleanQuery].filter((q, idx, arr) => q && arr.indexOf(q) === idx);
  for (const q of searchQueries) {
    try {
      const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`;
      const resp = await fetchWithTimeout(
        nominatimUrl,
        {
          headers: {
            'User-Agent': 'KesempatanKitaBot/1.0 (+https://portal-peluang.vercel.app)',
            Accept: 'application/json',
          },
        },
        6000
      );

      if (resp.ok) {
        const items = (await resp.json()) as Array<{
          display_name?: string;
          lat?: string;
          lon?: string;
        }>;
        if (Array.isArray(items) && items.length > 0) {
          const hit = items[0];
          return {
            query: cleanQuery,
            verdict: 'TERVERIFIKASI_DI_PETA',
            matchedDisplayName: hit.display_name || cleanQuery,
            latitude: hit.lat ? Number(hit.lat) : null,
            longitude: hit.lon ? Number(hit.lon) : null,
            mapsUrl,
            reasons: ['Lokasi berhasil ditemukan dan tervalidasi pada peta publik OpenStreetMap.'],
          };
        }
      }
    } catch {
      // Lanjut fallback jika nominatim timeout
    }
  }

  return {
    query: cleanQuery,
    verdict: 'PERLU_KONFIRMASI_ALAMAT',
    matchedDisplayName: null,
    latitude: null,
    longitude: null,
    mapsUrl,
    reasons: [
      'Alamat spesifik belum terdeteksi otomatis di peta. Pastikan nama gedung/cabang resmi pada situs penyelenggara sebelum berangkat.',
    ],
  };
}

function extractUrlsFromText(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s"'<>]+/gi);
  return matches ? Array.from(new Set(matches)) : [];
}

async function polishReplyWithGemini(
  promptContext: string,
  fallbackReply: string
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fallbackReply;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const resp = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Kamu adalah Asisten Keamanan KesempatanKita (portal peluang pelajar & mahasiswa Indonesia). Jawab singkat, jelas, ramah, dalam bahasa Indonesia. JANGAN pernah mengarang fakta di luar hasil verifikasi berikut:\n\n${promptContext}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 350,
          },
        }),
      },
      6000
    );

    if (!resp.ok) return fallbackReply;
    const json = (await resp.json()) as any;
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof text === 'string' && text.trim() ? text.trim() : fallbackReply;
  } catch {
    return fallbackReply;
  }
}

export async function generateAssistantReply(params: {
  message: string;
  opportunityId?: string;
  url?: string;
  location?: string;
  userId?: string;
}) {
  const userMessage = (params.message || '').trim();
  const urlsInText = extractUrlsFromText(userMessage);
  const targetUrl = (params.url || urlsInText[0] || '').trim();

  let opportunity: {
    id: string;
    title: string;
    slug: string;
    organizer: string;
    location: string;
    officialApplyUrl: string | null;
    sourceUrl: string;
    trustStatus: TrustStatus;
    deadline: Date;
    requirements: unknown;
  } | null = null;

  if (params.opportunityId) {
    opportunity = await prisma.opportunity
      .findUnique({
        where: { id: params.opportunityId },
        select: {
          id: true,
          title: true,
          slug: true,
          organizer: true,
          location: true,
          officialApplyUrl: true,
          sourceUrl: true,
          trustStatus: true,
          deadline: true,
          requirements: true,
        },
      })
      .catch(() => null);
  }

  const wantsLinkCheck =
    Boolean(targetUrl) ||
    /\b(scam|penipuan|aman|valid|link|tautan|asli|palsu|resmi|cek)\b/i.test(userMessage);
  const wantsLocationCheck =
    Boolean(params.location) ||
    /\b(lokasi|alamat|hoax|kantor|gedung|tempat|offline|rute|berangkat|maps)\b/i.test(userMessage);

  const effectiveUrl = targetUrl || opportunity?.officialApplyUrl || opportunity?.sourceUrl || '';
  const effectiveLocation = (params.location || opportunity?.location || '').trim();

  const [linkCheck, locationCheck] = await Promise.all([
    wantsLinkCheck && effectiveUrl ? verifyLinkTrust(effectiveUrl, userMessage) : Promise.resolve(null),
    wantsLocationCheck && effectiveLocation
      ? verifyOfflineLocation(effectiveLocation, opportunity?.organizer || '')
      : Promise.resolve(null),
  ]);

  const replyParts: string[] = [];
  const suggestedActions: SuggestedAction[] = [];

  if (linkCheck) {
    const label =
      linkCheck.verdict === 'AMAN'
        ? 'AMAN & TERVERIFIKASI'
        : linkCheck.verdict === 'INDIKASI_SCAM'
          ? 'PERINGATAN: INDIKASI SCAM'
          : 'PERLU WASPADA';
    replyParts.push(
      `Status Link (${linkCheck.domain || 'URL'}): ${label} (Skor ${linkCheck.score}/100).\n- ${linkCheck.reasons.join('\n- ')}\nSaran: ${linkCheck.recommendation}`
    );

    if (linkCheck.verdict === 'AMAN') {
      suggestedActions.push({
        label: 'Buka Situs Resmi',
        type: 'OPEN_APPLY',
        href: linkCheck.url,
      });
    } else if (linkCheck.verdict === 'INDIKASI_SCAM') {
      suggestedActions.push({
        label: 'Laporkan ke Admin',
        type: 'REPORT_FEEDBACK',
      });
    }
  }

  if (locationCheck) {
    const locLabel =
      locationCheck.verdict === 'TERVERIFIKASI_DI_PETA'
        ? 'TERVERIFIKASI DI PETA'
        : locationCheck.verdict === 'ONLINE_PROGRAM'
          ? 'PROGRAM ONLINE / DARING'
          : 'PERLU KONFIRMASI ALAMAT';
    replyParts.push(
      `Status Lokasi (${locationCheck.query}): ${locLabel}.\n${
        locationCheck.matchedDisplayName ? `Titik Peta: ${locationCheck.matchedDisplayName}\n` : ''
      }- ${locationCheck.reasons.join('\n- ')}`
    );
    suggestedActions.push({
      label: 'Lihat Rute di Google Maps',
      type: 'OPEN_GPS',
      href: locationCheck.mapsUrl,
    });
  }

  if (replyParts.length === 0) {
    replyParts.push(
      'Saya dapat membantu memeriksa keamanan link pendaftaran (anti-scam), memvalidasi lokasi offline agar bebas hoax, atau mengecek teks broadcast lowongan. Tempelkan link atau alamat yang ingin dicek!'
    );
  }

  const fallbackReply = replyParts.join('\n\n');
  const reply = await polishReplyWithGemini(
    `Pertanyaan user: "${userMessage}"\n\nFakta verifikasi sistem:\n${fallbackReply}`,
    fallbackReply
  );

  return {
    reply,
    linkCheck,
    locationCheck,
    suggestedActions,
  };
}
