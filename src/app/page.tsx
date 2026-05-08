"use client"

import React, { useState, useEffect } from 'react'
import { redirect, useRouter } from 'next/navigation'
import { defaultLocale } from '../i18n/config'

export default function RootPage() {
  redirect('/en')
  // const router = useRouter()
  // const [code, setCode] = useState('')
  // const [error, setError] = useState('')
  // const [loading, setLoading] = useState(false)

  // const handleContinue = async (e?: React.FormEvent) => {
  //   e?.preventDefault()
  //   setError('')
  //   setLoading(true)
  //   try {
  //     const res = await fetch('/api/preview', {
  //       method: 'POST',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify({ password: code }),
  //     })

  //     if (res.ok) {
  //       try {
  //         localStorage.setItem('murika_preview_unlocked', 'true')
  //       } catch { }
  //       router.push(`/${defaultLocale}`)
  //       return
  //     }

  //     setError('The access code you entered is incorrect. Please try again.')
  //   } catch (e) {
  //     setError('An error occurred. Please try again.')
  //   } finally {
  //     setLoading(false)
  //   }
  // }

  // useEffect(() => {
  //   try {
  //     const unlocked = typeof window !== 'undefined' && localStorage.getItem('murika_preview_unlocked')
  //     if (unlocked === 'true') {
  //       router.replace(`/${defaultLocale}`)
  //     }
  //   } catch (e) {
  //     // ignore
  //   }
  // }, [router])

  // return (
  //   <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-white via-gray-50 to-gray-100 px-4">
  //     <div className="max-w-2xl w-full bg-white rounded-2xl shadow-lg p-10">
  //       <div className="flex items-center gap-4 mb-6">
  //         <div className="w-12 h-12 rounded-md bg-black flex items-center justify-center text-white font-bold">M</div>
  //         <div>
  //           <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900">
  //             Welcome to Murika
  //           </h1>
  //           <p className="text-sm text-gray-500">Preview access - controlled release</p>
  //         </div>
  //       </div>

  //       <p className="text-gray-700 mb-6">
  //         Murika is currently in a controlled preview phase as we finalize testing and refinements. Access is available only to invited users ahead of the public release.
  //       </p>

  //       <form onSubmit={handleContinue} className="space-y-4">
  //         <label className="block text-sm font-medium text-gray-700">Please enter your secure access code to proceed.</label>
  //         <input
  //           aria-label="Enter access code"
  //           placeholder="Enter access code"
  //           value={code}
  //           onChange={(e) => setCode(e.target.value)}
  //           className="mt-1 block w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
  //         />

  //         {error && <div className="text-red-600 text-sm">{error}</div>}

  //         <div>
  //           <button
  //             type="submit"
  //             disabled={loading}
  //             className="w-full inline-flex justify-center items-center px-4 py-3 bg-primary text-white rounded-lg hover:opacity-95 shadow disabled:opacity-60"
  //           >
  //             {loading ? 'Checking…' : 'Continue'}
  //           </button>
  //         </div>
  //       </form>

  //       <p className="text-xs text-gray-400 mt-6">If you believe you should have access, contact the Murika team.</p>
  //     </div>
  //   </div>
  // )
}
