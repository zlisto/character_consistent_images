'''
    This script is used to generate an anchored image using the Gemini API.  
    It takes multiple influecer images and a scene image and puts the influencers 
    in the scene image.
'''

from dotenv import load_dotenv
from google import genai
from google.genai import types
import PIL.Image
import os
from datetime import datetime
load_dotenv()

# 1. Setup the Client
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
model = "gemini-2.5-flash-image"       #cheap model
#model = "gemini-3-pro-image-preview"   #expensive model

# 2. Define the exact prompt from your workflow slide
prompt_text = """
Show the person from Image 1 and Image 2 in the scene from Image 3. 
The two people should be standing next to each other on the left side of the sign,
posing for a photo.  Make the person in Image 2 look slightly more handsome
and lean.
Maintain 1:1 facial consistency for the people from Image 1 and Image 2.
"""

# 3. Load your local assets from the images folder
# Note: The order in the 'contents' list determines which is Image 1 and Image 2
IMAGES_DIR = "images"
os.makedirs(IMAGES_DIR, exist_ok=True)
influencer1_image = PIL.Image.open(os.path.join(IMAGES_DIR, "lisa.jpg"))
influencer2_image = PIL.Image.open(os.path.join(IMAGES_DIR, "benito.jpg"))
scene_image = PIL.Image.open(os.path.join(IMAGES_DIR, "yale_som.webp"))

print(f"Calling Gemini API with model: {model}")
# 4. Execute the "Fusion" call
response = client.models.generate_content(
    model=model,
    contents=[
        prompt_text,     # The instruction
        influencer1_image,    # Assigned to 'Image 1'
        influencer2_image,    # Assigned to 'Image 2'
        scene_image,    # Assigned to 'Image 3'
    ],
    config=types.GenerateContentConfig(
        response_modalities=["IMAGE"],
        image_config=types.ImageConfig(
            aspect_ratio="3:4",
        )
    )
)
print("Image generated successfully")

# 5. Save the generated "Anchored" image
for i, candidate in enumerate(response.candidates):
    for part in candidate.content.parts:
        if part.inline_data:
            # Generate a timestamp (format: YYYYMMDD_HHMMSS)
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            
            # Save the resulting image with the unique filename
            img = part.inline_data.data 
            filename = f"generated_image_{model}_{timestamp}_{i}.png"
            out_path = os.path.join(IMAGES_DIR, filename)
            
            with open(out_path, "wb") as f:
                f.write(img)
            
            print(f"Generated image saved as {out_path}")
            
            # Open and show the image
            result_image = PIL.Image.open(out_path)
            result_image.show()