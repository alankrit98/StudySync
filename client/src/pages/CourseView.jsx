import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom"; // Fixed imports
import { useUser } from "@clerk/clerk-react"; // Fixed imports
import ReactMarkdown from "react-markdown";
import {
  getChapterContent,
  getCourseById,
  markChapterCompleted,
} from "../services/api";
import ChatBot from "../components/ChatBot";
import Quiz from "../components/Quiz";
import { BookOpen, CheckCircle, Menu, Loader2 } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism";
import jsPDF from "jspdf";
import Flashcards from "../components/Flashcards";
import { Play, Pause, FileText, Download } from "lucide-react";
import confetti from "canvas-confetti";
import { PDFDownloadLink } from "@react-pdf/renderer";
import CoursePDFDocument from "../components/CoursePDFDocument";

const CourseView = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useUser();

  // 1. STATE
  const [course, setCourse] = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [chapterContent, setChapterContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [videoId, setVideoId] = useState(null);
  const [completedChapters, setCompletedChapters] = useState(new Set());
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [pdfProgress, setPdfProgress] = useState("");
  const [flashcards, setFlashcards] = useState([]);
  const [quizData, setQuizData] = useState([]);

  // 2. EFFECT: Redirect Logic
  useEffect(() => {
    if (!loading && !course) {
      navigate("/");
    }
  }, [course, loading, navigate]);

  // 3. EFFECT: Fetch Course
  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const data = await getCourseById(courseId);
        setCourse(data);

        // Initialize Completed Chapters Set safely
        const completed = new Set();
        if (data?.courseOutline) {
          data.courseOutline.forEach((unit) => {
            unit.chapters.forEach((chap) => {
              if (chap.isCompleted) {
                completed.add(String(chap._id));
              }
            });
          });
        }
        setCompletedChapters(completed);
      } catch (error) {
        console.error("Failed to load course", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [courseId]);

  // 4. EFFECT: Track Completed Chapters (MOVED UP)
  // This must be here, BEFORE the 'if (loading)' return
  useEffect(() => {
    if (course?.courseOutline) {
      const completed = new Set();
      course.courseOutline.forEach((unit) => {
        unit.chapters.forEach((chap) => {
          if (chap.isCompleted) {
            completed.add(String(chap._id));
          }
        });
      });
      setCompletedChapters(completed);
    }
  }, [course]);

  // 5. HELPER FUNCTIONS
  const loadChapter = async (chapter) => {
    setSelectedChapter(chapter);
    setLoading(true); // Small local loading for chapter content
    setChapterContent(null);

    try {
      const data = await getChapterContent(courseId, chapter._id);
      setChapterContent(data.content);
      setVideoId(data.videoId);
      setFlashcards(data.flashcards || []);
      setQuizData(data.quiz || []);
    } catch (error) {
      console.error("Failed to load chapter", error);
      setChapterContent("## Error loading content. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleComplete = async () => {
    if (!selectedChapter) return;

    const chapId = String(selectedChapter._id);
    const newSet = new Set(completedChapters);

    if (!newSet.has(chapId)) {
      newSet.add(chapId);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
    } else {
      newSet.delete(chapId);
    }

    setCompletedChapters(newSet);

    try {
      await markChapterCompleted(courseId, chapId);
    } catch (error) {
      console.error("Failed to save progress", error);
    }
  };

  const handleSpeak = () => {
    if (!chapterContent) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      const utterance = new SpeechSynthesisUtterance(
        chapterContent.replace(/[*#`]/g, "")
      ); // Strip markdown chars
      utterance.rate = 1; // Speed
      utterance.pitch = 1;
      utterance.onend = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  const downloadCoursePDF = async () => {
    const doc = new jsPDF();

    // Calculate total chapters for progress bar
    let totalChapters = 0;
    course.courseOutline.forEach(
      (unit) => (totalChapters += unit.chapters.length)
    );
    let processedChapters = 0;

    setPdfProgress(`Starting...`);

    let yPos = 10;
    const margin = 10;
    const pageHeight = doc.internal.pageSize.height;

    // Title Page
    doc.setFontSize(22);
    doc.text(course.title, margin, yPos);
    yPos += 20;
    doc.setFontSize(12);
    doc.text("Generated by StudySync AI", margin, yPos);
    doc.addPage();
    yPos = 10;

    for (const unit of course.courseOutline) {
      doc.setFontSize(16);
      doc.setTextColor(0, 0, 255);
      doc.text(`Unit: ${unit.unitTitle}`, margin, yPos);
      yPos += 15;
      doc.setTextColor(0, 0, 0);

      for (const chapter of unit.chapters) {
        // UPDATE PROGRESS
        processedChapters++;
        setPdfProgress(`Gen. Chapter ${processedChapters}/${totalChapters}`);

        try {
          // Fetch content (triggers AI if not cached)
          const res = await getChapterContent(courseId, chapter._id);
          const content = res.content || "No content generated.";

          // Simple cleanup of markdown symbols for PDF
          const cleanText = content.replace(/[*#`]/g, "");

          doc.setFontSize(14);
          doc.setFont("helvetica", "bold");
          doc.text(chapter.chapterTitle, margin, yPos);
          yPos += 10;

          doc.setFontSize(10);
          doc.setFont("helvetica", "normal");

          const splitText = doc.splitTextToSize(cleanText, 180);

          splitText.forEach((line) => {
            if (yPos > pageHeight - 15) {
              doc.addPage();
              yPos = 10;
            }
            doc.text(line, margin, yPos);
            yPos += 6;
          });

          yPos += 15;
          if (yPos > pageHeight - 20) {
            doc.addPage();
            yPos = 10;
          }
        } catch (e) {
          console.error("Error fetching chapter for PDF", e);
        }
      }
    }

    doc.save(`${course.title.replace(/\s+/g, "_")}.pdf`);
    setPdfProgress(""); // Reset when done
  };

  // 6. CONDITIONAL RENDERS (Must be at the bottom of logic)
  if (loading && !course) {
    // Only show full page loader if we have NO course data
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
        <Loader2 className="animate-spin mr-2" /> Loading Course...
      </div>
    );
  }

  if (!course) return null;

  // 7. CALCULATIONS
  const totalChaptersCount = course.courseOutline.reduce(
    (acc, unit) => acc + unit.chapters.length,
    0
  );
  const progressPercentage =
    (completedChapters.size / totalChaptersCount) * 100;

  // 8. RENDER JSX
  return (
    <div className="flex h-screen bg-gray-900 text-white font-sans overflow-hidden">
      {/* Sidebar */}
      <div
        className={`${
          isSidebarOpen ? "w-80" : "w-0"
        } bg-gray-800 border-r border-gray-700 transition-all duration-300 flex flex-col`}
      >
        {/* ... */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {course.courseOutline.map((unit, unitIndex) => (
            <div key={unitIndex}>
              <h3 className="text-gray-400 text-xs font-uppercase font-bold mb-3 tracking-wider">
                UNIT {unitIndex + 1}: {unit.unitTitle}
              </h3>
              <div className="space-y-2">
                {unit.chapters.map((chapter, chapIndex) => (
                  <button
                    key={chapIndex}
                    onClick={() => loadChapter(chapter)}
                    className={`w-full text-left p-3 rounded-lg flex items-center gap-3 transition-colors ${
                      selectedChapter?._id === chapter._id
                        ? "bg-blue-600 text-white"
                        : "hover:bg-gray-700 text-gray-300"
                    }`}
                  >
                    {completedChapters.has(String(chapter._id)) ? (
                      <CheckCircle size={18} className="text-green-500 mr-2" />
                    ) : selectedChapter?._id === chapter._id ? (
                      <BookOpen size={18} className="mr-2" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-gray-500 mr-2" />
                    )}
                    <span className="text-sm truncate">
                      {chapter.chapterTitle}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen">
        <div className="h-16 bg-gray-900 border-b border-gray-800 flex items-center px-6 gap-4 relative">
          {/* 1. Sidebar Toggle */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-gray-800 rounded"
          >
            <Menu size={24} />
          </button>

          {/* 2. Title (Truncate to prevent pushing buttons off screen) */}
          <h1 className="text-lg font-semibold truncate flex-1">
            {selectedChapter
              ? selectedChapter.chapterTitle
              : "Welcome to your Course"}
          </h1>

          {/* 3. BUTTONS GROUP (Moved inside Header) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Dashboard Button */}
            <button
              onClick={() => navigate("/dashboard")}
              className="hidden md:block bg-gray-800 hover:bg-gray-700 text-white px-3 py-2 rounded-lg border border-gray-700 text-xs"
            >
              Dashboard
            </button>

            {/* Podcast Toggle */}
            <button
              onClick={handleSpeak}
              className={`p-2 rounded-full hover:bg-gray-800 transition-colors ${
                isSpeaking ? "text-green-400 animate-pulse" : "text-blue-400"
              }`}
              title="Listen to Chapter"
            >
              {isSpeaking ? <Pause size={20} /> : <Play size={20} />}
            </button>

            {/* PDF Export Button (Fixed Variable Name) */}
            <PDFDownloadLink
              document={<CoursePDFDocument course={course} />}
              fileName={`${course.title.replace(/\s+/g, "_")}_StudySync.pdf`}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 w-fit transition-colors"
            >
              {({ blob, url, loading, error }) =>
                loading ? (
                  "Preparing PDF..."
                ) : (
                  <>
                    <Download size={20} />
                    Download Course PDF
                  </>
                )
              }
            </PDFDownloadLink>
          </div>

          {/* 4. Progress Bar (Pinned to bottom) */}
          <div className="absolute bottom-0 left-0 w-full h-1 bg-gray-700">
            <div
              className="bg-green-500 h-1 transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-gray-950 p-8 md:p-12">
          {!selectedChapter ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <BookOpen size={64} className="mb-4 opacity-50" />
              <p className="text-xl">
                Select a chapter from the sidebar to start learning.
              </p>
            </div>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center h-full text-blue-400">
              <Loader2 size={48} className="animate-spin mb-4" />
              <p className="text-lg animate-pulse">
                AI is writing your tutorial...
              </p>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto pb-20">
              {videoId && (
                <div className="mb-8 aspect-video rounded-lg overflow-hidden border border-gray-700 shadow-lg">
                  <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${videoId}`}
                    title="YouTube video player"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
              )}
              <div className="prose prose-invert prose-lg max-w-4xl mx-auto">
                <ReactMarkdown
                  components={{
                    code({ node, inline, className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || "");
                      return !inline && match ? (
                        <SyntaxHighlighter
                          style={dracula}
                          language={match[1]}
                          PreTag="div"
                          {...props}
                        >
                          {String(children).replace(/\n$/, "")}
                        </SyntaxHighlighter>
                      ) : (
                        <code className={className} {...props}>
                          {children}
                        </code>
                      );
                    },
                  }}
                >
                  {chapterContent}
                </ReactMarkdown>
              </div>
              <div className="flex justify-between items-center py-8">
                <div className="flex-1"></div>
                <button
                  onClick={handleToggleComplete}
                  className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold transition-all transform hover:scale-105 ${
                    completedChapters.has(String(selectedChapter._id))
                      ? "bg-green-600 text-white hover:bg-green-700"
                      : "bg-gray-700 text-white hover:bg-gray-600 border border-gray-600"
                  }`}
                >
                  {completedChapters.has(String(selectedChapter._id)) ? (
                    <>
                      <CheckCircle size={20} /> Completed
                    </>
                  ) : (
                    <>
                      <div className="w-5 h-5 rounded-full border-2 border-white" />{" "}
                      Mark as Completed
                    </>
                  )}
                </button>
              </div>
              {/* Flashcards Section */}
              <hr className="my-8 border-gray-700" />
              <Flashcards
                cards={flashcards}
                chapterTitle={selectedChapter.chapterTitle}
              />
              {/* Quiz Section */}
              <hr className="my-8 border-gray-700" />
              <Quiz
                quizData={quizData}
                chapterTitle={selectedChapter.chapterTitle}
              />
            </div>
          )}
        </div>
      </div>

      {selectedChapter && (
        <ChatBot courseId={courseId} chapterId={selectedChapter._id} />
      )}
    </div>
  );
};

export default CourseView;
