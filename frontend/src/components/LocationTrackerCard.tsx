'use client';

import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Navigation,
  TrainFront,
  Map,
  Copy,
  Check,
  ChevronDown,
  Pencil,
} from 'lucide-react';
import {
  API_BASE_URL,
  buildDestinationQuery,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsSearchUrl,
} from '@/lib/opportunities';
import { useAuth } from '@/context/AuthContext';

interface LocationTrackerCardProps {
  opportunityId: string;
  organizer: string;
  location: string;
  compact?: boolean;
}

export const LocationTrackerCard: React.FC<LocationTrackerCardProps> = ({
  opportunityId,
  organizer,
  location,
  compact = false,
}) => {
  const { token } = useAuth();
  const storageKey = `kesempatankita_dest_${opportunityId}`;
  const [expanded, setExpanded] = useState(!compact);
  const [customPin, setCustomPin] = useState('');
  const [isEditingPin, setIsEditingPin] = useState(false);
  const [draftPin, setDraftPin] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncPin = () => {
      const saved = localStorage.getItem(storageKey) || '';
      setCustomPin(saved);
      setDraftPin(saved);
    };
    syncPin();
    window.addEventListener('kesempatankita:pins-updated', syncPin);
    return () => window.removeEventListener('kesempatankita:pins-updated', syncPin);
  }, [storageKey]);

  const destinationQuery = buildDestinationQuery(organizer, location, customPin);
  const isRemoteOnly = /online|remote/i.test(location) && !customPin;

  const persistPinToCloud = (pinValue: string | null) => {
    if (!token) return;
    fetch(`${API_BASE_URL}/api/v1/bookmarks/pin`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ opportunityId, destinationPin: pinValue }),
    }).catch(() => {});
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftPin.trim();
    setCustomPin(trimmed);
    if (typeof window !== 'undefined') {
      if (trimmed) localStorage.setItem(storageKey, trimmed);
      else localStorage.removeItem(storageKey);
    }
    persistPinToCloud(trimmed || null);
    setIsEditingPin(false);
  };

  const handleCopyAddress = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(destinationQuery);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="rounded-xl bg-[#161922] border border-white/[0.08] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-white/[0.02] transition-colors"
      >
        <span className="text-xs font-semibold text-zinc-200 flex items-center gap-2 min-w-0">
          <Navigation className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <span className="truncate">Pelacak Lokasi Tujuan</span>
          {customPin && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-medium flex-shrink-0">
              Pin Khusus
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-zinc-400 transition-transform flex-shrink-0 ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-2 border-t border-white/[0.06] space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                Titik Tujuan Navigasi
              </span>
              <p className="text-xs font-medium text-zinc-100 mt-0.5 break-words flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>{destinationQuery}</span>
              </p>
              {isRemoteOnly && (
                <p className="text-[11px] text-zinc-400 mt-1">
                  Info program ini berbasis Online/Remote. Anda tetap bisa melacak kantor
                  penyelenggara atau atur alamat spesifik di bawah.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setDraftPin(customPin || destinationQuery);
                setIsEditingPin((prev) => !prev);
              }}
              className="p-1.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-zinc-400 hover:text-amber-300 flex-shrink-0"
              title="Sesuaikan alamat / gedung spesifik"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>

          {isEditingPin && (
            <form onSubmit={handleSavePin} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={draftPin}
                onChange={(e) => setDraftPin(e.target.value)}
                placeholder="Contoh: Pasaraya Blok M Gedung B, Jakarta Selatan"
                className="flex-1 px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-semibold"
                >
                  Simpan
                </button>
                {customPin && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomPin('');
                      setDraftPin('');
                      if (typeof window !== 'undefined') {
                        localStorage.removeItem(storageKey);
                      }
                      persistPinToCloud(null);
                      setIsEditingPin(false);
                    }}
                    className="px-2.5 py-2 rounded-lg bg-white/[0.06] text-zinc-300 text-xs"
                  >
                    Reset
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <a
              href={getGoogleMapsDirectionsUrl(destinationQuery, 'driving')}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Rute GPS</span>
            </a>

            <a
              href={getGoogleMapsDirectionsUrl(destinationQuery, 'transit')}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-lg bg-[#0C0D12] hover:bg-white/[0.05] border border-white/[0.08] text-zinc-200 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <TrainFront className="w-3.5 h-3.5 text-emerald-400" />
              <span>Transum</span>
            </a>

            <a
              href={getGoogleMapsSearchUrl(destinationQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-lg bg-[#0C0D12] hover:bg-white/[0.05] border border-white/[0.08] text-zinc-200 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Map className="w-3.5 h-3.5 text-zinc-400" />
              <span>Lihat Peta</span>
            </a>

            <button
              type="button"
              onClick={handleCopyAddress}
              className="px-3 py-2 rounded-lg bg-[#0C0D12] hover:bg-white/[0.05] border border-white/[0.08] text-zinc-200 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-zinc-400" />
              )}
              <span>{copied ? 'Disalin' : 'Salin'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
