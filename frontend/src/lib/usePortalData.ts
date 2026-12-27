'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  API_BASE_URL,
  MajorItem,
  OpportunityItem,
  SAMPLE_OPPORTUNITIES,
  mapBackendOpportunity,
} from '@/lib/opportunities';
import {
  TrackedApplication,
  TrackerStatus,
} from '@/components/ApplicationTrackerPanel';
import { useAuth } from '@/context/AuthContext';

export function usePortalData() {
  const { user, token, openAuthModal } = useAuth();
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>(SAMPLE_OPPORTUNITIES);
  const [majors, setMajors] = useState<MajorItem[]>([]);
  const [bookmarkedList, setBookmarkedList] = useState<OpportunityItem[]>([]);
  const [applications, setApplications] = useState<Record<string, TrackedApplication>>({});
  const [isLoadingBackend, setIsLoadingBackend] = useState(false);

  // Load Bookmarks from localStorage
  useEffect(() => {
    const syncBookmarks = () => {
      const saved = localStorage.getItem('kesempatankita_bookmarks');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setBookmarkedList(parsed);
        } catch {}
      } else {
        setBookmarkedList([]);
      }
    };
    syncBookmarks();
    localStorage.removeItem('kesempatankita_applications');

    window.addEventListener('storage', syncBookmarks);
    return () => window.removeEventListener('storage', syncBookmarks);
  }, []);

  // Sync Bookmarks & Location Pins from TiDB Cloud when logged in
  useEffect(() => {
    if (!token || !user?.id) return;

    let isMounted = true;
    fetch(`${API_BASE_URL}/api/v1/bookmarks`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!isMounted || !Array.isArray(json?.data)) return;

        const cloudBookmarks: OpportunityItem[] = [];
        for (const row of json.data) {
          if (row.opportunity) {
            cloudBookmarks.push(mapBackendOpportunity(row.opportunity));
          }
          if (row.opportunityId && row.destinationPin) {
            localStorage.setItem(
              `kesempatankita_dest_${row.opportunityId}`,
              String(row.destinationPin)
            );
          }
        }

        setBookmarkedList(cloudBookmarks);
        localStorage.setItem('kesempatankita_bookmarks', JSON.stringify(cloudBookmarks));
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('kesempatankita:pins-updated'));
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [token, user?.id]);

  // Sync per-account Applications (resets to {} when logged out)
  useEffect(() => {
    if (!user?.id) {
      setApplications({});
      return;
    }

    const storageKey = `kesempatankita_applications_${user.id}`;
    const savedUserApps = localStorage.getItem(storageKey);
    if (savedUserApps) {
      try {
        const parsed = JSON.parse(savedUserApps);
        setApplications(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        setApplications({});
      }
    } else {
      setApplications({});
    }

    let isMounted = true;
    fetch(`${API_BASE_URL}/api/v1/applications?userId=${encodeURIComponent(user.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!isMounted || !data || typeof data !== 'object') return;
        setApplications(data);
        localStorage.setItem(storageKey, JSON.stringify(data));
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  // Fetch Opportunities & Majors
  useEffect(() => {
    let isMounted = true;
    async function load() {
      setIsLoadingBackend(true);
      try {
        const [oppRes, majorRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/v1/opportunities?limit=50`, {
            headers: { Accept: 'application/json' },
          }),
          fetch(`${API_BASE_URL}/api/v1/opportunities/majors`, {
            headers: { Accept: 'application/json' },
          }).catch(() => null),
        ]);

        if (majorRes && majorRes.ok) {
          const majorJson = await majorRes.json();
          if (isMounted && Array.isArray(majorJson.data)) {
            setMajors(majorJson.data);
          }
        }

        if (oppRes.ok) {
          const json = await oppRes.json();
          if (isMounted && Array.isArray(json.data) && json.data.length > 0) {
            const mapped = json.data
              .filter((item: any) => new Date(item.deadline).getTime() >= Date.now())
              .map(mapBackendOpportunity);
            if (mapped.length > 0) {
              setOpportunities(mapped);
            }
          }
        }
      } catch {
        // Fallback to SAMPLE_OPPORTUNITIES
      } finally {
        if (isMounted) setIsLoadingBackend(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleBookmark = useCallback(
    async (item: OpportunityItem) => {
      const exists = bookmarkedList.some((b) => b.id === item.id);
      const updated = exists
        ? bookmarkedList.filter((b) => b.id !== item.id)
        : [...bookmarkedList, item];
      setBookmarkedList(updated);
      localStorage.setItem('kesempatankita_bookmarks', JSON.stringify(updated));
      window.dispatchEvent(new Event('storage'));

      if (token) {
        try {
          await fetch(`${API_BASE_URL}/api/v1/bookmarks/toggle`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ opportunityId: item.id }),
          });
        } catch {}
      }
    },
    [bookmarkedList, token]
  );

  const handleUpdateApplication = useCallback(
    async (opportunityId: string, status: TrackerStatus, notes?: string) => {
      if (!user?.id) {
        openAuthModal();
        return;
      }

      const updatedMap: Record<string, TrackedApplication> = {
        ...applications,
        [opportunityId]: {
          opportunityId,
          status,
          notes,
          updatedAt: new Date().toISOString(),
        },
      };
      setApplications(updatedMap);
      localStorage.setItem(
        `kesempatankita_applications_${user.id}`,
        JSON.stringify(updatedMap)
      );

      try {
        await fetch(`${API_BASE_URL}/api/v1/applications`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.id, opportunityId, status, notes }),
        });
      } catch {}
    },
    [applications, user?.id, openAuthModal]
  );

  const handleRemoveApplication = useCallback(
    async (opportunityId: string) => {
      if (!user?.id) {
        openAuthModal();
        return;
      }

      const updatedMap = { ...applications };
      delete updatedMap[opportunityId];
      setApplications(updatedMap);
      localStorage.setItem(
        `kesempatankita_applications_${user.id}`,
        JSON.stringify(updatedMap)
      );

      try {
        await fetch(
          `${API_BASE_URL}/api/v1/applications/${encodeURIComponent(opportunityId)}?userId=${encodeURIComponent(user.id)}`,
          { method: 'DELETE' }
        );
      } catch {}
    },
    [applications, user?.id, openAuthModal]
  );

  return {
    opportunities,
    majors,
    bookmarkedList,
    applications,
    isLoadingBackend,
    handleToggleBookmark,
    handleUpdateApplication,
    handleRemoveApplication,
  };
}
