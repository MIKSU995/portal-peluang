'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { WorkspaceShell } from '@/components/WorkspaceShell';
import { ApplicationTrackerPanel } from '@/components/ApplicationTrackerPanel';
import { OpportunityModal } from '@/components/OpportunityModal';
import { AuthModal } from '@/components/AuthModal';
import { useAuth } from '@/context/AuthContext';
import { usePortalData } from '@/lib/usePortalData';
import { OpportunityItem } from '@/lib/opportunities';

export default function LamaranPage() {
  const router = useRouter();
  const { isAuthModalOpen, closeAuthModal } = useAuth();
  const {
    opportunities,
    bookmarkedList,
    applications,
    handleToggleBookmark,
    handleUpdateApplication,
    handleRemoveApplication,
  } = usePortalData();

  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityItem | null>(
    null
  );

  return (
    <WorkspaceShell
      bookmarkCount={bookmarkedList.length}
      trackerCount={Object.keys(applications).length}
      pageTitle="Lamaran Saya"
      pageSubtitle="Kelola progres persiapan berkas hingga tahap seleksi"
    >
      <ApplicationTrackerPanel
        opportunities={opportunities}
        applications={applications}
        onUpdateStatus={handleUpdateApplication}
        onRemove={handleRemoveApplication}
        onOpenDetails={(opp) => setSelectedOpportunity(opp)}
        onBackToAll={() => router.push('/peluang')}
      />

      {selectedOpportunity && (
        <OpportunityModal
          opportunity={selectedOpportunity}
          onClose={() => setSelectedOpportunity(null)}
          isBookmarked={bookmarkedList.some((b) => b.id === selectedOpportunity.id)}
          onToggleBookmark={handleToggleBookmark}
          trackedApplication={applications[selectedOpportunity.id]}
          onUpdateApplication={handleUpdateApplication}
          onFindTeam={(oppId) => router.push(`/tim?opportunityId=${encodeURIComponent(oppId)}`)}
        />
      )}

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
