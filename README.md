# 🚀 StudySync AI - Personalized Learning Platform

**StudySync AI** is a full-stack LMS (Learning Management System) that uses Generative AI to create personalized courses on any topic. Unlike static course platforms, StudySync generates syllabi, chapters, and quizzes on the fly, tailored to the user's request.

![Project Screenshot](https://github.com/alankrit98/StudySync/blob/main/screenshots/Dashboard.png)

## ✨ Key Features

-   **🤖 AI Course Generation:** Enter a topic (e.g., "Advanced React Patterns"), and Gemini AI constructs a comprehensive syllabus with Units and Chapters.
-   **📚 Intelligent Content Engine:** Generates detailed chapters in Markdown with syntax-highlighted code blocks.
-   **🎥 Dynamic Video Integration:** Automatically finds and embeds the most relevant YouTube tutorial for each chapter.
-   **🧠 AI-Powered Quizzes:** Generates 5-question multiple-choice quizzes to test knowledge after every chapter.
-   **💾 Progress Tracking:** Persistent "Mark as Completed" functionality that syncs across devices using MongoDB.
-   **💬 Context-Aware AI Tutor:** A "Chat with Chapter" feature where users can ask questions, and the AI answers strictly based on the current chapter's content (RAG).
-   **🔐 Secure Authentication:** Full user management via Clerk (Google/Email Login).

## 🛠️ Tech Stack

**Frontend:**
-   React.js (Vite)
-   Tailwind CSS (Styling)
-   Clerk (Authentication)
-   React Markdown & Syntax Highlighter

**Backend:**
-   Node.js & Express
-   MongoDB & Mongoose (Database)
-   Google Gemini AI (LLM)
-   YouTube Data API

## 🚀 Getting Started locally

### 1. Clone the repository
```
git clone https://github.com/your-username/studysync-ai.git
cd studysync-ai
```

### 2. Setup Backend
```
cd server
npm install

Create a .env file in the server folder:Code snippetPORT=5000
MONGO_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_google_gemini_key
YOUTUBE_API_KEY=your_youtube_api_key

Start the server:  npm start
```

### 3. Setup Frontend
```
cd client
npm install

Create a .env.local file in the client folder
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key

Start the client: npm run dev
```

## 📸 Screenshots
| **Course Generation** | **Course View** |
|:---:|:---:|
| ![Course Generate](https://github.com/alankrit98/StudySync/blob/main/screenshots/Course%20Generate.png) | ![Course View](https://github.com/alankrit98/StudySync/blob/main/screenshots/Course%20Page.png) |


## 🔮 Future Improvements
- Community marketplace to share generated courses.
- Voice mode for the AI Tutor.

## 🙌 Contributing
Feel free to fork the repository and submit pull requests.

> _“Create amazing content with the power of StudySync AI — which simplifies creativity.”_

---
