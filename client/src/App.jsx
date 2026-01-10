import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SignedIn, SignedOut, SignIn, SignUp, UserButton } from "@clerk/clerk-react";
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import CourseView from './pages/CourseView';

function App() {
  return (
    <BrowserRouter>
      {/* Navbar Header for User Profile */}
      <header className="p-4 bg-gray-900 border-b border-gray-800 flex justify-between items-center text-white">
        <h1 className="font-bold text-xl">StudySync AI</h1>
        <SignedIn>
            <UserButton />
        </SignedIn>
      </header>

      <Routes>
        {/* Public Route: Landing Page */}
        <Route path="/" element={<Home />} />
        
        {/* Clerk Auth Routes */}
        <Route path="/sign-in/*" element={<div className="flex justify-center mt-20"><SignIn routing="path" path="/sign-in" /></div>} />
        <Route path="/sign-up/*" element={<div className="flex justify-center mt-20"><SignUp routing="path" path="/sign-up" /></div>} />

        {/* Protected Routes: Only visible if Signed In */}
        <Route 
          path="/dashboard" 
          element={
            <>
              <SignedIn><Dashboard /></SignedIn>
              <SignedOut><Navigate to="/sign-in" /></SignedOut>
            </>
          } 
        />
        <Route 
          path="/course/:courseId" 
          element={
            <>
              <SignedIn><CourseView /></SignedIn>
              <SignedOut><Navigate to="/sign-in" /></SignedOut>
            </>
          } 
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;