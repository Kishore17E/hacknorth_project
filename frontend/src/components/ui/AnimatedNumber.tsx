import { animate, useMotionValue, useTransform, motion } from 'framer-motion'
import { useEffect } from 'react'

export function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const mv = useMotionValue(0)
  const rounded = useTransform(mv, (v) => v.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }))
  useEffect(() => {
    const c = animate(mv, value, { duration: 0.9, ease: [0.2, 0.7, 0.2, 1] })
    return () => c.stop()
  }, [mv, value])
  return <motion.span>{rounded}</motion.span>
}
