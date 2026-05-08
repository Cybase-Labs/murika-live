'use client';

import Image, { ImageProps } from 'next/image';
import { useState } from 'react';
import clsx from 'clsx';

type AdaptiveImageProps = ImageProps;

export default function AdaptiveImage({
  className,
  onLoad,
  priority = false,
  sizes = '100vw',
  placeholder,
  blurDataURL,
  ...props
}: AdaptiveImageProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <Image
      {...props}
      priority={priority}
      sizes={sizes}
      fill={props.width && props.height ? false : true}
      placeholder={blurDataURL ? 'blur' : placeholder}
      blurDataURL={blurDataURL}
      className={clsx(
        'bg-gray-300',
        'transition-opacity duration-300 ease-in-out',
        loaded ? 'opacity-100' : 'opacity-0',

        // force override
        '![position:inherit]',

        className
      )}
      onLoad={e => {
        setLoaded(true);
        onLoad?.(e);
      }}
    />
  );
}
