const { GoogleGenerativeAI } = require("@google/generative-ai");
const Course = require("../models/Course");
const axios = require("axios");
const connectDB = require('../db');

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash" });

const searchYouTube = async (query) => {
  await connectDB();
  try {
    const response = await axios.get(
      `https://www.googleapis.com/youtube/v3/search`,
      {
        params: {
          key: process.env.YOUTUBE_API_KEY,
          q: query, // Search for the specific chapter title
          part: "snippet",
          type: "video",
          maxResults: 1, // We only need the top result
        },
      }
    );
    if (response.data.items.length > 0) {
      return response.data.items[0].id.videoId;
    }
    return null;
  } catch (error) {
    console.error("YouTube Search Error:", error.message);
    return null; // Fail gracefully (don't crash app if YouTube fails)
  }
};

exports.createCourse = async (req, res) => {
  await connectDB();
  try {
    const { userEmail, topic } = req.body;
    if (!topic) {
      return res.status(400).json({ error: "Topic is required" });
    }

    console.log(`Generating course for: ${topic}`);

    const prompt = `
      You are an expert curriculum designer. Create a structured course for "${topic}".
      
      CRITICAL RULES:
      1. Create EXACTLY 3 Units.
      2. Create EXACTLY 3 Chapters per Unit.
      3. Total chapters must be exactly 9.
      4. Keep titles concise.
      
      Output ONLY a JSON array with this structure:
      [
        {
          "unitTitle": "Unit 1: Introduction",
          "chapters": [
            { "chapterTitle": "Chapter 1 Title", "chapterId": "unit1-chap1" },
            { "chapterTitle": "Chapter 2 Title", "chapterId": "unit1-chap2" },
            { "chapterTitle": "Chapter 3 Title", "chapterId": "unit1-chap3" }
          ]
        },
        ... (Unit 2 and Unit 3)
      ]
      Do not add any markdown formatting like \`\`\`json. Just the raw JSON array.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = response.text();

    // --- CLEANUP LOGIC ---
    // 1. Remove Markdown code blocks (```json ... ```)
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();

    // 2. Debugging: If it fails, we need to see WHY
    let courseOutline;
    try {
      courseOutline = JSON.parse(text);
    } catch (parseError) {
      console.error("JSON PARSE ERROR:", parseError.message);
      console.log("RAW AI RESPONSE:", text); // <--- This will show you exactly what broke
      return res.status(500).json({ error: "AI generated invalid JSON. Please try again." });
    }

    // 3. Create the Course in DB
    const course = new Course({
      userEmail,
      title: topic,
      category: "AI Generated",
      courseOutline
    });

    await course.save();
    res.json(course);

  } catch (error) {
    console.error("AI/DB Error:", error);
    res.status(500).json({ error: "Failed to create course" });
  }
};

exports.getChapterContent = async (req, res) => {
  try {
    const { courseId, chapterId } = req.body;

    if (!courseId || !chapterId) {
      return res.status(400).json({ error: "Missing courseId or chapterId" });
    }
    
    // Ensure DB is connected
    const Course = require('../models/Course'); // Ensure Course model is imported
    // await connectDB(); // Uncomment if you use the manual connect function

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }

    // Find the specific chapter
    let chapter = null;
    let unitIndex = -1;
    let chapterIndex = -1;

    course.courseOutline.forEach((unit, uIndex) => {
      unit.chapters.forEach((chap, cIndex) => {
        if (String(chap._id) === chapterId || chap.chapterId === chapterId) {
          chapter = chap;
          unitIndex = uIndex;
          chapterIndex = cIndex;
        }
      });
    });

    if (!chapter) return res.status(404).json({ error: "Chapter not found" });

    // 1. IF CONTENT EXISTS, RETURN IT (DB Cache)
    if (chapter.content && chapter.flashcards && chapter.flashcards.length > 0) {
      return res.json({ 
        content: chapter.content, 
        videoId: chapter.videoId,
        flashcards: chapter.flashcards,
        quiz: chapter.quiz 
      });
    }

    // 2. GENERATE NEW CONTENT
    console.log(`Generating content for: ${chapter.chapterTitle}`);
    
    const prompt = `
      You are an expert Professor and Technical Writer. 
      Generate a COMPREHENSIVE and DETAILED tutorial for the chapter: "${chapter.chapterTitle}" 
      part of the course: "${course.title}".

      Rules for Content Quality:
      1. **Depth:** Do not just summarize. Explain concepts in depth with "Why" and "How".
      2. **Structure:** Use clear Markdown headings (#, ##, ###).
      3. **Examples:** You MUST include practical examples, real-world analogies, or code snippets (if technical).
      4. **Length:** The content should be substantial (at least 400-600 words) and cover the topic fully.
      
      Strictly output valid JSON with this structure:
      {
        "content": "# ${chapter.chapterTitle}\\n\\n## Introduction\\n(Write a clear intro)...\\n\\n## Core Concepts\\n(Detailed explanation)...\\n\\n## Practical Application\\n(Examples or Code)...\\n\\n## Summary\\n(Key takeaways)",
        
        "videoId": "Search query for youtube video related to ${chapter.chapterTitle}",
        
        "flashcards": [
          { "front": "Concept Question?", "back": "Detailed Answer" }, 
          { "front": "Concept Question?", "back": "Detailed Answer" },
          { "front": "Concept Question?", "back": "Detailed Answer" },
          { "front": "Concept Question?", "back": "Detailed Answer" },
          { "front": "Concept Question?", "back": "Detailed Answer" }
        ],
        
        "quiz": [
          { "question": "Challenging Question 1?", "options": ["A", "B", "C", "D"], "answer": "Correct Option Text" },
          { "question": "Challenging Question 2?", "options": ["A", "B", "C", "D"], "answer": "Correct Option Text" },
          { "question": "Challenging Question 3?", "options": ["A", "B", "C", "D"], "answer": "Correct Option Text" }
        ]
      }
    `;

    // OPTION: Enable JSON Mode to prevent syntax errors
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json", // <--- THIS FORCES CLEAN JSON
      }
    });

    const response = await result.response;
    let text = response.text();

    // --- CLEANUP & PARSE ---
    // Remove markdown code blocks just in case
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();

    let output;
    try {
      output = JSON.parse(text);
    } catch (err) {
      console.error("JSON PARSE ERROR:", err);
      console.log("RAW TEXT:", text); // Log the raw text to see where it broke
      return res.status(500).json({ error: "AI produced invalid JSON" });
    }

    // 3. SEARCH YOUTUBE (Separate Free API)
    let videoId = null;
    try {
      const axios = require('axios'); // Ensure axios is imported at top of file
      const videoRes = await axios.get(`https://www.googleapis.com/youtube/v3/search`, {
        params: {
          part: "snippet",
          q: output.videoId || chapter.chapterTitle, 
          key: process.env.YOUTUBE_API_KEY,
          maxResults: 1,
          type: "video",
        },
      });
      videoId = videoRes.data.items[0]?.id?.videoId;
    } catch (err) {
      console.error("YouTube Search Failed", err.message);
    }

    // 4. SAVE TO DB
    course.courseOutline[unitIndex].chapters[chapterIndex].content = output.content;
    course.courseOutline[unitIndex].chapters[chapterIndex].videoId = videoId;
    course.courseOutline[unitIndex].chapters[chapterIndex].flashcards = output.flashcards;
    course.courseOutline[unitIndex].chapters[chapterIndex].quiz = output.quiz;

    await course.save();

    res.json({ 
      content: output.content, 
      videoId: videoId,
      flashcards: output.flashcards,
      quiz: output.quiz 
    });

  } catch (error) {
    console.error("Content Gen Error:", error);
    res.status(500).json({ error: "Failed to generate content" });
  }
};

exports.generateQuiz = async (req, res) => {
  await connectDB();
  try {
    const { topic } = req.body;
    
    // We strictly ask for a JSON array of objects
    const prompt = `
      Create a multiple-choice quiz with 5 questions about this topic: "${topic}".
      Provide the output as a strict JSON array. 
      Do not include markdown formatting (like \`\`\`json).
      
      Schema:
      [
        {
          "question": "Question text here?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswer": "Option B"
        }
      ]
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Clean the text just in case AI adds markdown
    const cleanedText = text.replace(/```json|```/g, '').trim();
    
    const quiz = JSON.parse(cleanedText);
    res.json(quiz);

  } catch (error) {
    console.error("Quiz Error:", error);
    res.status(500).json({ error: "Failed to generate quiz" });
  }
};

exports.getUserCourses = async (req, res) => {
  await connectDB();
  try {
    const { email } = req.params;
    // Fetch courses sorted by newest first
    const courses = await Course.find({ userEmail: email }).sort({ createdAt: -1 });
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch courses" });
  }
};

exports.askQuestion = async (req, res) => {
  await connectDB();
  try {
    const { question, chapterId, courseId } = req.body;

    // 1. Fetch the chapter content to provide context
    // We reuse the logic to find the chapter
    const course = await Course.findById(courseId);
    let chapterContent = "";
    
    // Find the specific chapter text
    for (const unit of course.courseOutline) {
      const chapter = unit.chapters.id(chapterId);
      if (chapter && chapter.content) {
        chapterContent = chapter.content;
        break;
      }
    }

    if (!chapterContent) {
      return res.status(404).json({ error: "Chapter content not found" });
    }

    // 2. The Contextual Prompt
    const prompt = `
      You are a helpful AI tutor. Answer the student's question based strictly on the provided Context.
      
      Context (The current chapter):
      ${chapterContent.substring(0, 5000)} // Limit context to avoid token limits if necessary
      
      Student's Question:
      "${question}"
      
      Instructions:
      - Be concise.
      - If the answer isn't in the context, say "I can't find that in this chapter, but generally..."
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    res.json({ answer: text });

  } catch (error) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: "Failed to get answer" });
  }
};

exports.markChapterCompleted = async (req, res) => {
  await connectDB();
  try {
    const { courseId, chapterId } = req.body;

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: "Course not found" });

    // Find the chapter and toggle its status
    let chapterFound = false;
    for (const unit of course.courseOutline) {
      const chapter = unit.chapters.id(chapterId);
      if (chapter) {
        chapter.isCompleted = !chapter.isCompleted; // Toggle true/false
        chapterFound = true;
        break;
      }
    }

    if (!chapterFound) return res.status(404).json({ error: "Chapter not found" });

    await course.save();
    res.json({ message: "Progress updated", xpGained: 10 });

  } catch (error) {
    console.error("Progress Error:", error);
    res.status(500).json({ error: "Failed to update progress" });
  }
};

exports.getCourseById = async (req, res) => {
  await connectDB();
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }
    res.json(course);
  } catch (error) {
    console.error("Error fetching course:", error);
    res.status(500).json({ error: "Failed to fetch course" });
  }
};

exports.generateFlashcards = async (req, res) => {
  await connectDB();
  try {
    const { topic } = req.body;
    
    const prompt = `
      Create 5 flashcards for the topic: "${topic}".
      Output strictly JSON array of objects.
      Format:
      [
        {
          "front": "Question or Concept?",
          "back": "Answer or Definition"
        }
      ]
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().replace(/```json|```/g, '').trim();
    
    const flashcards = JSON.parse(text);
    res.json(flashcards);

  } catch (error) {
    console.error("Flashcard Error:", error);
    res.status(500).json({ error: "Failed to generate flashcards" });
  }
};
