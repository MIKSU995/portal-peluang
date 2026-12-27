// backend/src/controllers/opportunities.controller.ts
import crypto from 'crypto';
import { Request, Response } from 'express';
import {
  PrismaClient,
  OpportunityCategory,
  OpportunityStatus,
  TrustStatus,
  EducationLevel,
} from '@prisma/client';
import slugify from 'slugify';

const prisma = new PrismaClient();

const VALID_CATEGORIES = new Set<string>(['MAGANG', 'BEASISWA', 'LOMBA', 'KOMPETISI', 'MBKM']);
const VALID_STATUSES = new Set<string>(['ACTIVE', 'EXPIRED', 'ARCHIVED']);
const VALID_TRUST_STATUSES = new Set<string>(['VERIFIED', 'PENDING_REVIEW', 'FLAGGED_FISHY']);
const VALID_EDUCATION_LEVELS = new Set<string>(['ALL', 'SMA', 'SMK', 'KULIAH']);

function generateContentHash(title: string, organizer: string): string {
  const normalized = `${title.trim().toLowerCase()}|${organizer.trim().toLowerCase()}`;
  return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function extractDomain(rawUrl: string): string {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host.startsWith('www.') ? host.slice(4) : host;
  } catch {
    return '';
  }
}

function normalizeTargetEducation(raw: unknown): string {
  if (!raw) return 'ALL';
  const parts = String(raw)
    .toUpperCase()
    .split(',')
    .map((s) => s.trim())
    .filter((s) => VALID_EDUCATION_LEVELS.has(s));

  if (parts.length === 0 || parts.includes('ALL')) return 'ALL';
  return Array.from(new Set(parts)).join(',');
}

// GET /api/v1/opportunities (Publik: Pencarian, Filter, & Pagination)
export const getOpportunities = async (req: Request, res: Response) => {
  try {
    const page = Math.max(parseInt(req.query.page as string, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit as string, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const { search, category, status, majorId, level, trustStatus, sort, includeExpired } =
      req.query;

    const where: any = {};
    const andConditions: any[] = [];

    if (category && category !== 'Semua') {
      const catKey = String(category).toUpperCase();
      if (VALID_CATEGORIES.has(catKey)) {
        where.category = catKey as OpportunityCategory;
      }
    }

    if (status && VALID_STATUSES.has(String(status).toUpperCase())) {
      where.status = String(status).toUpperCase() as OpportunityStatus;
    } else {
      where.status = OpportunityStatus.ACTIVE;
    }

    if (includeExpired !== 'true') {
      where.deadline = { gte: new Date() };
    }

    // Feed publik tidak pernah menampilkan peluang FLAGGED_FISHY
    if (trustStatus && ['VERIFIED', 'PENDING_REVIEW'].includes(String(trustStatus).toUpperCase())) {
      where.trustStatus = String(trustStatus).toUpperCase() as TrustStatus;
    } else {
      where.trustStatus = { not: TrustStatus.FLAGGED_FISHY };
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      andConditions.push({
        OR: [
          { title: { contains: q } },
          { organizer: { contains: q } },
          { description: { contains: q } },
        ],
      });
    }

    if (level && level !== 'ALL' && level !== 'Semua') {
      const levelKey = String(level).toUpperCase();
      if (['SMA', 'SMK', 'KULIAH'].includes(levelKey)) {
        andConditions.push({
          OR: [{ targetEducation: 'ALL' }, { targetEducation: { contains: levelKey } }],
        });
      }
    }

    if (majorId) {
      where.majors = {
        some: { majorId: String(majorId) },
      };
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    let orderBy: any = { deadline: 'asc' };
    if (sort === 'deadline_desc') orderBy = { deadline: 'desc' };
    else if (sort === 'newest') orderBy = { createdAt: 'desc' };
    else if (sort === 'popular') orderBy = { viewsCount: 'desc' };

    const [opportunities, total] = await Promise.all([
      prisma.opportunity.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          majors: {
            include: { major: true },
          },
        },
      }),
      prisma.opportunity.count({ where }),
    ]);

    return res.status(200).json({
      status: 'success',
      data: opportunities,
      meta: {
        page,
        limit,
        totalItems: total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('getOpportunities error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil data peluang' });
  }
};

// GET /api/v1/opportunities/majors?level=SMA|SMK|KULIAH
export const getMajors = async (req: Request, res: Response) => {
  try {
    const rawLevel = req.query.level ? String(req.query.level).toUpperCase() : '';
    const where: any = {};

    if (rawLevel && VALID_EDUCATION_LEVELS.has(rawLevel)) {
      where.level =
        rawLevel === 'ALL'
          ? EducationLevel.ALL
          : { in: [rawLevel as EducationLevel, EducationLevel.ALL] };
    }

    const majors = await prisma.major.findMany({
      where,
      orderBy: [{ level: 'asc' }, { name: 'asc' }],
    });

    return res.status(200).json({ status: 'success', data: majors });
  } catch (error) {
    console.error('getMajors error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil daftar jurusan' });
  }
};

// GET /api/v1/opportunities/recommended?majorId=...&level=...
export const getRecommended = async (req: Request, res: Response) => {
  try {
    const majorId = req.query.majorId as string | undefined;
    const rawLevel = req.query.level ? String(req.query.level).toUpperCase() : '';

    const where: any = {
      status: OpportunityStatus.ACTIVE,
      deadline: { gte: new Date() },
      trustStatus: { not: TrustStatus.FLAGGED_FISHY },
    };

    if (majorId) {
      where.majors = { some: { majorId } };
    }

    if (rawLevel && ['SMA', 'SMK', 'KULIAH'].includes(rawLevel)) {
      where.AND = [
        {
          OR: [{ targetEducation: 'ALL' }, { targetEducation: { contains: rawLevel } }],
        },
      ];
    }

    const recommended = await prisma.opportunity.findMany({
      where,
      take: 6,
      orderBy: [{ isVerified: 'desc' }, { viewsCount: 'desc' }],
      include: {
        majors: { include: { major: true } },
      },
    });

    return res.status(200).json({ status: 'success', data: recommended });
  } catch (error) {
    console.error('getRecommended error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil rekomendasi' });
  }
};

// GET /api/v1/opportunities/admin/list (Admin Only: semua status & trustStatus)
export const getAdminOpportunities = async (req: Request, res: Response) => {
  try {
    const page = Math.max(parseInt(req.query.page as string, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit as string, 10) || 50, 1), 100);
    const skip = (page - 1) * limit;

    const { search, status, trustStatus, level, category } = req.query;
    const where: any = {};
    const andConditions: any[] = [];

    if (status && VALID_STATUSES.has(String(status).toUpperCase())) {
      where.status = String(status).toUpperCase() as OpportunityStatus;
    }

    if (trustStatus && VALID_TRUST_STATUSES.has(String(trustStatus).toUpperCase())) {
      where.trustStatus = String(trustStatus).toUpperCase() as TrustStatus;
    }

    if (category && VALID_CATEGORIES.has(String(category).toUpperCase())) {
      where.category = String(category).toUpperCase() as OpportunityCategory;
    }

    if (level && ['SMA', 'SMK', 'KULIAH'].includes(String(level).toUpperCase())) {
      const levelKey = String(level).toUpperCase();
      andConditions.push({
        OR: [{ targetEducation: 'ALL' }, { targetEducation: { contains: levelKey } }],
      });
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      andConditions.push({
        OR: [
          { title: { contains: q } },
          { organizer: { contains: q } },
          { sourceDomain: { contains: q } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    const [items, total, trustCounts] = await Promise.all([
      prisma.opportunity.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }],
        include: {
          majors: { include: { major: true } },
        },
      }),
      prisma.opportunity.count({ where }),
      prisma.opportunity.groupBy({
        by: ['trustStatus'],
        _count: { _all: true },
      }),
    ]);

    const summary = {
      VERIFIED: 0,
      PENDING_REVIEW: 0,
      FLAGGED_FISHY: 0,
    };
    for (const row of trustCounts) {
      summary[row.trustStatus] = row._count._all;
    }

    return res.status(200).json({
      status: 'success',
      data: items,
      meta: {
        page,
        limit,
        totalItems: total,
        totalPages: Math.ceil(total / limit),
        summary,
      },
    });
  } catch (error) {
    console.error('getAdminOpportunities error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil data moderasi' });
  }
};

// GET /api/v1/opportunities/:slug
export const getOpportunityBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;

    const opp = await prisma.opportunity.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      include: {
        majors: { include: { major: true } },
      },
    });

    if (!opp) {
      return res.status(404).json({ status: 'error', message: 'Peluang tidak ditemukan' });
    }

    await prisma.opportunity
      .update({
        where: { id: opp.id },
        data: { viewsCount: { increment: 1 } },
      })
      .catch(() => {});

    return res.status(200).json({ status: 'success', data: opp });
  } catch (error) {
    console.error('getOpportunityBySlug error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil detail peluang' });
  }
};

// POST /api/v1/opportunities/ingest (Internal Scraper Pipeline)
export const ingestOpportunity = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const title = String(body.title || '').trim();
    const organizer = String(body.organizer || '').trim();
    const rawCategory = String(body.category || 'MAGANG').toUpperCase();
    const category = (VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'MAGANG') as OpportunityCategory;
    const description = String(body.description || '').trim();
    const requirements = Array.isArray(body.requirements) ? body.requirements : [];
    const location = String(body.location || 'Nasional / Remote').trim();
    const stipendOrPrize = body.stipend_or_prize ?? body.stipendOrPrize ?? null;
    const sourceUrl = String(body.source_url || body.sourceUrl || '').trim();
    const officialApplyUrl = String(
      body.official_apply_url || body.officialApplyUrl || sourceUrl
    ).trim();
    const sourceDomain =
      String(body.source_domain || body.sourceDomain || '').trim() ||
      extractDomain(officialApplyUrl);
    const contentHash = String(body.content_hash || body.contentHash || '').trim();
    const deadline = new Date(body.deadline);
    const targetEducation = normalizeTargetEducation(body.target_education ?? body.targetEducation);

    const rawTrust = String(body.trust_status || body.trustStatus || '').toUpperCase();
    const fallbackVerified = Boolean(body.is_verified ?? body.isVerified ?? false);
    const trustStatus: TrustStatus = VALID_TRUST_STATUSES.has(rawTrust)
      ? (rawTrust as TrustStatus)
      : fallbackVerified
        ? TrustStatus.VERIFIED
        : TrustStatus.PENDING_REVIEW;
    const isVerified = trustStatus === TrustStatus.VERIFIED;
    const trustReason = body.trust_reason ?? body.trustReason ?? null;

    const majorNames: string[] = Array.isArray(body.majors)
      ? body.majors.map((m: unknown) => String(m).trim()).filter(Boolean)
      : [];

    if (
      !title ||
      !organizer ||
      !description ||
      !sourceUrl ||
      !contentHash ||
      isNaN(deadline.getTime())
    ) {
      return res.status(400).json({ status: 'error', message: 'Payload scraper tidak lengkap.' });
    }

    if (!isSafeHttpUrl(sourceUrl) || !isSafeHttpUrl(officialApplyUrl)) {
      return res.status(400).json({ status: 'error', message: 'URL sumber/lamaran tidak valid.' });
    }

    const existing = await prisma.opportunity.findFirst({
      where: {
        OR: [{ contentHash }, { title, organizer }],
      },
    });
    if (existing) {
      const needsSync =
        existing.sourceUrl !== sourceUrl ||
        existing.officialApplyUrl !== officialApplyUrl ||
        existing.targetEducation !== targetEducation ||
        existing.trustStatus !== trustStatus ||
        existing.trustReason !== trustReason ||
        existing.deadline.getTime() !== deadline.getTime();

      if (needsSync) {
        const updated = await prisma.opportunity.update({
          where: { id: existing.id },
          data: {
            sourceUrl,
            officialApplyUrl,
            sourceDomain,
            deadline,
            targetEducation,
            trustStatus,
            trustReason,
            isVerified,
            lastVerifiedAt: isVerified ? new Date() : null,
          },
        });
        return res.status(200).json({
          status: 'updated',
          message: 'Peluang diperbarui otomatis dari scraper.',
          data: updated,
        });
      }

      return res.status(409).json({ status: 'conflict', message: 'Peluang sudah ada (duplikat).' });
    }

    // Hubungkan relasi OpportunityMajor berdasarkan nama jurusan yang cocok
    let matchedMajors =
      majorNames.length > 0
        ? await prisma.major.findMany({
            where: { name: { in: majorNames } },
            select: { id: true },
          })
        : [];

    if (matchedMajors.length === 0) {
      const generalMajor = await prisma.major.findUnique({
        where: { name: 'Semua Jurusan (Multi-disiplin)' },
        select: { id: true },
      });
      if (generalMajor) matchedMajors = [generalMajor];
    }

    const baseSlug = slugify(title, { lower: true, strict: true }).slice(0, 140);
    const uniqueSlug = `${baseSlug}-${contentHash.slice(0, 6)}`;

    const created = await prisma.opportunity.create({
      data: {
        title,
        slug: uniqueSlug,
        organizer,
        category,
        description,
        requirements,
        location,
        stipendOrPrize,
        sourceUrl,
        officialApplyUrl,
        sourceDomain,
        contentHash,
        deadline,
        targetEducation,
        isVerified,
        trustStatus,
        trustReason: trustReason ? String(trustReason) : null,
        lastVerifiedAt: isVerified ? new Date() : null,
        status: OpportunityStatus.ACTIVE,
        majors:
          matchedMajors.length > 0
            ? { create: matchedMajors.map((m) => ({ majorId: m.id })) }
            : undefined,
      },
      include: {
        majors: { include: { major: true } },
      },
    });

    return res.status(201).json({ status: 'success', data: created });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'P2002'
    ) {
      return res.status(409).json({ status: 'conflict', message: 'Peluang sudah ada (duplikat).' });
    }
    console.error('ingestOpportunity error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal ingest data peluang' });
  }
};

// POST /api/v1/opportunities (Admin Only)
export const createOpportunity = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const title = String(body.title || '').trim();
    const organizer = String(body.organizer || '').trim();
    const rawCategory = String(body.category || 'MAGANG').toUpperCase();
    const description = String(body.description || '').trim();
    const sourceUrl = String(body.sourceUrl || '').trim();
    const officialApplyUrl = String(body.officialApplyUrl || sourceUrl).trim();
    const deadline = new Date(body.deadline);

    if (!title || !organizer || !description || !sourceUrl || isNaN(deadline.getTime())) {
      return res.status(400).json({ status: 'error', message: 'Data peluang belum lengkap.' });
    }

    if (!VALID_CATEGORIES.has(rawCategory)) {
      return res.status(400).json({ status: 'error', message: 'Kategori peluang tidak valid.' });
    }

    if (!isSafeHttpUrl(sourceUrl) || !isSafeHttpUrl(officialApplyUrl)) {
      return res.status(400).json({ status: 'error', message: 'URL harus diawali http:// atau https://.' });
    }

    const contentHash = generateContentHash(title, organizer);
    const slug = `${slugify(title, { lower: true, strict: true }).slice(0, 140)}-${contentHash.slice(0, 6)}`;

    const rawTrust = String(body.trustStatus || '').toUpperCase();
    const trustStatus: TrustStatus = VALID_TRUST_STATUSES.has(rawTrust)
      ? (rawTrust as TrustStatus)
      : body.isVerified
        ? TrustStatus.VERIFIED
        : TrustStatus.PENDING_REVIEW;
    const isVerified = trustStatus === TrustStatus.VERIFIED;

    const majorIds: string[] = Array.isArray(body.majorIds)
      ? body.majorIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : [];

    const validMajors =
      majorIds.length > 0
        ? await prisma.major.findMany({ where: { id: { in: majorIds } }, select: { id: true } })
        : [];

    const newOpportunity = await prisma.opportunity.create({
      data: {
        title,
        slug,
        organizer,
        category: rawCategory as OpportunityCategory,
        description,
        requirements: body.requirements ?? [],
        location: String(body.location || 'Remote / Nasional').trim(),
        stipendOrPrize: body.stipendOrPrize ?? null,
        sourceUrl,
        officialApplyUrl,
        sourceDomain: String(body.sourceDomain || extractDomain(officialApplyUrl)).trim(),
        contentHash,
        deadline,
        targetEducation: normalizeTargetEducation(body.targetEducation),
        isVerified,
        trustStatus,
        trustReason: body.trustReason ? String(body.trustReason).trim() : null,
        lastVerifiedAt: isVerified ? new Date() : null,
        status:
          body.status && VALID_STATUSES.has(String(body.status).toUpperCase())
            ? (String(body.status).toUpperCase() as OpportunityStatus)
            : OpportunityStatus.ACTIVE,
        majors:
          validMajors.length > 0
            ? { create: validMajors.map((m) => ({ majorId: m.id })) }
            : undefined,
      },
      include: {
        majors: { include: { major: true } },
      },
    });

    return res.status(201).json({ status: 'success', data: newOpportunity });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'P2002'
    ) {
      return res.status(409).json({ status: 'conflict', message: 'Peluang sudah ada (duplikat).' });
    }
    console.error('createOpportunity error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal membuat peluang' });
  }
};

// PATCH /api/v1/opportunities/:id (Admin Only: Moderasi trustStatus, link resmi, jenjang, jurusan)
export const updateOpportunity = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const body = req.body ?? {};

    const existing = await prisma.opportunity.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Peluang tidak ditemukan' });
    }

    const data: any = {};

    if (body.title !== undefined) data.title = String(body.title).trim();
    if (body.organizer !== undefined) data.organizer = String(body.organizer).trim();
    if (body.description !== undefined) data.description = String(body.description).trim();
    if (body.requirements !== undefined) data.requirements = body.requirements;
    if (body.location !== undefined) data.location = String(body.location).trim();
    if (body.stipendOrPrize !== undefined) {
      data.stipendOrPrize = body.stipendOrPrize ? String(body.stipendOrPrize).trim() : null;
    }

    if (body.category !== undefined) {
      const cat = String(body.category).toUpperCase();
      if (!VALID_CATEGORIES.has(cat)) {
        return res.status(400).json({ status: 'error', message: 'Kategori tidak valid.' });
      }
      data.category = cat as OpportunityCategory;
    }

    if (body.status !== undefined) {
      const st = String(body.status).toUpperCase();
      if (!VALID_STATUSES.has(st)) {
        return res.status(400).json({ status: 'error', message: 'Status peluang tidak valid.' });
      }
      data.status = st as OpportunityStatus;
    }

    if (body.deadline !== undefined) {
      const dl = new Date(body.deadline);
      if (isNaN(dl.getTime())) {
        return res.status(400).json({ status: 'error', message: 'Format deadline tidak valid.' });
      }
      data.deadline = dl;
    }

    if (body.sourceUrl !== undefined) {
      const url = String(body.sourceUrl).trim();
      if (!isSafeHttpUrl(url)) {
        return res.status(400).json({ status: 'error', message: 'sourceUrl tidak valid.' });
      }
      data.sourceUrl = url;
    }

    if (body.officialApplyUrl !== undefined) {
      const url = String(body.officialApplyUrl).trim();
      if (url && !isSafeHttpUrl(url)) {
        return res.status(400).json({ status: 'error', message: 'officialApplyUrl tidak valid.' });
      }
      data.officialApplyUrl = url || null;
      if (url && body.sourceDomain === undefined) {
        data.sourceDomain = extractDomain(url);
      }
    }

    if (body.sourceDomain !== undefined) {
      data.sourceDomain = String(body.sourceDomain).trim();
    }

    if (body.targetEducation !== undefined) {
      data.targetEducation = normalizeTargetEducation(body.targetEducation);
    }

    if (body.trustStatus !== undefined) {
      const ts = String(body.trustStatus).toUpperCase();
      if (!VALID_TRUST_STATUSES.has(ts)) {
        return res.status(400).json({ status: 'error', message: 'trustStatus tidak valid.' });
      }
      data.trustStatus = ts as TrustStatus;
      data.isVerified = ts === TrustStatus.VERIFIED;
      data.lastVerifiedAt = ts === TrustStatus.VERIFIED ? new Date() : null;
    } else if (body.isVerified !== undefined) {
      const verified = Boolean(body.isVerified);
      data.isVerified = verified;
      data.trustStatus = verified ? TrustStatus.VERIFIED : TrustStatus.PENDING_REVIEW;
      data.lastVerifiedAt = verified ? new Date() : null;
    }

    if (body.trustReason !== undefined) {
      data.trustReason = body.trustReason ? String(body.trustReason).trim() : null;
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (Array.isArray(body.majorIds)) {
        const cleanIds = body.majorIds.map((m: unknown) => String(m).trim()).filter(Boolean);
        const validMajors =
          cleanIds.length > 0
            ? await tx.major.findMany({ where: { id: { in: cleanIds } }, select: { id: true } })
            : [];

        await tx.opportunityMajor.deleteMany({ where: { opportunityId: id } });
        if (validMajors.length > 0) {
          await tx.opportunityMajor.createMany({
            data: validMajors.map((m) => ({ opportunityId: id, majorId: m.id })),
            skipDuplicates: true,
          });
        }
      }

      return tx.opportunity.update({
        where: { id },
        data,
        include: {
          majors: { include: { major: true } },
        },
      });
    });

    return res.status(200).json({ status: 'success', data: updated });
  } catch (error) {
    console.error('updateOpportunity error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui peluang' });
  }
};

// DELETE /api/v1/opportunities/:id (Admin Only: hapus duplikat / spam)
export const deleteOpportunity = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const existing = await prisma.opportunity.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Peluang tidak ditemukan' });
    }

    await prisma.opportunity.delete({ where: { id } });
    return res.status(200).json({ status: 'success', message: 'Peluang berhasil dihapus' });
  } catch (error) {
    console.error('deleteOpportunity error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal menghapus peluang' });
  }
};

const SHORTENER_HOSTS = new Set([
  'bit.ly', 'tinyurl.com', 's.id', 'cutt.ly', 'rb.gy', 'is.gd',
  'linktr.ee', 'goo.gl', 'shorturl.at', 'rebrand.ly', 'tiny.cc', 'ow.ly',
]);
const DIRECT_CHAT_HOSTS = new Set([
  'wa.me', 'api.whatsapp.com', 'chat.whatsapp.com', 't.me', 'telegram.me',
]);
const FISHY_PHRASE_REGEX =
  /\b(uang\s+jaminan|deposit|fee\s+admin|biaya\s+admin|nomor\s+rekening|rekening\s+pribadi|tanpa\s+seleksi\s+langsung\s+diterima)\b/i;

function evaluateCommunitySubmissionTrust(
  applyUrl: string,
  title: string,
  description: string
): { trustStatus: TrustStatus; trustReason: string } {
  const domain = extractDomain(applyUrl);
  if (SHORTENER_HOSTS.has(domain)) {
    return {
      trustStatus: TrustStatus.FLAGGED_FISHY,
      trustReason: 'Tautan memakai URL shortener yang menyembunyikan domain resmi.',
    };
  }
  if (DIRECT_CHAT_HOSTS.has(domain)) {
    return {
      trustStatus: TrustStatus.FLAGGED_FISHY,
      trustReason: 'Tautan mengarah ke chat pribadi, bukan portal resmi.',
    };
  }
  if (FISHY_PHRASE_REGEX.test(`${title} ${description}`)) {
    return {
      trustStatus: TrustStatus.FLAGGED_FISHY,
      trustReason: 'Terdeteksi pola kata berisiko (uang jaminan / biaya admin / transfer).',
    };
  }
  return {
    trustStatus: TrustStatus.PENDING_REVIEW,
    trustReason: 'Usulan komunitas — menunggu verifikasi admin.',
  };
}

// POST /api/v1/opportunities/submit (User terautentikasi: Usul peluang ke antrean moderasi Admin)
export const submitCommunityOpportunity = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const title = String(body.title || '').trim();
    const organizer = String(body.organizer || '').trim();
    const rawCategory = String(body.category || 'LOMBA').toUpperCase();
    const category = (
      VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'LOMBA'
    ) as OpportunityCategory;
    const description = String(body.description || '').trim();
    const location = String(body.location || 'Nasional').trim();
    const stipendOrPrize = body.stipendOrPrize ? String(body.stipendOrPrize).trim() : null;
    const officialApplyUrl = String(body.officialApplyUrl || body.sourceUrl || '').trim();
    const deadline = new Date(body.deadline);
    const targetEducation = normalizeTargetEducation(body.targetEducation);
    const requirements = Array.isArray(body.requirements)
      ? body.requirements.map((r: unknown) => String(r).trim()).filter(Boolean)
      : [];

    if (!title || !organizer || !description || !officialApplyUrl || isNaN(deadline.getTime())) {
      return res.status(400).json({
        status: 'error',
        message: 'Judul, penyelenggara, deskripsi, link resmi, dan deadline wajib diisi.',
      });
    }

    if (!isSafeHttpUrl(officialApplyUrl)) {
      return res.status(400).json({
        status: 'error',
        message: 'Link pendaftaran harus berupa URL http:// atau https:// yang valid.',
      });
    }

    const { trustStatus, trustReason } = evaluateCommunitySubmissionTrust(
      officialApplyUrl,
      title,
      description
    );

    const contentHash = crypto
      .createHash('sha256')
      .update(`${title.toLowerCase()}|${organizer.toLowerCase()}`)
      .digest('hex');

    const duplicate = await prisma.opportunity.findFirst({
      where: { OR: [{ contentHash }, { title, organizer }] },
    });
    if (duplicate) {
      return res.status(409).json({
        status: 'conflict',
        message: 'Peluang dengan judul & penyelenggara tersebut sudah terdaftar.',
      });
    }

    const generalMajor = await prisma.major.findUnique({
      where: { name: 'Semua Jurusan (Multi-disiplin)' },
      select: { id: true },
    });

    const uniqueSlug = `${slugify(title, { lower: true, strict: true }).slice(0, 140)}-${contentHash.slice(0, 6)}`;

    const created = await prisma.opportunity.create({
      data: {
        title,
        slug: uniqueSlug,
        organizer,
        category,
        description,
        requirements,
        location,
        stipendOrPrize,
        sourceUrl: officialApplyUrl,
        officialApplyUrl,
        sourceDomain: extractDomain(officialApplyUrl),
        contentHash,
        deadline,
        targetEducation,
        isVerified: false,
        trustStatus,
        trustReason,
        status: OpportunityStatus.ACTIVE,
        ...(generalMajor
          ? { majors: { create: [{ majorId: generalMajor.id }] } }
          : {}),
      },
    });

    return res.status(201).json({
      status: 'success',
      message: 'Usulan peluang berhasil dikirim dan masuk antrean tinjauan admin.',
      data: created,
    });
  } catch (error) {
    console.error('submitCommunityOpportunity error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal mengirim usulan peluang' });
  }
};

// GET /api/v1/opportunities/:slug/reviews
export const getOpportunityReviews = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const opp = await prisma.opportunity.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      select: { id: true },
    });
    if (!opp) {
      return res.status(404).json({ status: 'error', message: 'Peluang tidak ditemukan' });
    }

    const reviews = await prisma.opportunityReview.findMany({
      where: { opportunityId: opp.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            university: true,
            educationLevel: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? Number(
            (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
          )
        : 0;

    return res.status(200).json({
      status: 'success',
      data: reviews,
      meta: { totalReviews, averageRating },
    });
  } catch (error) {
    console.error('getOpportunityReviews error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memuat ulasan seleksi' });
  }
};

// POST /api/v1/opportunities/:slug/reviews
export const upsertOpportunityReview = async (req: Request, res: Response) => {
  try {
    const authUser = (req as any).user;
    const userId = authUser?.id || authUser?.userId;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const { slug } = req.params;
    const opp = await prisma.opportunity.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      select: { id: true },
    });
    if (!opp) {
      return res.status(404).json({ status: 'error', message: 'Peluang tidak ditemukan' });
    }

    const rawRating = Number(req.body?.rating);
    const rating = Number.isFinite(rawRating)
      ? Math.min(5, Math.max(1, Math.round(rawRating)))
      : 5;
    const tips = String(req.body?.tips || '').trim().slice(0, 1000);
    const stageReached = req.body?.stageReached
      ? String(req.body.stageReached).trim().slice(0, 80)
      : null;

    if (!tips) {
      return res.status(400).json({ status: 'error', message: 'Tips atau pengalaman seleksi wajib diisi.' });
    }

    const review = await prisma.opportunityReview.upsert({
      where: {
        userId_opportunityId: {
          userId,
          opportunityId: opp.id,
        },
      },
      update: { rating, stageReached, tips },
      create: {
        userId,
        opportunityId: opp.id,
        rating,
        stageReached,
        tips,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            university: true,
            educationLevel: true,
            avatarUrl: true,
          },
        },
      },
    });

    return res.status(201).json({ status: 'success', data: review });
  } catch (error) {
    console.error('upsertOpportunityReview error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal menyimpan ulasan' });
  }
};