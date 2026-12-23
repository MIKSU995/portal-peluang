// backend/src/controllers/auth.controller.ts
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'kesempatankita-super-secret-key-2026';

// 1. POST /api/v1/auth/register
export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, name, university, role } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({
        status: 'error',
        message: 'Nama, email, dan password wajib diisi.',
      });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'Email sudah terdaftar. Silakan gunakan email lain atau langsung masuk.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        name,
        university: university || 'Universitas Esa Unggul',
        role: role === 'ADMIN' ? 'ADMIN' : 'STUDENT',
      },
    });

    const token = jwt.sign(
      { userId: user.id, id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      status: 'success',
      message: 'Registrasi berhasil!',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          university: user.university,
          majorId: user.majorId,
          avatarUrl: user.avatarUrl,
        },
      },
    });
  } catch (error: any) {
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
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email dan password wajib diisi.',
      });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'Email atau password salah.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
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

    return res.status(200).json({
      status: 'success',
      message: 'Login berhasil!',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          university: user.university,
          majorId: user.majorId,
          avatarUrl: user.avatarUrl,
        },
      },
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
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const userId = req.user.id || req.user.userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        university: true,
        majorId: true,
        avatarUrl: true,
        createdAt: true,
      },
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

// 4. PUT /api/v1/auth/profile (Update nama, universitas, dan jurusan mahasiswa)
export const updateProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const userId = req.user.id || req.user.userId;
    const { name, university, majorId, avatarUrl } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ status: 'error', message: 'Nama lengkap wajib diisi.' });
    }

    const dataToUpdate: any = {
      name: String(name).trim(),
      university: university ? String(university).trim() : null,
      major: majorId
        ? { connect: { id: String(majorId) } }
        : { disconnect: true },
    };

    if (avatarUrl !== undefined) {
      dataToUpdate.avatarUrl = avatarUrl ? String(avatarUrl) : null;
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        university: true,
        majorId: true,
        avatarUrl: true,
      },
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
      message: error?.message || 'Gagal memperbarui profil mahasiswa',
    });
  }
};