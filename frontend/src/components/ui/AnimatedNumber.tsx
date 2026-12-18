import { animate, useReducedMotion, useMotionValue, useTransform, motion } from 'framer-motion'
import { useEffect } from 'react'

export function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const reduced = useReducedMotion()
  const mv = useMotionValue(0)
  const rounded = useTransform(mv, (v) => v.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }))
  useEffect(() => {
    if (reduced) { mv.set(value); return }
    const c = animate(mv, value, { duration: 0.9, ease: [0.2, 0.7, 0.2, 1] })
    return () => c.stop()
  }, [mv, value, reduced])
  return <motion.span>{rounded}</motion.span>
}
