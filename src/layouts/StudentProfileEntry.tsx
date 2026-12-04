import Spinner from '@/components/Spinner';
import AppLayout from '@/layouts/AppLayout';
import PublicLayout from '@/layouts/PublicLayout';
import StudentProfile from '@/pages/StudentProfile';
import { useAuth } from '@/context/AuthContext';

export default function StudentProfileEntry() {
  const { profile, loading } = useAuth();
  if (loading) return <div className="flex min-h-[60vh] items-center justify-center"><Spinner className="h-8 w-8" /></div>;
  return profile ? <AppLayout><StudentProfile /></AppLayout> : <PublicLayout><StudentProfile /></PublicLayout>;
}
