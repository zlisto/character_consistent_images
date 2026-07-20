# Anchored Dreams — Gemini Image Studio

A Vite + React classroom demo for **anchored image generation** with Google Gemini.

You pick up to three photos (people, products, scenes), write a prompt that refers to them as `image 1`, `image 2`, and `image 3`, and Gemini returns a new image that keeps those subjects consistent.

## What it does

- Browse a starter gallery, or add your own images via **upload**, **drag & drop**, or a **paste box** (copy from the web → paste → **Add**)
- Select up to **3** images; order matters (first selected = Image 1, etc.)
- Type `@` in the prompt to insert `image 1` / `image 2` / `image 3` while seeing a thumbnail so you know which photo you’re referencing
- Press the robot **Generate** button to call Gemini
- Click the result to zoom; use **Download** to save a PNG

Default model: `gemini-3.1-flash-image` (Flash). Use the Model dropdown next to Generate to switch to Lite or Pro.

## Setup

### 1. Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- A [Google Gemini API key](https://aistudio.google.com/apikey)

### 2. Install dependencies

From this folder:

```bash
npm install
```

### 3. Add your API key

Copy the example env file and edit it:

```bash
cp .env.example .env
```

Put your key in `.env`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

Notes:

- `.env` is gitignored — never commit your real key
- Restart the dev server after changing `.env`
- You can also use `VITE_GEMINI_API_KEY` if you prefer that name

### 4. Run the app

```bash
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## How to use

1. **Add images** (optional): upload, drag onto the page, or paste into the paste box and click **Add**
2. **Select** 1–3 thumbnails (labels show Image 1, Image 2, Image 3)
3. **Write a prompt**, e.g. `Put the person from image 1 on a couch in a high-end loft at golden hour`
4. Type `@` to pick a selected image by thumbnail; the text inserted is just `image 1`, etc.
5. Click **Generate**
6. Zoom or download the result

Starter assets live in `public/images/`. Uploaded/pasted images stay in the browser session only (they’re not written to disk).

## Project structure

```
├── public/images/     # starter photos
├── src/App.jsx        # UI + Gemini call
├── .env.example       # template for your API key
├── package.json
└── vite.config.js
```

## Scripts

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Start local dev server   |
| `npm run build` | Production build         |
| `npm run preview` | Preview the production build |
