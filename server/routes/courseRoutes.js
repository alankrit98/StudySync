const express = require('express');
const router = express.Router();
const { createCourse, getChapterContent, generateQuiz, getUserCourses, askQuestion, 
  markChapterCompleted, getCourseById, generateFlashcards } = require('../controllers/courseController');

// POST /api/courses/create
router.post('/create', createCourse);

// POST /api/courses/content
router.post('/content', getChapterContent);

// POST /api/courses/quiz
router.post('/quiz', generateQuiz);

// GET /api/courses/user/:email
router.get('/user/:email', getUserCourses);

// POST /api/courses/ask
router.post('/chat', askQuestion);

// POST /api/courses/chapter/complete
router.post('/chapter/complete', markChapterCompleted);

// GET /api/courses/:courseId
router.get('/:courseId', getCourseById);

// POST /api/courses/flashcards
router.post('/flashcards', generateFlashcards);

module.exports = router;