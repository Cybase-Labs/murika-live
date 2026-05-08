'use client'

import React, { useState, useEffect } from 'react'

const authImages = [
  '/images/auth/122879.jpg.jpeg',
  '/images/auth/2148171587.jpg.jpeg',
  '/images/auth/portrait-scary-african-shaman-female-with-petrified-cracked-skin-dreadlocks-holds-traditional-mask-dark-background-make-up-concept.jpg.jpeg',
]

const pickRandomAuthImage = () => authImages[Math.floor(Math.random() * authImages.length)]

type AuthArtworkImageProps = {
  className?: string
  alt?: string
}

export default function AuthArtworkImage({ className = '', alt = 'Arts collage' }: AuthArtworkImageProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)

  useEffect(() => {
    setSelectedImage(pickRandomAuthImage())
  }, [])

  if (!selectedImage) {
    return <div className={`${className} bg-gray-50`} />
  }

  return <img src={selectedImage} alt={alt} className={className} />
}
