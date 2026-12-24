// backend/src/controllers/auth.controller.ts
import { Request, Response } from 'express';
import { PrismaClient, EducationLevel } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'kesempatankita-super-secret-key-2026';

const VALID_USER_LEVELS = new Set<string>(['SMA', 'SMK', 'KULIAH']);

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  educationLevel: true,
  university: true,
  majorId: true,
  major: {
    select: {
      id: true,
      name: true,
      category: true,
      level: true,
    },
  },
  avatarUrl: true,
  createdAt: true,
} as const;

function parseEducationLevel(raw: unknown): EducationLevel | null | 'INVALID' {
  if (raw === null || raw === '') return null;
  const normalized = String(raw).trim().toUpperCase();
  if (!VALID_USER_LEVELS.has(normalized)) return 'INVALID';
  return normalized as EducationLevel;
}

// 1. POST /api/v1/auth/register
export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, name, university, educationLevel, majorId } = req.body ?? {};

    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    const rawPassword = String(password || '');

    if (!cleanEmail || !rawPassword || !cleanName) {
      return res.status(400).json({
        status: 'error',
        message: 'Nama, email, dan password wajib diisi.',
      });
    }

    const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'Email sudah terdaftar. Silakan gunakan email lain atau langsung masuk.',
      });
    }

    let parsedLevel: EducationLevel | null = null;
    if (educationLevel !== undefined) {
      const result = parseEducationLevel(educationLevel);
      if (result === 'INVALID') {
        return res.status(400).json({
          status: 'error',
          message: 'Jenjang pendidikan harus SMA, SMK, atau KULIAH.',
        });
      }
      parsedLevel = result;
    }

    let cleanMajorId: string | null = null;
    if (majorId) {
      const targetMajorId = String(majorId).trim();
      const majorExists = await prisma.major.findUnique({
        where: { id: targetMajorId },
        select: { id: true },
      });
      if (!majorExists) {
        return res.status(400).json({
          status: 'error',
          message: 'Jurusan yang dipilih tidak ditemukan.',
        });
      }
      cleanMajorId = majorExists.id;
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const user = await prisma.user.create({
      data: {
        email: cleanEmail,
        passwordHash: hashedPassword,
        name: cleanName,
        university: university ? String(university).trim() : null,
        educationLevel: parsedLevel,
        majorId: cleanMajorId,
        // Registrasi publik selalu STUDENT; promosi ADMIN hanya lewat database/internal
        role: 'STUDENT',
      },
      select: userSelect,
    });

    const token = jwt.sign(
      { userId: user.id, id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      status: 'success',
      message: 'Registrasi berhasil!',
      data: { token, user },
    });
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return res.status(400).json({
        status: 'error',
        message: 'Email sudah terdaftar. Silakan gunakan email lain atau langsung masuk.',
      });
    }
    console.error('Registration Error Details:', error);
    return res.status(500).json({
      status: 'error',
      message: error?.message || 'Gagal melakukan registrasi user',
    });
  }
};

// 2. POST /api/v1/auth/login
export const login = async (req: Request, res: Response) => {
  try {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    const rawPassword = String(req.body?.password || '');

    if (!cleanEmail || !rawPassword) {
      return res.status(400).json({
        status: 'error',
        message: 'Email dan password wajib diisi.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: {
        ...userSelect,
        passwordHash: true,
      },
    });
    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'Email atau password salah.',
      });
    }

    const isPasswordValid = await bcrypt.compare(rawPassword, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Email atau password salah.',
      });
    }

    const token = jwt.sign(
      { userId: user.id, id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { passwordHash: _ignored, ...safeUser } = user;

    return res.status(200).json({
      status: 'success',
      message: 'Login berhasil!',
      data: { token, user: safeUser },
    });
  } catch (error: any) {
    console.error('Login Error Details:', error);
    return res.status(500).json({
      status: 'error',
      message: error?.message || 'Gagal melakukan proses login',
    });
  }
};

// 3. GET /api/v1/auth/me (Protected Route)
export const getMe = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: userSelect,
    });

    if (!user) {
      return res.status(404).json({ status: 'error', message: 'User tidak ditemukan' });
    }

    return res.status(200).json({ status: 'success', data: user });
  } catch (error: any) {
    return res.status(500).json({
      status: 'error',
      message: error?.message || 'Gagal mengambil data profil',
    });
  }
};

// 4. PUT /api/v1/auth/profile (Update nama, sekolah/kampus, jenjang, jurusan, avatar)
export const updateProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const { name, university, educationLevel, majorId, avatarUrl } = req.body ?? {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ status: 'error', message: 'Nama lengkap wajib diisi.' });
    }

    const dataToUpdate: any = {
      name: String(name).trim(),
    };

    if (university !== undefined) {
      dataToUpdate.university = university ? String(university).trim() : null;
    }

    if (educationLevel !== undefined) {
      const parsedLevel = parseEducationLevel(educationLevel);
      if (parsedLevel === 'INVALID') {
        return res.status(400).json({
          status: 'error',
          message: 'Jenjang pendidikan harus SMA, SMK, atau KULIAH.',
        });
      }
      dataToUpdate.educationLevel = parsedLevel;
    }

    if (majorId !== undefined) {
      if (!majorId) {
        dataToUpdate.major = { disconnect: true };
      } else {
        const targetMajorId = String(majorId).trim();
        const majorExists = await prisma.major.findUnique({
          where: { id: targetMajorId },
          select: { id: true },
        });
        if (!majorExists) {
          return res.status(400).json({
            status: 'error',
            message: 'Jurusan yang dipilih tidak ditemukan.',
          });
        }
        dataToUpdate.major = { connect: { id: majorExists.id } };
      }
    }

    if (avatarUrl !== undefined) {
      dataToUpdate.avatarUrl = avatarUrl ? String(avatarUrl) : null;
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: userSelect,
    });

    return res.status(200).json({
      status: 'success',
      message: 'Profil berhasil diperbarui!',
      data: updatedUser,
    });
  } catch (error: any) {
    console.error('Update Profile Error:', error);
    return res.status(500).json({
      status: 'error',
      message: error?.message || 'Gagal memperbarui profil',
    });
  }
};