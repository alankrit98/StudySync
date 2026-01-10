import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createCourse } from "../services/api";
import { Loader2, BookOpen } from "lucide-react";
import { useUser, SignedIn, SignedOut, SignInButton } from "@clerk/clerk-react";

const Home = () => {
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user } = useUser();

  const handleGenerate = async () => {
    if (!user) {
        alert("Please sign in first");
        return;
    }
    if (!topic) return;
    setLoading(true);
    try {
      // Real Email from Clerk User Object
      const data = await createCourse(topic, user.primaryEmailAddress.emailAddress);
      navigate(`/course/${data._id}`, { state: { course: data } });
    } catch (error) {
      console.error("Error:", error);
      alert("Failed to generate course. Check backend console.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
<div className="absolute top-4 right-4">
  {/* If User is Logged In -> Show Dashboard Button */}
        <SignedIn>
          <button 
            onClick={() => navigate('/dashboard')}
            className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-700 font-semibold"
          >
            My Dashboard
          </button>
        </SignedIn>

        {/* If User is Logged Out -> Show Login Button */}
        <SignedOut>
          <SignInButton mode="modal">
            <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-bold shadow-lg transition-transform transform hover:scale-105">
              Login / Signup
            </button>
          </SignInButton>
        </SignedOut>
</div>
      <div className="text-center max-w-2xl">
        <div className="flex justify-center mb-6">
          <BookOpen size={64} className="text-blue-500" />
        </div>
        <h1 className="text-5xl font-bold mb-4">StudySync AI</h1>
        <p className="text-gray-400 text-xl mb-8">
          Enter a topic, and our AI will build a comprehensive course for you
          instantly.
        </p>

        <div className="flex gap-4">
          <input
            type="text"
            placeholder="What do you want to learn? (e.g., Python, Marketing...)"
            className="flex-1 p-4 rounded-lg bg-gray-800 border border-gray-700 focus:outline-none focus:border-blue-500 text-lg"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            disabled={loading}
          />
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 px-8 py-4 rounded-lg font-bold text-lg flex items-center gap-2 transition-all"
          >
            {loading ? <Loader2 className="animate-spin" /> : "Generate Course"}
          </button>
        </div>

        {loading && (
          <p className="mt-4 text-sm text-gray-500 animate-pulse">
            Generating syllabus... This usually takes about 10 seconds.
          </p>
        )}
      </div>
    </div>
  );
};

export default Home;
