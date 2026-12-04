import { Link } from 'react-router-dom';
import { MapPin, Star, Wifi, Users } from 'lucide-react';
import type { Profile, StudentSkill } from '@/types/db';
import Avatar from '@/components/Avatar';

interface StudentCardProps {
  student: Profile;
  teachSkills: StudentSkill[];
  learnSkills: StudentSkill[];
  rating?: number | null;
  onMessage?: () => void;
  onRequestSession?: () => void;
}

const modeBadge = (mode: string) => {
  if (mode === 'online') return { icon: Wifi, label: 'Online' };
  if (mode === 'in_person') return { icon: Users, label: 'In person' };
  return { icon: Users, label: 'Online & in person' };
};

export default function StudentCard({ student, teachSkills, learnSkills, rating, onMessage, onRequestSession }: StudentCardProps) {
  const Mode = modeBadge(student.learning_mode);
  return (
    <div className="card flex min-w-0 flex-col p-5 transition-all duration-200 hover:shadow-cardHover">
      <div className="flex min-w-0 items-center gap-4">
        <Avatar name={student.full_name} url={student.avatar_url} size="lg" />
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-charcoal">{student.full_name}</h3>
          <p className="truncate text-sm text-charcoal-soft">{student.university || student.degree}</p>
          {student.city && (
            <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-charcoal-muted">
              <MapPin className="h-3 w-3 shrink-0" /> <span className="truncate">{student.city}{student.campus ? ' · ' + student.campus : ''}</span>
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {teachSkills.slice(0, 3).map((s) => (
            <span key={s.id} className="badge max-w-full truncate bg-sage-light text-forest" title={s.skill?.name}>
              {s.skill?.name}
            </span>
          ))}
          {teachSkills.length === 0 && <span className="text-sm text-charcoal-muted">No teaching skills yet.</span>}
          {teachSkills.length > 3 && <span className="badge bg-sage-light text-forest">+{teachSkills.length - 3}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-charcoal-muted">
          <span className={`badge bg-ivory text-charcoal-soft`}>
            <Mode.icon className="h-3 w-3" /> {Mode.label}
          </span>
          {learnSkills.length > 0 && <span>wants to learn {learnSkills.length} skill{learnSkills.length !== 1 ? 's' : ''}</span>}
        </div>
      </div>

      {typeof rating === 'number' && rating > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-sm">
          <Star className="h-4 w-4 fill-warning text-warning" />
          <span className="font-semibold text-charcoal">{rating.toFixed(1)}</span>
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <Link to={`/students/${student.id}`} className="btn-secondary flex-1 !px-3 !py-2 text-sm">
          View Profile
        </Link>
        {onMessage && (
          <button onClick={onMessage} className="btn-secondary !px-3 !py-2 text-sm" aria-label={'Message ' + student.full_name}>
            Message
          </button>
        )}
        {onRequestSession && (
          <button onClick={onRequestSession} className="btn-primary !px-3 !py-2 text-sm">
            Request Session
          </button>
        )}
      </div>
    </div>
  );
}
