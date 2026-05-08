"use client"

import React, { useEffect, useRef, useState } from 'react'

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement | null>(null)
  const ringRef = useRef<HTMLDivElement | null>(null)
  const [isPointer, setIsPointer] = useState(false)

  useEffect(() => {
    const dot = dotRef.current
    const ring = ringRef.current
    if (!dot || !ring) return

    let mouseX = 0
    let mouseY = 0
    let ringX = 0
    let ringY = 0
    let raf = 0

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX
      mouseY = e.clientY
      
      // position dot immediately
      dot.style.transform = `translate3d(${mouseX - 4}px, ${mouseY - 4}px, 0)`
      
      // Check what element is under the cursor
      const elementUnderCursor = document.elementFromPoint(e.clientX, e.clientY)
      if (elementUnderCursor) {
        // Check if element or any parent has cursor-pointer class
        let currentElement: Element | null = elementUnderCursor
        let hasPointerCursor = false
        
        while (currentElement) {
          const computedStyle = window.getComputedStyle(currentElement)
          if (computedStyle.cursor === 'pointer' || 
              currentElement.tagName === 'A' || 
              currentElement.tagName === 'BUTTON' ||
              currentElement.getAttribute('role') === 'button') {
            hasPointerCursor = true
            break
          }
          currentElement = currentElement.parentElement
        }
        
        setIsPointer(hasPointerCursor)
      }
    }

    const animate = () => {
      // lagging ring for trailing effect
      ringX += (mouseX - ringX) * 0.12
      ringY += (mouseY - ringY) * 0.12
      ring.style.transform = `translate3d(${ringX - 18}px, ${ringY - 18}px, 0) rotate(${(ringX + ringY) % 360}deg)`
      raf = requestAnimationFrame(animate)
    }

    // Also check on mouseenter of pointer elements
    const handlePointerEnter = () => setIsPointer(true)
    const handlePointerLeave = () => setIsPointer(false)

    // Add listeners to common pointer elements
    const pointerElements = document.querySelectorAll('a, button, [role="button"], .cursor-pointer')
    pointerElements.forEach(el => {
      el.addEventListener('mouseenter', handlePointerEnter)
      el.addEventListener('mouseleave', handlePointerLeave)
    })

    window.addEventListener('mousemove', onMouseMove)
    raf = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      pointerElements.forEach(el => {
        el.removeEventListener('mouseenter', handlePointerEnter)
        el.removeEventListener('mouseleave', handlePointerLeave)
      })
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <>
      {/* Dot cursor - hidden when over pointer elements */}
      <div
        ref={dotRef}
        style={{ width: 8, height: 8 }}
        className={`pointer-events-none fixed z-50 rounded-full bg-primary/90 mix-blend-screen transition-opacity duration-150 ${
          isPointer ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Ring cursor - hidden when over pointer elements */}
      <div
        ref={ringRef}
        style={{ width: 28, height: 28 }}
        className={`pointer-events-none fixed z-50 rounded-lg border-2 border-primary/60 bg-gradient-to-tr from-white/5 to-white/2 backdrop-blur-sm transition-opacity duration-150 ${
          isPointer ? 'opacity-0' : 'opacity-100'
        }`}
      />
    </>
  )
}