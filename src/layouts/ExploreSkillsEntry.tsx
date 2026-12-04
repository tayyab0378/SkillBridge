import Spinner from '@/components/Spinner';
import AppLayout from '@/layouts/AppLayout';
import PublicLayout from '@/layouts/PublicLayout';
import ExploreSkills from '@/pages/ExploreSkills';
import { useAuth } from '@/context/AuthContext';

export default function ExploreSkillsEntry() {
  const { profile, loading } = useAuth();

  if (loading) {
    return <div className="flex min-h-[60vh] items-center justify-center"><Spinner className="h-8 w-8" /></div>;
  }

  return profile ? (
    <AppLayout><ExploreSkills /></AppLayout>
  ) : (
    <PublicLayout><ExploreSkills /></PublicLayout>
  );
}
