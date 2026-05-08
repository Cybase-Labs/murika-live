"use client"

import React, { useEffect, useRef } from 'react'

export default function InteractiveBackground() {
  const ref = useRef<HTMLDivElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = ref.current
    const container = containerRef.current
    if (!el || !container) return

    let lastScroll = window.scrollY
    let raf = 0

    const onScroll = () => {
      lastScroll = window.scrollY
      
      // Calculate opacity based on scroll position (fade out after 100vh)
      const viewportHeight = window.innerHeight
      const opacity = Math.max(0, 1 - (lastScroll / viewportHeight) * 1.5)
      container.style.opacity = opacity.toString()
    }

    const animate = () => {
      // move blobs at different speeds for parallax
      const blobs = el.querySelectorAll<HTMLElement>('[data-blob]')
      blobs.forEach((b, i) => {
        const speed = 0.15 + i * 0.05
        const y = lastScroll * speed
        const rotate = (lastScroll * 0.02 * (i % 2 === 0 ? 1 : -1)) % 360
        b.style.transform = `translate3d(0, ${y}px, 0) rotate(${rotate}deg)`
      })
      raf = requestAnimationFrame(animate)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    // Initialize opacity
    onScroll()
    raf = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div 
      ref={containerRef} 
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-opacity duration-300"
      style={{ maxHeight: '100vh' }}
    >
      <div ref={ref} className="absolute inset-0">
        <div className="absolute left-10 top-20 w-72 h-72 rounded-3xl blur-3xl opacity-60 bg-gradient-to-tr from-purple-400 to-pink-400" data-blob />
        <div className="absolute right-24 top-40 w-56 h-56 rounded-2xl blur-2xl opacity-50 bg-gradient-to-tr from-teal-300 to-cyan-500" data-blob />
        <div className="absolute left-1/2 -translate-x-1/2 top-[40vh] w-96 h-96 rounded-full blur-3xl opacity-30 bg-gradient-to-tr from-yellow-300 to-pink-300" data-blob />
      </div>
    </div>
  )
}