import React from 'react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { chapters } from './chapters.js'

const WorldCanvas = lazy(() => import('./WorldCanvas.jsx'))

const soundClips = {
  music: 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Wholesome_by_Kevin_MacLeod.ogg',
  hospital: 'https://upload.wikimedia.org/wikipedia/commons/e/e1/Heart_Monitor_Beep--freesound.org.mp3',
  ambulance: 'https://upload.wikimedia.org/wikipedia/commons/8/81/Ambulance_Sounds2.wav',
  rocket: 'https://www.nasa.gov/wp-content/uploads/2015/01/663784main_SLS_Audio_D.mp3',
}

function makeSoundscape(initialChapter) {
  // A quiet music bed can sit beneath one scene recording. Scene effects replace
  // each other, and lower the music while they play.
  const music = new Audio(soundClips.music)
  music.preload = 'auto'
  music.loop = true
  music.volume = 0.14
  music.play().catch(() => {})
  const player = new Audio()
  player.preload = 'auto'
  player.volume = 0.52
  let currentSource = ''
  let launchStarted = false
  let sceneDuck = false

  const playClip = (source, { loop = false, startAt = 0 } = {}) => {
    if (currentSource === source && !player.paused) return
    player.pause()
    player.currentTime = 0
    player.src = source
    player.loop = loop
    currentSource = source
    player.addEventListener('loadedmetadata', () => {
      if (startAt > 0 && Number.isFinite(player.duration) && player.duration > startAt) player.currentTime = startAt
    }, { once: true })
    player.load()
    // Start playback within the visitor's click gesture; wait for metadata only
    // to seek the NASA recording to the countdown / liftoff portion.
    player.play().catch(() => {})
  }

  const update = (chapterIndex) => {
    if (chapterIndex >= 8) {
      player.pause()
      currentSource = ''
      sceneDuck = false
      music.pause()
      return
    }
    music.play().catch(() => {})
    if (chapterIndex === 1) {
      playClip(soundClips.hospital, { loop: true })
      sceneDuck = true
    } else if (chapterIndex === 2) {
      playClip(soundClips.ambulance, { loop: true })
      sceneDuck = true
    } else {
      player.pause()
      currentSource = ''
      sceneDuck = false
    }
  }
  update(initialChapter)

  return {
    update,
    updateProgress: (progress) => {
      if (progress >= 6.72 && !launchStarted) {
        launchStarted = true
        playClip(soundClips.rocket)
        sceneDuck = true
      } else if (progress < 6.5 && launchStarted) {
        launchStarted = false
        update(Math.round(progress))
      }
      // The score grows gently over the journey and ducks under scene audio.
      music.volume = sceneDuck ? 0.045 : 0.085 + Math.min(1, progress / 8) * 0.055
    },
    stop: () => {
      player.pause()
      player.removeAttribute('src')
      player.load()
      music.pause()
      music.removeAttribute('src')
      music.load()
    },
  }
}

function ChapterNavigation({ activeChapter, reducedMotion }) {
  const jumpTo = (index) => {
    document.getElementById(chapters[index].id)?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <nav className="chapter-nav" aria-label="Story chapters">
      {chapters.map((chapter, index) => (
        <button
          className={`chapter-nav__item ${activeChapter === index ? 'is-active' : ''}`}
          key={chapter.id}
          type="button"
          onClick={() => jumpTo(index)}
          aria-label={`Go to chapter ${chapter.marker}: ${chapter.label}`}
          aria-current={activeChapter === index ? 'step' : undefined}
        >
          <span className="chapter-nav__dot" aria-hidden="true" />
          <span className="chapter-nav__label">{chapter.label}</span>
        </button>
      ))}
    </nav>
  )
}

function SoundToggle({ enabled, onToggle }) {
  return (
    <button
      className={`sound-toggle ${enabled ? 'is-on' : ''}`}
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Turn the city sound off' : 'Turn the city sound on'}
    >
      <span className="sound-toggle__icon" aria-hidden="true">{enabled ? '♫' : '♪'}</span>
      <span>{enabled ? 'Sound on' : 'Sound off'}</span>
    </button>
  )
}

function StoryPanel({ chapter, index, total }) {
  const Heading = index === 0 ? 'h1' : 'h2'
  return (
    <section
      className={`story-stop story-stop--${chapter.tone}`}
      id={chapter.id}
      aria-labelledby={`${chapter.id}-title`}
    >
      <div className={`story-panel ${index % 2 === 0 ? 'story-panel--left' : 'story-panel--right'}`}>
        <p className="story-panel__eyebrow">
          <span>{chapter.marker} / {String(total).padStart(2, '0')}</span>
          {chapter.eyebrow}
        </p>
        <Heading className="story-panel__heading" id={`${chapter.id}-title`}>{chapter.title}</Heading>
        <p className="story-panel__body">{chapter.body}</p>
        {chapter.project && (
          <div className="project-note">
            <p className="project-note__label">In this chapter</p>
            <h2>{chapter.project}</h2>
            <p>{chapter.detail}</p>
          </div>
        )}
        {chapter.collaboration && <p className="collaboration-note">{chapter.collaboration}</p>}
        {chapter.tags.length > 0 && (
          <ul className="skill-list" aria-label="Skills and topics">
            {chapter.tags.map((tag) => <li key={tag}>{tag}</li>)}
          </ul>
        )}
        {chapter.links.length > 0 && (
          <div className="story-links">
            {chapter.links.map((link) => (
              <a href={link.href} key={link.href} target="_blank" rel="noreferrer">
                {link.label}<span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        )}
        {chapter.sideProjects?.length > 0 && (
          <details className="side-projects">
            <summary>Other projects on this route</summary>
            <ul>
              {chapter.sideProjects.map((project) => (
                <li key={project.href}>
                  <a href={project.href} target="_blank" rel="noreferrer">{project.title}<span aria-hidden="true">↗</span></a>
                  <p>{project.detail}</p>
                </li>
              ))}
            </ul>
          </details>
        )}
        {chapter.note && <p className="story-panel__note">{chapter.note}</p>}
      </div>
      <span className="story-stop__edge" aria-hidden="true">{chapter.label}</span>
    </section>
  )
}

function LandingPage({ onStart }) {
  return (
    <section className="landing-screen" aria-labelledby="landing-title">
      <div className="landing-screen__content">
        <p className="landing-screen__eyebrow"><span /> Portfolio / Nairobi, Kenya</p>
        <h1 id="landing-title" className="landing-screen__title">
          <span>Ralph Kamuya</span>
          <em>— a visual portfolio</em>
        </h1>
        <div className="landing-screen__details">
          <p className="landing-screen__intro">
            I’ve completed classes for my Software Engineering degree, with graduation expected
            in September 2027. My projects explore problems in health, learning, emergency
            response, employment, and travel.
          </p>
          <dl className="landing-facts">
            <div><dt>Study</dt><dd>Software Engineering · classes complete</dd></div>
            <div><dt>Graduation</dt><dd>Expected September 2027</dd></div>
            <div><dt>Currently curious about</dt><dd>AI, cybersecurity, and what else software can make possible</dd></div>
          </dl>
        </div>
        <div className="landing-screen__actions">
          <button className="start-journey" type="button" onClick={onStart}>
            Start journey <span aria-hidden="true">↘</span>
          </button>
          <a href="mailto:ralphkamuya6@gmail.com">ralphkamuya6@gmail.com <span aria-hidden="true">↗</span></a>
          <a href="https://github.com/kamuyaaa" target="_blank" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a>
        </div>
        <p className="landing-screen__hint">A story told through the work, the people, and the questions that brought me here.</p>
      </div>
      <div className="landing-screen__index" aria-hidden="true"><span>00</span><i /> 09</div>
    </section>
  )
}

export default function App() {
  const [journeyProgress, setJourneyProgress] = useState(0)
  const [activeChapter, setActiveChapter] = useState(0)
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [journeyStarted, setJourneyStarted] = useState(false)
  const soundRef = useRef(null)
  const lookRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(query.matches)
    update()
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])

  useEffect(() => {
    const movePointer = (event) => {
      lookRef.current = {
        x: (event.clientX / window.innerWidth) * 2 - 1,
        y: 1 - (event.clientY / window.innerHeight) * 2,
      }
    }
    window.addEventListener('pointermove', movePointer, { passive: true })
    return () => window.removeEventListener('pointermove', movePointer)
  }, [])

  const updateScroll = useCallback(() => {
    const currentY = window.scrollY
    if (currentY > window.innerHeight * 0.85) setJourneyStarted(true)
    const anchors = chapters.map((chapter) => document.getElementById(chapter.id)?.offsetTop ?? 0)
    let segment = 0
    while (segment < anchors.length - 1 && currentY >= anchors[segment + 1]) segment += 1
    const start = anchors[segment] ?? 0
    const end = segment === anchors.length - 1
      ? Math.max(start, document.documentElement.scrollHeight - window.innerHeight)
      : anchors[segment + 1] ?? start
    const local = end > start ? Math.max(0, Math.min(1, (currentY - start) / (end - start))) : 0
    const progress = Math.min(chapters.length - 1, segment + local)
    setJourneyProgress(reducedMotion ? Math.round(progress) : progress)
    setActiveChapter(Math.min(chapters.length - 1, Math.round(progress)))
  }, [reducedMotion])

  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(updateScroll)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    onScroll()
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [updateScroll])

  useEffect(() => {
    soundRef.current?.update(activeChapter)
  }, [activeChapter])

  useEffect(() => {
    soundRef.current?.updateProgress(journeyProgress)
  }, [journeyProgress])

  useEffect(() => () => soundRef.current?.stop(), [])

  const toggleSound = () => {
    if (soundRef.current) {
      soundRef.current.stop()
      soundRef.current = null
      setSoundEnabled(false)
      return
    }
    soundRef.current = makeSoundscape(activeChapter)
    if (soundRef.current) setSoundEnabled(true)
  }

  const startJourney = () => {
    setJourneyStarted(true)
    document.getElementById('arrival')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <main className="portfolio-shell">
      <div className="world-layer" aria-hidden="true">
        <Suspense fallback={<div className="world-fallback">The city is gathering around the story.</div>}>
          <WorldCanvas progress={journeyProgress} reducedMotion={reducedMotion} lookRef={lookRef} />
        </Suspense>
      </div>

      <LandingPage onStart={startJourney} />

      {journeyStarted && <header className="topbar">
        <a className="wordmark" href="#arrival" aria-label="Ralph Kamuya, beginning of story">
          <span className="wordmark__monogram">RK</span>
          <span>Ralph Kamuya</span>
        </a>
        <div className="topbar__right">
          <span className="availability"><i aria-hidden="true" />Classes complete · Graduation expected Sep 2027</span>
          <SoundToggle enabled={soundEnabled} onToggle={toggleSound} />
        </div>
      </header>}

      {journeyStarted && <ChapterNavigation activeChapter={activeChapter} reducedMotion={reducedMotion} />}

      {journeyStarted && <div className="journey-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${journeyProgress / chapters.length})` }} />
      </div>}

      {journeyStarted && <div className="camera-hint" aria-hidden="true">
        <span className="camera-hint__crosshair">✣</span>
        <span>Move pointer to look around</span>
      </div>}

      <div className="story">
        {chapters.map((chapter, index) => (
          <StoryPanel chapter={chapter} index={index} total={chapters.length} key={chapter.id} />
        ))}
      </div>

      <footer className="page-footer">
        <span>Ralph Kamuya · Nairobi, Kenya</span>
        <span>Still becoming.</span>
      </footer>
    </main>
  )
}
