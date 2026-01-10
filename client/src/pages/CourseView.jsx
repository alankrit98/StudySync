import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom"; // Fixed imports
import { useUser } from "@clerk/clerk-react"; // Fixed imports
import ReactMarkdown from "react-markdown";
import { getChapterContent, getCourseById, markChapterCompleted } from "../services/api"; // Fixed imports
import ChatBot from "../components/ChatBot";
import Quiz from "../components/Quiz";
import { BookOpen, CheckCircle, Menu, Loader2 } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism";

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
            data.courseOutline.forEach(unit => {
                unit.chapters.forEach(chap => {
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

    if (newSet.has(chapId)) {
      newSet.delete(chapId);
    } else {
      newSet.add(chapId);
    }

    setCompletedChapters(newSet);

    try {
      await markChapterCompleted(courseId, chapId);
    } catch (error) {
      console.error("Failed to save progress", error);
    }
  };

  // 6. CONDITIONAL RENDERS (Must be at the bottom of logic)
  if (loading && !course) { // Only show full page loader if we have NO course data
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
        {/* ... (Rest of your JSX remains exactly the same) ... */}
        
        {/* Just copy the JSX return from your previous file here */}
        
        {/* Sidebar */}
        <div className={`${isSidebarOpen ? "w-80" : "w-0"} bg-gray-800 border-r border-gray-700 transition-all duration-300 flex flex-col`}>
             {/* ... */}
             <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {course.courseOutline.map((unit, unitIndex) => (
                    <div key={unitIndex}>
                        <h3 className="text-gray-400 text-xs font-uppercase font-bold mb-3 tracking-wider">UNIT {unitIndex + 1}: {unit.unitTitle}</h3>
                        <div className="space-y-2">
                        {unit.chapters.map((chapter, chapIndex) => (
                            <button
                                key={chapIndex}
                                onClick={() => loadChapter(chapter)}
                                className={`w-full text-left p-3 rounded-lg flex items-center gap-3 transition-colors ${selectedChapter?._id === chapter._id ? "bg-blue-600 text-white" : "hover:bg-gray-700 text-gray-300"}`}
                            >
                                {completedChapters.has(String(chapter._id)) ? <CheckCircle size={18} className="text-green-500 mr-2" /> : (selectedChapter?._id === chapter._id ? <BookOpen size={18} className="mr-2" /> : <div className="w-4 h-4 rounded-full border border-gray-500 mr-2" />)}
                                <span className="text-sm truncate">{chapter.chapterTitle}</span>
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
                <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-gray-800 rounded"><Menu size={24} /></button>
                <h1 className="text-lg font-semibold">{selectedChapter ? selectedChapter.chapterTitle : "Welcome to your Course"}</h1>
                <button onClick={() => navigate("/dashboard")} className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-700 text-sm ml-auto">My Dashboard</button>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gray-700">
                    <div className="bg-green-500 h-1 transition-all duration-500" style={{ width: `${progressPercentage}%` }} />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-gray-950 p-8 md:p-12">
                {!selectedChapter ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500">
                        <BookOpen size={64} className="mb-4 opacity-50" />
                        <p className="text-xl">Select a chapter from the sidebar to start learning.</p>
                    </div>
                ) : loading ? (
                    <div className="flex flex-col items-center justify-center h-full text-blue-400">
                        <Loader2 size={48} className="animate-spin mb-4" />
                        <p className="text-lg animate-pulse">AI is writing your tutorial...</p>
                    </div>
                ) : (
                    <div className="max-w-4xl mx-auto pb-20">
                        {videoId && (
                            <div className="mb-8 aspect-video rounded-lg overflow-hidden border border-gray-700 shadow-lg">
                                <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${videoId}`} title="YouTube video player" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen></iframe>
                            </div>
                        )}
                        <div className="prose prose-invert prose-lg max-w-4xl mx-auto">
                            <ReactMarkdown components={{
                                code({ node, inline, className, children, ...props }) {
                                    const match = /language-(\w+)/.exec(className || "");
                                    return !inline && match ? (
                                        <SyntaxHighlighter style={dracula} language={match[1]} PreTag="div" {...props}>{String(children).replace(/\n$/, "")}</SyntaxHighlighter>
                                    ) : (
                                        <code className={className} {...props}>{children}</code>
                                    );
                                },
                            }}>
                                {chapterContent}
                            </ReactMarkdown>
                        </div>
                        <div className="flex justify-between items-center py-8">
                             <div className="flex-1"></div>
                             <button onClick={handleToggleComplete} className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold transition-all transform hover:scale-105 ${completedChapters.has(String(selectedChapter._id)) ? "bg-green-600 text-white hover:bg-green-700" : "bg-gray-700 text-white hover:bg-gray-600 border border-gray-600"}`}>
                                {completedChapters.has(String(selectedChapter._id)) ? <><CheckCircle size={20} /> Completed</> : <><div className="w-5 h-5 rounded-full border-2 border-white" /> Mark as Completed</>}
                             </button>
                        </div>
                        <hr className="my-8 border-gray-700" />
                        <Quiz chapterTitle={selectedChapter.chapterTitle} />
                    </div>
                )}
            </div>
        </div>

        {selectedChapter && <ChatBot courseId={courseId} chapterId={selectedChapter._id} />}
    </div>
  );
};

export default CourseView;