import { useEffect, useMemo, useRef, useState } from 'react'
import { GoogleGenAI } from '@google/genai'
import './App.css'

const MAX_IMAGES = 3

const IMAGE_MODELS = [
  {
    id: 'gemini-3.1-flash-lite-image',
    label: 'Lite — Gemini 3.1 Flash Lite',
    hint: 'Fastest / cheapest (weaker with multi-image refs)',
  },
  {
    id: 'gemini-3.1-flash-image',
    label: 'Flash — Gemini 3.1 Flash',
    hint: 'Best default for anchored demos',
  },
  {
    id: 'gemini-3-pro-image',
    label: 'Pro — Gemini 3 Pro',
    hint: 'Highest quality, more expensive',
  },
]

const DEFAULT_MODEL = 'gemini-3.1-flash-image'

const STARTER_GALLERY = [
  { id: 'lisa', src: '/images/lisa.jpg', label: 'lisa.jpg', removable: false },
  { id: 'benito', src: '/images/benito.jpg', label: 'benito.jpg', removable: false },
  { id: 'zlisto', src: '/images/zlisto.jpeg', label: 'zlisto.jpeg', removable: false },
  { id: 'headphones', src: '/images/headphones.png', label: 'headphones.png', removable: false },
  { id: 'yale', src: '/images/yale_som.webp', label: 'yale_som.webp', removable: false },
]

function isImageFile(file) {
  return Boolean(file?.type?.startsWith('image/'))
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not read that image.'))
    reader.readAsDataURL(file)
  })
}

function RobotIcon() {
  return (
    <svg className="robot-icon" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="10" y="16" width="28" height="22" rx="5" fill="currentColor" opacity="0.9" />
      <rect x="16" y="22" width="6" height="6" rx="1.5" fill="#0a1628" />
      <rect x="26" y="22" width="6" height="6" rx="1.5" fill="#0a1628" />
      <path d="M18 32h12" stroke="#0a1628" strokeWidth="2" strokeLinecap="round" />
      <rect x="20" y="8" width="8" height="8" rx="2" fill="currentColor" />
      <circle cx="24" cy="6" r="2" fill="currentColor" />
      <rect x="4" y="22" width="6" height="10" rx="2" fill="currentColor" opacity="0.7" />
      <rect x="38" y="22" width="6" height="10" rx="2" fill="currentColor" opacity="0.7" />
    </svg>
  )
}

function MeltingClock({ className }) {
  return (
    <svg className={className} viewBox="0 0 120 100" aria-hidden="true">
      <ellipse cx="60" cy="78" rx="38" ry="10" fill="currentColor" opacity="0.15" />
      <path
        d="M28 42c2-22 18-34 34-34 18 0 30 12 32 28 2 14-6 24-18 28l-14 18c-3 4-10 3-12-2l6-18c-14-2-28-4-28-20z"
        fill="currentColor"
        opacity="0.35"
      />
      <circle cx="58" cy="38" r="18" fill="#efe6d4" opacity="0.85" />
      <path d="M58 26v12l8 5" stroke="#0a1628" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="58" cy="38" r="2.5" fill="#9a2f45" />
    </svg>
  )
}

async function fileToBase64Part(src) {
  const response = await fetch(src)
  const blob = await response.blob()
  const buffer = await blob.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  const base64 = btoa(binary)
  const mimeType = blob.type || 'image/jpeg'
  return { inlineData: { mimeType, data: base64 } }
}

function getApiKey() {
  return import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY || ''
}

export default function App() {
  const [gallery, setGallery] = useState(STARTER_GALLERY)
  const [selectedIds, setSelectedIds] = useState([])
  const [prompt, setPrompt] = useState('')
  const [mentionOpen, setMentionOpen] = useState(false)
  const [mentionFilter, setMentionFilter] = useState('')
  const [status, setStatus] = useState(
    'Upload or paste images, select up to 3, then write a prompt. Type @ to reference them.',
  )
  const [loading, setLoading] = useState(false)
  const [resultUrl, setResultUrl] = useState(null)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [pasteDraft, setPasteDraft] = useState([])
  const [model, setModel] = useState(DEFAULT_MODEL)
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)
  const pasteBoxRef = useRef(null)
  const mentionStartRef = useRef(null)
  const dragDepthRef = useRef(0)

  const selectedImages = useMemo(
    () =>
      selectedIds
        .map((id, index) => {
          const item = gallery.find((g) => g.id === id)
          if (!item) return null
          return { ...item, slot: index + 1, mention: `image ${index + 1}` }
        })
        .filter(Boolean),
    [selectedIds, gallery],
  )

  const mentionOptions = useMemo(() => {
    const q = mentionFilter.toLowerCase()
    return selectedImages.filter(
      (img) =>
        img.mention.includes(q) ||
        img.label.toLowerCase().includes(q) ||
        String(img.slot).includes(q),
    )
  }, [selectedImages, mentionFilter])

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') {
        setMentionOpen(false)
        setZoomOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  async function addImageFiles(fileList) {
    const files = Array.from(fileList || []).filter(isImageFile)
    if (files.length === 0) {
      setStatus('Drop or choose image files only (jpg, png, webp, …).')
      return
    }

    try {
      const added = await Promise.all(
        files.map(async (file, i) => {
          const src = await readFileAsDataUrl(file)
          return {
            id: `user-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            src,
            label: file.name || `upload-${i + 1}`,
            removable: true,
          }
        }),
      )

      setGallery((prev) => [...added, ...prev])
      setSelectedIds((prev) => {
        const room = MAX_IMAGES - prev.length
        if (room <= 0) return prev
        return [...prev, ...added.slice(0, room).map((img) => img.id)]
      })
      setStatus(
        files.length === 1
          ? `Added ${files[0].name}. Click a thumbnail to select it.`
          : `Added ${files.length} images. Click thumbnails to select up to ${MAX_IMAGES}.`,
      )
    } catch (error) {
      console.error(error)
      setStatus(error.message || 'Could not add those images.')
    }
  }

  async function handlePasteBoxPaste(e) {
    const items = Array.from(e.clipboardData?.items || [])
    const imageItems = items.filter((item) => item.type.startsWith('image/'))
    if (imageItems.length === 0) {
      setStatus('Clipboard has no image. Copy an image from the web, then paste here.')
      return
    }

    e.preventDefault()
    try {
      const drafts = await Promise.all(
        imageItems.map(async (item, i) => {
          const file = item.getAsFile()
          if (!file) return null
          const src = await readFileAsDataUrl(file)
          const ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg')
          return {
            id: `paste-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            src,
            label: `pasted-${i + 1}.${ext}`,
          }
        }),
      )
      const next = drafts.filter(Boolean)
      setPasteDraft((prev) => [...prev, ...next])
      setStatus(
        next.length === 1
          ? 'Image pasted — click Add to put it in the gallery.'
          : `${next.length} images pasted — click Add to put them in the gallery.`,
      )
    } catch (error) {
      console.error(error)
      setStatus(error.message || 'Could not read the pasted image.')
    }
  }

  function commitPasteDraft() {
    if (pasteDraft.length === 0) {
      setStatus('Paste an image into the box first, then click Add.')
      return
    }

    const added = pasteDraft.map((item) => ({
      ...item,
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      removable: true,
    }))

    setGallery((prev) => [...added, ...prev])
    setSelectedIds((prev) => {
      const room = MAX_IMAGES - prev.length
      if (room <= 0) return prev
      return [...prev, ...added.slice(0, room).map((img) => img.id)]
    })
    setPasteDraft([])
    setStatus(
      added.length === 1
        ? `Added ${added[0].label} to the gallery.`
        : `Added ${added.length} images to the gallery.`,
    )
  }

  function clearPasteDraft() {
    setPasteDraft([])
  }

  function removeGalleryItem(id) {
    setGallery((prev) => prev.filter((item) => item.id !== id))
    setSelectedIds((prev) => prev.filter((x) => x !== id))
  }

  function toggleImage(id) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= MAX_IMAGES) {
        setStatus(`You can select at most ${MAX_IMAGES} images.`)
        return prev
      }
      return [...prev, id]
    })
  }

  function onDragEnter(e) {
    e.preventDefault()
    dragDepthRef.current += 1
    if (e.dataTransfer?.types?.includes('Files')) setDragging(true)
  }

  function onDragLeave(e) {
    e.preventDefault()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setDragging(false)
  }

  function onDragOver(e) {
    e.preventDefault()
  }

  function onDrop(e) {
    e.preventDefault()
    dragDepthRef.current = 0
    setDragging(false)
    addImageFiles(e.dataTransfer?.files)
  }

  function handlePromptChange(e) {
    const value = e.target.value
    const cursor = e.target.selectionStart
    setPrompt(value)

    const before = value.slice(0, cursor)
    const atMatch = before.match(/@([\w\s]*)$/)
    if (atMatch && selectedImages.length > 0) {
      mentionStartRef.current = cursor - atMatch[0].length
      setMentionFilter(atMatch[1].trim())
      setMentionOpen(true)
    } else {
      setMentionOpen(false)
      setMentionFilter('')
      mentionStartRef.current = null
    }
  }

  function insertMention(img) {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = mentionStartRef.current ?? textarea.selectionStart
    const end = textarea.selectionStart
    const before = prompt.slice(0, start)
    const after = prompt.slice(end)
    const insertion = img.mention
    const next = `${before}${insertion}${after}`
    const caret = before.length + insertion.length

    setPrompt(next)
    setMentionOpen(false)
    setMentionFilter('')
    mentionStartRef.current = null

    requestAnimationFrame(() => {
      textarea.focus()
      textarea.setSelectionRange(caret, caret)
    })
  }

  async function generate() {
    if (selectedImages.length === 0) {
      setStatus('Select at least one image first.')
      return
    }
    if (!prompt.trim()) {
      setStatus('Write a prompt (use @ to insert image 1, image 2, …).')
      return
    }

    const apiKey = getApiKey()
    if (!apiKey) {
      setStatus(
        'Add GEMINI_API_KEY to .env in this app folder, then restart npm run dev.',
      )
      return
    }

    setLoading(true)
    setResultUrl(null)
    setStatus('Dreaming with Gemini…')

    try {
      const ai = new GoogleGenAI({ apiKey })
      const imageParts = await Promise.all(selectedImages.map((img) => fileToBase64Part(img.src)))

      const response = await ai.models.generateContent({
        model,
        contents: [prompt.trim(), ...imageParts],
        config: {
          responseModalities: ['TEXT', 'IMAGE'],
          imageConfig: { aspectRatio: '3:4' },
        },
      })

      const parts = response.candidates?.[0]?.content?.parts || []
      const imagePart = parts.find((part) => part.inlineData?.data)
      if (!imagePart) {
        const text = parts.map((p) => p.text).filter(Boolean).join(' ')
        throw new Error(text || 'No image returned from Gemini.')
      }

      const mime = imagePart.inlineData.mimeType || 'image/png'
      const url = `data:${mime};base64,${imagePart.inlineData.data}`
      setResultUrl(url)
      setStatus('Image ready — click to zoom, or download.')
    } catch (error) {
      console.error(error)
      setStatus(error.message || 'Generation failed. Check the console and API key.')
    } finally {
      setLoading(false)
    }
  }

  function downloadResult() {
    if (!resultUrl) return
    const a = document.createElement('a')
    a.href = resultUrl
    a.download = `anchored-dream-${Date.now()}.png`
    a.click()
  }

  return (
    <div
      className={`stage ${dragging ? 'dragging' : ''}`}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="sky-wash" aria-hidden="true" />
      <div className="dune dune-back" aria-hidden="true" />
      <div className="dune dune-front" aria-hidden="true" />
      <MeltingClock className="clock clock-left" />
      <MeltingClock className="clock clock-right" />
      {dragging && (
        <div className="drop-overlay" aria-hidden="true">
          <p>Drop images to add them</p>
        </div>
      )}

      <header className="hero">
        <p className="brand">Anchored Dreams</p>
        <h1>Compose surreal scenes from real photographs</h1>
        <p className="lede">
          Upload or paste images into the gallery, pick up to three, reference them with @, and
          let Gemini paint the rest.
        </p>
      </header>

      <main className="studio">
        <section className="panel">
          <div className="section-head">
            <h2>Gallery</h2>
            <span className="hint">{selectedIds.length}/{MAX_IMAGES} selected</span>
          </div>

          <div className="import-row">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                addImageFiles(e.target.files)
                e.target.value = ''
              }}
            />
            <button
              type="button"
              className="import-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              Upload from computer
            </button>
            <span className="import-hint">or drag &amp; drop onto the page</span>
          </div>

          <div className="paste-panel">
            <div
              ref={pasteBoxRef}
              className={`paste-box ${pasteDraft.length ? 'has-draft' : ''}`}
              tabIndex={0}
              role="textbox"
              aria-label="Paste image here"
              onClick={() => pasteBoxRef.current?.focus()}
              onPaste={handlePasteBoxPaste}
            >
              {pasteDraft.length === 0 ? (
                <p className="paste-placeholder">
                  Click here, then paste an image (Ctrl/Cmd+V)
                </p>
              ) : (
                <div className="paste-previews">
                  {pasteDraft.map((item) => (
                    <img key={item.id} src={item.src} alt={item.label} />
                  ))}
                </div>
              )}
            </div>
            <div className="paste-actions">
              <button
                type="button"
                className="import-btn paste-add"
                onClick={commitPasteDraft}
                disabled={pasteDraft.length === 0}
              >
                Add{pasteDraft.length > 0 ? ` (${pasteDraft.length})` : ''}
              </button>
              {pasteDraft.length > 0 && (
                <button type="button" className="import-btn paste-clear" onClick={clearPasteDraft}>
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="gallery">
            {gallery.map((item) => {
              const slot = selectedIds.indexOf(item.id)
              const selected = slot !== -1
              return (
                <div key={item.id} className={`thumb-wrap ${selected ? 'selected' : ''}`}>
                  <button
                    type="button"
                    className={`thumb ${selected ? 'selected' : ''}`}
                    onClick={() => toggleImage(item.id)}
                    aria-pressed={selected}
                  >
                    <img src={item.src} alt={item.label} />
                    <span className="thumb-meta">
                      {selected ? `Image ${slot + 1}` : item.label}
                    </span>
                  </button>
                  {item.removable && (
                    <button
                      type="button"
                      className="thumb-remove"
                      onClick={() => removeGalleryItem(item.id)}
                      aria-label={`Remove ${item.label}`}
                    >
                      ×
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {selectedImages.length > 0 && (
          <section className="panel slots">
            <div className="section-head">
              <h2>Selected order</h2>
              <span className="hint">Sent to Gemini as Image 1, Image 2, …</span>
            </div>
            <div className="slot-row">
              {selectedImages.map((img) => (
                <div key={img.id} className="slot">
                  <img src={img.src} alt={img.mention} />
                  <span>{img.mention}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="panel prompt-panel">
          <div className="section-head">
            <h2>Prompt</h2>
            <span className="hint">Type @ to insert image 1, image 2, …</span>
          </div>
          <div className="prompt-wrap">
            <textarea
              ref={textareaRef}
              value={prompt}
              onChange={handlePromptChange}
              rows={5}
              placeholder="Put the person from image 1 on a couch in a high-end loft at golden hour…"
              spellCheck
            />
            {mentionOpen && mentionOptions.length > 0 && (
              <div className="mention-menu" role="listbox">
                {mentionOptions.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    className="mention-option"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      insertMention(img)
                    }}
                  >
                    <img src={img.src} alt="" />
                    <span>
                      <strong>{img.mention}</strong>
                      <small>{img.label}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="actions">
            <div className="generate-row">
              <button
                type="button"
                className="ai-button"
                onClick={generate}
                disabled={loading}
              >
                <RobotIcon />
                <span>{loading ? 'Dreaming…' : 'Generate'}</span>
              </button>
              <label className="model-picker">
                <span className="model-picker-label">Model</span>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  disabled={loading}
                  aria-label="Image generation model"
                >
                  {IMAGE_MODELS.map((m) => (
                    <option key={m.id} value={m.id} title={m.hint}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="status" role="status">
              {status}
            </p>
          </div>
        </section>

        {resultUrl && (
          <section className="panel result-panel">
            <div className="section-head">
              <h2>Result</h2>
              <button type="button" className="download-btn" onClick={downloadResult}>
                Download
              </button>
            </div>
            <button
              type="button"
              className="result-frame"
              onClick={() => setZoomOpen(true)}
              aria-label="Open generated image full size"
            >
              <img src={resultUrl} alt="Generated result" />
              <span className="zoom-hint">Click to enlarge</span>
            </button>
          </section>
        )}
      </main>

      {zoomOpen && resultUrl && (
        <div className="lightbox" onClick={() => setZoomOpen(false)} role="presentation">
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setZoomOpen(false)}
            aria-label="Close"
          >
            ×
          </button>
          <img
            src={resultUrl}
            alt="Generated result enlarged"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  )
}
