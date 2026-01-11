import { useState, useEffect } from "react";
import { CheckCircle, XCircle } from "lucide-react"; // Install lucide-react if needed, or use text

const Quiz = ({ quizData }) => {
  const [answers, setAnswers] = useState({});
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    setAnswers({});
    setShowResult(false);
    setScore(0);
  }, [quizData]);

  if (!quizData || quizData.length === 0) return null;

  const handleSelect = (questionIndex, option) => {
    setAnswers({ ...answers, [questionIndex]: option });
  };

  const handleSubmit = () => {
    let newScore = 0;
    quizData.forEach((q, index) => {
      // Trim strings to avoid mismatch due to whitespace
      if (answers[index]?.trim() === q.answer?.trim()) newScore++;
    });
    setScore(newScore);
    setShowResult(true);
  };

  return (
    <div className="p-6 bg-gray-900 rounded-lg border border-gray-800 mt-8">
      <h3 className="text-xl font-bold mb-6 text-white">Knowledge Check</h3>
      
      <div className="space-y-8">
        {quizData.map((q, index) => {
          const isCorrect = answers[index]?.trim() === q.answer?.trim();
          
          return (
            <div key={index} className="p-4 bg-gray-800 rounded-lg border border-gray-700">
              <p className="font-semibold text-lg mb-4 text-gray-200">
                {index + 1}. {q.question}
              </p>
              <div className="space-y-2">
                {q.options.map((option, optIndex) => {
                  const isSelected = answers[index] === option;
                  const isTheCorrectAnswer = option.trim() === q.answer?.trim();
                  
                  // Dynamic Style Logic
                  let styleClass = "bg-gray-700 border-transparent hover:bg-gray-600"; // Default
                  
                  if (showResult) {
                    if (isTheCorrectAnswer) {
                        styleClass = "bg-green-900 border-green-500 text-green-100"; // Show Green for Correct
                    } else if (isSelected && !isTheCorrectAnswer) {
                        styleClass = "bg-red-900 border-red-500 text-red-100"; // Show Red for Wrong Choice
                    } else {
                        styleClass = "bg-gray-700 opacity-50"; // Dim others
                    }
                  } else if (isSelected) {
                    styleClass = "bg-blue-600 border-blue-500 text-white"; // Blue when selected
                  }

                  return (
                    <button
                      key={optIndex}
                      onClick={() => !showResult && handleSelect(index, option)}
                      className={`w-full text-left p-3 rounded border transition-colors ${styleClass}`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>

              {/* Explicitly show explanation if wrong */}
              {showResult && !isCorrect && (
                <div className="mt-3 flex items-start gap-2 text-green-400 text-sm bg-green-900/20 p-2 rounded">
                  <CheckCircle size={16} className="mt-1 flex-shrink-0" />
                  <p>Correct Answer: <span className="font-bold">{q.answer}</span></p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!showResult ? (
        <button
          onClick={handleSubmit}
          className="mt-6 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-all"
        >
          Submit Answers
        </button>
      ) : (
        <div className="mt-6 p-4 bg-gray-800 border border-gray-700 rounded-lg text-center">
          <h4 className="text-2xl font-bold mb-2">
            Score: {score} / {quizData.length}
          </h4>
        </div>
      )}
    </div>
  );
};

export default Quiz;