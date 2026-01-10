import { useState, useEffect } from "react";
import axios from "axios";
import { Zap, RefreshCcw, Loader2 } from "lucide-react";

const Flashcards = ({ chapterTitle }) => {
  const [flashcards, setFlashcards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [flipped, setFlipped] = useState({}); // Track flip state by index

  const fetchFlashcards = async () => {
    setLoading(true);
    try {
      // Use your actual API URL here
      const res = await axios.post(
        "http://localhost:5000/api/courses/flashcards",
        { topic: chapterTitle }
      );
      setFlashcards(res.data);
      setFlipped({});
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleFlip = (index) => {
    setFlipped((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  if (loading)
    return (
      <div className="p-10 flex justify-center">
        <Loader2 className="animate-spin text-blue-500" />
      </div>
    );

  if (flashcards.length === 0) {
    return (
      <div className="mt-8 p-6 border border-gray-700 rounded-xl bg-gray-800/50 flex flex-col items-center">
        <Zap className="text-yellow-400 mb-2" size={32} />
        <h3 className="font-bold text-lg">AI Flashcards</h3>
        <p className="text-gray-400 text-sm mb-4 text-center">
          Generate study cards to memorize this chapter.
        </p>
        <button
          onClick={fetchFlashcards}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold"
        >
          Generate Cards
        </button>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <Zap className="text-yellow-400" /> Flashcards
        </h3>
        <button
          onClick={fetchFlashcards}
          className="text-sm text-gray-400 hover:text-white flex items-center gap-1"
        >
          <RefreshCcw size={14} /> Regenerate
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {flashcards.map((card, index) => (
          <div
            key={index}
            onClick={() => handleFlip(index)}
            className="h-80 w-full cursor-pointer perspective-1000 group"
            style={{ perspective: "1000px" }}
          >
            <div
              className={`relative w-full h-full transition-all duration-500 transform ${
                flipped[index] ? "rotate-y-180" : ""
              }`}
              style={{
                transformStyle: "preserve-3d",
                transform: flipped[index] ? "rotateY(180deg)" : "rotateY(0deg)",
              }}
            >
              {/* Front */}
              <div
                className="absolute w-full h-full bg-gray-800 border border-gray-700 rounded-xl p-6 flex items-center justify-center text-center backface-hidden"
                style={{ backfaceVisibility: "hidden" }}
              >
                <div className="flex-1 flex items-center justify-center overflow-y-auto w-full">
                    <p className="font-semibold text-lg">{card.front}</p>
                </div>
                <p className="absolute bottom-4 text-xs text-gray-500 uppercase tracking-widest">
                  Question
                </p>
              </div>
              {/* Back */}
              <div
                className="absolute w-full h-full bg-blue-900 border border-blue-700 rounded-xl p-6 flex items-center justify-center text-center backface-hidden"
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
              >
                <div className="flex-1 flex items-center justify-center overflow-y-auto w-full custom-scrollbar">
                    <p className="text-blue-100 text-sm leading-relaxed">{card.back}</p>
                </div>
                <p className="absolute bottom-4 text-xs text-blue-300 uppercase tracking-widest">
                  Answer
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Flashcards;