export type AdEdition = 'teachers' | 'admins' | 'learners';

export type VideoFormat = 'portrait' | 'landscape' | 'square';

export interface FormatSpec {
  id: VideoFormat;
  label: string;
  platformHint: string;
  width: number;
  height: number;
  aspectClass: string;
  filename: string;
}

export function getVideoFormats(
  edition: AdEdition = 'teachers'
): Record<VideoFormat, FormatSpec> {
  const prefix =
    edition === 'teachers'
      ? 'shuleni-teachers'
      : edition === 'admins'
        ? 'shuleni-admins'
        : 'shuleni-students-parents';

  return {
    portrait: {
      id: 'portrait',
      label: '9:16 Vertical',
      platformHint: 'WhatsApp Status · Reels',
      width: 1080,
      height: 1920,
      aspectClass: 'aspect-[9/16]',
      filename: `${prefix}-whatsapp-status.mp4`,
    },
    landscape: {
      id: 'landscape',
      label: '16:9 Widescreen',
      platformHint: 'X (Twitter) · YouTube',
      width: 1920,
      height: 1080,
      aspectClass: 'aspect-[16/9]',
      filename: `${prefix}-x-launch.mp4`,
    },
    square: {
      id: 'square',
      label: '1:1 Square',
      platformHint: 'X Feed · Instagram',
      width: 1080,
      height: 1080,
      aspectClass: 'aspect-square',
      filename: `${prefix}-square.mp4`,
    },
  };
}
