import { Request, Response } from 'express';
import { PrismaClient, OpportunityCategory, OpportunityStatus } from '@prisma/client';
import slugify from 'slugify';

const prisma = new PrismaClient();

// GET /api/v1/opportunities (Pencarian, Filter, & Pagination)
export const getOpportunities = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const { search, category, status, majorId, sort, includeExpired } = req.query;

    const where: any = {};

    // Filter Kategori & Status
    if (category && category !== 'Semua') {
      const catKey = String(category).toUpperCase();
      if (['MAGANG', 'BEASISWA', 'LOMBA', 'KOMPETISI', 'MBKM'].includes(catKey)) {
        where.category = catKey as OpportunityCategory;
      }
    }
    if (status) {
      where.status = status as OpportunityStatus;
    } else {
      where.status = OpportunityStatus.ACTIVE;
    }

    // Hanya tampilkan peluang yang batas pendaftarannya masih aktif
    if (includeExpired !== 'true') {
      where.deadline = { gte: new Date() };
    }

    // MySQL text search (case-insensitive by default in MySQL)
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { title: { contains: q } },
        { organizer: { contains: q } },
        { description: { contains: q } },
      ];
    }

    // Filter Berdasarkan Jurusan
    if (majorId) {
      where.majors = {
        some: { majorId: String(majorId) },
      };
    }

    // Pengurutan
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
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil data peluang', error });
  }
};

// GET /api/v1/opportunities/majors (Daftar Jurusan untuk Filter & Profil)
export const getMajors = async (_req: Request, res: Response) => {
  try {
    const majors = await prisma.major.findMany({
      orderBy: { name: 'asc' },
    });
    return res.status(200).json({ status: 'success', data: majors });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil daftar jurusan', error });
  }
};

// GET /api/v1/opportunities/recommended (Rekomendasi Berbasis Jurusan User)
export const getRecommended = async (req: Request, res: Response) => {
  try {
    const majorId = req.query.majorId as string;

    const where: any = {
      status: OpportunityStatus.ACTIVE,
    };

    if (majorId) {
      where.majors = {
        some: { majorId },
      };
    }

    const recommended = await prisma.opportunity.findMany({
      where,
      take: 6,
      orderBy: { viewsCount: 'desc' },
      include: {
        majors: { include: { major: true } },
      },
    });

    return res.status(200).json({ status: 'success', data: recommended });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil rekomendasi', error });
  }
};

// GET /api/v1/opportunities/:slug
export const getOpportunityBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;

    const opp = await prisma.opportunity.findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
      },
      include: {
        majors: { include: { major: true } },
      },
    });

    if (!opp) {
      return res.status(404).json({ status: 'error', message: 'Peluang tidak ditemukan' });
    }

    // Increment views
    await prisma.opportunity.update({
      where: { id: opp.id },
      data: { viewsCount: { increment: 1 } },
    }).catch(() => {});

    return res.status(200).json({ status: 'success', data: opp });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil detail peluang', error });
  }
};

// POST /api/v1/opportunities/ingest (Internal Scraper Pipeline)
export const ingestOpportunity = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const title = String(body.title || '').trim();
    const organizer = String(body.organizer || '').trim();
    const category = String(body.category || 'MAGANG').toUpperCase() as OpportunityCategory;
    const description = body.description;
    const requirements = body.requirements ?? [];
    const location = String(body.location || 'Nasional / Remote').trim();
    const stipendOrPrize = body.stipend_or_prize || body.stipendOrPrize || null;
    const sourceUrl = String(body.source_url || body.sourceUrl || '').trim();
    const sourceDomain = String(body.source_domain || body.sourceDomain || '').trim();
    const contentHash = String(body.content_hash || body.contentHash || '').trim();
    const deadline = new Date(body.deadline);
    const isVerified = body.is_verified ?? body.isVerified ?? false;

    if (!title || !organizer || !sourceUrl || !contentHash || isNaN(deadline.getTime())) {
      return res.status(400).json({ status: 'error', message: 'Payload scraper tidak lengkap.' });
    }

    // Cek duplikat berdasarkan contentHash atau kombinasi title + organizer
    const existing = await prisma.opportunity.findFirst({
      where: {
        OR: [
          { contentHash },
          { title, organizer },
        ],
      },
    });
    if (existing) {
      return res.status(409).json({ status: 'conflict', message: 'Peluang sudah ada (duplikat).' });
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
        sourceDomain,
        contentHash,
        deadline,
        isVerified,
        status: OpportunityStatus.ACTIVE,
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
    return res.status(500).json({ status: 'error', message: 'Gagal ingest data peluang', error });
  }
};

// POST /api/v1/opportunities
export const createOpportunity = async (req: Request, res: Response) => {
  try {
    const data = req.body;
    const newOpportunity = await prisma.opportunity.create({
      data: {
        ...data,
        requirements:
          typeof data.requirements === 'object'
            ? data.requirements
            : data.requirements,
      },
    });
    return res.status(201).json({ status: 'success', data: newOpportunity });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal membuat peluang', error });
  }
};