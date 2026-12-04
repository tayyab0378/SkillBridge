import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

interface LogoProps {
  to?: string;
  light?: boolean;
}

export default function Logo({ to = '/', light = false }: LogoProps) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5">
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${light ? 'bg-white/15' : 'bg-forest'}`}>
        <GraduationCap className={`h-5 w-5 ${light ? 'text-white' : 'text-white'}`} strokeWidth={2.2} />
      </span>
      <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-forest'}`}>
        SkillBridge
      </span>
    </Link>
  );
}
