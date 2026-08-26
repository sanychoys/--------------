import { motion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import './Hero.css'
import carBody from '../../assets/CarBody.png'
import wheelFront from '../../assets/WheelFront.png'
import wheelRear from '../../assets/WheelRear.png'

export default function Hero() {
  const [carMoving, setCarMoving] = useState(true)
  const [carSettled, setCarSettled] = useState(false)
  const [carHovered, setCarHovered] = useState(false)
  const counters = useRef<(HTMLSpanElement | null)[]>([])
  const bodyRef = useRef<HTMLImageElement | null>(null)
  const alphaCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const [bodyReady, setBodyReady] = useState(false)
  const heroRef = useRef<HTMLElement | null>(null)
  const textRef = useRef<HTMLDivElement | null>(null)
  const specsRef = useRef<HTMLDivElement | null>(null)
  const carLayerRef = useRef<HTMLDivElement | null>(null)
  const [vehicleStacked, setVehicleStacked] = useState(false)
  const [specsStacked, setSpecsStacked] = useState(false)

  useLayoutEffect(() => {
    const hero = heroRef.current
    const text = textRef.current
    const specs = specsRef.current
    const carLayer = carLayerRef.current
    if (!hero || !text || !specs || !carLayer) return

    let frame = 0

    const clampValue = (min: number, value: number, max: number) => Math.min(Math.max(value, min), max)

    type Bounds = { left: number; top: number; right: number; bottom: number }

    const getTextBounds = (): Bounds => {
      const nodes = Array.from(text.querySelectorAll('.hero-tag, h1, .hero-description')) as HTMLElement[]
      if (!nodes.length) {
        const rect = text.getBoundingClientRect()
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }
      }

      return nodes.reduce<Bounds>((bounds, node) => {
        const rect = node.getBoundingClientRect()
        return {
          left: Math.min(bounds.left, rect.left),
          top: Math.min(bounds.top, rect.top),
          right: Math.max(bounds.right, rect.right),
          bottom: Math.max(bounds.bottom, rect.bottom),
        }
      }, (() => {
        const rect = nodes[0].getBoundingClientRect()
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }
      })())
    }

    const getSpecsColumnWidth = () => {
      const itemWidths = Array.from(specs.querySelectorAll('.spec-item')).map((item) => {
        return Math.ceil((item as HTMLElement).getBoundingClientRect().width)
      })

      // In stacked mode the specs container becomes a wide grid. For the geometry calculation
      // we still need the width of the desktop specs column, not the whole grid width.
      return clampValue(200, Math.max(220, ...itemWidths), 260)
    }

    const applyLayout = () => {
      const heroRect = hero.getBoundingClientRect()
      const textRect = getTextBounds()
      const heroStyles = window.getComputedStyle(hero)
      const specsStyles = window.getComputedStyle(specs)

      const heroWidth = heroRect.width
      const viewportHeight = window.innerHeight
      const paddingTop = parseFloat(heroStyles.paddingTop) || 0
      const paddingLeft = parseFloat(heroStyles.paddingLeft) || 0
      const paddingRight = parseFloat(heroStyles.paddingRight) || 0
      const specsRight = parseFloat(specsStyles.right) || clampValue(24, heroWidth * 0.04, 90)
      const specsWidth = getSpecsColumnWidth()
      const gap = Math.round(clampValue(16, heroWidth * 0.014, 28))
      const textRight = Math.ceil(textRect.right - heroRect.left)
      const textBottom = Math.ceil(textRect.bottom - heroRect.top)

      const carAspectHeight = 680 / 1300
      const carVisualTopOffsetRatio = 0.056
      const desktopCarWidth = 1300
      const desktopLockWidth = 1480
      const desktopCarTop = Math.round(clampValue(180, viewportHeight * 0.27, 300))
      const specsReserve = specsWidth + specsRight + gap
      const horizontalSideLimit = heroWidth - textRight - gap - specsReserve

      const meaningfulSideMin = Math.round(clampValue(560, heroWidth * 0.58, 760))
      const flowWidthLimit = Math.max(280, heroWidth - paddingLeft - paddingRight)
      const specsSafeGap = Math.round(clampValue(18, heroWidth * 0.012, 28))

      let mode: 'side' | 'stacked' = 'side'
      let carWidth = Math.min(desktopCarWidth, heroWidth * 0.85)
      let carLeft = Math.round((heroWidth - carWidth) / 2)
      let carTop = desktopCarTop

      if (heroWidth < desktopLockWidth) {
        const maxSideCarWidth = Math.max(0, Math.min(desktopCarWidth, horizontalSideLimit))

        if (maxSideCarWidth >= meaningfulSideMin) {
          carWidth = maxSideCarWidth
          carLeft = textRight + gap
        } else {
          mode = 'stacked'
          // Do not keep shrinking the car just to preserve the horizontal specs column.
          // In stacked mode the car receives the full safe flow width and the Hero can grow vertically.
          carWidth = Math.min(desktopCarWidth, flowWidthLimit)
          carLeft = paddingLeft
        }

        const visualTopOffset = carWidth * carVisualTopOffsetRatio
        const textAnchoredTop = textBottom + gap - visualTopOffset
        carTop = Math.round(Math.max(paddingTop, textAnchoredTop))
      }

      const carVisualTopOffset = Math.round(carWidth * carVisualTopOffsetRatio)
      const carHeight = Math.round(carWidth * carAspectHeight)
      const stackedPull = Math.round(carVisualTopOffset * 0.78)
      // The ground line/shadow should keep the same desktop placement, but the gap
      // must scale with the current car size so it does not drift away on narrower layouts.
      const groundLineGap = Math.round(clampValue(16, carWidth * 0.027, 35))
      const groundLineAnchorY = Math.round(carHeight * 0.6475 + groundLineGap)
      // Raise only the shadow/line layer everywhere, without moving the car or specs.
      // A base raise works on desktop, and a small extra raise keeps the effect attached
      // to the car on narrower layouts without touching the existing responsive logic.
      const groundLineBaseRaise = clampValue(20, carWidth * 0.022, 34)
      const groundLineNarrowRaise = clampValue(0, (1100 - carWidth) * 0.06, 22)
      const groundLineRaise = Math.round(groundLineBaseRaise + groundLineNarrowRaise)
      const groundLineY = groundLineAnchorY - groundLineRaise

      const groundEffectHeight = Math.round(clampValue(22, heroWidth * 0.032, 44))
      const specsGroundGap = Math.round(clampValue(28, heroWidth * 0.024, 46))
      const panelBottomSafe = Math.round(clampValue(36, heroWidth * 0.026, 72))

      hero.style.setProperty('--car-left', `${Math.round(carLeft)}px`)
      hero.style.setProperty('--car-top', `${carTop}px`)
      hero.style.setProperty('--car-width', `${Math.round(carWidth)}px`)
      hero.style.setProperty('--car-flow-width', `${Math.round(carWidth)}px`)
      hero.style.setProperty('--car-height', `${carHeight}px`)
      hero.style.setProperty('--car-gap', `${gap}px`)
      hero.style.setProperty('--car-visual-top-offset', `${carVisualTopOffset}px`)
      hero.style.setProperty('--car-stack-pull', `${stackedPull}px`)
      hero.style.setProperty('--ground-line-gap', `${groundLineGap}px`)
      hero.style.setProperty('--ground-line-y', `${groundLineY}px`)
      hero.style.setProperty('--specs-ground-anchor-y', `${groundLineAnchorY}px`)

      const carLayerRect = carLayer.getBoundingClientRect()
      const measuredCarLeft = Math.round(carLayerRect.left - heroRect.left)
      const measuredCarWidth = Math.round(carLayerRect.width || carWidth)
      const safeCarLeft = Number.isFinite(measuredCarLeft) ? measuredCarLeft : carLeft
      const safeCarWidth = Number.isFinite(measuredCarWidth) && measuredCarWidth > 0 ? measuredCarWidth : carWidth

      // Prefer the desktop/right-side specs layout whenever it physically fits.
      // The car stays untouched: the decision is based only on the current measured car edge,
      // the Hero bounds, and the real desktop column width of the specs block.
      const carVisualRight = Math.round(safeCarLeft + safeCarWidth * 0.954)
      const specsSideLeft = Math.round(heroWidth - specsRight - specsWidth)
      const specsSideRight = Math.round(heroWidth - specsRight)
      const availableRightSpace = specsSideLeft - carVisualRight
      const specsFitsContainer = specsSideLeft >= paddingLeft && specsSideRight <= heroWidth - Math.min(16, paddingRight)
      const specsHasSafeGap = availableRightSpace >= specsSafeGap
      const specsShouldStack = !(specsFitsContainer && specsHasSafeGap)

      const rowWidth = Math.max(1, mode === 'stacked' ? Math.min(carWidth, flowWidthLimit) : Math.min(carWidth, heroWidth - paddingLeft - paddingRight))
      const rowFont = Math.round(clampValue(14, rowWidth / 24, 38) * 10) / 10
      const rowSmallFont = Math.round(clampValue(8, rowWidth / 54, 15) * 10) / 10
      const rowLabelFont = Math.round(clampValue(7, rowWidth / 72, 11) * 10) / 10
      const rowLabelSpacing = Math.round(clampValue(0.35, rowWidth / 380, 3) * 100) / 100
      const rowItemPadding = Math.round(clampValue(5, rowWidth / 55, 18))
      const rowGap = Math.round(clampValue(4, rowWidth / 52, 20))
      const specsRowHeight = Math.round(clampValue(46, rowWidth / 10.5, 82))
      const measuredSpecsItems = Array.from(specs.querySelectorAll('.spec-item')) as HTMLElement[]
      const specsColumnGap = 22
      const specsColumnHeight = Math.round(
        measuredSpecsItems.reduce((total, item) => total + item.getBoundingClientRect().height, 0)
        + Math.max(0, measuredSpecsItems.length - 1) * specsColumnGap
      )
      const sideSpecsHeight = clampValue(280, specsColumnHeight || specs.getBoundingClientRect().height, 380)

      const lineAndShadowBottom = carTop + groundLineY + groundEffectHeight / 2
      const stackedSpecsBottom = carTop + groundLineAnchorY + specsGroundGap + specsRowHeight
      const sideSpecsSafeHeight = sideSpecsHeight + panelBottomSafe * 2
      const compositionFloor = clampValue(560, heroWidth * 0.42, 820)

      const contentBottom = mode === 'stacked'
        ? Math.max(
            textBottom,
            lineAndShadowBottom,
            stackedSpecsBottom,
          )
        : Math.max(
            textBottom,
            lineAndShadowBottom,
            specsShouldStack ? stackedSpecsBottom : 0,
            specsShouldStack ? 0 : sideSpecsSafeHeight - panelBottomSafe,
          )

      // The panel height is now content-driven instead of viewport-locked.
      // This preserves a real bottom safe area under specs/ground effects, but prevents
      // huge empty black zones on very wide or intermediate screens.
      const responsiveMinHeight = Math.round(Math.max(
        contentBottom + panelBottomSafe,
        compositionFloor,
      ))

      hero.style.setProperty('--specs-safe-gap', `${specsSafeGap}px`)
      hero.style.setProperty('--specs-row-width', `${Math.round(rowWidth)}px`)
      hero.style.setProperty('--specs-row-font', `${rowFont}px`)
      hero.style.setProperty('--specs-row-small-font', `${rowSmallFont}px`)
      hero.style.setProperty('--specs-row-label-font', `${rowLabelFont}px`)
      hero.style.setProperty('--specs-row-label-spacing', `${rowLabelSpacing}px`)
      hero.style.setProperty('--specs-row-item-padding', `${rowItemPadding}px`)
      hero.style.setProperty('--specs-row-gap', `${rowGap}px`)
      hero.style.setProperty('--specs-ground-gap', `${specsGroundGap}px`)
      hero.style.setProperty('--hero-responsive-min-height', `${responsiveMinHeight}px`)

      setVehicleStacked((current) => (current === (mode === 'stacked') ? current : mode === 'stacked'))
      setSpecsStacked((current) => (current === specsShouldStack ? current : specsShouldStack))
    }

    const scheduleLayout = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(applyLayout)
    }

    const observer = new ResizeObserver(scheduleLayout)
    observer.observe(hero)
    observer.observe(text)
    observer.observe(specs)
    observer.observe(carLayer)
    window.addEventListener('resize', scheduleLayout)
    window.addEventListener('orientationchange', scheduleLayout)
    scheduleLayout()

    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', scheduleLayout)
      window.removeEventListener('orientationchange', scheduleLayout)
    }
  }, [])

  useEffect(() => {
    const stopWheelsTimer = window.setTimeout(() => {
      setCarMoving(false)
      window.setTimeout(() => setCarSettled(true), 1000)
    }, 1800)

    return () => window.clearTimeout(stopWheelsTimer)
  }, [])

  useEffect(() => {
    const timeouts: number[] = []

    counters.current.forEach((el, index) => {
      if (!el) return

      const target = Number(el.dataset.target)
      let value = 0
      const duration = 1600
      const startDelay = 2200 + index * 250

      const timer = window.setTimeout(() => {
        const start = performance.now()

        const animate = (time: number) => {
          const progress = Math.min((time - start) / duration, 1)
          value = Math.floor(progress * target)
          el.textContent = String(value)

          if (progress < 1) {
            requestAnimationFrame(animate)
          } else {
            el.textContent = String(target)
            el.classList.add('counter-finished')
          }
        }

        requestAnimationFrame(animate)
      }, startDelay)

      timeouts.push(timer)
    })

    return () => {
      timeouts.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])

  const handleBodyLoad = () => {
    const img = bodyRef.current
    if (!img) return

    // Mobile browsers can aggressively drop large GPU/canvas layers after an animation
    // finishes. The alpha canvas is only needed for precise desktop hover detection,
    // so we skip that expensive copy on touch devices and keep the car body as a plain image.
    const canUsePreciseHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (!canUsePreciseHover) {
      alphaCanvasRef.current = null
      setBodyReady(true)
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) {
      setBodyReady(true)
      return
    }

    context.drawImage(img, 0, 0)
    alphaCanvasRef.current = canvas
    setBodyReady(true)
  }

  const handleCarMove = (event: MouseEvent<HTMLDivElement>) => {
    const img = bodyRef.current
    const canvas = alphaCanvasRef.current
    if (!img || !canvas || !bodyReady) return

    const rect = img.getBoundingClientRect()
    const scale = Math.min(rect.width / img.naturalWidth, rect.height / img.naturalHeight)
    const renderedWidth = img.naturalWidth * scale
    const renderedHeight = img.naturalHeight * scale
    const offsetX = (rect.width - renderedWidth) / 2
    const offsetY = (rect.height - renderedHeight) / 2

    const localX = event.clientX - rect.left - offsetX
    const localY = event.clientY - rect.top - offsetY

    const x = Math.floor(localX / scale)
    const y = Math.floor(localY / scale)

    if (x < 0 || y < 0 || x >= img.naturalWidth || y >= img.naturalHeight) {
      setCarHovered(false)
      return
    }

    const context = canvas.getContext('2d')
    const alpha = context?.getImageData(x, y, 1, 1).data[3] ?? 0
    setCarHovered(alpha > 30)
  }

  return (
    <section ref={heroRef} className={`hero ${vehicleStacked ? 'hero--vehicle-stacked' : ''} ${specsStacked ? 'hero--specs-stacked' : ''}`}>
      <div className="hero-content" ref={textRef}>
        <span className="hero-tag">AUDI RS PERFORMANCE</span>
        <div className="hero-title-frame">
          <span className="hero-title-corner hero-title-corner--tl" aria-hidden="true" />
          <h1>
            PURE
            <br />
            ENGINEERING.
            <br />
            UNLEASHED.
          </h1>
          <span className="hero-title-corner hero-title-corner--br" aria-hidden="true" />
        </div>
        <p className="hero-description">
          Precision engineering.
          <br />
          Uncompromising performance.
          <br />
          Designed for the ultimate drive.
        </p>
      </div>

      <div className="hero-vehicle-area">
        <div className="car-geometry-layer" ref={carLayerRef}>
          <motion.div
            className="car-scene"
        initial={{ x: 1600, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="car-master">
          <div className={`car-shadow ${!carMoving ? 'car-shadow--visible' : ''}`} />
          <div
            className={`car-body-shell ${carSettled ? 'body-suspension-active' : ''}`}
            onMouseMove={handleCarMove}
            onMouseLeave={() => setCarHovered(false)}
          >
            <img
              className="car-body"
              ref={bodyRef}
              onLoad={handleBodyLoad}
              src={carBody}
              alt="Audi RS car body"
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              draggable={false}
            />
            <div className={`car-light-sweep ${carHovered ? 'car-light-sweep-active' : ''}`} />
          </div>
          <div className={`wheel wheel-front ${carMoving ? 'wheel-active' : 'wheel-stop'}`}>
            <img src={wheelFront} alt="Front wheel" />
          </div>
          <div className={`wheel wheel-rear ${carMoving ? 'wheel-active' : 'wheel-stop'}`}>
            <img src={wheelRear} alt="Rear wheel" />
          </div>
        </div>
          </motion.div>
          <div
            className={`car-ground-effects ${!carMoving ? 'car-ground-effects--visible' : ''}`}
            aria-hidden="true"
          >
            <span className="ground-soft-shadow" />
            <span className="ground-light-line" />
            <span className="ground-light-spark ground-light-spark--one" />
            <span className="ground-light-spark ground-light-spark--two" />
            <span className="ground-light-spark ground-light-spark--three" />
            <span className="ground-bengal-spark ground-bengal-spark--one" />
            <span className="ground-bengal-spark ground-bengal-spark--two" />
            <span className="ground-bengal-spark ground-bengal-spark--three" />
            <span className="ground-bengal-spark ground-bengal-spark--four" />
            <span className="ground-bengal-spark ground-bengal-spark--five" />
            <span className="ground-bengal-spark ground-bengal-spark--six" />
            <span className="ground-red-glow ground-red-glow--one" />
            <span className="ground-red-glow ground-red-glow--two" />
          </div>
        </div>

        <div className="performance-specs" ref={specsRef}>
        <motion.div className="spec-item" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2, duration: 0.8 }}>
          <span>POWER</span>
          <strong><span ref={(el) => { counters.current[0] = el }} data-target="600">0</span> <small>HP</small></strong>
        </motion.div>
        <motion.div className="spec-item" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.15, duration: 0.8 }}>
          <span>TORQUE</span>
          <strong><span ref={(el) => { counters.current[1] = el }} data-target="800">0</span> <small>Nm</small></strong>
        </motion.div>
        <motion.div className="spec-item" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.3, duration: 0.8 }}>
          <span>0-100 KM/H</span>
          <strong><span ref={(el) => { counters.current[2] = el }} data-target="3">0</span><small>.3 S</small></strong>
        </motion.div>
        <motion.div className="spec-item" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.3, duration: 0.8 }}>
          <span>DRIVE</span>
          <strong className="spec-letter"><motion.span initial={{ letterSpacing: '20px', opacity: 0 }} animate={{ letterSpacing: '-1px', opacity: 1 }} transition={{ delay: 2.55, duration: 0.8 }}>QUATTRO</motion.span></strong>
        </motion.div>
        </div>
      </div>

    </section>
  )
}
