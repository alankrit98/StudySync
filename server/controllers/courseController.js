const { GoogleGenerativeAI } = require("@google/generative-ai");
const Course = require("../models/Course");
const axios = require("axios");
const connectDB = require('../db');

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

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
    const { topic, userEmail } = req.body;

    if (!topic || !userEmail) {
      return res
        .status(400)
        .json({ error: "Topic and User Email are required" });
    }

    console.log(`Generating course for: ${topic}`);

    // 1. The Strict Prompt
    // We explicitly tell the AI to match our MongoDB Schema structure
    const prompt = `
      You are an expert curriculum designer. create a structured course for the topic: "${topic}".
      
      Requirements:
      1. Create exactly 3 distinct units.
      2. Each unit must have exactly 3 chapters.
      3. Output ONLY valid JSON. No markdown, no conversational text.
      
      Structure your JSON exactly like this:
      {
        "title": "A catchy title for the course",
        "category": "The general category (e.g., Web Dev, Science)",
        "courseOutline": [
          {
            "unitTitle": "Name of the Unit",
            "chapters": [
              {
                "chapterTitle": "Title of the chapter",
                "chapterSummary": "A 1-sentence summary of what will be learned"
              }
            ]
          }
        ]
      }
    `;

    // 2. Call AI
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // 3. Clean the Response (CRITICAL STEP)
    // Gemini often wraps JSON in ```json ... ```. We must strip that.
    const cleanedJson = text.replace(/```json|```/g, "").trim();

    // 4. Parse JSON
    const courseData = JSON.parse(cleanedJson);

    // 5. Save to Database
    const newCourse = await Course.create({
      title: courseData.title,
      category: courseData.category,
      courseOutline: courseData.courseOutline,
      userEmail: userEmail,
    });

    console.log("Course Saved:", newCourse._id);
    res.status(201).json(newCourse);
  } catch (error) {
    console.error("AI/DB Error:", error);
    res.status(500).json({
      error: "Failed to generate course",
      details: error.message,
    });
  }
};

exports.getChapterContent = async (req, res) => {
  await connectDB();
  try {
    const { courseId, chapterId } = req.body;

    // 1. Find the Course
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }

    // 2. Find the specific Chapter inside the nested arrays
    // We loop through units to find the matching chapterId
    let selectedChapter = null;
    let parentUnit = null;

    for (const unit of course.courseOutline) {
      const chapter = unit.chapters.id(chapterId); // Mongoose helper method
      if (chapter) {
        selectedChapter = chapter;
        parentUnit = unit;
        break;
      }
    }

    if (!selectedChapter) {
      return res.status(404).json({ error: "Chapter not found" });
    }

    // 3. Check if content already exists (Don't use AI if we have it)
    if (selectedChapter.content && selectedChapter.content.length > 10) {
      console.log("Found cached content, returning DB result...");
      return res.json({
        content: selectedChapter.content,
        videoId: selectedChapter.videoId,
      });
    }

    console.log(`Generating content for: ${selectedChapter.chapterTitle}`);

    // 4. Generate Content via AI
    const prompt = `
      You are a strict technical tutor.
      Topic: "${selectedChapter.chapterTitle}"
      Context: This is a chapter in a course titled "${course.title}".
      
      Output Format:
      Write a detailed educational article in Markdown format.
      - Use headings (#, ##) for structure.
      - Include code blocks where relevant (using \`\`\`).
      - Keep it engaging and clear.
      - Do NOT wrap the output in JSON or extra quotes. Just the raw Markdown.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    let videoId = null;
    try {
      // Search specifically for "Chapter Title + Course Title" to get good results
      videoId = await searchYouTube(
        `${selectedChapter.chapterTitle} ${course.title} tutorial`
      );
    } catch (err) {
      console.log("Video fetch failed, skipping...");
    }

    // 5. Update Database
    selectedChapter.content = text;
    selectedChapter.videoId = videoId;

    await course.save();

    res.json({ content: text, videoId: videoId });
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