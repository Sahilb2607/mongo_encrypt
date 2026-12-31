import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'

export function ContainerScroll({ titleComponent, children }) {
  const containerRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  })
  const rotate = useTransform(scrollYProgress, [0, 0.5, 1], [20, 0, -10])
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.84, 1, 0.93])
  const translate = useTransform(scrollYProgress, [0, 0.5, 1], [100, 0, -70])
  const titleTranslate = useTransform(scrollYProgress, [0, 0.5, 1], [30, 0, -16])

  return (
    <section className="container-scroll" ref={containerRef}>
      <motion.div className="scroll-title" style={{ y: titleTranslate }}>
        {titleComponent}
      </motion.div>
      <motion.div className="scroll-card" style={{ rotateX: rotate, scale, y: translate }}>
        {children}
      </motion.div>
    </section>
  )
}
