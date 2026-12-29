import React, { useState } from 'react';
import { Camera } from 'lucide-react';

interface MediaFrameProps {
  src?: string | null;
  alt: string;
  className?: string;
  aspectClass?: string;
}

export const MediaFrame: React.FC<MediaFrameProps> = ({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} ${className} flex flex-col items-center justify-center bg-gradient-to-br from-[#153B2E] via-[#1B4A41] to-[#0F5C7E] text-white/85 px-4 text-center`}
        role="img"
        aria-label={alt}
      >
        <Camera className="w-7 h-7 mb-2 opacity-75" strokeWidth={1.5} />
        <span className="text-xs font-medium tracking-wide opacity-90 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} ${className} overflow-hidden bg-[#E9EFEC]`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
};

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Renders the user-provided Godari Sithralu circular emblem cropped cleanly
 * from /assets/aistudio/image_f174fe6a.png (517x272) without surrounding profile UI.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', className = '' }) => {
  const dim = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-16 h-16' : 'w-10 h-10';
  return (
    <div
      className={`${dim} ${className} relative rounded-full overflow-hidden shrink-0 border border-[#DEE6E1] bg-[#E8F4FA] shadow-xs`}
      aria-hidden="true"
    >
      <img
        src="/assets/aistudio/image_f174fe6a.png"
        alt="Godavari Sithralu Logo"
        referrerPolicy="no-referrer"
        className="absolute max-w-none pointer-events-none select-none"
        style={{
          width: '342%',
          height: 'auto',
          left: '-136%',
          top: '-53.5%',
        }}
      />
    </div>
  );
};
