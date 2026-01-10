import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCourses } from '../services/api';
import { BookOpen, Trash2 } from 'lucide-react';
import { useUser } from "@clerk/clerk-react";

const Dashboard = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user, isLoaded } = useUser();
  

  useEffect(() => {
    if (isLoaded && user) {
        const fetchCourses = async () => {
            // USE REAL EMAIL HERE:
            const data = await getCourses(user.primaryEmailAddress.emailAddress);
            setCourses(data);
            setLoading(false);
        };
        fetchCourses();
    }
  }, [isLoaded, user]);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">My Learning Path</h1>
          <button 
            onClick={() => navigate('/')} 
            className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-bold"
          >
            + Create New Course
          </button>
        </div>

        {loading ? (
          <p className="text-gray-400">Loading your courses...</p>
        ) : courses.length === 0 ? (
          <div className="text-center py-20 bg-gray-800 rounded-lg">
            <h2 className="text-xl font-bold text-gray-400">No courses found</h2>
            <p className="text-gray-500 mt-2">Generate your first AI course to get started!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <div 
                key={course._id} 
                className="bg-gray-800 border border-gray-700 rounded-lg p-5 hover:scale-105 transition-transform cursor-pointer"
                onClick={() => navigate(`/course/${course._id}`, { state: { course } })}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-blue-900/30 rounded-lg text-blue-400">
                    <BookOpen size={24} />
                  </div>
                  {/* Placeholder for Delete button later */}
                </div>
                
                <h3 className="text-xl font-bold mb-2 line-clamp-1">{course.title}</h3>
                <p className="text-sm text-gray-400 mb-4">{course.category}</p>
                
                <div className="text-xs text-gray-500 font-mono">
                    {course.courseOutline.length} Units • {new Date(course.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;