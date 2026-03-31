"""
Resume ATS Optimizer - Flask Backend
=====================================
This is the main server file. It handles:
1. Receiving the uploaded resume and job description
2. Extracting text from PDF/DOCX files
3. Sending data to OpenAI for analysis
4. Returning the results to the frontend
"""

import os
import json
import re
from flask import Flask, request, jsonify, render_template
from werkzeug.utils import secure_filename
from openai import OpenAI

# ─── Text Extraction Libraries ───────────────────────────────────────────────
import pdfplumber          # Extracts text from PDF files
import docx                # Extracts text from DOCX files (python-docx)

# ─── App Configuration ────────────────────────────────────────────────────────
app = Flask(__name__)

# Folder where uploaded resumes are temporarily saved
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

# Only allow PDF and DOCX uploads
ALLOWED_EXTENSIONS = {"pdf", "docx"}

# Initialize OpenAI client (reads OPENAI_API_KEY from environment)
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


# ─── Helper: Check Allowed File Types ─────────────────────────────────────────
def allowed_file(filename):
    """Returns True if the file has a .pdf or .docx extension."""
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


# ─── Helper: Extract Text from PDF ────────────────────────────────────────────
def extract_text_from_pdf(filepath):
    """
    Opens a PDF and reads all the text from every page.
    Uses pdfplumber which handles most standard PDFs well.
    """
    text = ""
    with pdfplumber.open(filepath) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    return text.strip()


# ─── Helper: Extract Text from DOCX ───────────────────────────────────────────
def extract_text_from_docx(filepath):
    """
    Opens a Word document and reads all paragraphs.
    python-docx splits the document into paragraphs automatically.
    """
    doc = docx.Document(filepath)
    text = "\n".join([para.text for para in doc.paragraphs if para.text.strip()])
    return text.strip()


# ─── Helper: Analyze with OpenAI ──────────────────────────────────────────────
def analyze_with_openai(resume_text, job_description):
    """
    Sends the resume and job description to OpenAI (GPT-4o).
    Asks it to return a structured JSON with:
      - ats_score: 0–100 integer
      - matching_keywords: list of keywords found in both
      - missing_keywords: list of important JD keywords not in resume
      - suggestions: list of improvement tips
      - rewritten_resume: a full rewritten version of the resume
    """

    prompt = f"""
You are an expert ATS (Applicant Tracking System) resume analyzer and career coach.

Analyze the following resume against the job description and return a JSON response with exactly these fields:

1. "ats_score": An integer from 0 to 100 representing how well the resume matches the job description for ATS systems.
2. "matching_keywords": A list of important keywords/phrases that appear in BOTH the resume and job description.
3. "missing_keywords": A list of important keywords/skills/phrases from the job description that are MISSING from the resume.
4. "suggestions": A list of 5–8 specific, actionable suggestions to improve the resume for this job.
5. "rewritten_resume": A complete rewritten version of the resume that incorporates the missing keywords naturally, improves ATS compatibility, and maintains a professional tone.

IMPORTANT: Respond ONLY with valid JSON. No markdown, no explanation, just the JSON object.

---
RESUME:
{resume_text}

---
JOB DESCRIPTION:
{job_description}
"""

    # Call the OpenAI API
    response = client.chat.completions.create(
        model="gpt-4o",
        messages=[
            {
                "role": "system",
                "content": "You are an expert ATS resume optimizer. Always respond with valid JSON only."
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.3,   # Lower temperature = more consistent, focused output
        max_tokens=3000
    )

    # Extract the text response
    raw_response = response.choices[0].message.content.strip()

    # Clean up any accidental markdown code fences
    raw_response = re.sub(r"^```json\s*", "", raw_response)
    raw_response = re.sub(r"^```\s*", "", raw_response)
    raw_response = re.sub(r"\s*```$", "", raw_response)

    # Parse JSON
    result = json.loads(raw_response)
    return result


# ─── Route: Home Page ──────────────────────────────────────────────────────────
@app.route("/")
def index():
    """Serves the main HTML page."""
    return render_template("index.html")


# ─── Route: Analyze Resume ─────────────────────────────────────────────────────
@app.route("/analyze", methods=["POST"])
def analyze():
    """
    Main endpoint that:
    1. Receives the uploaded resume file + job description text
    2. Extracts text from the file
    3. Calls OpenAI for analysis
    4. Returns structured JSON results
    """

    # ── Step 1: Validate inputs ──────────────────────────────────────────────
    if "resume" not in request.files:
        return jsonify({"error": "No resume file uploaded."}), 400

    file = request.files["resume"]
    job_description = request.form.get("job_description", "").strip()

    if file.filename == "":
        return jsonify({"error": "No file selected."}), 400

    if not job_description:
        return jsonify({"error": "Job description is required."}), 400

    if not allowed_file(file.filename):
        return jsonify({"error": "Only PDF and DOCX files are supported."}), 400

    # ── Step 2: Save uploaded file temporarily ───────────────────────────────
    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config["UPLOAD_FOLDER"], filename)
    file.save(filepath)

    try:
        # ── Step 3: Extract text based on file type ──────────────────────────
        ext = filename.rsplit(".", 1)[1].lower()

        if ext == "pdf":
            resume_text = extract_text_from_pdf(filepath)
        elif ext == "docx":
            resume_text = extract_text_from_docx(filepath)
        else:
            return jsonify({"error": "Unsupported file type."}), 400

        if not resume_text:
            return jsonify({"error": "Could not extract text from the resume. Please check the file."}), 400

        # ── Step 4: Analyze with OpenAI ──────────────────────────────────────
        result = analyze_with_openai(resume_text, job_description)

        # ── Step 5: Return results ────────────────────────────────────────────
        return jsonify(result)

    except json.JSONDecodeError:
        return jsonify({"error": "Failed to parse AI response. Please try again."}), 500

    except Exception as e:
        return jsonify({"error": f"An error occurred: {str(e)}"}), 500

    finally:
        # Always clean up the uploaded file after processing
        if os.path.exists(filepath):
            os.remove(filepath)


# ─── Run the App ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    # debug=True gives helpful error messages during development
    # Never use debug=True in production!
    app.run(debug=True, port=5000)
