import { useState } from 'react';
import { Zap } from 'lucide-react';

// Now accepts "cards" directly from CourseView
const Flashcards = ({ cards }) => {
  const [flipped, setFlipped] = useState({});

  if (!cards || cards.length === 0) return null; // Don't show if no cards

  const handleFlip = (index) => {
    setFlipped(prev => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <div className="mt-8">
      <div className="flex items-center gap-2 mb-4">
        <Zap className="text-yellow-400" />
        <h3 className="text-xl font-bold">Flashcards</h3>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card, index) => (
          <div 
            key={index} 
            onClick={() => handleFlip(index)}
            className="h-64 w-full cursor-pointer perspective-1000 group"
          >
             <div className={`relative w-full h-full transition-all duration-500 transform ${flipped[index] ? 'rotate-y-180' : ''}`} style={{ transformStyle: 'preserve-3d', transform: flipped[index] ? 'rotateY(180deg)' : 'rotateY(0deg)' }}>
                {/* Front */}
                <div className="absolute w-full h-full bg-gray-800 border border-gray-700 rounded-xl p-6 flex items-center justify-center text-center backface-hidden" style={{ backfaceVisibility: 'hidden' }}>
                    <p className="font-semibold text-lg">{card.front}</p>
                </div>
                {/* Back */}
                <div className="absolute w-full h-full bg-blue-900 border border-blue-700 rounded-xl p-6 flex items-center justify-center text-center backface-hidden" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                    <p className="text-blue-100">{card.back}</p>
                </div>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Flashcards;