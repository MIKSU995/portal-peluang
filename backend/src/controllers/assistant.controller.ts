// backend/src/controllers/assistant.controller.ts
import { Request, Response } from 'express';
import {
  generateAssistantReply,
  verifyLinkTrust,
  verifyOfflineLocation,
} from '../services/assistant.service';

export const verifyLinkEndpoint = async (req: Request, res: Response) => {
  try {
    const url = String(req.body?.url || '').trim();
    const contextText = String(req.body?.contextText || '').trim();

    if (!url) {
      return res.status(400).json({
        status: 'error',
        message: 'Parameter url wajib diisi.',
      });
    }

    const result = await verifyLinkTrust(url, contextText);
    return res.status(200).json({ status: 'success', data: result });
  } catch (error) {
    console.error('verifyLinkEndpoint error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memverifikasi keamanan tautan.',
    });
  }
};

export const verifyLocationEndpoint = async (req: Request, res: Response) => {
  try {
    const location = String(req.body?.location || req.body?.address || '').trim();
    const organizer = String(req.body?.organizer || '').trim();

    if (!location) {
      return res.status(400).json({
        status: 'error',
        message: 'Parameter location wajib diisi.',
      });
    }

    const result = await verifyOfflineLocation(location, organizer);
    return res.status(200).json({ status: 'success', data: result });
  } catch (error) {
    console.error('verifyLocationEndpoint error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memverifikasi lokasi offline.',
    });
  }
};

export const assistantChatEndpoint = async (req: Request, res: Response) => {
  try {
    const message = String(req.body?.message || '').trim();
    const opportunityId = req.body?.opportunityId ? String(req.body.opportunityId) : undefined;
    const url = req.body?.url ? String(req.body.url) : undefined;
    const location = req.body?.location ? String(req.body.location) : undefined;

    if (!message && !url && !location) {
      return res.status(400).json({
        status: 'error',
        message: 'Pesan, tautan, atau lokasi wajib diisi.',
      });
    }

    const result = await generateAssistantReply({
      message: message || 'Tolong verifikasi informasi ini.',
      opportunityId,
      url,
      location,
    });

    return res.status(200).json({ status: 'success', data: result });
  } catch (error) {
    console.error('assistantChatEndpoint error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memproses permintaan asisten AI.',
    });
  }
};
