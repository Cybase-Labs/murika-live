"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { locales } from "@/i18n/config"
import { Locale } from "@/types"
import { useLocale } from "next-intl"

const FlagIcon = ({ code }: { code: string }) => {
  if (code === "fr") {
    return (
      <svg width="18" height="12" viewBox="0 0 3 2" className="block" xmlns="http://www.w3.org/2000/svg">
        <rect width="1" height="2" x="0" y="0" fill="#0055A4" />
        <rect width="1" height="2" x="1" y="0" fill="#FFFFFF" />
        <rect width="1" height="2" x="2" y="0" fill="#EF4135" />
      </svg>
    )
  }
  if (code === "en") {
    return (
      <svg width="18" height="12" viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg" className="block">
        <rect width="60" height="30" fill="#012169" />
        <path d="M0 0 L60 30 M60 0 L0 30" stroke="#fff" strokeWidth="6" />
        <path d="M0 0 L60 30 M60 0 L0 30" stroke="#C8102E" strokeWidth="4" />
        <path d="M30 0 L30 30 M0 15 L60 15" stroke="#fff" strokeWidth="10" />
        <path d="M30 0 L30 30 M0 15 L60 15" stroke="#C8102E" strokeWidth="6" />
      </svg>
    )
  }
  if (code === "rw") {
    return (
      <svg width="18" height="12" viewBox="0 0 3 2" xmlns="http://www.w3.org/2000/svg" className="block">
        <rect width="3" height="2" fill="#00A3DD" />
        <rect width="3" height="1.2" y="0.8" fill="#FCD116" />
        <rect width="3" height="0.6" y="1.4" fill="#009E60" />
      </svg>
    )
  }
  return <span>{code.toUpperCase()}</span>
}

export default function LanguagePill() {
  const pathname = usePathname() || "/"
  const currentLocale = useLocale() as Locale
  const current = locales.includes(currentLocale) ? currentLocale : locales[0]

  const [open, setOpen] = useState(false)
  const [flip, setFlip] = useState(false)

  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const buildHref = (loc: Locale) => {
    const segments = pathname.split("/")
    const newSegments = [...segments]
    if (newSegments.length > 1 && locales.includes(newSegments[1] as Locale)) {
      newSegments[1] = loc
    } else {
      newSegments.splice(1, 0, loc)
    }
    return newSegments.join("/") || "/"
  }

  useEffect(() => {
    if (!open || !buttonRef.current || !menuRef.current) return

    const buttonRect = buttonRef.current.getBoundingClientRect()
    const menuHeight = menuRef.current.offsetHeight
    const spaceBelow = window.innerHeight - buttonRect.bottom

    setFlip(spaceBelow < menuHeight)
  }, [open])

  return (
    <div className="relative text-right">
      <button
        ref={buttonRef}
        onClick={() => setOpen((s) => !s)}
        className="inline-flex items-center gap-2 border rounded-full px-3 py-1 text-sm shadow-sm bg-white"
        aria-haspopup="true"
        aria-expanded={open}
      >
        <span className="text-sm">
          <FlagIcon code={current} />
        </span>
        <span className="font-medium text-sm">{current.toUpperCase()}</span>
        <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div
          ref={menuRef}
          className={`absolute right-0 w-36 bg-white border rounded shadow-md z-20
            ${flip ? "bottom-full mb-2" : "top-full mt-2"}
          `}
        >
          {locales.map((loc) => (
            <Link
              key={loc}
              href={buildHref(loc)}
              locale={false}
              className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50"
            >
              <span className="w-4 h-3 block">
                <FlagIcon code={loc} />
              </span>
              <span className="text-sm">{loc.toUpperCase()}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
