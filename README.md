## Lecture 07 – Gemini Anchored Image Demos

This repo contains a set of small Python scripts that demonstrate **“anchored” image generation** using Google’s Gemini image models.  
Each script loads one or more local images (influencers, products, or scenes), sends them with a text prompt to the Gemini API, and saves + opens the generated result.

### 1. Prerequisites

- **Python**: 3.10 or later
- **Google Gemini API key**
  - Get an API key from the Gemini developer console.
  - Put it in a `.env` file in this folder:

    ```env
    GEMINI_API_KEY=YOUR_API_KEY_HERE
    ```

- **Install dependencies**

From this folder:

```bash
pip install -r requirements.txt
```

This installs:
- `google-genai` – Google Gen AI SDK
- `python-dotenv` – loads variables from `.env`
- `Pillow` – image loading and display

### 2. Project structure

- `anchor_image_01.py` – Single influencer into a text-described scene  
- `anchor_image_02.py` – Influencer + product, product placed on influencer  
- `anchor_image_03.py` – Two influencers + product combined in a scene  
- `anchor_image_04.py` – Two influencers composited into a scene image  
- `images/`
  - `lisa.jpg`, `benito.jpg`, `zlisto.jpeg` – influencer photos
  - `headphones.png` – product image
  - `yale_som.webp` – background / scene image
  - `generated_image_*.png` – generated outputs
- `.env` – holds `GEMINI_API_KEY` (and optionally `MODEL`)
- `requirements.txt` – Python dependencies

All scripts read and write images within the `images/` directory.

### 3. Common script behavior

All `anchor_image_0X.py` scripts follow the same pattern:

1. Load environment variables via `python-dotenv`.
2. Create a Gemini client with `GEMINI_API_KEY`.
3. Set a **model**:
   - Default: `gemini-2.5-flash-image` (cheaper)
   - Optional: `gemini-3-pro-image-preview` (commented out, more expensive)
4. Define a natural-language **prompt** that describes the desired output.
5. Load one or more images from `images/`.
6. Call `client.models.generate_content(...)` with:
   - `contents=[prompt_text, <image1>, <image2>, ...]`
   - `config=types.GenerateContentConfig(response_modalities=["IMAGE"], image_config=types.ImageConfig(...))`
7. For each generated candidate:
   - Save it into `images/` with a timestamped filename, e.g.  
     `generated_image_gemini-2.5-flash-image_YYYYMMDD_HHMMSS_0.png`
   - Open the image using `PIL.Image.show()` so it appears in your default viewer.

### 4. Scripts overview and how to run

From this folder, you can run any script like:

```bash
python anchor_image_01.py
```

Each script focuses on a different anchored-image use case:

- **`anchor_image_01.py` – Single influencer in a scene**
  - Input: `images/benito.jpg`
  - Prompt: Put the person from the photo on a couch in a high-end NYC loft at golden hour.
  - Output: New scene featuring that person in the described environment.

- **`anchor_image_02.py` – Influencer + product**
  - Inputs: `images/lisa.jpg`, `images/headphones.png`
  - Prompt: Person from Image 1 wearing the product from Image 2 in a high-end NYC loft.
  - Output: Influencer wearing the headphones in the defined scene.

- **`anchor_image_03.py` – Two influencers + product**
  - Inputs: `images/lisa.jpg`, `images/benito.jpg`, `images/headphones.png`
  - Prompt: Puts both people into the same scene, with one wearing the product.
  - Output: Multi-person composition with product placement.

- **`anchor_image_04.py` – Two influencers into a background scene**
  - Inputs: `images/lisa.jpg`, `images/benito.jpg`, `images/yale_som.webp`
  - Prompt: Places both influencers into the Yale SOM sign scene, posed together.
  - Output: Composite image with both people integrated into the background.

### 5. Notes and tips

- **Model choice**: To try the more advanced model, uncomment the `gemini-3-pro-image-preview` line in a script and comment out `gemini-2.5-flash-image`.
- **Image assets**: You can swap in your own influencer/product/scene images by replacing the files in `images/` or changing the filenames in the scripts.

### 6. 💰 API cost & model selection

When building production-ready applications, choosing between the **Flash** and **Pro** tiers is a balance of artistic fidelity versus unit cost.

- **Model tiers**
  - **Gemini 2.5 Flash**
    - **API ID**: `gemini-2.5-flash-image`
    - **Approx. cost per image**: **~$0.039**
    - **Use cases**: Rapid prototyping, single subjects, high-volume social media assets.
  - **Gemini 3 Pro**
    - **API ID**: `gemini-3-pro-image-preview`
    - **Approx. cost per image**: **~$0.134**
    - **Use cases**: High-fidelity brand assets, complex multi-person scenes, 4K resolution.

For classroom demos and quick experiments, **Flash** is usually the best default; reserve **Pro** for final, production-quality creatives where the extra fidelity is worth the added cost.

