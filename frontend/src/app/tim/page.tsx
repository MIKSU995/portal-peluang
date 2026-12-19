'use client';

import React, { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { WorkspaceShell } from '@/components/WorkspaceShell';
import { TeamFinderPanel } from '@/components/TeamFinderPanel';
import { AuthModal } from '@/components/AuthModal';
import { useAuth } from '@/context/AuthContext';
import { usePortalData } from '@/lib/usePortalData';

function TimContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthModalOpen, closeAuthModal } = useAuth();
  const { opportunities, bookmarkedList, applications } = usePortalData();
  const initialOpportunityId = searchParams.get('opportunityId') || 'ALL';

  return (
    <WorkspaceShell
      bookmarkCount={bookmarkedList.length}
      trackerCount={Object.keys(applications).length}
      pageTitle="Cari Tim Lomba"
      pageSubtitle="Papan kolaborasi mahasiswa lintas jurusan"
    >
      <TeamFinderPanel
        opportunities={opportunities}
        initialOpportunityId={initialOpportunityId}
        onBackToAll={() => router.push('/peluang')}
      />

      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={closeAuthModal}
          onSuccess={closeAuthModal}
        />
      )}
    </WorkspaceShell>
  );
}

export default function TimPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0C0D12] text-zinc-400 flex items-center justify-center text-xs">
          Memuat papan cari tim...
        </div>
      }
    >
      <TimContent />
    </Suspense>
  );
}
