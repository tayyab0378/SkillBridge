import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { AppDataProvider } from '@/context/AppDataContext';
import { ToastProvider } from '@/components/Toast';
import PublicLayout from '@/layouts/PublicLayout';
import AppLayout from '@/layouts/AppLayout';
import RequireAuth from '@/layouts/RequireAuth';
import Landing from '@/pages/Landing';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ResetPassword from '@/pages/ResetPassword';
import Dashboard from '@/pages/Dashboard';
import ExploreStudents from '@/pages/ExploreStudents';
import StudentProfile from '@/pages/StudentProfile';
import MySkills from '@/pages/MySkills';
import SessionsRequests from '@/pages/SessionsRequests';
import Chat from '@/pages/Chat';
import Assistant from '@/pages/Assistant';
import MyProfile from '@/pages/MyProfile';
import Feedback from '@/pages/Feedback';
import Notifications from '@/pages/Notifications';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import Blog from '@/pages/Blog';
import BlogDetail from '@/pages/BlogDetail';
import NotFound from '@/pages/NotFound';
import ExploreSkills from './pages/ExploreSkills';

export default function App() {
  return (
    <AuthProvider>
      <AppDataProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogDetail />} />
              </Route>

              <Route element={<RequireAuth />}>
                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/explore" element={<ExploreSkills />} />
                  <Route path="/explore-students" element={<ExploreStudents />} />
                  <Route path="/students/:studentId" element={<StudentProfile />} />
                  <Route path="/my-skills" element={<MySkills />} />
                  <Route path="/sessions" element={<SessionsRequests />} />
                  <Route path="/chat" element={<Chat />} />
                  <Route path="/assistant" element={<Assistant />} />
                  <Route path="/profile" element={<MyProfile />} />
                  <Route path="/feedback" element={<Feedback />} />
                  <Route path="/notifications" element={<Notifications />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AppDataProvider>
    </AuthProvider>
  );
}
