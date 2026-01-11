const mongoose = require("mongoose");

const chapterSchema = new mongoose.Schema({
  chapterTitle: {
    type: String,
    required: true,
  },
  chapterSummary: {
    type: String,
  }, // AI generated brief
  content: { 
    type: String 
  },
  videoId: {
    type: String,
    default: "",
  }, // From YouTube Search API (Phase 3)
  isCompleted: {
    type: Boolean,
    default: false,
  },
  flashcards: [
    {
      front: String,
      back: String
    }
  ],
  quiz: [
    {
      question: String,
      options: [String],
      answer: String 
    }
  ]
});

const unitSchema = new mongoose.Schema({
  unitTitle: {
    type: String,
    required: true,
  },
  chapters: [chapterSchema], // Nested array of chapters
});

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  userEmail: {
    type: String,
    required: true,
  }, // Simple Auth for now
  courseOutline: [unitSchema], // The AI generated syllabus
  category: {
    type: String,
    required: true,
    default: "General"
  }, // e.g., "Programming", "Marketing"
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Course", courseSchema);
