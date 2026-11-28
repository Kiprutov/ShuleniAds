/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import type { AdEdition, VideoFormat } from './video/types';
import { Header } from './components/Header';
import { LaunchAdStage, type ExportHistoryItem } from './components/LaunchAdStage';
import { VersionArchive } from './components/VersionArchive';
import { CapabilitiesGrid } from './components/CapabilitiesGrid';
import { ImpactSection } from './components/ImpactSection';
import { LaunchAccessForm } from './components/LaunchAccessForm';
import { Footer } from './components/Footer';

export default function App() {
  const [edition, setEdition] = useState<AdEdition>('teachers');
  const [format, setFormat] = useState<VideoFormat>('portrait');
  const [exportHistory, setExportHistory] = useState<ExportHistoryItem[]>([]);
  const [externalExportTrigger, setExternalExportTrigger] = useState<{
    edition: AdEdition;
    format: VideoFormat;
    seq: number;
  } | null>(null);
  const schoolInputRef = useRef<HTMLInputElement | null>(null);
  const exportUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  useEffect(() => {
    const urls = exportUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleExportComplete = useCallback((item: ExportHistoryItem) => {
    exportUrlsRef.current.push(item.url);
    setExportHistory((prev) => [item, ...prev].slice(0, 12));
  }, []);

  const handleLoadInStudio = useCallback(
    (nextEdition: AdEdition, nextFormat?: VideoFormat) => {
      setEdition(nextEdition);
      if (nextFormat) setFormat(nextFormat);
    },
    []
  );

  const handleQuickExport = useCallback(
    (nextEdition: AdEdition, nextFormat: VideoFormat) => {
      setExternalExportTrigger((prev) => ({
        edition: nextEdition,
        format: nextFormat,
        seq: (prev?.seq ?? 0) + 1,
      }));
      document
        .getElementById('launch-film')
        ?.scrollIntoView({ behavior: 'smooth' });
    },
    []
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
        <Header edition={edition} />
        <main className="flex-1">
          <LaunchAdStage
            edition={edition}
            onEditionChange={setEdition}
            format={format}
            onFormatChange={setFormat}
            onExportComplete={handleExportComplete}
            externalExportTrigger={externalExportTrigger}
          />
          <VersionArchive
            activeEdition={edition}
            onLoadInStudio={handleLoadInStudio}
            onQuickExport={handleQuickExport}
            exportHistory={exportHistory}
          />
          <CapabilitiesGrid edition={edition} />
          <ImpactSection edition={edition} />
          <LaunchAccessForm edition={edition} schoolInputRef={schoolInputRef} />
        </main>
        <Footer edition={edition} />
      </div>
    </MotionConfig>
  );
}
