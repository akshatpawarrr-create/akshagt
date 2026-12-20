import React, { useState } from 'react';
import { getVariantFilterClass, isSafeUrl } from '../lib/catalog';
import type { VariantFilterToken } from '../types/store';

interface SmartImageProps {
  src: string;
  alt: string;
  filterToken?: VariantFilterToken;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  filterToken = 'none',
  className = '',
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);
  const safeSrc = isSafeUrl(src) ? src : '';

  if (!safeSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F1F1EF] text-[#666663] px-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="font-display text-lg tracking-wider text-[#111111]">MEN&apos;S WEAR</span>
        <span className="text-xs mt-1 text-[#666663] max-w-[180px] truncate">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} ${getVariantFilterClass(filterToken)}`}
    />
  );
};
