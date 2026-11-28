import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import {
  type AdEdition,
  type VideoFormat,
  getVideoFormats,
  renderShuleniAdFrame,
  loadShuleniLogo,
} from './adRenderer';
import {
  AD_DURATION_SEC,
  AUDIO_SAMPLE_RATE,
  renderAdAudioBuffer,
} from './adAudio';

export interface ExportProgress {
  phase: 'preparing' | 'rendering-video' | 'encoding-audio' | 'finalizing';
  percent: number;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  isMp4: boolean;
  hasAudio: boolean;
}

async function findSupportedAvcCodec(
  width: number,
  height: number
): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined') return null;

  // Baseline & Main/High profiles compatible with WhatsApp, X, iOS & Android
  const candidates = [
    'avc1.4d002a', // Main L4.2 (supports 1080p)
    'avc1.64002a', // High L4.2
    'avc1.42E028', // Baseline L4.0
    'avc1.42001f', // Baseline L3.1
  ];

  for (const codec of candidates) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate: 6_500_000,
        framerate: 30,
      });
      if (support.supported) {
        return codec;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

interface SupportedAudioCodec {
  muxerCodec: 'aac' | 'opus';
  encoderCodec: string;
  chunkSamples: number;
}

async function findSupportedAudioCodec(): Promise<SupportedAudioCodec | null> {
  if (typeof AudioEncoder === 'undefined') return null;

  const candidates: SupportedAudioCodec[] = [
    { muxerCodec: 'aac', encoderCodec: 'mp4a.40.2', chunkSamples: 1024 },
    { muxerCodec: 'aac', encoderCodec: 'mp4a.40.5', chunkSamples: 1024 },
    { muxerCodec: 'opus', encoderCodec: 'opus', chunkSamples: 960 },
  ];

  for (const candidate of candidates) {
    try {
      const res = await AudioEncoder.isConfigSupported({
        codec: candidate.encoderCodec,
        numberOfChannels: 2,
        sampleRate: AUDIO_SAMPLE_RATE,
        bitrate: 128_000,
      });
      if (res.supported) {
        return candidate;
      }
    } catch {
      // Try next audio codec candidate
    }
  }
  return null;
}

export async function exportShuleniVideo(options: {
  format: VideoFormat;
  edition?: AdEdition;
  includeAudio: boolean;
  onProgress: (progress: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<ExportResult> {
  const {
    format,
    edition = 'teachers',
    includeAudio,
    onProgress,
    signal,
  } = options;
  const spec = getVideoFormats(edition)[format];
  const { width, height, filename } = spec;
  const fps = 30;
  const totalFrames = Math.round(AD_DURATION_SEC * fps);

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  await loadShuleniLogo();

  onProgress({ phase: 'preparing', percent: 2 });

  const avcCodec = await findSupportedAvcCodec(width, height);
  const audioCodec = includeAudio ? await findSupportedAudioCodec() : null;

  // Primary Path: Native WebCodecs H.264 + AAC/Opus -> Genuine .mp4 (fast-start)
  // If audio was requested but neither AAC nor Opus AudioEncoder is supported, still encode MP4 if MediaRecorder can't beat it, or use MediaRecorder when WebM+Opus audio is needed.
  if (avcCodec && (!includeAudio || audioCodec !== null)) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Could not initialize 2D rendering context.');
    }

    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: {
        codec: 'avc',
        width,
        height,
        frameRate: fps,
      },
      audio: audioCodec
        ? {
            codec: audioCodec.muxerCodec,
            numberOfChannels: 2,
            sampleRate: AUDIO_SAMPLE_RATE,
          }
        : undefined,
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    let encoderError: Error | null = null;

    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (err) => {
        encoderError = err;
      },
    });

    videoEncoder.configure({
      codec: avcCodec,
      width,
      height,
      bitrate: 6_500_000,
      framerate: fps,
    });

    const audioEncoder = audioCodec
      ? new AudioEncoder({
          output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
          error: (err) => {
            encoderError = err;
          },
        })
      : null;

    if (audioEncoder && audioCodec) {
      audioEncoder.configure({
        codec: audioCodec.encoderCodec,
        numberOfChannels: 2,
        sampleRate: AUDIO_SAMPLE_RATE,
        bitrate: 128_000,
      });
    }

    try {
      const frameDurationUs = Math.round(1_000_000 / fps);

      for (let i = 0; i < totalFrames; i++) {
        if (signal?.aborted) {
          throw new DOMException('Export cancelled', 'AbortError');
        }
        if (encoderError) throw encoderError;

        // Backpressure pause so encoder queue doesn't grow unbounded
        while (videoEncoder.encodeQueueSize > 8) {
          await new Promise((r) => setTimeout(r, 4));
        }

        const timeSec = i / fps;
        renderShuleniAdFrame(ctx, width, height, timeSec, format, edition);

        const timestampUs = i * frameDurationUs;
        const frame = new VideoFrame(canvas, {
          timestamp: timestampUs,
          duration: frameDurationUs,
        });

        videoEncoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
        frame.close();

        if (i % 6 === 0 || i === totalFrames - 1) {
          const videoPct = audioCodec ? 82 : 95;
          onProgress({
            phase: 'rendering-video',
            percent: Math.round(4 + (i / totalFrames) * videoPct),
          });
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      await videoEncoder.flush();

      if (audioEncoder && audioCodec) {
        onProgress({ phase: 'encoding-audio', percent: 88 });
        const audioBuffer = await renderAdAudioBuffer(edition);
        const ch0 = audioBuffer.getChannelData(0);
        const ch1 = audioBuffer.getChannelData(1);
        const chunkSamples = audioCodec.chunkSamples;
        const totalSamples = audioBuffer.length;

        for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
          if (signal?.aborted) {
            throw new DOMException('Export cancelled', 'AbortError');
          }
          if (encoderError) throw encoderError;

          while (audioEncoder.encodeQueueSize > 16) {
            await new Promise((r) => setTimeout(r, 2));
          }

          const count = Math.min(chunkSamples, totalSamples - offset);
          const planar = new Float32Array(count * 2);
          planar.set(ch0.subarray(offset, offset + count), 0);
          planar.set(ch1.subarray(offset, offset + count), count);

          const audioData = new AudioData({
            format: 'f32-planar',
            sampleRate: AUDIO_SAMPLE_RATE,
            numberOfFrames: count,
            numberOfChannels: 2,
            timestamp: Math.round((offset / AUDIO_SAMPLE_RATE) * 1_000_000),
            data: planar,
          });

          audioEncoder.encode(audioData);
          audioData.close();
        }

        await audioEncoder.flush();
      }

      onProgress({ phase: 'finalizing', percent: 97 });
      muxer.finalize();

      const blob = new Blob([target.buffer], { type: 'video/mp4' });
      onProgress({ phase: 'finalizing', percent: 100 });

      return {
        blob,
        filename,
        isMp4: true,
        hasAudio: Boolean(audioCodec),
      };
    } finally {
      if (videoEncoder.state !== 'closed') videoEncoder.close();
      if (audioEncoder && audioEncoder.state !== 'closed') {
        audioEncoder.close();
      }
    }
  }

  // Fallback Path: MediaRecorder capture (for browsers without WebCodecs H.264)
  return exportViaMediaRecorderFallback({
    format,
    edition,
    includeAudio,
    onProgress,
    signal,
  });
}

async function exportViaMediaRecorderFallback(options: {
  format: VideoFormat;
  edition: AdEdition;
  includeAudio: boolean;
  onProgress: (progress: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<ExportResult> {
  const { format, edition, includeAudio, onProgress, signal } = options;
  const spec = getVideoFormats(edition)[format];
  const { width, height, filename } = spec;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const mimeCandidates = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const chosenMime =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

  const isMp4 = chosenMime.startsWith('video/mp4');
  const finalFilename = isMp4 ? filename : filename.replace(/\.mp4$/, '.webm');

  const stream = canvas.captureStream(30);

  let audioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  let attachedAudio = false;

  if (includeAudio && typeof AudioContext !== 'undefined') {
    try {
      const audioBuffer = await renderAdAudioBuffer(edition);
      audioCtx = new AudioContext({ sampleRate: AUDIO_SAMPLE_RATE });
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      const dest = audioCtx.createMediaStreamDestination();
      audioSource = audioCtx.createBufferSource();
      audioSource.buffer = audioBuffer;
      audioSource.connect(dest);
      const tracks = dest.stream.getAudioTracks();
      tracks.forEach((track) => stream.addTrack(track));
      attachedAudio = tracks.length > 0;
    } catch {
      // Proceed video-only if audio stream fails
    }
  }

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(
    stream,
    chosenMime
      ? { mimeType: chosenMime, videoBitsPerSecond: 6_000_000 }
      : { videoBitsPerSecond: 6_000_000 }
  );

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  return new Promise<ExportResult>((resolve, reject) => {
    let rafId = 0;
    const startMs = performance.now();

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      try {
        audioSource?.stop();
      } catch {
        // ignore
      }
      audioCtx?.close().catch(() => {});
      stream.getTracks().forEach((t) => t.stop());
    };

    if (signal) {
      signal.addEventListener(
        'abort',
        () => {
          cleanup();
          if (recorder.state !== 'inactive') recorder.stop();
          reject(new DOMException('Export cancelled', 'AbortError'));
        },
        { once: true }
      );
    }

    recorder.onstop = () => {
      cleanup();
      const blob = new Blob(chunks, {
        type: chosenMime || 'video/webm',
      });
      onProgress({ phase: 'finalizing', percent: 100 });
      resolve({
        blob,
        filename: finalFilename,
        isMp4,
        hasAudio: attachedAudio,
      });
    };

    recorder.onerror = () => {
      cleanup();
      reject(new Error('Video recording failed in this browser.'));
    };

    recorder.start(250);
    audioSource?.start(0);

    const drawLoop = (now: number) => {
      if (signal?.aborted) return;
      const elapsedSec = (now - startMs) / 1000;
      if (elapsedSec >= AD_DURATION_SEC) {
        renderShuleniAdFrame(
          ctx,
          width,
          height,
          AD_DURATION_SEC,
          format,
          edition
        );
        onProgress({ phase: 'finalizing', percent: 96 });
        recorder.stop();
        return;
      }
      renderShuleniAdFrame(ctx, width, height, elapsedSec, format, edition);
      onProgress({
        phase: 'rendering-video',
        percent: Math.min(94, Math.round((elapsedSec / AD_DURATION_SEC) * 94)),
      });
      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);
  });
}
