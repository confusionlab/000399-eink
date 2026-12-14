import { useConvex } from 'convex/react'
import { useEffect, useState } from 'react'
import { api } from '../convex/_generated/api'
import { Editor } from './components/Editor'
import { PasscodeGate } from './components/PasscodeGate'

const STORAGE_KEY = 'eink-passcode'

export default function App() {
  const convex = useConvex()
  const [passcode, setPasscode] = useState<string | null>(null)
  const [checkingSaved, setCheckingSaved] = useState(() => localStorage.getItem(STORAGE_KEY) !== null)

  // Re-check a remembered passcode, in case it has been changed since.
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return
    convex
      .query(api.posts.checkPasscode, { passcode: saved })
      .then((ok) => (ok ? setPasscode(saved) : localStorage.removeItem(STORAGE_KEY)))
      .catch(() => {})
      .finally(() => setCheckingSaved(false))
  }, [convex])

  if (checkingSaved) return null
  if (!passcode) {
    return (
      <PasscodeGate
        onUnlock={(code) => {
          localStorage.setItem(STORAGE_KEY, code)
          setPasscode(code)
        }}
      />
    )
  }
  return <Editor passcode={passcode} />
}
