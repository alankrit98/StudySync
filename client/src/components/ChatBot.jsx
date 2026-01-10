import { useState } from 'react';
import axios from 'axios'; // Or use your api service
import { MessageCircle, X, Send, Loader2 } from 'lucide-react';

const ChatBot = ({ courseId, chapterId }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hi! I have read this chapter. Ask me anything about it!' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = input;
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      // Replace URL with your actual API endpoint
      const response = await axios.post('http://localhost:5000/api/courses/chat', {
        courseId,
        chapterId,
        question: userMessage
      });

      setMessages(prev => [...prev, { role: 'ai', text: response.data.answer }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', text: "Sorry, I couldn't connect to the server." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* 1. Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-xl transition-all z-50"
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </button>

      {/* 2. Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-80 md:w-96 h-96 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl flex flex-col z-50 overflow-hidden">
          
          {/* Header */}
          <div className="bg-gray-800 p-4 border-b border-gray-700 font-bold text-white flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            AI Tutor
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg text-sm max-w-[80%] ${
                  msg.role === 'user'
                    ? "bg-blue-600 text-white ml-auto"
                    : "bg-gray-800 text-gray-300 mr-auto"
                }`}
              >
                {msg.text}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-gray-500 text-xs ml-2">
                <Loader2 size={12} className="animate-spin" /> Thinking...
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-3 bg-gray-800 border-t border-gray-700 flex gap-2">
            <input
              type="text"
              className="flex-1 bg-gray-900 text-white text-sm p-2 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Ask about this chapter..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            />
            <button
              onClick={handleSend}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded transition-colors disabled:opacity-50"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBot;